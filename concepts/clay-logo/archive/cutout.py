"""Cut the whole logo out of its picture. Keeps every large piece, because the mark is two separate parts."""
import sys
import cv2
import numpy as np
import rembg
from PIL import Image

src, dst = sys.argv[1:3]
session = rembg.new_session("birefnet-general", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
arr = np.array(rembg.remove(Image.open(src).convert("RGB"), session=session))
n, lab, stats, _ = cv2.connectedComponentsWithStats((arr[:, :, 3] > 127).astype(np.uint8))
if n < 2:
    sys.exit("no object found in the picture")
areas = stats[1:, cv2.CC_STAT_AREA]
keep = np.isin(lab, 1 + np.where(areas >= 0.04 * areas.max())[0]).astype(np.uint8)
arr[:, :, 3] = arr[:, :, 3] * cv2.dilate(keep, np.ones((5, 5), np.uint8))
Image.fromarray(arr).save(dst)
