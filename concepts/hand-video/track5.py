# The screen's corners in a hands video whose phone moves a little (v5, Seedance): from the edges the thumbs never cover. The top
# edge (its middle 70%), the left and right edges (their upper part, below the rounded corners and above the notch) give the top
# corners; the bottom ones follow from the screen's own shape (188 x 83 units). Then smoothed over time.
# Run in WSL: ~/handsplat-venv/bin/python track5.py raw/x.mp4 out/x-track.json  (rewrites its "quads", keeps the rest)
import sys, json, cv2, numpy as np

src, tr = sys.argv[1], sys.argv[2]
T = json.load(open(tr))
cap = cv2.VideoCapture(src)
ASPECT = 83 / 188
quads, ok_ = [], []
prev = None
while True:
    ok, f = cap.read()
    if not ok:
        break
    b, g, r = [c.astype(np.int16) for c in cv2.split(f)]
    m = ((g - np.maximum(r, b)) > 60).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = (lab == k)
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cw, ch = x1 - x0, y1 - y0
    # the top edge: topmost green in each column of its middle
    top = []
    for x in range(int(x0 + cw * 0.15), int(x1 - cw * 0.15), 2):
        c = np.nonzero(m[:, x])[0]
        if len(c): top.append((x, c[0]))
    top = np.float32(top)
    vx, vy, px, py = cv2.fitLine(top, cv2.DIST_HUBER, 0, 0.01, 0.01).ravel()
    ang = np.arctan2(vy, vx)
    # the sides: outermost green in each row of the upper part (12%..32% down)
    L, R = [], []
    for y in range(int(y0 + ch * 0.12), int(y0 + ch * 0.32)):
        rr = np.nonzero(m[y])[0]
        if len(rr): L.append((rr[0], y)); R.append((rr[-1], y))
    def side(P):
        P = np.float32(P)
        a, bb, cx, cy = cv2.fitLine(P, cv2.DIST_HUBER, 0, 0.01, 0.01).ravel()
        return np.float32([cx, cy]), np.float32([a, bb])
    def meet(p1, d1, p2, d2):
        A = np.float32([[d1[0], -d2[0]], [d1[1], -d2[1]]]); s = np.linalg.solve(A, p2 - p1)
        return p1 + d1 * s[0]
    tp, td = np.float32([px, py]), np.float32([vx, vy])
    lp, ld = side(L); rp, rd = side(R)
    TL, TR = meet(tp, td, lp, ld), meet(tp, td, rp, rd)
    # (the outermost green is half a pixel in from the glass's edge; the line fits are on pixel centres)
    w = np.linalg.norm(TR - TL); u = (TR - TL) / w; nrm = np.float32([-u[1], u[0]])
    BL, BR = TL + nrm * w * ASPECT, TR + nrm * w * ASPECT
    quads.append(np.float32([TL, TR, BR, BL]))
Q = np.array(quads)
# smooth: a gaussian over about +-3 frames
Qs = cv2.GaussianBlur(Q.reshape(len(Q), -1).astype(np.float32), (1, 0), sigmaX=0.01, sigmaY=1.6).reshape(Q.shape)
jit = np.abs(Q - Qs).max()
T["quads"] = Qs.tolist()
json.dump(T, open(tr, "w"))
print(len(Q), "max jitter px", round(float(jit), 2), "width", Q[:, 1, 0].min() - Q[:, 0, 0].max(), Q[:, 1, 0].max() - Q[:, 0, 0].min())
