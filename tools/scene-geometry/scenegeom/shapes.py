"""Shape candidates: things standing on the floor in front of the back of the room (counters, tables, benches).

A shape is whatever is not floor, below the floor's far edge, and large enough to matter. Each is proposed as a box
along the room's own axes: its front face (left, right, the row it stands on, the row its top is seen at) and a depth
the machine cannot measure from one picture, so it is given a modest default and set by eye in the judging pass. Pure
apart from OpenCV's labelling.
"""

import cv2
import numpy as np

DEFAULT_DEPTH = 260  # world units: about a counter's depth at the front of the stage


def candidates(floor_mask, far_row, min_area=0.006, limit=8):
    """Boxes for the non-floor regions between the floor's far edge and the bottom of the picture."""
    floor = np.asarray(floor_mask) > 0
    h, w = floor.shape
    fy = int(round(far_row * h))
    region = np.zeros_like(floor, np.uint8)
    region[fy:, :] = (~floor[fy:, :]).astype(np.uint8)
    region = cv2.morphologyEx(region, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(region, 8)
    out = []
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        if area < min_area * w * h:
            continue
        cols = labels[:, x:x + bw] == i
        # The row it stands on: the median of the lowest pixel of each of its columns.
        lows = [np.flatnonzero(cols[:, c])[-1] for c in range(bw) if cols[:, c].any()]
        base = float(np.median(lows)) / h
        out.append({
            "x": [round(x / w, 4), round((x + bw) / w, 4)],
            "top": round(y / h, 4),
            "base": round(min(base, 0.999), 4),
            "depth": DEFAULT_DEPTH,
            "cut": bool(x == 0 or x + bw >= w or y + bh >= h),
            "area": round(area / (w * h), 4),
        })
    out.sort(key=lambda s: -s["area"])
    out = out[:limit]
    for i, s in enumerate(out):
        s["id"] = f"S{i + 1}"
    return out
