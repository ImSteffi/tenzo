# Finds the green screen in every frame of a hands video (its four corners), and where the thumbs are on it.
# Run in WSL: ~/handsplat-venv/bin/python track.py raw/x.mp4 out/x [quad.json]
#   quad.json (optional): the screen corners to use in every frame, for a phone that does not move (fitted once, e.g. v4).
# Writes out/x-track.json: fps, size, per frame: screen corners (tl tr br bl, pixels, smoothed),
# the right thumb's tip and the left thumb's tip in phone units (the screen is 3.5..191.5 by 3.5..86.5), and a plot.
import sys, json, cv2, numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS)
frames = []
while True:
    ok, f = cap.read()
    if not ok:
        break
    frames.append(f)
h, w = frames[0].shape[:2]

def green(f):
    b, g, r = [c.astype(np.int16) for c in cv2.split(f)]
    return ((g - np.maximum(r, b)) > 60).astype(np.uint8)

def edge_lines(m):
    """The screen's four edges from the green mask: for each row/column the outermost green pixel, then a robust line fit."""
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cw, ch = x1 - x0, y1 - y0
    pts = {"top": [], "bottom": [], "left": [], "right": []}
    for x in range(int(x0 + cw * 0.12), int(x1 - cw * 0.12), 3):
        col = np.nonzero(m[:, x])[0]
        if len(col):
            pts["top"].append((x, col[0]))
            if x0 + cw * 0.3 < x < x0 + cw * 0.62: pts["bottom"].append((x, col[-1]))
    for y in range(int(y0 + ch * 0.1), int(y0 + ch * 0.42), 2):
        row = np.nonzero(m[y])[0]
        if len(row):
            pts["left"].append((row[0], y)); pts["right"].append((row[-1], y))
    lines = {}
    for k, p in pts.items():
        if len(p) < 8:
            lines[k] = None; continue
        p = np.array(p, np.float32)
        horiz = k in ("top", "bottom")
        a, b = (p[:, 0], p[:, 1]) if horiz else (p[:, 1], p[:, 0])
        # a thumb over an edge pulls it inwards: keep the outer half of the points, then fit
        for _ in range(3):
            c = np.polyfit(a, b, 1)
            res = b - np.polyval(c, a)
            outward = res if k in ("bottom", "right") else -res
            keep = outward >= np.percentile(outward, 35)
            a, b = a[keep], b[keep]
        lines[k] = (horiz, np.polyfit(a, b, 1))
    return lines

def meet(l1, l2):
    (h1, c1), (h2, c2) = l1, l2
    # horizontal: y = c[0] x + c[1]; vertical: x = c[0] y + c[1]
    m1, q1 = c1; m2, q2 = c2
    # solve y = m1 x + q1, x = m2 y + q2
    y = (m1 * q2 + q1) / (1 - m1 * m2)
    return [m2 * y + q2, y]

raw = []
last = None
for f in frames:
    m = green(f)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    L = edge_lines(m)
    for k in L:
        if L[k] is None: L[k] = last[k]
    last = L
    raw.append([meet(L["top"], L["left"]), meet(L["top"], L["right"]), meet(L["bottom"], L["right"]), meet(L["bottom"], L["left"])])
raw = np.array(raw)  # n x 4 x 2
# smooth: median over 7 frames, then a moving average over 5
from scipy.ndimage import median_filter, uniform_filter1d
sm = uniform_filter1d(median_filter(raw, size=(9, 1, 1), mode="nearest"), 9, axis=0, mode="nearest")
if len(sys.argv) > 3:
    sm = np.repeat(np.array(json.load(open(sys.argv[3])), np.float64)[None], len(frames), axis=0)

U = np.float32([[3.5, 3.5], [191.5, 3.5], [191.5, 86.5], [3.5, 86.5]])
tips = []
for f, q in zip(frames, sm):
    H = cv2.getPerspectiveTransform(np.float32(q), U * 4)
    s = cv2.warpPerspective(f, H, (int(195 * 4), int(90 * 4)))
    g = green(s)
    inside = np.zeros_like(g); inside[16:344, 16:764] = 1
    skin = (1 - g) * inside
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    out_tip = {}
    for side, xs in (("left", slice(16, 390)), ("right", slice(390, 764))):
        part = np.zeros_like(skin); part[:, xs] = skin[:, xs]
        ys_, xs_ = np.nonzero(part)
        if len(xs_) < 30:
            out_tip[side] = None; continue
        # the tip: the skin point farthest into the screen (min x for the right thumb, max x for the left), averaged over a few
        key = xs_ if side == "right" else -xs_
        idx = np.argsort(key)[:40]
        out_tip[side] = [float(xs_[idx].mean() / 4), float(ys_[idx].mean() / 4), int(len(xs_))]
    tips.append(out_tip)

json.dump({"fps": fps, "size": [w, h], "n": len(frames), "quads": sm.round(2).tolist(), "raw": raw.round(2).tolist(), "tips": tips},
          open(out + "-track.json", "w"))

# plot: right tip x and y, area, and the jitter of the raw quad
P = np.full((420, len(frames) * 3, 3), 255, np.uint8)
def plot(vals, lo, hi, col, y0):
    pts = [(i * 3, int(y0 + 130 - (v - lo) / (hi - lo) * 130)) for i, v in enumerate(vals) if v is not None]
    for a, b in zip(pts, pts[1:]):
        cv2.line(P, a, b, col, 1)
rx = [t["right"][0] if t["right"] else None for t in tips]
ry = [t["right"][1] if t["right"] else None for t in tips]
ra = [t["right"][2] if t["right"] else None for t in tips]
plot(rx, 90, 195, (200, 0, 0), 0)
plot(ry, 0, 90, (0, 150, 0), 140)
plot([a / 1000 if a else None for a in ra], 0, 60, (0, 0, 200), 280)
for s in range(int(len(frames) / fps) + 1):
    cv2.line(P, (int(s * fps * 3), 0), (int(s * fps * 3), 419), (200, 200, 200), 1)
    cv2.putText(P, str(s), (int(s * fps * 3) + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 0), 1)
cv2.imwrite(out + "-plot.png", P)
print(len(frames), fps, w, h, "quad jitter px:", float(np.abs(raw - sm).max()))
