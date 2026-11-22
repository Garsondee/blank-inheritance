"""Lamp candidates: the painting's own lights, found as bright patches.

Three kinds: a `lamp` is a bright, coloured patch with a hot core (a lantern, a bulb, a fire); a `window` is a large
bright patch of pale light (daylight, a doorway onto the sky); a `pool` is a bright patch lying on the floor, light
falling on it rather than giving it (shown, never taken for a lamp, never cut out of the floor). Each comes with where it is (fractions of the painting), its colour
(the mean of its bright pixels, as RGB) and its size. `match` pairs them with the hand-placed `lights` of a stage.
Pure apart from OpenCV's colour conversion and labelling, which do no file or window access.
"""

import math

import cv2
import numpy as np


def candidates(img_bgr, floor=None, min_v=205, hot=242, min_s=60, window_s=60, min_area=0.00012, window_area=0.004,
               merge=0.035, limit=12):
    """Bright patches of the painting, brightest-and-largest first. `floor` (a 0/1 mask) marks the pools on it."""
    h, w = img_bgr.shape[:2]
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    S, V = hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
    bright = (V >= min_v).astype(np.uint8)
    bright = cv2.morphologyEx(bright, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, stats, cents = cv2.connectedComponentsWithStats(bright, 8)
    found = []
    total = float(w * h)
    for i in range(1, n):
        area = stats[i, cv2.CC_STAT_AREA] / total
        if area < min_area:
            continue
        m = labels == i
        sat = float(S[m].mean())
        rgb = img_bgr[m][:, ::-1].mean(0)
        peak = int(V[m].max())
        on_floor = floor is not None and float((np.asarray(floor)[m] > 0).mean()) > 0.5
        if on_floor:
            if area < min_area * 4:
                continue
            kind = "pool"
        elif sat >= min_s and peak >= hot:
            kind = "lamp"
        elif area >= window_area and sat < window_s:
            kind = "window"
        else:
            continue
        found.append({
            "at": [round(cents[i][0] / w, 4), round(cents[i][1] / h, 4)],
            "colour": [int(round(c)) for c in rgb],
            "area": round(area, 5),
            "kind": kind,
            "box": [round(stats[i, 0] / w, 4), round(stats[i, 1] / h, 4),
                    round((stats[i, 0] + stats[i, 2]) / w, 4), round((stats[i, 1] + stats[i, 3]) / h, 4)],
            "score": area * float(V[m].mean()) / 255.0,
        })
    found.sort(key=lambda c: -c["score"])
    return merge_close(found, merge)[:limit]


def merge_close(cands, radius):
    """Keep the strongest of any candidates of the same kind closer than `radius` (fractions of the width/height)."""
    kept = []
    for c in cands:
        if any(k["kind"] == c["kind"] and math.dist(k["at"], c["at"]) < radius for k in kept):
            continue
        kept.append(c)
    for i, c in enumerate(kept):
        c["id"] = f"L{i + 1}"
    return kept


def match(cands, lights, radius=0.07):
    """Pair machine candidates with hand-placed lights, nearest first. Returns (pairs, unmatched candidates, unmatched lights)."""
    pairs = []
    free_c = list(range(len(cands)))
    free_l = list(range(len(lights)))
    options = sorted(
        (math.dist(c["at"], l["at"]), i, j) for i, c in enumerate(cands) for j, l in enumerate(lights)
    )
    for d, i, j in options:
        if d > radius:
            break
        if i in free_c and j in free_l:
            pairs.append((cands[i], lights[j], d))
            free_c.remove(i)
            free_l.remove(j)
    return pairs, [cands[i] for i in free_c], [lights[j] for j in free_l]
