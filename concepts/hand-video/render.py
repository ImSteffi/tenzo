# Makes the hero's hands film from an AI hands video: re-timed to the hero's clock, the phone held still (every frame warped so
# its screen lands on the same rectangle), the dark studio backdrop and the green screen made see-through.
# Run in WSL: ~/handsplat-venv/bin/python render.py raw/x.mp4 out/x-track.json map.json out/x
#   map.json: {"length": 20.2, "fps": 25, "segments": [[out_from, out_to, src_from, src_to], ...]}; a jump in src is crossfaded.
#   (5th number: odd count of eased half swings, 0 = straight; 6th: the crossfade into the next segment, s)
#   (and after it a few output frame numbers to make only those, to try the cut)
# Writes out/x-frames/*.png (RGBA) and out/x-tips.json (the thumb tips per output frame, phone units).
# The picture covers phone units X0..X1 by Y0..Y1 (the screen is 3.5..191.5 by 3.5..86.5, the body 0..195 by 0..90), S pixels a unit.
#
# The cut (v4 on): no blue key. The backdrop is a smooth dark plate (the median frame with the hands and phone painted out and
# blurred); a pixel's alpha is how far its colour is from the plate there, soft (no threshold edge), and its colour is the plate taken
# out again, so a half see-through edge carries no backdrop colour onto the page. The phone's body is always solid. Green is keyed
# only inside the screen (and its spill only near it). Small dark holes inside the hands are filled. The arms fade out downwards.
import sys, os, json, cv2, numpy as np

src, track, tmap, out = sys.argv[1:5]
T = json.load(open(track)); M = json.load(open(tmap))
X0, X1, Y0, Y1 = M.get("box", [-84, 279, -50, 150]); S = M.get("scale", 4)
W, H = int((X1 - X0) * S), int((Y1 - Y0) * S)
cap = cv2.VideoCapture(src)
frames = []
while True:
    ok, f = cap.read()
    if not ok:
        break
    frames.append(f)
fps = T["fps"]
U = np.float32([[3.5, 3.5], [191.5, 3.5], [191.5, 86.5], [3.5, 86.5]])
U = (U - [X0, Y0]) * S
SEG = M["segments"]; XF = M.get("xfade", 0.2)

# phone units of every output pixel
gx, gy = np.meshgrid(X0 + (np.arange(W) + 0.5) / S, Y0 + (np.arange(H) + 0.5) / S)
def rrect(x0, y0, x1, y1, r, soft):
    """A rounded rectangle in phone units: 1 inside, 0 outside, a soft edge `soft` units wide."""
    dx = np.maximum(np.maximum(x0 + r - gx, gx - (x1 - r)), 0); dy = np.maximum(np.maximum(y0 + r - gy, gy - (y1 - r)), 0)
    d = np.hypot(dx, dy) - r  # < 0 inside
    return np.clip(0.5 - d / soft, 0, 1).astype(np.float32)
BODY = rrect(*M.get("body", [0.4, -0.6, 194.2, 89.8, 12.5]), 0.6)
SCREEN = rrect(2.8, 2.8, 192.2, 87.2, 9.5, 0.5)           # where green is keyed (a little over the glass's own edge)
NEAR = rrect(-3, -3, 198, 93, 14, 6)                     # where green spill is taken out
fb = M.get("bottom", [150, 191])                         # the arms fade out from here to here (phone units down)
FADE = np.clip((fb[1] - gy) / (fb[1] - fb[0]), 0, 1); FADE = (FADE * FADE * (3 - 2 * FADE)).astype(np.float32)
LO, HI = M.get("key", [9, 46])                           # colour distance to the plate: see-through below LO, solid above HI

def homography(i):
    return cv2.getPerspectiveTransform(np.float32(T["quads"][i]), np.float32(U))

# the plate: the median frame, hands and phone painted out (at a quarter size), then blurred smooth
med = np.median(np.array(frames[::10]), axis=0).astype(np.uint8)
medw = cv2.warpPerspective(med, homography(0), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.int16)
b_, g_, r_ = medw[..., 0], medw[..., 1], medw[..., 2]
fg = ((np.maximum(r_, g_) > 12) | (BODY > 0) | (NEAR > 0.5)).astype(np.uint8)
fg = cv2.dilate(fg, np.ones((31, 31), np.uint8))
q = 4
small = cv2.resize(medw.astype(np.uint8), (W // q, H // q), interpolation=cv2.INTER_AREA)
smask = cv2.resize(fg, (W // q, H // q), interpolation=cv2.INTER_NEAREST)
plate = cv2.inpaint(small, smask, 9, cv2.INPAINT_TELEA)
plate = cv2.GaussianBlur(plate, (0, 0), 12)
plate = cv2.resize(plate, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
os.makedirs(out + "-frames", exist_ok=True)
cv2.imwrite(out + "-plate.png", plate.astype(np.uint8))

def src_at(t):
    """The source time at output time t, and (if near a jump into the next segment) the time it fades to and how far."""
    t = t % M["length"]
    for j, seg in enumerate(SEG):
        a, b, s0, s1 = seg[:4]
        if a <= t < b or j == len(SEG) - 1:
            u = min(1, max(0, (t - a) / (b - a)))
            if len(seg) > 4 and seg[4]:  # a rest: s0..s1 forth and back, k (odd) half swings eased at each turn, ending on s1
                k = seg[4]
                st = s0 + (s1 - s0) * (1 - np.cos(np.pi * k * u)) / 2
            else:
                st = s0 + (s1 - s0) * u
            nxt = SEG[(j + 1) % len(SEG)]
            xf = seg[5] if len(seg) > 5 else XF  # (6th number: this jump's own crossfade, s)
            if abs(nxt[2] - s1) > 0.05 and t > b - xf:
                w = (t - (b - xf)) / xf; w = w * w * (3 - 2 * w)
                return st, nxt[2], w
            return st, None, 0
    raise ValueError(t)

def smooth(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

# the screen's own green (for taking it back out of a half see-through thumb edge)
f0 = cv2.warpPerspective(frames[0], homography(0), (W, H), flags=cv2.INTER_LINEAR).astype(np.int16)
gm = ((f0[..., 1] - np.maximum(f0[..., 0], f0[..., 2])) > 80) & (SCREEN > 0.99)
GREEN = np.median(f0[gm], axis=0).astype(np.float32)
CL = M.get("close", [21, 10, 3])
KE = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (CL[0], CL[0])); KR = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (CL[1], CL[1]))

def u2p(x, y):
    return int(round((x - X0) * S)), int(round((y - Y0) * S))
def unbutton(img):
    """The AI drew the side buttons twice, on the top and the bottom edge (over the left fingers): painted out. map "unbutton":
    [[x0, y0, x1, y1, how], ...] in phone units; how 0 = each row drawn straight from its two ends (the top: a straight edge),
    1 = filled from above and below (the bottom: over the fingers' shadowed edge)."""
    for x0, y0, x1, y1, how in M.get("unbutton", []):
        (px0, py0), (px1, py1) = u2p(x0, y0), u2p(x1, y1)
        if how == 0:
            u = np.linspace(0, 1, px1 - px0)[None, :, None]
            img[py0:py1, px0:px1] = img[py0:py1, px0 - 1:px0] * (1 - u) + img[py0:py1, px1:px1 + 1] * u
        else:
            m = np.zeros(img.shape[:2], np.uint8); m[py0:py1, px0:px1] = 1
            y_a, y_b = max(py0 - 24, 0), py1 + 24
            sub = np.clip(img[y_a:y_b], 0, 255).astype(np.uint8)
            img[y_a:y_b] = cv2.inpaint(sub, m[y_a:y_b], 5, cv2.INPAINT_TELEA).astype(np.float32)
    return img

def cut(img):
    """One source frame (already warped) made see-through: premultiplied colour and alpha (before the downward fade)."""
    img = unbutton(img)
    b, g, r = img[..., 0], img[..., 1], img[..., 2]
    # the backdrop: how far from the plate, soft; small enclosed holes filled; inside the hands solid (the matte closed, pulled in)
    d = np.sqrt(((img - plate) ** 2).sum(-1))
    a_bg = smooth((d - LO) / (HI - LO))
    holes = (a_bg <= 0.5).astype(np.uint8)
    n, lab, stt, _ = cv2.connectedComponentsWithStats(holes, connectivity=4)
    small_ = np.zeros(n, bool); small_[1:] = stt[1:, cv2.CC_STAT_AREA] < M.get("hole", 900)
    small_[np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))] = False
    a_bg = np.maximum(a_bg, cv2.GaussianBlur(small_[lab].astype(np.float32), (0, 0), 1.5))
    solid = cv2.erode(cv2.morphologyEx((a_bg > 0.3).astype(np.uint8), cv2.MORPH_CLOSE, KE), KR)
    a_bg = np.maximum(a_bg, cv2.GaussianBlur(solid.astype(np.float32), (0, 0), CL[2]))
    if M.get("clean"):  # (only the big pieces stay: the hands and the phone; the backdrop's faint specks go)
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats((np.maximum(a_bg, BODY) > 0.5).astype(np.uint8), connectivity=8)
        keep = np.zeros(n2, bool); keep[1:] = st2[1:, cv2.CC_STAT_AREA] > M["clean"]
        near = cv2.GaussianBlur(cv2.dilate(keep[lab2].astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 2)
        a_bg = a_bg * np.clip(near * 1.5, 0, 1)
    ab = np.maximum(a_bg, 1e-3)[..., None]
    col = np.where(ab > 0.04, plate + (img - plate) / ab, img)
    # green, only inside the screen: alpha from how green; the colour with the screen's green taken out of the edge
    gk = g - np.maximum(r, b)
    # (a pixel worth pulled in: the thumb's outermost edge in the source is half green, half its own shadow)
    a0 = smooth(1 - (gk - 10) / (60 - 10))
    a_g = cv2.GaussianBlur(cv2.erode(a0.astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), 0.8)
    ag = np.maximum(a0, 1e-3)[..., None]  # (the green comes out by the alpha it was mixed with, not the pulled-in one)
    cs = np.where(ag > 0.05, GREEN + (img - GREEN) / ag, img)
    cs[..., 1] = np.minimum(cs[..., 1], (cs[..., 0] + cs[..., 2]) / 2 * 1.12)
    cs[..., 1] = np.maximum(cs[..., 1], np.minimum(cs[..., 0], cs[..., 2]))  # (nor redder and bluer than skin: no pink rim)  # (no green left in it: skin is never greener than this)
    body = BODY[..., None]; scr = SCREEN[..., None]
    col = col * (1 - body) + img * body
    col[..., 1] = np.where(NEAR > 0, np.minimum(col[..., 1], np.maximum(np.maximum(col[..., 0], col[..., 2]) * 1.05, col[..., 1] * (1 - NEAR))), col[..., 1])
    col = col * (1 - scr) + cs * scr
    alpha = np.maximum(a_bg, BODY) * (1 - SCREEN) + a_g * SCREEN
    return np.dstack([np.clip(col, 0, 255) * alpha[..., None], alpha]).astype(np.float32)

cache = {}
def src(i):
    """Source frame i: warped, cut, and its grey (for the flow)."""
    if i not in cache:
        if len(cache) > 6: cache.pop(next(iter(cache)))
        img = cv2.warpPerspective(frames[i], homography(i), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        valid = cv2.warpPerspective(np.full(frames[i].shape[:2], 255, np.uint8), homography(i), (W, H), flags=cv2.INTER_LINEAR)
        grey = cv2.resize(cv2.cvtColor(img.astype(np.uint8), cv2.COLOR_BGR2GRAY), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
        cache[i] = (cut(img), valid, grey)
    return cache[i]
DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
flows = {}
def flow(i, j):
    if (i, j) not in flows:
        if len(flows) > 6: flows.pop(next(iter(flows)))
        f = DIS.calc(src(i)[2], src(j)[2], None)
        flows[(i, j)] = cv2.resize(f, (W, H), interpolation=cv2.INTER_LINEAR) * 2
    return flows[(i, j)]
GX, GY = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
def at(s):
    """The source at time s: between two frames, both moved along the optical flow to that moment (no double thumbs)."""
    f_ = s * fps
    i0 = int(np.clip(np.floor(f_), 0, len(frames) - 1)); i1 = min(i0 + 1, len(frames) - 1); a = float(np.clip(f_ - i0, 0, 1))
    A, va, _ = src(i0)
    if a < 0.02 or i1 == i0:
        return A, va
    B, vb, _ = src(i1)
    if a > 0.98:
        return B, vb
    fab, fba = flow(i0, i1), flow(i1, i0)
    Aw = cv2.remap(A, GX - a * fab[..., 0], GY - a * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    Bw = cv2.remap(B, GX - (1 - a) * fba[..., 0], GY - (1 - a) * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return Aw * (1 - a) + Bw * a, np.minimum(va, vb)

# the look (v5 on): the screen's light on the skin near the glass, the page's night in the shadows, and a fine grain that changes
# every frame, so the hands and the page share one picture (each off unless the map asks for it)
dout = np.maximum(np.maximum(3.5 - gx, gx - 191.5), np.maximum(3.5 - gy, gy - 86.5))   # units outside the screen (< 0 inside)
GL = M.get("glow")   # [strength, reach in units, B, G, R]
# (17 Dec: glow and tone go by skin, not by the phone's rectangle: masking them with BODY/SCREEN drew the phone's outline, a
#  darker band, over every finger and thumb that crosses the phone's edge)
GLOW = np.exp(-np.maximum(dout, 0) / GL[1]).astype(np.float32)[..., None] if GL else None
TN = M.get("tone")   # [strength, B, G, R]: the shadows drawn toward this colour
GR = M.get("grain")  # its sigma, of 255
rng = np.random.default_rng(7)
def post(col, alpha):
    # skin: warm (red over blue); the phone's frame is neutral or cool. Off the phone everything that is left is hand.
    skin = smooth((col[..., 2] - col[..., 0] - 4) / 14)
    lit = (1 - BODY * (1 - skin))[..., None]
    if GL:
        light = np.float32(GL[2:5]) * GL[0] * GLOW * lit
        col = 255 - (255 - col) * (1 - light / 255)
    if TN:
        lum = (col @ np.float32([0.114, 0.587, 0.299]))[..., None] / 255
        w = TN[0] * (1 - np.clip(lum / 0.45, 0, 1)) ** 2 * lit
        col = col * (1 - w) + np.float32(TN[1:4]) * w
    if GR:
        n = cv2.GaussianBlur(rng.normal(0, 1, col.shape[:2]).astype(np.float32), (0, 0), 0.6)
        n *= GR / n.std()
        col = col + n[..., None] * (alpha[..., None] > 0.02)
    return col

n_out = int(round(M["length"] * M["fps"]))
tips = []
only = [int(x) for x in sys.argv[5:]]  # (a few frames only, to try the cut)
for k in (only or range(n_out)):
    t = k / M["fps"]
    st, st2, w = src_at(t)
    P, valid = at(st)
    if st2 is not None and w > 0.01:
        B, vb = at(st2)
        if M.get("morph"):  # (17 Dec: a jump morphs along the optical flow between its two ends, no double exposure)
            i, j = int(np.clip(round(st * fps), 0, len(frames) - 1)), int(np.clip(round(st2 * fps), 0, len(frames) - 1))
            if i != j:
                fij, fji = flow(i, j), flow(j, i)
                P = cv2.remap(P, GX - w * fij[..., 0], GY - w * fij[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                B = cv2.remap(B, GX - (1 - w) * fji[..., 0], GY - (1 - w) * fji[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        P = P * (1 - w) + B * w; valid = np.minimum(valid, vb)
    edge = np.clip(cv2.distanceTransform((valid > 250).astype(np.uint8), cv2.DIST_L2, 5) / (4 * S), 0, 1)
    alpha = P[..., 3] * FADE * smooth(edge)
    col = P[..., :3] / np.maximum(P[..., 3:4], 1e-3)
    col = post(col, alpha)
    rgba = np.dstack([col, alpha * 255]).clip(0, 255).astype(np.uint8)
    cv2.imwrite(f"{out}-frames/{k:04d}.png", rgba)
    fi = int(round(st * fps)); tip = T["tips"][min(fi, len(T["tips"]) - 1)]
    tips.append({"t": round(t, 3), "src": round(st, 3), "left": tip["left"][:2] if tip["left"] else None, "right": tip["right"][:2] if tip["right"] else None})
if not only:
    json.dump({"fps": M["fps"], "box": [X0, X1, Y0, Y1], "tips": tips}, open(out + "-tips.json", "w"))
print(n_out, W, H, "green", GREEN)
