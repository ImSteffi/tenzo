# Contact sheet of a hands video: 12 frames in a 4x3 grid, each with its time.
# Run in WSL: ~/handsplat-venv/bin/python sheet.py in.mp4 out.png
import sys, cv2, numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src)
n, fps = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)), cap.get(cv2.CAP_PROP_FPS)
tiles = []
for k in range(12):
    i = round(k * (n - 1) / 11)
    cap.set(cv2.CAP_PROP_POS_FRAMES, i)
    ok, f = cap.read()
    if not ok:
        f = np.zeros((360, 640, 3), np.uint8)
    f = cv2.resize(f, (640, round(640 * f.shape[0] / f.shape[1])))
    cv2.rectangle(f, (0, 0), (120, 40), (0, 0, 0), -1)
    cv2.putText(f, f"{i / fps:4.1f}s", (8, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    tiles.append(f)
rows = [np.hstack(tiles[r * 4:(r + 1) * 4]) for r in range(3)]
cv2.imwrite(out, np.vstack(rows))
print(n, fps, tiles[0].shape)
