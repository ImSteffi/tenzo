"""Steven's hands holding the phone, from ~36 photographs to a splat the preview's hero can hold its phone with.

  photographs -> where each was taken (COLMAP, through pycolmap) -> what is hands and phone in each (BiRefNet, as /code/img3d uses)
  -> a splat trained on them alone (gsplat, base colour only, as the renderer draws no more) -> the phone's screen found by its green,
  the splat turned and scaled to metres with the phone where the rig says, the green and everything far from the phone cut away
  -> <out>.ply and <out>.json (the rig: app/landing/page/live/held.ts) and a picture of the rig to check by eye.
make.sh runs this and then makes the .sog.

  python make_splat.py <photos folder> <work folder> <out path without extension> [--steps 7000] [--size 1400] [--no-mask] [--no-rig]

--no-mask and --no-rig are for trying the steps on photographs of anything else (a room): the whole picture is learnt, and there is no
phone to find.
"""
import argparse, json, math, os, shutil, sys, time
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ap = argparse.ArgumentParser()
ap.add_argument("photos")
ap.add_argument("work")
ap.add_argument("out")
ap.add_argument("--steps", type=int, default=7000)
ap.add_argument("--size", type=int, default=1400, help="longest side of the pictures it learns from (px)")
ap.add_argument("--no-mask", action="store_true")
ap.add_argument("--no-rig", action="store_true")
ap.add_argument("--phone-mm", type=float, default=146.6, help="the phone's length (mm); an iPhone 15/16 Pro is 146.6")
ap.add_argument("--redo", default="", help="steps to do again although done: prep,sfm,mask,train")
a = ap.parse_args()

work = Path(a.work)
work.mkdir(parents=True, exist_ok=True)
redo = set(filter(None, a.redo.split(",")))
t0 = time.time()
def say(*x): print(f"[{time.time() - t0:6.0f}s]", *x, flush=True)

# 1. The photographs, upright, at most 1600 px (HEIC too). ------------------------------------------------------------------------
raw = work / "raw"
if "prep" in redo or not raw.exists():
    shutil.rmtree(raw, ignore_errors=True)
    raw.mkdir()
    try:
        import pillow_heif
        pillow_heif.register_heif_opener()
    except ImportError:
        pass
    files = sorted(p for p in Path(a.photos).rglob("*") if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".heic", ".heif"))
    if not files:
        sys.exit(f"no photographs in {a.photos}")
    for i, p in enumerate(files):
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        im.thumbnail((1600, 1600), Image.LANCZOS)
        im.save(raw / f"{i:03d}.jpg", quality=95)
    say(f"{len(files)} photographs")

# 2. Where each was taken: features, all pairs matched (few photos), the incremental mapper, then pictures without lens distortion. -
import pycolmap
sparse, undist = work / "sparse", work / "undistorted"
if "sfm" in redo or "prep" in redo or not (undist / "sparse").exists():
    shutil.rmtree(sparse, ignore_errors=True)
    shutil.rmtree(undist, ignore_errors=True)
    (work / "db.db").unlink(missing_ok=True)
    sparse.mkdir()
    # one camera for all (the same phone, the same zoom, focus locked)
    pycolmap.extract_features(work / "db.db", raw, camera_mode=pycolmap.CameraMode.SINGLE)
    pycolmap.match_exhaustive(work / "db.db")
    maps = pycolmap.incremental_mapping(work / "db.db", raw, sparse)
    if not maps:
        sys.exit("COLMAP could not place the photographs: too few, too blurred, or a plain background")
    best = max(maps.values(), key=lambda r: r.num_reg_images())
    say(f"placed {best.num_reg_images()} of {len(os.listdir(raw))} photographs, {best.num_points3D()} points")
    best.write(sparse)
    pycolmap.undistort_images(undist, sparse, raw)
rec = pycolmap.Reconstruction(undist / "sparse")

# 3. What is hands and phone in each picture (everything else is learnt as see-through). --------------------------------------------
masks = work / "masks"
names = sorted(img.name for img in rec.images.values())
if not a.no_mask and ("mask" in redo or not masks.exists()):
    shutil.rmtree(masks, ignore_errors=True)
    masks.mkdir()
    os.environ.setdefault("U2NET_HOME", "/code/img3d/weights/rembg")
    from rembg import new_session, remove
    from scipy.ndimage import binary_fill_holes
    session = new_session("birefnet-general")
    for n in names:
        im = Image.open(undist / "images" / n).convert("RGB")
        # (the green screen may be taken for background, and the thumbs over it with it: the hole the phone makes is filled)
        cut = np.asarray(remove(im, session=session, only_mask=True)) > 127
        Image.fromarray((binary_fill_holes(cut) * 255).astype(np.uint8)).save(masks / (Path(n).stem + ".png"))
    say("masks made")

# 4. Training. ------------------------------------------------------------------------------------------------------------------------
import torch
import torch.nn.functional as F
import gsplat
from gsplat.strategy import DefaultStrategy

dev = "cuda"
C0 = 0.28209479177387814
cams = []
for img in sorted(rec.images.values(), key=lambda i: i.name):
    cam = rec.cameras[img.camera_id]
    pose = img.cam_from_world() if callable(img.cam_from_world) else img.cam_from_world
    view = np.eye(4)
    view[:3, :4] = pose.matrix()
    picture = Image.open(undist / "images" / img.name).convert("RGB")
    k = a.size / max(picture.size)
    w, h = round(picture.width * k), round(picture.height * k)
    fx, fy, cx, cy = cam.params[:4] if cam.model.name == "PINHOLE" else (cam.params[0], cam.params[0], cam.params[1], cam.params[2])
    K = np.array([[fx * w / picture.width, 0, cx * w / picture.width], [0, fy * h / picture.height, cy * h / picture.height], [0, 0, 1]])
    rgb = torch.tensor(np.asarray(picture.resize((w, h), Image.LANCZOS)), dtype=torch.float32) / 255
    m = torch.ones(h, w, 1) if a.no_mask else torch.tensor(np.asarray(Image.open(masks / (Path(img.name).stem + ".png")).convert("L").resize((w, h), Image.BILINEAR)), dtype=torch.float32)[..., None] / 255
    cams.append(dict(name=img.name, view=torch.tensor(view, dtype=torch.float32), K=torch.tensor(K, dtype=torch.float32), rgb=rgb, mask=m, w=w, h=h, id=img.image_id))
centres = np.stack([np.linalg.inv(c["view"].numpy())[:3, 3] for c in cams])
scene = float(np.linalg.norm(centres - centres.mean(0), axis=1).max()) * 1.1
say(f"{len(cams)} views, {cams[0]['w']}x{cams[0]['h']}, scene {scene:.2f}")

gpu = [dict(c, rgb=c["rgb"].to(dev), mask=c["mask"].to(dev), view=c["view"].to(dev), K=c["K"].to(dev)) for c in cams]
def carve(lo, hi, test, share, n=160):
    """The places in a grid from lo to hi that test true in at least share of the photographs that see them (and half see them)."""
    axes_ = [torch.linspace(float(lo[i]), float(hi[i]), n, device=dev) for i in range(3)]
    grid = torch.stack(torch.meshgrid(*axes_, indexing="ij"), -1).reshape(-1, 3)
    seen = torch.zeros(len(grid), device=dev)
    hits = torch.zeros(len(grid), device=dev)
    for c in gpu:
        q = (c["view"][:3, :3] @ grid.T + c["view"][:3, 3:]).T
        z = q[:, 2]
        uv = (c["K"] @ q.T).T
        x, y = (uv[:, 0] / z.clamp(min=1e-6)).long(), (uv[:, 1] / z.clamp(min=1e-6)).long()
        inside = (z > 0) & (x >= 0) & (x < c["w"]) & (y >= 0) & (y < c["h"])
        seen += inside.float()
        hits += (inside & test(c, y.clamp(0, c["h"] - 1), x.clamp(0, c["w"] - 1))).float()
    return grid[(seen >= 0.5 * len(gpu)) & (hits >= share * seen)].cpu().numpy()

def is_green(c, y, x):
    px = c["rgb"][y, x]
    return (px[:, 1] > 0.25) & (px[:, 1] > 1.3 * px[:, 0]) & (px[:, 1] > 1.3 * px[:, 2])

# start from COLMAP's points; with masks, only those seen on the hands or the phone in most of the pictures they are in
pts, cols = [], []
by_id = {c["id"]: c for c in cams}
for p in rec.points3D.values():
    if not a.no_mask:
        inside = []
        for el in p.track.elements:
            c = by_id.get(el.image_id)
            if c is None:
                continue
            xy = rec.images[el.image_id].points2D[el.point2D_idx].xy
            sx, sy = int(xy[0] * c["w"] / rec.cameras[rec.images[el.image_id].camera_id].width), int(xy[1] * c["h"] / rec.cameras[rec.images[el.image_id].camera_id].height)
            if 0 <= sx < c["w"] and 0 <= sy < c["h"]:
                inside.append(c["mask"][sy, sx, 0].item() > 0.5)
        if not inside or sum(inside) < 0.6 * len(inside):
            continue
    pts.append(p.xyz)
    cols.append(p.color / 255)
pts, cols = np.array(pts, dtype=np.float32), np.array(cols, dtype=np.float32)
if not a.no_mask and len(pts) >= 20:
    # COLMAP finds few points on even skin and none on the green: more where the hands and the phone are in nearly every photograph
    lo, hi = np.percentile(pts, 2, 0), np.percentile(pts, 98, 0)
    hull = carve(lo - 0.2 * (hi - lo), hi + 0.2 * (hi - lo), lambda c, y, x: c["mask"][y, x, 0] > 0.5, 0.9, n=128)
    hull = hull[np.random.default_rng(1).permutation(len(hull))[:60000]]
    say(f"{len(hull)} more starting points inside the hands and phone")
    pts = np.concatenate([pts, hull]).astype(np.float32)
    cols = np.concatenate([cols, np.full((len(hull), 3), 0.5, np.float32)])
if len(pts) < 100:
    sys.exit(f"only {len(pts)} points on the hands: check the masks in {masks}")
say(f"{len(pts)} starting points")

from scipy.spatial import cKDTree
d, _ = cKDTree(pts).query(pts, k=4)
spacing = np.clip(d[:, 1:].mean(1), 1e-4 * scene, None)
N = len(pts)
params = torch.nn.ParameterDict({
    "means": torch.nn.Parameter(torch.tensor(pts, device=dev)),
    "scales": torch.nn.Parameter(torch.tensor(np.log(spacing)[:, None].repeat(3, 1), dtype=torch.float32, device=dev)),
    "quats": torch.nn.Parameter(F.normalize(torch.rand(N, 4, device=dev) - 0.5, dim=-1)),
    "opacities": torch.nn.Parameter(torch.logit(torch.full((N,), 0.1, device=dev))),
    "sh0": torch.nn.Parameter(torch.tensor((cols - 0.5) / C0, device=dev)[:, None, :]),
})
lrs = {"means": 1.6e-4 * scene, "scales": 5e-3, "quats": 1e-3, "opacities": 5e-2, "sh0": 2.5e-3}
opts = {k: torch.optim.Adam([{"params": params[k], "lr": lr, "name": k}], eps=1e-15) for k, lr in lrs.items()}
# (the hands are a small part of each picture, so a splat there is split sooner than in a scan of a room)
strategy = DefaultStrategy(refine_stop_iter=int(a.steps * 0.6), reset_every=3000, grow_grad2d=0.0002 if a.no_mask else 0.00006, verbose=False)
strategy.check_sanity(params, opts)
state = strategy.initialize_state(scene_scale=scene)

def ssim(x, y):
    g = torch.exp(-((torch.arange(11, device=dev) - 5) ** 2) / (2 * 1.5 ** 2))
    win = (g[:, None] * g[None, :] / g.sum() ** 2).expand(3, 1, 11, 11)
    f = lambda z: F.conv2d(z, win, padding=5, groups=3)
    mx, my = f(x), f(y)
    sxx, syy, sxy = f(x * x) - mx ** 2, f(y * y) - my ** 2, f(x * y) - mx * my
    return (((2 * mx * my + 1e-4) * (2 * sxy + 9e-4)) / ((mx ** 2 + my ** 2 + 1e-4) * (sxx + syy + 9e-4))).mean()

trained = work / "trained.npz"
if "train" in redo or not trained.exists():
    rng = np.random.default_rng(0)
    for step in range(a.steps):
        c = gpu[rng.integers(len(gpu))]
        frac = step / a.steps
        for g in opts["means"].param_groups:
            g["lr"] = lrs["means"] * 0.01 ** frac
        colours, alphas, info = gsplat.rasterization(
            params["means"], params["quats"], torch.exp(params["scales"]), torch.sigmoid(params["opacities"]), params["sh0"],
            c["view"][None], c["K"][None], c["w"], c["h"], sh_degree=0, packed=False)
        # a new background each time, so what is not hands or phone can only be learnt as see-through
        bg = torch.rand(3, device=dev)
        pred = colours[0] + (1 - alphas[0]) * bg
        target = c["rgb"] * c["mask"] + (1 - c["mask"]) * bg
        loss = 0.8 * (pred - target).abs().mean() + 0.2 * (1 - ssim(pred.permute(2, 0, 1)[None], target.permute(2, 0, 1)[None]))
        if not a.no_mask:
            loss = loss + 0.1 * (alphas[0] - c["mask"]).abs().mean()
        strategy.step_pre_backward(params, opts, state, step, info)
        loss.backward()
        for o in opts.values():
            o.step()
            o.zero_grad(set_to_none=True)
        strategy.step_post_backward(params, opts, state, step, info, packed=False)
        if step % 1000 == 0 or step == a.steps - 1:
            say(f"step {step} loss {loss.item():.4f} splats {len(params['means'])}")

    with torch.no_grad():
        means = params["means"].cpu().numpy()
        logscale = params["scales"].cpu().numpy()
        quats = F.normalize(params["quats"], dim=-1).cpu().numpy()
        opacity = torch.sigmoid(params["opacities"]).cpu().numpy()
        sh0 = params["sh0"][:, 0, :].cpu().numpy()
    np.savez(trained, means=means, logscale=logscale, quats=quats, opacity=opacity, sh0=sh0)
else:
    saved = np.load(trained)
    means, logscale, quats, opacity, sh0 = (saved[k] for k in ("means", "logscale", "quats", "opacity", "sh0"))
keep = opacity > 0.03
rgb = np.clip(0.5 + C0 * sh0, 0, 1)
say(f"trained: {keep.sum()} of {len(keep)} splats not see-through")

# 5. The phone, from its green screen; the splat in metres with the phone's glass facing the camera; the rig. -----------------------
def rot_to_quat(R):
    """w, x, y, z of a rotation matrix."""
    w = math.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2
    x = math.copysign(math.sqrt(max(0, 1 + R[0, 0] - R[1, 1] - R[2, 2])) / 2, R[2, 1] - R[1, 2])
    y = math.copysign(math.sqrt(max(0, 1 - R[0, 0] + R[1, 1] - R[2, 2])) / 2, R[0, 2] - R[2, 0])
    z = math.copysign(math.sqrt(max(0, 1 - R[0, 0] - R[1, 1] + R[2, 2])) / 2, R[1, 0] - R[0, 1])
    return np.array([w, x, y, z])

def quat_mul(q, r):
    w1, x1, y1, z1 = q
    w2, x2, y2, z2 = r.T
    return np.stack([w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2, w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2], 1)

rig = None
if not a.no_rig:
    r, g, b = rgb[:, 0], rgb[:, 1], rgb[:, 2]
    green = keep & (g > 0.25) & (g > 1.3 * r) & (g > 1.3 * b)
    # The glass from the photographs rather than from the splats (a flat green is learnt as few, uneven splats): the places round the
    # hands that are green in most of the photographs that see them (a thumb over it in some is no matter).
    lo, hi = np.percentile(pts, 2, 0), np.percentile(pts, 98, 0)
    G = carve(lo - 0.15 * (hi - lo), hi + 0.15 * (hi - lo), is_green, 0.75)
    # again, finer, round what was green
    if len(G) >= 20:
        lo, hi = G.min(0), G.max(0)
        lo, hi = lo - 0.25 * (hi - lo), hi + 0.25 * (hi - lo)
        G = carve(lo, hi, is_green, 0.75)
    cell = float(np.max(hi - lo)) / 160
    if len(G) < 200:
        sys.exit(f"only {len(G)} places green in most photographs: is the screen green in them? (see {undist / 'images'})")
    say(f"glass: {len(G)} green places")
    # the glass: the plane through the green, its long side across; its middle and size from the green's spread (robust to stray splats)
    # The photographs are all from in front, so what is green in them is a thick wedge, not a sheet: the glass faces the cameras on
    # the whole, its outline is the wedge seen from there, and it lies where the green splats are.
    mid = np.median(G, 0)
    normal = centres.mean(0) - mid
    normal /= np.linalg.norm(normal)
    if green.sum() >= 20:
        mid = mid + normal * np.median((means[green] - mid) @ normal)
    # (only the green in the glass's own plane: the wedge is wider than the glass in front of it and behind it)
    G = G[np.abs((G - mid) @ normal) < 2 * cell]
    flat = (G - mid) - np.outer((G - mid) @ normal, normal)
    _, _, axes = np.linalg.svd(flat, full_matrices=False)
    across = axes[0]
    updown = np.cross(across, normal)
    u, v = flat @ across, flat @ updown
    lo_u, hi_u, lo_v, hi_v = np.percentile(u, 1), np.percentile(u, 99), np.percentile(v, 1), np.percentile(v, 99)
    mid = mid + across * (lo_u + hi_u) / 2 + updown * (lo_v + hi_v) / 2
    # facing the cameras
    if np.mean((centres - mid) @ normal) < 0:
        normal = -normal
    # the camera hole (dark, inside the glass, at one end) is on the left
    dark = keep & (rgb.sum(1) < 0.25) & (np.abs((means - mid) @ normal) < 0.01 * (hi_u - lo_u))
    du = (means[dark] - mid) @ across
    inside = np.abs((means[dark] - mid) @ updown) < (hi_v - lo_v) / 2
    end = np.abs(du) > 0.35 * (hi_u - lo_u)
    if (inside & end).sum() and np.median(du[inside & end]) > 0:
        across = -across
    updown = np.cross(across, normal)  # down = right x front (held.ts: front = down x right)
    unit = (hi_u - lo_u) / 188.0  # the glass is 188 phone units across (hands.ts)
    metres = (a.phone_mm / 1000 / 195) / unit
    origin = mid - across * unit * 97.5 - updown * unit * 45
    to_phone = lambda p: np.stack([(p - origin) @ across / unit, (p - origin) @ updown / unit, (p - origin) @ normal / unit], -1)
    P = to_phone(means)
    say(f"glass {hi_u - lo_u:.3f} x {hi_v - lo_v:.3f} (expected ratio 2.27, got {(hi_u - lo_u) / (hi_v - lo_v):.2f}); 1 unit = {unit:.5f}")
    # cut away: the green, the see-through, and all that is not round the phone (as far as the hands' canvas reaches)
    keep &= ~green & (P[:, 0] > -90) & (P[:, 0] < 285) & (P[:, 1] > -50) & (P[:, 1] < 440) & (P[:, 2] > -90) & (P[:, 2] < 70)
    # The thumbs: what is in front of the glass and over the phone, not dark; each side's tip is the end furthest in.
    # Over the glass and in front of it only the thumbs belong: whatever else is there (green-fringed streaks) goes.
    skin = (r > 0.3) & (r > 1.05 * g) & (r > 1.1 * b)
    keep &= ~((P[:, 0] > 4) & (P[:, 0] < 191) & (P[:, 1] > 4) & (P[:, 1] < 86) & (P[:, 2] > -0.8) & ~skin)
    front = keep & skin & (P[:, 2] > 1.5) & (P[:, 2] < 30) & (P[:, 0] > -20) & (P[:, 0] < 215) & (P[:, 1] > -10) & (P[:, 1] < 100)
    thumbs, photographed = {}, {}
    for side in ("left", "right"):
        T = P[front & ((P[:, 0] < 97.5) if side == "left" else (P[:, 0] >= 97.5))]
        # the thumb is the largest clump there (not the stray skin-coloured splats along an edge)
        if len(T) >= 50:
            from scipy.sparse.csgraph import connected_components
            near = cKDTree(T).sparse_distance_matrix(cKDTree(T), 4.0)
            _, label = connected_components(near, directed=False)
            T = T[label == np.bincount(label).argmax()]
        if len(T) < 50:
            sys.exit(f"no {side} thumb found in front of the glass ({len(T)} splats): check {a.out}-rig.png and the photographs")
        inward = T[:, 0] if side == "left" else -T[:, 0]
        tip = T[inward >= np.percentile(inward, 99)].mean(0)
        # along the thumb, from its tip outwards, in the glass's plane
        c = T[:, :2].mean(0)
        _, _, ax = np.linalg.svd(T[:, :2] - c, full_matrices=False)
        out = ax[0] if (ax[0] @ (c - tip[:2])) > 0 else -ax[0]
        # (a thumb's last bone ~25 mm, the one before ~32 mm, the root ~50 mm, going down behind the phone's end)
        j3 = np.array([tip[0] - out[0] * 6, tip[1] - out[1] * 6, tip[2] + 2])
        j2 = j3 + np.array([out[0] * 30, out[1] * 30, 3])
        j1 = j2 + np.array([out[0] * 40, out[1] * 40, -4])
        j0 = j1 + np.array([out[0] * 30, out[1] * 30, -42])
        thumbs[side] = [j0, j1, j2, j3]
        photographed[side] = [round(float(tip[0]), 1), round(float(tip[1]), 1)]
    # Into metres, the phone's top left at 0, its right along -x and down along +y as a scan's file has them (the renderer turns every
    # scan half round z): then the hands canvas sees it as the drawing was.
    R = np.stack([-across, updown, normal])  # rows: file x, y, z
    s = (a.phone_mm / 1000 / 195) / unit
    to_file = lambda p: (R @ (p - origin).T).T * s
    U = a.phone_mm / 1000 / 195
    file_of_units = lambda q: [round(float(x), 6) for x in to_file(origin + across * unit * q[0] + updown * unit * q[1] + normal * unit * q[2])]
    rig = {
        "phone": {"origin": [0, 0, 0], "right": [-U, 0, 0], "down": [0, U, 0]},
        "distance": 0.5,
        "thumbs": {side: {"joints": [file_of_units(j) for j in js], "radius": [r * U for r in (17, 13, 11.5, 10)], "blend": 0.007} for side, js in thumbs.items()},
        "photographed": photographed,
        "made": "concepts/hand-splat/make_splat.py; the thumbs' joints are a guess: check the -rig.png",
    }
    means = to_file(means)
    logscale = logscale + math.log(s)
    quats = quat_mul(rot_to_quat(R), quats)

# 6. Out. -------------------------------------------------------------------------------------------------------------------------------
out = Path(a.out)
out.parent.mkdir(parents=True, exist_ok=True)
m = keep
props = ["x", "y", "z", "f_dc_0", "f_dc_1", "f_dc_2", "opacity", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"]
data = np.concatenate([means[m], sh0[m], np.log(np.clip(opacity[m], 1e-4, 1 - 1e-4) / (1 - np.clip(opacity[m], 1e-4, 1 - 1e-4)))[:, None], logscale[m], quats[m]], 1).astype("<f4")
with open(f"{out}.ply", "wb") as f:
    f.write(f"ply\nformat binary_little_endian 1.0\nelement vertex {len(data)}\n".encode() + "".join(f"property float {p}\n" for p in props).encode() + b"end_header\n")
    f.write(data.tobytes())
say(f"{len(data)} splats -> {out}.ply")
if rig:
    Path(f"{out}.json").write_text(json.dumps(rig, indent=2))
    # a picture to check the rig by: the splats from the front (phone units, 2 px each; nearer ones over farther), the joints over them
    from PIL import ImageDraw
    k, x0, y0 = 2, -90, -50
    pic = np.full((490 * k, 375 * k, 3), 24, np.uint8)
    Pk, ck = P[m], (rgb[m] * 255).astype(np.uint8)
    order = np.argsort(Pk[:, 2])
    px, py = ((Pk[order, 0] - x0) * k).astype(int), ((Pk[order, 1] - y0) * k).astype(int)
    ok = (px >= 0) & (px < pic.shape[1]) & (py >= 0) & (py < pic.shape[0])
    pic[py[ok], px[ok]] = ck[order][ok]
    im = Image.fromarray(pic)
    dr = ImageDraw.Draw(im)
    at = lambda q: ((q[0] - x0) * k, (q[1] - y0) * k)
    dr.rectangle([at((0, 0)), at((195, 90))], outline=(80, 255, 80))
    for side, js in thumbs.items():
        dr.line([at(j) for j in js], fill=(255, 40, 40), width=3)
        for j in js:
            x, y = at(j)
            dr.ellipse([x - 5, y - 5, x + 5, y + 5], outline=(255, 40, 40), width=2)
        dr.text((at(js[3])[0] - 20, at(js[3])[1] - 22), f"{side} tip", fill=(255, 80, 80))
    dr.text((10, 10), "from the front, phone units (hands.ts). Red: the thumbs' joints as guessed; move them in the .json if wrong", fill=(220, 220, 220))
    im.save(f"{out}-rig.png")
    say(f"rig -> {out}.json, {out}-rig.png")
