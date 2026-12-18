# v5: joins the two renders into one film. Part A (v4 MAGI-2 source: the four presses) plays 0-11.82 s and 18.25-20.2 s, part B
# (the real-time Seedance take: the five strokes) 12.0-18.0 s; in between, the one morphs into the other along the optical flow
# while the thumb moves (so the eye reads it as the thumb's own motion). B is matched to A's colour and sharpness; then a fine
# grain that changes every frame goes over the hands, so they and the page share one texture.
# Run in WSL: ~/handsplat-venv/bin/python compose.py out/v5a-frames out/v5b-frames out/v5-frames [frames...]
import sys, os, json, cv2, numpy as np

A, B, OUT = sys.argv[1:4]
only = [int(x) for x in sys.argv[4:]]
M = json.load(open("map-v5.json"))
FPS, N = M["fps"], int(round(M["length"] * M["fps"]))
WIN = [(591, 600, "AB"), (900, 912, "BA")]   # output frames: from, to, which way
GR = M.get("grain", 0)
os.makedirs(OUT, exist_ok=True)

def load(d, k):
    f = cv2.imread(f"{d}/{k:04d}.png", cv2.IMREAD_UNCHANGED).astype(np.float32)
    a = f[..., 3:4] / 255
    return np.dstack([f[..., :3] * a, a])  # premultiplied colour, alpha 0..1

# B's colour made A's: per channel mean and spread over the solid skin below the phone (a few frames each side of the joins)
def stats(d, ks):
    px = []
    for k in ks:
        f = load(d, k); a = f[..., 3]
        sel = (a > 0.97); sel[: int(f.shape[0] * 0.55)] = False
        px.append(f[..., :3][sel] / a[sel][:, None])
    px = np.concatenate(px)
    return px.mean(0), px.std(0)
ma, sa = stats(A, [588, 590, 914, 920])
mb, sb = stats(B, [600, 604, 896, 899])
print("A", ma.round(1), sa.round(1), "B", mb.round(1), sb.round(1))

def grade(f):
    a = f[..., 3:4]; c = f[..., :3] / np.maximum(a, 1e-3)
    c = (c - mb) / sb * sa + ma
    # (B is 720p, A 1080p: a little sharper, to meet)
    c = c + 0.45 * (c - cv2.GaussianBlur(c, (0, 0), 1.4))
    return np.dstack([np.clip(c, 0, 255) * a, a])

DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
H = W = None
def grey(f):
    g = cv2.cvtColor(np.clip(f[..., :3], 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    return cv2.resize(g, (g.shape[1] // 2, g.shape[0] // 2), interpolation=cv2.INTER_AREA)
def morph(P, Q, w):
    h, wd = P.shape[:2]
    gx, gy = np.meshgrid(np.arange(wd, dtype=np.float32), np.arange(h, dtype=np.float32))
    fpq = cv2.resize(DIS.calc(grey(P), grey(Q), None), (wd, h)) * 2
    fqp = cv2.resize(DIS.calc(grey(Q), grey(P), None), (wd, h)) * 2
    Pw = cv2.remap(P, gx - w * fqp[..., 0], gy - w * fqp[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    Qw = cv2.remap(Q, gx - (1 - w) * fpq[..., 0], gy - (1 - w) * fpq[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return Pw * (1 - w) + Qw * w

rng = np.random.default_rng(11)
for k in (only or range(N)):
    f = None
    for k0, k1, way in WIN:
        if k0 <= k <= k1:
            w = (k - k0 + 1) / (k1 - k0 + 2); w = w * w * (3 - 2 * w)
            a, b = load(A, k), grade(load(B, k))
            f = morph(a, b, w) if way == "AB" else morph(b, a, w)
    if f is None:
        f = grade(load(B, k)) if 600 < k < 900 else load(A, k)
    a = f[..., 3:4]; c = f[..., :3] / np.maximum(a, 1e-3)
    if GR:
        n = cv2.GaussianBlur(rng.normal(0, 1, c.shape[:2]).astype(np.float32), (0, 0), 0.6)
        c = c + (n * (GR / n.std()))[..., None] * (a > 0.02)
    cv2.imwrite(f"{OUT}/{k:04d}.png", np.dstack([np.clip(c, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8))
print("done", len(only) or N)
