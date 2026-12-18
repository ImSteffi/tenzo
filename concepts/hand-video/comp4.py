# Puts rendered v4 frames on the page's night colour (#1b1150, the hero's lime glow) with a stand-in picture on the screen,
# and beside each its alpha. Run in WSL: ~/handsplat-venv/bin/python comp4.py out/v4-frames out/v4-comp.png 12 40 ...
import sys, cv2, numpy as np
d, out = sys.argv[1], sys.argv[2]; ks = [int(k) for k in sys.argv[3:]]
S, X0, Y0 = 4, -128, -48
rows = []
for k in ks:
    f = cv2.imread(f"{d}/{k:04d}.png", cv2.IMREAD_UNCHANGED).astype(np.float32)
    h, w = f.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    glow = np.exp(-(((xx - w * 0.55) / (w * 0.5)) ** 2 + ((yy - h * 0.35) / (h * 0.6)) ** 2))[..., None]
    bg = np.zeros((h, w, 3), np.float32); bg[:] = (80, 17, 27); bg += glow * 0.09 * (np.array([61, 255, 194]) - bg)
    x0, y0, x1, y1 = int((3.5 - X0) * S), int((3.5 - Y0) * S), int((191.5 - X0) * S), int((86.5 - Y0) * S)
    bg[y0:y1, x0:x1] = np.linspace(60, 200, x1 - x0)[None, :, None] * np.array([0.6, 0.8, 1.0])
    a = f[..., 3:4] / 255
    c = bg * (1 - a) + f[..., :3] * a
    al = np.repeat(f[..., 3:4], 3, -1)
    t = np.hstack([c, al])
    t = cv2.resize(t, (t.shape[1] // 2, t.shape[0] // 2)).astype(np.uint8)
    cv2.putText(t, f"{k/25:.2f}s", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    rows.append(t)
cv2.imwrite(out, np.vstack(rows))
