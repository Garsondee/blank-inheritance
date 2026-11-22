"""The floor mask: which pixels of a painting are floor a card can stand on.

The machine's guess, with no model: GrabCut (OpenCV's colour-model segmentation) told that everything above the
horizon is not floor, that a strip at the bottom of the picture is floor, and that the bright lamps are not floor; then
only the floor joined to that strip is kept. It is good at a plain floor and fooled by furniture painted the floor's
colour, which is what the judging pass is for (`judge.py` adds and cuts polygons).
"""

import cv2
import numpy as np


def keep_seeded(mask, seed):
    """Only the parts of a 0/1 mask joined to the seed rectangle (x0, y0, x1, y1 in pixels). Pure."""
    mask = (np.asarray(mask) > 0).astype(np.uint8)
    n, labels = cv2.connectedComponents(mask, connectivity=8)
    x0, y0, x1, y1 = seed
    ids = np.unique(labels[y0:y1, x0:x1])
    ids = ids[ids != 0]
    return np.isin(labels, ids).astype(np.uint8)


def fill_holes(mask, max_frac=0.004):
    """Fill holes smaller than `max_frac` of the picture (a dropped cup, a knot in the boards). Pure."""
    mask = (np.asarray(mask) > 0).astype(np.uint8)
    inv = 1 - mask
    n, labels, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    h, w = mask.shape
    out = mask.copy()
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        touches_edge = x == 0 or y == 0 or x + bw == w or y + bh == h
        if not touches_edge and area < max_frac * w * h:
            out[labels == i] = 1
    return out


def propose(img_bgr, horizon, seed=(0.3, 0.94, 0.7, 1.0), not_floor=None, work_width=480, iters=5):
    """A floor mask at the painting's size (uint8, 1 = floor).

    `horizon` is a fraction of the height; `seed` the strip taken as floor (fractions x0, y0, x1, y1); `not_floor` an
    optional 0/1 mask (the lamps) marked as not floor.
    """
    h, w = img_bgr.shape[:2]
    s = work_width / w
    small = cv2.resize(img_bgr, (work_width, max(1, int(round(h * s)))), interpolation=cv2.INTER_AREA)
    sh, sw = small.shape[:2]
    gc = np.full((sh, sw), cv2.GC_PR_FGD, np.uint8)
    hy = int(round(horizon * sh))
    gc[: hy + 2, :] = cv2.GC_BGD
    if not_floor is not None:
        nf = cv2.resize(not_floor.astype(np.uint8), (sw, sh), interpolation=cv2.INTER_NEAREST)
        gc[nf > 0] = cv2.GC_BGD
    sx0, sy0, sx1, sy1 = (int(seed[0] * sw), int(seed[1] * sh), int(seed[2] * sw), int(seed[3] * sh))
    gc[sy0:sy1, sx0:sx1] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.setRNGSeed(0)
    cv2.grabCut(small, gc, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    m = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = keep_seeded(m, (sx0, sy0, max(sx0 + 1, sx1), max(sy0 + 1, sy1)))
    m = fill_holes(m)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_NEAREST)


def paint_polys(mask, polys, value):
    """Fill polygons (lists of [fx, fy] fractions) into a mask with `value` (1 to add floor, 0 to cut it). Pure."""
    out = np.asarray(mask).astype(np.uint8).copy()
    h, w = out.shape
    for poly in polys:
        pts = np.array([[round(x * w), round(y * h)] for x, y in poly], np.int32)
        cv2.fillPoly(out, [pts], int(value))
    return out


def far_edge(mask, horizon, pct=20):
    """The row (fraction) where the floor's far edge lies, taken across the columns that have floor. Pure.

    For each column, the floor's highest pixel below the horizon; the `pct` percentile of those rows (so a few columns
    where the floor runs far back into a doorway do not decide it).
    """
    mask = np.asarray(mask) > 0
    h, w = mask.shape
    hy = int(horizon * h)
    rows = []
    for x in range(0, w, max(1, w // 240)):
        col = np.flatnonzero(mask[hy:, x])
        if len(col):
            rows.append(hy + col[0])
    if not rows:
        return None
    return float(np.percentile(rows, pct)) / h
