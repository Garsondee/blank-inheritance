"""The contact sheet: every proposal drawn over the painting, six panels and a page of notes.

1 Lines and vanishing points, the horizon proposed (solid) against the hand-set rig (dashed).
2 The floor mask, its far edge, and the rig's front of the floor.
3 Lamp candidates (circles) against the hand-placed lights (crosses).
4 Shape candidates as boxes, drawn in the stage's own perspective, against the hand-drawn occluders (dashed).
5 Judged: the result after pass 2, with a floor grid in the judged perspective.
6 The numbers, and every correction with its reason.
"""

import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from . import rig as rigmod

PW, PH = 960, 480
HAND = (230, 80, 230)      # magenta, BGR: anything set by hand in stages.json
MACHINE = (40, 170, 255)   # orange: the machine's proposal
SECOND = (255, 200, 60)    # cyan-ish: a second vanishing point
JUDGED = (90, 230, 120)    # green: after the judging pass
INK = (235, 235, 235)


def _font(size):
    for name in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _px(f, w=PW, h=PH):
    return int(round(f[0] * w)), int(round(f[1] * h))


def dashed(img, p, q, colour, thick=2, dash=14):
    d = math.dist(p, q)
    if d == 0:
        return
    n = max(1, int(d // dash))
    for i in range(0, n, 2):
        a = (p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)
        b = (p[0] + (q[0] - p[0]) * min(n, i + 1) / n, p[1] + (q[1] - p[1]) * min(n, i + 1) / n)
        cv2.line(img, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), colour, thick, cv2.LINE_AA)


def _dim(base, k=0.55):
    return (base.astype(np.float32) * k).astype(np.uint8)


def _vp_marker(img, fx, fy, colour, label):
    x, y = fx * PW, fy * PH
    inside = 0 <= x < PW and 0 <= y < PH
    cx, cy = int(min(max(x, 12), PW - 12)), int(min(max(y, 12), PH - 12))
    if inside:
        cv2.circle(img, (cx, cy), 9, colour, 2, cv2.LINE_AA)
        cv2.line(img, (cx - 14, cy), (cx + 14, cy), colour, 1, cv2.LINE_AA)
        cv2.line(img, (cx, cy - 14), (cx, cy + 14), colour, 1, cv2.LINE_AA)
    else:
        cv2.drawMarker(img, (cx, cy), colour, cv2.MARKER_TRIANGLE_UP, 18, 2)
    return (cx + 12, cy - 20, label, colour)


def panel_lines(base, segs, kinds, vps, hand, machine_cam, size):
    img = _dim(base)
    w, h = size
    sx, sy = PW / w, PH / h
    labels = []
    vp_masks = [v["inliers"] for v in vps]
    for i, (x1, y1, x2, y2) in enumerate(segs):
        p, q = (int(x1 * sx), int(y1 * sy)), (int(x2 * sx), int(y2 * sy))
        if vp_masks and vp_masks[0][i]:
            cv2.line(img, p, q, MACHINE, 2, cv2.LINE_AA)
        elif len(vp_masks) > 1 and vp_masks[1][i]:
            cv2.line(img, p, q, SECOND, 2, cv2.LINE_AA)
        elif kinds[i] == "v":
            cv2.line(img, p, q, (90, 140, 90), 1, cv2.LINE_AA)
        elif kinds[i] == "h":
            cv2.line(img, p, q, (140, 110, 80), 1, cv2.LINE_AA)
        else:
            cv2.line(img, p, q, (110, 110, 110), 1, cv2.LINE_AA)
    # Hand rig: horizon and vanishing point, dashed.
    hy = int(hand["horizon"] * PH)
    dashed(img, (0, hy), (PW, hy), HAND, 2)
    hx = int((hand.get("vanish") or 0.5) * PW)
    dashed(img, (hx, hy - 40), (hx, hy + 40), HAND, 2, 8)
    labels.append((8, hy - 24, f"hand horizon {hand['horizon']:.3f}", HAND))
    if machine_cam.get("horizon") is not None:
        my = int(machine_cam["horizon"] * PH)
        cv2.line(img, (0, my), (PW, my), MACHINE, 2, cv2.LINE_AA)
        labels.append((8, my + 4, f"machine horizon {machine_cam['horizon']:.3f}", MACHINE))
    for k, v in enumerate(vps):
        labels.append(_vp_marker(img, v["x"] / w, v["y"] / h, MACHINE if k == 0 else SECOND, f"VP{k + 1}"))
    return img, labels


def panel_floor(base, mask, far_row, hand, colour=MACHINE):
    img = _dim(base, 0.6)
    m = cv2.resize(mask.astype(np.uint8), (PW, PH), interpolation=cv2.INTER_NEAREST) > 0
    tint = np.zeros_like(img)
    tint[:] = (170, 150, 40)
    img[m] = (0.55 * img[m] + 0.45 * tint[m]).astype(np.uint8)
    edges = cv2.Canny(m.astype(np.uint8) * 255, 50, 150)
    img[edges > 0] = colour
    labels = []
    if far_row is not None:
        y = int(far_row * PH)
        cv2.line(img, (0, y), (PW, y), colour, 1, cv2.LINE_AA)
        labels.append((PW - 230, y - 22, f"floor's far edge {far_row:.3f}", colour))
    fy = int(hand["floorFront"] * PH)
    dashed(img, (0, fy), (PW, fy), HAND, 2)
    labels.append((PW - 260, fy - 22, f"hand floorFront {hand['floorFront']:.3f}", HAND))
    return img, labels


def panel_lamps(base, cands, lights, pairs):
    img = _dim(base, 0.5)
    labels = []
    for c in cands:
        x, y = _px(c["at"])
        r = max(7, int(math.sqrt(c["area"]) * PW * 0.6))
        col = {"lamp": MACHINE, "window": (230, 230, 230), "pool": (150, 150, 150)}[c["kind"]]
        if c["kind"] == "pool":
            for a in range(0, 360, 30):
                cv2.ellipse(img, (x, y), (r, r), 0, a, a + 15, col, 1, cv2.LINE_AA)
        else:
            cv2.circle(img, (x, y), r, col, 2, cv2.LINE_AA)
        fill = tuple(int(v) for v in c["colour"][::-1])
        cv2.circle(img, (x, y), 5, fill, -1, cv2.LINE_AA)
        labels.append((x + r + 2, y - 10, c["id"] + ("" if c["kind"] == "lamp" else " " + c["kind"]), col))
    for l in lights:
        x, y = _px(l["at"])
        cv2.drawMarker(img, (x, y), HAND, cv2.MARKER_TILTED_CROSS, 18, 2)
        bx, by = _px((l["at"][0], l["below"])) if l.get("below") is not None else (x, y)
        dashed(img, (x, y), (bx, by), HAND, 1, 6)
        labels.append((x - 40, y + 10, l.get("id", ""), HAND))
    for c, l, _ in pairs:
        cv2.line(img, _px(c["at"]), _px(l["at"]), (255, 255, 255), 1, cv2.LINE_AA)
    return img, labels


def draw_box(img, rig, box, colour, label=None, labels=None):
    pts = rigmod.box_corners(rig, box)
    if not pts:
        return
    p = [_px(q) for q in pts]
    front, back = p[:4], p[4:]
    for i in range(4):
        cv2.line(img, back[i], back[(i + 1) % 4], tuple(int(c * 0.6) for c in colour), 1, cv2.LINE_AA)
        cv2.line(img, front[i], back[i], tuple(int(c * 0.8) for c in colour), 1, cv2.LINE_AA)
    cv2.polylines(img, [np.array(front, np.int32)], True, colour, 2, cv2.LINE_AA)
    if label and labels is not None:
        labels.append((front[3][0] + 4, front[3][1] - 22, label, colour))


def panel_shapes(base, shapes, occluders, rig):
    img = _dim(base, 0.55)
    labels = []
    for o in occluders:
        poly = [_px(q) for q in o["poly"]]
        for i in range(len(poly)):
            dashed(img, poly[i], poly[(i + 1) % len(poly)], HAND, 2, 10)
        labels.append((poly[0][0] + 4, poly[0][1] + 4, f"hand occluder: {o['id']}", HAND))
    for s in shapes:
        draw_box(img, rig, s, MACHINE, s["id"] + (" (cut by frame)" if s.get("cut") else ""), labels)
    return img, labels


def floor_grid(img, rig, colour=(200, 200, 200)):
    """Lines along the floor towards the vanishing point and across it at even depths: what the stage believes."""
    for X in range(-3000, 3001, 300):
        a, b = rig.fraction_of(X, 0), rig.fraction_of(X, -9000)
        cv2.line(img, _px(a), _px(b), colour, 1, cv2.LINE_AA)
    for Z in (0, -500, -1000, -2000, -3500, -6000, -9000):
        a, b = rig.fraction_of(-3000, Z), rig.fraction_of(3000, Z)
        cv2.line(img, _px(a), _px(b), colour, 1, cv2.LINE_AA)


def card_outline(img, rig, at, scale, colour, dash=False, grow=False, w=280, h=468):
    """A card standing at a point of the painting, at a card scale: its outline, as the stage's camera draws it
    (`grow`: with the stage's easing that keeps far cards from shrinking as fast, as Stagecraft draws them)."""
    p = rig.standing(at)
    if not p:
        return
    X, Z = p
    if grow:
        scale *= rigmod.depth_grow(rig, Z)
    half = w * scale / 2
    corners = [rig.fraction_of_point(X - half, 0, Z), rig.fraction_of_point(X + half, 0, Z),
               rig.fraction_of_point(X + half, h * scale, Z), rig.fraction_of_point(X - half, h * scale, Z)]
    pts = [_px(c) for c in corners]
    for i in range(4):
        if dash:
            dashed(img, pts[i], pts[(i + 1) % 4], colour, 1, 6)
        else:
            cv2.line(img, pts[i], pts[(i + 1) % 4], colour, 2, cv2.LINE_AA)


def panel_judged(base, judged, mask, rig, marks=(), house=None, life=None):
    img = _dim(base, 0.6)
    m = cv2.resize(mask.astype(np.uint8), (PW, PH), interpolation=cv2.INTER_NEAREST) > 0
    overlay = img.copy()
    floor_grid(overlay, rig, (120, 220, 150))
    img[m] = overlay[m]
    edges = cv2.Canny(m.astype(np.uint8) * 255, 50, 150)
    img[edges > 0] = JUDGED
    hy = int(judged["camera"]["horizon"] * PH)
    cv2.line(img, (0, hy), (PW, hy), JUDGED, 1, cv2.LINE_AA)
    labels = [(8, hy - 22, f"horizon {judged['camera']['horizon']:.3f}", JUDGED)]
    for s in judged["shapes"]:
        draw_box(img, rig, s, JUDGED if s["by"] == "judged" else MACHINE, s.get("name") or s["id"], labels)
    for l in judged["lamps"]:
        if l.get("kind") == "pool":
            continue
        x, y = _px(l["at"])
        cv2.circle(img, (x, y), 8, tuple(int(v) for v in l["colour"][::-1]), -1, cv2.LINE_AA)
        cv2.circle(img, (x, y), 9, JUDGED if l["by"] == "judged" else MACHINE, 2, cv2.LINE_AA)
    for mk in marks:
        if house:
            card_outline(img, rig, mk["at"], house, (255, 255, 255), grow=True)
        if life:
            card_outline(img, rig, mk["at"], life, (255, 255, 255), dash=True)
    return img, labels


def _text(draw, labels, ox, oy, font):
    for x, y, t, col in labels:
        rgb = (col[2], col[1], col[0])
        draw.text((ox + x + 1, oy + y + 1), t, font=font, fill=(0, 0, 0))
        draw.text((ox + x, oy + y), t, font=font, fill=rgb)


def compose(path, title, subtitle, panels, notes, changes=()):
    """panels: five (image, labels, caption) tuples; notes: the measurements, in the sixth panel; changes: the
    judging pass's corrections, in a band across the foot of the sheet that grows to fit them."""
    head = 78
    wrapped = [c for line in changes for c in _wrap(line, 250)]
    band = 0 if not wrapped else 48 + 18 * len(wrapped)
    W, H = PW * 2 + 30, head + (PH + 40) * 3 + 10 + band
    page = Image.new("RGB", (W, H), (22, 22, 26))
    d = ImageDraw.Draw(page)
    d.text((14, 10), title, font=_font(30), fill=(240, 240, 240))
    d.text((14, 48), subtitle, font=_font(17), fill=(170, 170, 170))
    small, cap = _font(15), _font(17)
    for i, (img, labels, caption) in enumerate(panels):
        col, row = i % 2, i // 2
        ox, oy = 10 + col * (PW + 10), head + row * (PH + 40)
        d.text((ox, oy + 6), f"{i + 1}  {caption}", font=cap, fill=(220, 220, 220))
        page.paste(Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)), (ox, oy + 32))
        _text(d, labels, ox, oy + 32, small)
    ox, oy = 10 + PW + 10, head + 2 * (PH + 40)
    d.text((ox, oy + 6), "6  What was measured", font=cap, fill=(220, 220, 220))
    d.rectangle([ox, oy + 32, ox + PW, oy + 32 + PH], fill=(30, 30, 36))
    y = oy + 40
    nf = _font(14)
    for line in notes:
        for chunk in _wrap(line, 128):
            if y > oy + 32 + PH - 18:
                break
            d.text((ox + 10, y), chunk, font=nf, fill=(210, 210, 210) if not line.startswith("  ") else (160, 200, 170))
            y += 18
    if wrapped:
        oy = head + (PH + 40) * 3
        d.text((10, oy + 6), "7  What I changed by eye (pass 2), and why", font=cap, fill=(220, 220, 220))
        d.rectangle([10, oy + 32, W - 10, H - 10], fill=(30, 30, 36))
        y = oy + 40
        for chunk in wrapped:
            d.text((20, y), chunk, font=nf, fill=(160, 200, 170) if chunk.startswith(" ") else (210, 210, 210))
            y += 18
    os.makedirs(os.path.dirname(path), exist_ok=True)
    page.save(path, quality=88)


def _wrap(text, n):
    words, line, out = text.split(" "), "", []
    indent = "    " if text.startswith("  ") else "  "
    for w in words:
        if len(line) + len(w) + 1 > n and line.strip():
            out.append(line)
            line = indent + w
        else:
            line = (line + " " + w) if line else w
    out.append(line)
    return out
