"""Vanishing points from line segments. Pure (numpy only).

A segment is a row (x1, y1, x2, y2) in painting pixels, y down. In a one-point painting the lines that run into the
picture (floor boards, ceiling beams, the tops of counters seen at an angle) all meet at one point on the horizon;
the lines across the picture stay level and the uprights stay upright. So the segments are sorted into three kinds by
their angle (`classify`), and only the slanted ones vote for a vanishing point (`ransac_vp`, then `refine_vp`).

Paintings cheat perspective: two sets of floor boards may meet at slightly different points, a counter may be drawn a
little off. The vote is weighted by length, so the long, structural lines decide, and the result is a proposal only.
"""

import math

import numpy as np

VERTICAL, LEVEL, SLANTED = "v", "h", "o"


def lengths(segs):
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    return np.hypot(segs[:, 2] - segs[:, 0], segs[:, 3] - segs[:, 1])


def angles(segs):
    """Each segment's direction in degrees, folded into [0, 180): 0 is level, 90 is upright."""
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    a = np.degrees(np.arctan2(segs[:, 3] - segs[:, 1], segs[:, 2] - segs[:, 0]))
    return np.mod(a, 180.0)


def classify(segs, vertical_tol=6.0, level_tol=4.0):
    """'v' for uprights, 'h' for level lines (across the picture), 'o' for the slanted ones that run into it."""
    a = angles(segs)
    out = np.full(a.shape, SLANTED, dtype="<U1")
    out[np.abs(a - 90.0) <= vertical_tol] = VERTICAL
    out[(a <= level_tol) | (a >= 180.0 - level_tol)] = LEVEL
    return out


def homogeneous(segs):
    """Each segment's infinite line as (a, b, c) with a*x + b*y + c = 0 and a^2 + b^2 = 1."""
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    p = np.c_[segs[:, 0:2], np.ones(len(segs))]
    q = np.c_[segs[:, 2:4], np.ones(len(segs))]
    lines = np.cross(p, q)
    n = np.hypot(lines[:, 0], lines[:, 1])
    n[n == 0] = 1.0
    return lines / n[:, None]


def intersect(l1, l2):
    """Where two lines (a, b, c) meet, or None when they are parallel."""
    p = np.cross(np.asarray(l1, float), np.asarray(l2, float))
    if abs(p[2]) < 1e-9:
        return None
    return (p[0] / p[2], p[1] / p[2])


def angular_error(segs, vp):
    """For each segment, the angle in degrees between it and the line from its middle to the point vp."""
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    d = segs[:, 2:4] - segs[:, 0:2]
    mid = (segs[:, 2:4] + segs[:, 0:2]) / 2.0
    t = np.asarray(vp, float)[None, :] - mid
    dn = np.hypot(d[:, 0], d[:, 1])
    tn = np.hypot(t[:, 0], t[:, 1])
    ok = (dn > 0) & (tn > 0)
    cos = np.zeros(len(segs))
    cos[ok] = np.abs((d[ok] * t[ok]).sum(1)) / (dn[ok] * tn[ok])
    err = np.degrees(np.arccos(np.clip(cos, 0.0, 1.0)))
    err[~ok] = 90.0
    return err


def ransac_vp(segs, tol_deg=1.5, iters=3000, seed=0, bounds=None):
    """The point the most segment length points at.

    Draws pairs of segments (longer ones more often), meets them, and scores each meeting point by the total length of
    the segments that point at it within `tol_deg`. `bounds` (x0, y0, x1, y1) keeps the candidate points to a sensible
    box round the picture. Returns (point, inlier mask, score) or (None, empty mask, 0) when there is nothing to vote.
    Seeded, so the same painting always gives the same answer.
    """
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    n = len(segs)
    if n < 2:
        return None, np.zeros(n, bool), 0.0
    L = lengths(segs)
    lines = homogeneous(segs)
    rng = np.random.default_rng(seed)
    prob = L / L.sum()
    best, best_score, best_mask = None, 0.0, np.zeros(n, bool)
    pairs = rng.choice(n, size=(iters, 2), p=prob)
    for i, j in pairs:
        if i == j:
            continue
        vp = intersect(lines[i], lines[j])
        if vp is None:
            continue
        if bounds is not None and not (bounds[0] <= vp[0] <= bounds[2] and bounds[1] <= vp[1] <= bounds[3]):
            continue
        mask = angular_error(segs, vp) < tol_deg
        score = float(L[mask].sum())
        if score > best_score:
            best, best_score, best_mask = vp, score, mask
    return best, best_mask, best_score


def refine_vp(segs, mask=None):
    """The point nearest to every chosen segment's line, by weighted least squares (weight = length)."""
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    if mask is not None:
        segs = segs[np.asarray(mask, bool)]
    if len(segs) < 2:
        return None
    lines = homogeneous(segs)
    w = lengths(segs)
    A = lines[:, 0:2] * np.sqrt(w)[:, None]
    b = -lines[:, 2] * np.sqrt(w)
    sol, *_ = np.linalg.lstsq(A, b, rcond=None)
    return (float(sol[0]), float(sol[1]))


def find_vanishing_points(segs, width, height, tol_deg=1.5, seed=0, second_share=0.3, min_count=8, min_support=0.5):
    """The main vanishing point and, where the painting has one, a second.

    Only slanted segments vote. Returns a list of dicts {x, y, support (pixels of line), count, inliers (bool mask over
    `segs`)}: the first is the main point (kept within a box one picture wide either side and one picture high above
    and below); a second is kept only when it gathers at least `second_share` of the first's support and lies at least
    a third of the picture's width away from it. A point backed by fewer than `min_count` lines or less than
    `min_support` picture widths of line is refused: a few stray slants in a front-on painting are not perspective.
    """
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    kinds = classify(segs)
    slanted = kinds == SLANTED
    found = []
    remaining = slanted.copy()
    bounds = (-width, -height, 2 * width, 2 * height)
    for k in range(2):
        idx = np.flatnonzero(remaining)
        if len(idx) < 4:
            break
        vp, m, score = ransac_vp(segs[idx], tol_deg=tol_deg, seed=seed + k, bounds=bounds)
        if vp is None:
            break
        refined = refine_vp(segs[idx], m) or vp
        err = angular_error(segs[idx], refined)
        m2 = err < tol_deg
        support = float(lengths(segs[idx])[m2].sum())
        full = np.zeros(len(segs), bool)
        full[idx[m2]] = True
        if m2.sum() < min_count or support < min_support * width:
            break
        if k == 1:
            first = found[0]
            if support < second_share * first["support"] or math.hypot(refined[0] - first["x"], refined[1] - first["y"]) < width / 3:
                break
        found.append({"x": refined[0], "y": refined[1], "support": support, "count": int(m2.sum()), "inliers": full})
        remaining &= ~full
    return found


def upright_lean(segs, min_len=0.0):
    """How far the uprights stray from upright: the length-weighted median of |angle - 90| in degrees.

    The stage's camera never tilts, so its uprights stay upright. A painting whose long uprights lean by more than a
    degree or so was drawn with a tilted camera (a third vanishing point), which the stage cannot match. Returns None
    when there are no uprights to judge by.
    """
    segs = np.asarray(segs, dtype=float).reshape(-1, 4)
    keep = (classify(segs) == VERTICAL) & (lengths(segs) >= min_len)
    if keep.sum() < 4:
        return None
    dev = np.abs(angles(segs[keep]) - 90.0)
    w = lengths(segs[keep])
    order = np.argsort(dev)
    cum = np.cumsum(w[order])
    return float(dev[order][np.searchsorted(cum, cum[-1] / 2)])


def focal_from_two(vp1, vp2, centre):
    """The focal length (pixels) two vanishing points of square-cornered lines imply, or None if they cannot.

    For two directions at right angles to each other, f^2 = -(v1 - c) . (v2 - c), with c the centre of view. The points
    must lie on either side of the centre.
    """
    d = -((vp1[0] - centre[0]) * (vp2[0] - centre[0]) + (vp1[1] - centre[1]) * (vp2[1] - centre[1]))
    if d <= 0:
        return None
    return math.sqrt(d)


def camera_from(vps, width, height):
    """The stage's one-point camera read from the vanishing points found.

    One point: the horizon runs level through it and it is the vanishing point. Two points on either side of the
    picture's middle: a two-point view; the horizon is the line through them (its height at the middle, and its roll
    in degrees), the stage's vanishing point is the picture's middle (the centre of view, assumed), and the pair gives
    the lens, the focal length in painting pixels. Returns {horizon, vanish, roll, focal, kind} or None.
    """
    if not vps:
        return None
    a = vps[0]
    out = {"horizon": a["y"] / height, "vanish": a["x"] / width, "roll": 0.0, "focal": None, "kind": "one-point"}
    # A lens from two points holds only for two points well out on either side of the middle (walls at right angles,
    # seen at an angle). A point near the middle is the room's one-point vanishing point with some other slant beside it
    # (a stair, a ramp): found 2026-11-21 on a hall of columns, where it gave a lens four times too wide.
    if len(vps) > 1 and min(abs(vps[0]["x"] - width / 2), abs(vps[1]["x"] - width / 2)) >= 0.3 * width:
        b = vps[1]
        cx = width / 2
        f = focal_from_two((a["x"], a["y"]), (b["x"], b["y"]), (cx, height / 2))
        if f is not None:
            left, right = (a, b) if a["x"] < b["x"] else (b, a)
            t = (cx - left["x"]) / (right["x"] - left["x"])
            y = left["y"] + t * (right["y"] - left["y"])
            roll = math.degrees(math.atan2(right["y"] - left["y"], right["x"] - left["x"]))
            out = {"horizon": y / height, "vanish": 0.5, "roll": roll, "focal": f, "kind": "two-point"}
    return out
