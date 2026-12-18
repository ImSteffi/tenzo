"""Made-up photographs to try make.sh with before the real ones exist: the made-up hands (test-hands.mjs --green) set into the
Copenhagen flat's scan (public/home2/scene.ply) and photographed as PILDISTAMINE.md says: arcs of 12, 12 and 8 round them at the hands'
height, from 30 degrees above and from 20 below, and 4 from the front, about 50 cm away, with a phone's lens.

  python test-photos.py <hands.ply> <room.ply> <out folder>
"""
import math, sys
from pathlib import Path

import numpy as np
import torch
import gsplat
from PIL import Image
from plyfile import PlyData

hands_ply, room_ply, out = sys.argv[1:4]
out = Path(out)
out.mkdir(parents=True, exist_ok=True)
dev = "cuda"

def load(path):
    v = PlyData.read(path)["vertex"]
    g = lambda *n: np.stack([np.asarray(v[x], np.float32) for x in n], 1)
    return dict(means=g("x", "y", "z"), sh0=g("f_dc_0", "f_dc_1", "f_dc_2"), opacity=np.asarray(v["opacity"], np.float32),
                scales=g("scale_0", "scale_1", "scale_2"), quats=g("rot_0", "rot_1", "rot_2", "rot_3"))

hands, room = load(hands_ply), load(room_ply)
U = 0.00075
# the phone's middle, in the hands file (its top left at 0, right along -x, down along +y, its glass facing +z)
middle = np.array([-97.5 * U, 45 * U, 0])
# Into the room: 60 cm in front of where its first photograph was taken (app/landing/page/live/walk.ts), a little lower, facing back
# towards it. (walk.ts has the scan as the renderer turns it: x and y the other way round from its file.)
yaw, eye = math.radians(-55.07), np.array([-1.841, 1.232 - 0.12, -1.808])
ahead = -np.array([math.sin(yaw), 0, math.cos(yaw)])
target = (eye + 0.6 * ahead) * np.array([-1, -1, 1])
towards = -ahead * np.array([-1, -1, 1])
turn = math.atan2(towards[0], towards[2])
Ry = np.array([[math.cos(turn), 0, math.sin(turn)], [0, 1, 0], [-math.sin(turn), 0, math.cos(turn)]])
hands["means"] = (hands["means"] - middle) @ Ry.T + target
qw, qy = math.cos(turn / 2), math.sin(turn / 2)
w, x, y, z = hands["quats"].T
hands["quats"] = np.stack([qw * w - qy * y, qw * x + qy * z, qw * y + qy * w, qw * z - qy * x], 1)
both = {k: torch.tensor(np.concatenate([room[k], hands[k]]).astype(np.float32), device=dev) for k in room}

W, H = 1600, 1200
f = (W / 2) / math.tan(math.radians(69 / 2))
K = torch.tensor([[f, 0, W / 2], [0, f, H / 2], [0, 0, 1]], dtype=torch.float32, device=dev)
views = [(yaw, 0, 0.5) for yaw in np.linspace(-70, 70, 12)] + [(yaw, 30, 0.5) for yaw in np.linspace(-70, 70, 12)]
views += [(yaw, -20, 0.5) for yaw in np.linspace(-60, 60, 8)] + [(0, 0, 0.62), (0, 5, 0.6), (-8, 0, 0.36), (8, 0, 0.36)]
for i, (yaw, up, dist) in enumerate(views):
    y, e = math.radians(yaw), math.radians(up)
    look = Ry @ np.array([math.sin(y) * math.cos(e), -math.sin(e), math.cos(y) * math.cos(e)])
    eye = target + dist * look
    fwd = (target - eye) / np.linalg.norm(target - eye)
    right = np.cross([0, 1, 0], fwd)
    right /= np.linalg.norm(right)
    down = np.cross(fwd, right)
    R = np.stack([right, down, fwd])  # world to camera, rows
    view = np.eye(4, dtype=np.float32)
    view[:3, :3] = R
    view[:3, 3] = -R @ eye
    with torch.no_grad():
        img, _, _ = gsplat.rasterization(both["means"], torch.nn.functional.normalize(both["quats"], dim=-1), torch.exp(both["scales"]),
                                        torch.sigmoid(both["opacity"]), both["sh0"][:, None, :], torch.tensor(view, device=dev)[None], K[None],
                                        W, H, sh_degree=0, packed=False, near_plane=0.05)
    Image.fromarray((img[0].clamp(0, 1).cpu().numpy() * 255).astype(np.uint8)).save(out / f"IMG_{i:04d}.jpg", quality=92)
print(f"{len(views)} photographs -> {out}")
