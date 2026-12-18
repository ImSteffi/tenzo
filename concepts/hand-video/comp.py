# Puts a few rendered frames on the page's night colour, with a stand-in picture on the screen, side by side.
import sys, cv2, numpy as np
d, out = sys.argv[1], sys.argv[2]; ks = [int(k) for k in sys.argv[3:]]
tiles = []
for k in ks:
    f = cv2.imread(f"{d}/{k:04d}.png", cv2.IMREAD_UNCHANGED).astype(np.float32)
    h, w = f.shape[:2]
    bg = np.zeros((h, w, 3), np.float32); bg[:] = (13, 1, 1)
    S = 4; X0, Y0 = -84, -50
    x0, y0, x1, y1 = int((3.5 - X0) * S), int((3.5 - Y0) * S), int((191.5 - X0) * S), int((86.5 - Y0) * S)
    grad = np.linspace(60, 200, x1 - x0)[None, :, None] * np.array([0.6, 0.8, 1.0])
    bg[y0:y1, x0:x1] = grad
    a = f[..., 3:4] / 255
    c = bg * (1 - a) + f[..., :3] * a
    c = cv2.resize(c, (w // 2, h // 2)).astype(np.uint8)
    cv2.putText(c, f"{k/25:.2f}s", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    tiles.append(c)
rows = [np.hstack(tiles[i:i + 2]) for i in range(0, len(tiles), 2)]
cv2.imwrite(out, np.vstack(rows))
