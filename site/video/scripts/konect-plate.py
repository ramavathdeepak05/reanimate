"""Prepares one stock clip for the Konect ad: trims it, retimes it frame-for-frame to 30 fps, crops, grades and
writes JPEG frames; for a green-screen device it also tracks each screen's four corners and keys what passes in
front of the screen (fingers) into WebP frames with alpha. Called by konect-footage.ts with a JSON job.

    python video/scripts/konect-plate.py job.json

Retiming never repeats or blends frames: source frames are taken in order (every `step`-th) and shown one per
output frame, so a 24 fps clip plays at 1.25x and a 25 fps clip at 1.2x.

Grade: by default grade_lut's exposure curve and an HSV saturation scale. A job with
`levels: {black, white, gamma, sat}` is graded by those instead, per sRGB channel in 0..1 after the crop and
resize: o = 0.02 + 0.93 * clip((in - black) / (white - black), 0, 1) ** gamma, then saturation about Rec.709 luma,
o = clip(L + sat * (o - L), 0, 1); its JPEGs are written at quality 94. A job with `frost: {sigma, sat}` (needs
`levels`, no resize) is a blurred copy of the crop: the crop grown by 3 sigma on every side (within the frame) is
graded, blurred with a gaussian of `sigma` source px, cut back to the crop, and its saturation multiplied by `sat`.
A frost job may add `fill` (polygons in source px, static: they follow nothing) with `fillFrom` ([x, y, w, h] in
source px): after the grade and before the blur, each polygon, where it lies inside the grown crop, is painted flat
with the frame's median graded colour (per channel) inside `fillFrom`.

Mute: `mute` lists polygons in source px (static: they follow nothing), each a generous region around the path an
orange phone switch takes over the clip (needs `levels`; no frost, no screens). On each frame, after the grade, the
switch's pixels have their HSV saturation multiplied by 0.2, so it reads as grey. The colour test is hue 0-30 or
345-360 degrees, S >= .60 and V .12-.95, but shadowed skin passes it too (same hue, same saturation), so inside each
polygon the test is narrowed to the switch itself, found afresh on every frame: the largest 8-connected blob (at least
30 px) of pixels passing the test whose ring 3-5 px out is the phone's dark edge (median V under .15). That blob and
the pixels passing the test within 3 px of it (bits of the stripe split off by noise) are muted; no other pixel changes.

Erase: `erase` lists polygons in source px as they are on the clip's first frame. They follow the page (a homography
tracked from the picture around them), and on each full-resolution source frame, before the crop, the ink inside
each one is painted out (see erase_in). Each polygon is judged against its own median, so a long strip under a
lighting gradient is given as several short polygons.

Screen tracking: the screen is the largest region of strong green (G well above R and B). Its outline is
reduced to four sides, and each side is refitted as a straight line through the outline points that lie close
to it, so a finger crossing an edge does not bend the side. Corners are where the sides meet, smoothed over
time. Keying: inside the screen, a pixel's opacity falls as its green excess rises; dark marks printed on the
screen (enclosed by green, not touching the screen's edge) are treated as screen.
"""
import json
import math
import os
import sys

import cv2
import numpy as np

job = json.load(open(sys.argv[1]))
src, out = job["file"], job["out"]
step = job.get("step", 1)
x0, y0, cw, ch = job["crop"]
W, H = job["size"]
n = job["frames"]
screens = job.get("screens", 0)
levels = job.get("levels")
frost = job.get("frost")
erase = [np.array(p, np.float32) for p in job.get("erase", [])]
fill, fill_from = [np.array(p, np.float32) for p in job.get("fill", [])], job.get("fillFrom")
mute = [np.array(p, np.float32) for p in job.get("mute", [])]
if frost and (not levels or screens or (cw, ch) != (W, H)):
    raise SystemExit(f"{src}: frost needs levels, no screens and size equal to the crop")
if fill and not (frost and fill_from):
    raise SystemExit(f"{src}: fill needs frost and fillFrom")
if mute and (not levels or frost or screens):
    raise SystemExit(f"{src}: mute needs levels, no frost and no screens")
os.makedirs(f"{out}/f", exist_ok=True)

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS)
first = int(round(job["in"] * fps))
cap.set(cv2.CAP_PROP_POS_FRAMES, first)


def frames():
    k = 0
    while k < n:
        ok, f = cap.read()
        if not ok:
            raise SystemExit(f"{src}: ran out of frames at output frame {k}")
        yield f
        k += 1
        for _ in range(step - 1):
            cap.read()


# grade: one exposure and saturation setting for the whole clip, from its middle frame's luma
def grade_lut(sample):
    y = cv2.cvtColor(sample, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    med = float(np.median(y))
    gain = min(1.18, max(0.88, 0.46 / max(med, 1e-3))) if job.get("grade", True) else 1.0
    x = np.arange(256, dtype=np.float32) / 255
    # exposure as a gamma move that keeps black and white, plus a light S-curve
    g = math.log(min(0.95, max(0.05, med * gain))) / math.log(max(med, 1e-3))
    v = np.clip(x**g, 0, 1)
    v = v + 0.06 * np.sin(np.pi * v) * (v - 0.5) * 2 * (1 - abs(2 * v - 1))
    return np.clip(v * 255 + 0.5, 0, 255).astype(np.uint8)


def saturate(o, s):
    """Saturation about Rec.709 luma, on a float BGR image in 0..1."""
    L = (0.0722 * o[..., 0] + 0.7152 * o[..., 1] + 0.2126 * o[..., 2])[..., None]
    return np.clip(L + s * (o - L), 0, 1)


def level(img):
    """The job's levels grade: BGR uint8 in, float BGR in 0..1 out."""
    v = img.astype(np.float32) / 255
    o = 0.02 + 0.93 * np.clip((v - levels["black"]) / (levels["white"] - levels["black"]), 0, 1) ** levels["gamma"]
    return saturate(o, levels["sat"])


def to8(o):
    return np.clip(o * 255 + 0.5, 0, 255).astype(np.uint8)


def frosted(f):
    """The crop, graded and blurred with the picture around it (the crop grown by 3 sigma, within the frame); with
    `fill`, its polygons painted flat with the median graded colour of `fillFrom` between the grade and the blur."""
    s = frost["sigma"]
    m = int(math.ceil(3 * s))
    gx0, gy0 = max(0, x0 - m), max(0, y0 - m)
    gx1, gy1 = min(f.shape[1], x0 + cw + m), min(f.shape[0], y0 + ch + m)
    g = level(f[gy0:gy1, gx0:gx1])
    if fill:
        fx, fy, fw, fh = fill_from
        ref = f[fy : fy + fh, fx : fx + fw]
        if fx < 0 or fy < 0 or ref.shape[:2] != (fh, fw):
            raise SystemExit(f"{src}: fillFrom {fill_from} is not inside the frame")
        col = np.median(level(ref).reshape(-1, 3), axis=0).tolist()
        for p in fill:  # one call per polygon: a single fillPoly call leaves where two polygons overlap unpainted
            cv2.fillPoly(g, [np.round(p - [gx0, gy0]).astype(np.int32)], col)  # clipped to the grown crop
    r = cv2.GaussianBlur(g, (0, 0), s, borderType=cv2.BORDER_REFLECT_101)
    r = r[y0 - gy0 : y0 - gy0 + ch, x0 - gx0 : x0 - gx0 + cw]
    return to8(saturate(r, frost["sat"]))


# the mute polygons in prepared px, one mask each (each holds one switch)
mute_regions = []
for p in mute:
    region = np.zeros((H, W), np.uint8)
    cv2.fillPoly(region, [np.round((p - [x0, y0]) * [W / cw, H / ch]).astype(np.int32)], 255)
    mute_regions.append(region > 0)
DISC = {d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d)) for d in (5, 7, 11)}


def muted(o):
    """The job's mute on a graded frame (float BGR, 0..1): the frame with the switch's saturation multiplied by 0.2, and
    the number of pixels changed. See the module docstring: in each polygon the colour test is narrowed to the switch,
    the largest blob of >= 30 px passing it whose ring 3-5 px out is dark (median V < .15), plus the pixels passing it
    within 3 px of that blob. Pixels not muted keep their exact values."""
    hsv = cv2.cvtColor(o, cv2.COLOR_BGR2HSV)  # float: H in degrees, S and V in 0..1
    h, s, v = cv2.split(hsv)
    test = ((h <= 30) | (h >= 345)) & (s >= 0.6) & (v >= 0.12) & (v <= 0.95)
    m = np.zeros(test.shape, bool)
    for region in mute_regions:
        cand = test & region
        cnt, lab, st, _ = cv2.connectedComponentsWithStats(cand.astype(np.uint8), connectivity=8)
        for i in np.argsort(-st[1:, cv2.CC_STAT_AREA], kind="stable") + 1:  # largest first
            if st[i, cv2.CC_STAT_AREA] < 30:
                break
            x, y, w, hh = st[i, :4]
            ax, ay, bx, by = max(0, x - 6), max(0, y - 6), x + w + 6, y + hh + 6
            blob = (lab[ay:by, ax:bx] == i).astype(np.uint8)
            band = (cv2.dilate(blob, DISC[11]) > 0) & ~(cv2.dilate(blob, DISC[5]) > 0)
            if np.median(v[ay:by, ax:bx][band]) < 0.15:
                m[ay:by, ax:bx] |= cand[ay:by, ax:bx] & (cv2.dilate(blob, DISC[7]) > 0)
                break
    if not m.any():
        return o, 0
    hsv[..., 1] = np.where(m, s * 0.2, s)
    return np.where(m[..., None], cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR), o), int(m.sum())


class Follow:
    """Follows the page under the erase polygons from the first frame: corners within 160 px of them are tracked
    frame to frame (pyramidal Lucas-Kanade, kept while the backward track returns within 0.5 px), and a homography
    fitted to them (RANSAC, 2 px) maps the first frame onto the current one."""

    def __init__(self, gray):
        near = np.full(gray.shape, 255, np.uint8)
        for p in erase:
            cv2.fillPoly(near, [np.round(p).astype(np.int32)], 0)
        near = (cv2.distanceTransform(near, cv2.DIST_L2, 5) < 160).astype(np.uint8) * 255
        self.p0 = cv2.goodFeaturesToTrack(gray, 800, 0.01, 10, mask=near).reshape(-1, 2)
        self.cur, self.prev, self.alive = self.p0.copy(), gray, np.ones(len(self.p0), bool)
        self.fewest = len(self.p0)

    def __call__(self, gray):
        lk = dict(winSize=(31, 31), maxLevel=4)
        nxt, st, _ = cv2.calcOpticalFlowPyrLK(self.prev, gray, self.cur.reshape(-1, 1, 2), None, **lk)
        back, st2, _ = cv2.calcOpticalFlowPyrLK(gray, self.prev, nxt, None, **lk)
        nxt = nxt.reshape(-1, 2)
        self.alive &= (st.ravel() == 1) & (st2.ravel() == 1) & (np.linalg.norm(back.reshape(-1, 2) - self.cur, axis=1) < 0.5)
        self.cur, self.prev = nxt, gray
        if self.alive.sum() < 12:
            raise SystemExit(f"{src}: lost the page under the erase polygons")
        h, inliers = cv2.findHomography(self.p0[self.alive], self.cur[self.alive], cv2.RANSAC, 2.0)
        self.fewest = min(self.fewest, int(inliers.sum()))
        return h


def erase_in(f, q):
    """Paints out the ink inside polygon q (source px) of frame f, in place: pixels more than 15 levels below the
    polygon's paper level (its median Rec.709 luma), grown by 3 px, are filled from the paper around them (Telea).
    At 20 levels the soft edges of defocused print were left as grey dots up to 18 levels deep."""
    ax, ay = np.maximum(np.floor(q.min(axis=0)).astype(int) - 12, 0)
    bx, by = np.minimum(np.ceil(q.max(axis=0)).astype(int) + 12, [f.shape[1], f.shape[0]])
    sub = f[ay:by, ax:bx]
    inside = np.zeros(sub.shape[:2], np.uint8)
    cv2.fillPoly(inside, [np.round(q - [ax, ay]).astype(np.int32)], 255)
    L = sub.astype(np.float32) @ np.float32([0.0722, 0.7152, 0.2126])
    ink = ((L < np.median(L[inside > 0]) - 15) & (inside > 0)).astype(np.uint8) * 255
    ink = cv2.dilate(ink, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) & inside
    f[ay:by, ax:bx] = cv2.inpaint(sub, ink, 5, cv2.INPAINT_TELEA)


def order(pts):
    """Corners as top-left, top-right, bottom-right, bottom-left (by angle around the centre)."""
    c = pts.mean(axis=0)
    a = np.arctan2(pts[:, 1] - c[1], pts[:, 0] - c[0])
    p = pts[np.argsort(a)]  # clockwise from the left, image y grows down
    i = int(np.argmin(p[:, 0] + p[:, 1]))
    return np.roll(p, -i, axis=0)


def quad_of(mask_comp, prior=None):
    cs, _ = cv2.findContours(mask_comp, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    if prior is not None:
        return refit(c.reshape(-1, 2).astype(np.float64), np.array(prior, dtype=np.float64), band=10.0)
    hull = cv2.convexHull(c)
    peri = cv2.arcLength(hull, True)
    approx = None
    for eps in np.linspace(0.01, 0.1, 19):
        a = cv2.approxPolyDP(hull, eps * peri, True)
        if len(a) == 4:
            approx = a.reshape(4, 2).astype(np.float64)
            break
    if approx is None:
        r = cv2.minAreaRect(c)
        approx = cv2.boxPoints(r).astype(np.float64)
    return refit(c.reshape(-1, 2).astype(np.float64), order(approx), band=None)


def refit(pts, q, band):
    """Refit each side of quad q as a line through the outline points near it; corners where sides meet.
    A finger that crosses a side or covers a corner leaves the other points of that side, so the side
    (and the hidden corner, as the meeting of two sides) is still found."""
    lines = []
    for s in range(4):
        a, b = q[s], q[(s + 1) % 4]
        d = b - a
        L = np.linalg.norm(d)
        u = d / L
        nrm = np.array([-u[1], u[0]])
        rel = pts - a
        along = rel @ u
        off = rel @ nrm
        w = band if band is not None else max(3.0, 0.012 * L)
        sel = pts[(np.abs(off) < w) & (along > 0.08 * L) & (along < 0.92 * L)]
        if len(sel) < max(8, 0.15 * L):
            lines.append((a, u))
            continue
        vx, vy, cx, cy = cv2.fitLine(sel.astype(np.float32), cv2.DIST_HUBER, 0, 0.01, 0.01).ravel()
        lines.append((np.array([cx, cy], dtype=np.float64), np.array([vx, vy], dtype=np.float64)))
    corners = []
    for s in range(4):
        (p1, d1), (p2, d2) = lines[s - 1], lines[s]
        A = np.array([d1, -d2]).T
        try:
            t = np.linalg.solve(A, p2 - p1)
            corners.append(p1 + t[0] * d1)
        except np.linalg.LinAlgError:
            corners.append(q[s])
    return order(np.array(corners))


def grow(q, d):
    """Moves each side of the quad outward by d px (the screen's blurred edge reads as not quite green, so
    the fitted outline sits just inside the real one; the bezel, kept in front, covers the overlap)."""
    c = q.mean(axis=0)
    lines = []
    for s in range(4):
        a, b = q[s], q[(s + 1) % 4]
        u = (b - a) / np.linalg.norm(b - a)
        nrm = np.array([-u[1], u[0]])
        if (a - c) @ nrm < 0:
            nrm = -nrm
        lines.append((a + d * nrm, u))
    out = []
    for s in range(4):
        (p1, d1), (p2, d2) = lines[s - 1], lines[s]
        t = np.linalg.solve(np.array([d1, -d2]).T, p2 - p1)
        out.append(p1 + t[0] * d1)
    return np.array(out)


lut = None
quads = [[] for _ in range(screens)]
alpha_dir = f"{out}/a"
if screens:
    os.makedirs(alpha_dir, exist_ok=True)
greens = []
follow = None
mute_px = []
for k, f in enumerate(frames()):
    if erase:
        gray = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        if follow is None:
            follow, h = Follow(gray), np.eye(3)
        else:
            h = follow(gray)
        for p in erase:
            erase_in(f, cv2.perspectiveTransform(p.reshape(-1, 1, 2), h).reshape(-1, 2))
    if frost:
        cv2.imwrite(f"{out}/f/{k + 1:04d}.jpg", frosted(f), [cv2.IMWRITE_JPEG_QUALITY, 94])
        continue
    f = f[y0 : y0 + ch, x0 : x0 + cw]
    if (cw, ch) != (W, H):
        f = cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA)
    if lut is None and not levels:
        lut = grade_lut(f)
    if screens:
        b, g, r = [c.astype(np.int16) for c in cv2.split(f)]
        ex = g - np.maximum(r, b)  # green excess
        thr = job.get("green", 40)
        m = (ex > thr).astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        filled = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
        cnt, lab, stats, _ = cv2.connectedComponentsWithStats(filled)
        order_by_area = np.argsort(-stats[1:, cv2.CC_STAT_AREA]) + 1
        comps = order_by_area[:screens]
        # keep screens in a stable left-to-right order
        comps = sorted(comps, key=lambda i: stats[i, cv2.CC_STAT_LEFT])
        alpha = np.zeros((H, W), np.float32)
        for s, ci in enumerate(comps):
            comp = (lab == ci).astype(np.uint8) * 255
            q = quad_of(comp, quads[s][-1] if quads[s] else None)
            quads[s].append(q.tolist())
            # opacity of what is in front of the screen, inside the quad grown by 3 px
            region = np.zeros((H, W), np.uint8)
            cv2.fillConvexPoly(region, q.round().astype(np.int32), 255)
            region = cv2.dilate(region, np.ones((13, 13), np.uint8))
            soft = np.clip(1 - (ex.astype(np.float32) - thr * 0.5) / (thr * 1.0), 0, 1)
            fg = ((soft > 0.5) & (region > 0)).astype(np.uint8)
            # marks printed on the screen: non-green blobs that do not touch the screen's edge
            inner = cv2.erode(region, np.ones((15, 15), np.uint8))
            nc, fl, fs, _ = cv2.connectedComponentsWithStats(fg)
            for j in range(1, nc):
                blob = fl == j
                touches = (blob & (inner == 0)).any()
                if not touches and fs[j, cv2.CC_STAT_AREA] < 0.03 * (region > 0).sum():
                    soft[blob] = 0
            soft[region == 0] = 0
            alpha = np.maximum(alpha, soft)
        alpha = cv2.GaussianBlur(alpha, (0, 0), job.get("soften", 0.8))
        # despill: green no higher than the larger of red and blue on what stays in front
        fb, fg_, fr = cv2.split(f)
        fg_ = np.minimum(fg_, np.maximum(fr, fb))
        fgimg = cv2.merge([fb, fg_, fr])
        fgimg = to8(level(fgimg)) if levels else cv2.LUT(fgimg, lut)
        rgba = cv2.cvtColor(fgimg, cv2.COLOR_BGR2BGRA)
        rgba[:, :, 3] = (alpha * 255 + 0.5).astype(np.uint8)
        # crop the alpha layer to where it can be non-zero, to keep files small
        cv2.imwrite(f"{alpha_dir}/{k + 1:04d}.webp", rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
    if levels:
        o = level(f)
        if mute:
            o, px = muted(o)
            mute_px.append(px)
        g, quality = to8(o), 94
    else:
        g, quality = cv2.LUT(f, lut), 92
        if job.get("saturation", 0.95) != 1:
            hsv = cv2.cvtColor(g, cv2.COLOR_BGR2HSV).astype(np.float32)
            hsv[:, :, 1] *= job.get("saturation", 0.95)
            g = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    cv2.imwrite(f"{out}/f/{k + 1:04d}.jpg", g, [cv2.IMWRITE_JPEG_QUALITY, quality])

report = {"frames": n, "size": [W, H], "sourceFps": fps}
if erase:
    report["erase"] = {"polygons": len(erase), "tracked": len(follow.p0), "fewestInliers": follow.fewest}
if mute:
    found = [px for px in mute_px if px]
    report["mute"] = {"polygons": len(mute), "framesFound": len(found), "pxMin": min(found, default=0), "pxMax": max(found, default=0)}
if screens:
    sm, stats = [], []
    for s in range(screens):
        a = np.array(quads[s])  # frames x 4 x 2
        # one-frame spikes out first: a running median over 7 frames, per corner coordinate
        padm = np.concatenate([a[:1].repeat(3, 0), a, a[-1:].repeat(3, 0)])
        med = np.stack([np.median(padm[i : i + 7], axis=0) for i in range(len(a))])
        a_raw, a = a, med
        # then smoothing: gaussian over time, sigma 1.2 frames, per corner coordinate
        t = np.arange(-4, 5)
        w = np.exp(-(t**2) / (2 * 1.2**2))
        w /= w.sum()
        pad = np.concatenate([a[:1].repeat(4, 0), a, a[-1:].repeat(4, 0)])
        smooth = np.stack([np.tensordot(w, pad[i : i + 9], axes=(0, 0)) for i in range(len(a))])
        resid = a_raw - smooth
        acc = np.diff(smooth, n=2, axis=0)
        stats.append({
            "jitterRms": round(float(np.sqrt((resid**2).sum(axis=2).mean())), 3),
            "jitterMax": round(float(np.sqrt((resid**2).sum(axis=2)).max()), 3),
            "accelRms": round(float(np.sqrt((acc**2).sum(axis=2).mean())), 3) if len(acc) else 0,
        })
        sm.append(np.round(np.stack([grow(qq, job.get("grow", 3.0)) for qq in smooth]), 2).tolist())
    json.dump({"fps": 30, "size": [W, H], "quads": sm}, open(f"{out}/track.json", "w"))
    report["screens"] = stats
print(json.dumps(report))
