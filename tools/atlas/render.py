#!/usr/bin/env python
"""Draw an Atlas spec over the painting the players see (design/atlas.md section 4).

    python tools/atlas/render.py <spec.json>

The spec (written by tools/atlas/atlas.mjs `look`):
    { "out": "<png>", "box": [x0, y0, x1, y1], "width": 1600, "title": "...",
      "layers": [ { "type": "line", "points": [[x, y], ...], "colour": [r, g, b, a], "width": 3, "dash": false },
                  { "type": "polygon", "points": [...], "outline": [...], "fill": [...] | null, "width": 2 },
                  { "type": "dot", "at": [x, y], "r": 9, "fill": [...], "outline": [...], "ringWidth": 2, "text": "3" },
                  { "type": "label", "at": [x, y], "text": "...", "colour": [...], "size": 13, "halo": true, "anchor": "lt" } ] }
All coordinates are map px (1 px = 1 m). Widths and sizes are output px, so a line looks the same at every zoom.
The painting is read through core/picture.py's tile cache (shared with the Map Finder: tools/map-finder/_tiles, cut once per repaint).
"""

from __future__ import annotations

import json
import math
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", ".."))
sys.path.insert(0, os.path.join(_REPO, "tools", "location-sync"))

from core import picture  # noqa: E402

TILES = os.path.join(_REPO, "tools", "map-finder", "_tiles")
TILE = 1000


def font(size, bold=False):
    from PIL import ImageFont

    for name in (("arialbd.ttf" if bold else "arial.ttf"), "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def dashed(draw, pts, colour, width, on=10, off=7):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        length = math.hypot(bx - ax, by - ay)
        if length == 0:
            continue
        t = 0.0
        while t < length:
            t2 = min(length, t + on)
            draw.line([(ax + (bx - ax) * t / length, ay + (by - ay) * t / length), (ax + (bx - ax) * t2 / length, ay + (by - ay) * t2 / length)], fill=tuple(colour), width=width)
            t = t2 + off


def draw(spec):
    from PIL import Image, ImageDraw

    x0, y0, x1, y1 = [float(v) for v in spec["box"]]
    width = int(spec.get("width", 1600))
    scale = width / max(1.0, x1 - x0)
    height = max(1, int(round((y1 - y0) * scale)))
    picture.ensure_tiles(TILES, TILE, log=lambda m: print(m, file=sys.stderr))
    base = picture.tiled_crop((x0, y0, x1, y1), TILES, TILE).resize((width, height), Image.LANCZOS)
    base = Image.blend(base, Image.new("RGB", base.size, (255, 255, 255)), float(spec.get("fade", 0.18)))
    over = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    P = lambda p: ((float(p[0]) - x0) * scale, (float(p[1]) - y0) * scale)

    labels = []
    for item in spec.get("layers", []):
        kind = item.get("type")
        if kind == "line":
            pts = [P(p) for p in item["points"]]
            if len(pts) < 2:
                continue
            if item.get("dash"):
                dashed(d, pts, item.get("colour", [0, 0, 0, 255]), int(item.get("width", 2)))
            else:
                d.line(pts, fill=tuple(item.get("colour", [0, 0, 0, 255])), width=int(item.get("width", 2)), joint="curve")
        elif kind == "polygon":
            pts = [P(p) for p in item["points"]]
            if len(pts) < 3:
                continue
            fill = item.get("fill")
            d.polygon(pts, fill=tuple(fill) if fill else None, outline=tuple(item.get("outline", [0, 0, 0, 255])), width=int(item.get("width", 1)))
        elif kind == "dot":
            cx, cy = P(item["at"])
            r = float(item.get("r", 6))
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=tuple(item.get("fill", [255, 255, 0, 255])), outline=tuple(item.get("outline", [0, 0, 0, 255])), width=int(item.get("ringWidth", 2)))
            if item.get("text"):
                labels.append(((cx, cy), str(item["text"]), (0, 0, 0, 255), 11, True, "mm", True))
        elif kind == "label":
            labels.append((P(item["at"]), str(item["text"]), tuple(item.get("colour", [0, 0, 0, 255])), int(item.get("size", 13)), bool(item.get("halo", True)), item.get("anchor", "lt"), False))

    for (x, y), text, colour, size, halo, anchor, bold in labels:
        f = font(size, bold)
        if halo:
            d.text((x, y), text, font=f, fill=colour, anchor=anchor, stroke_width=3, stroke_fill=(255, 255, 255, 235))
        else:
            d.text((x, y), text, font=f, fill=colour, anchor=anchor)

    out = Image.alpha_composite(base.convert("RGBA"), over).convert("RGB")
    if spec.get("title"):
        bar = Image.new("RGB", (out.width, 26), (245, 240, 228))
        ImageDraw.Draw(bar).text((8, 5), spec["title"], font=font(14, True), fill=(30, 26, 20))
        framed = Image.new("RGB", (out.width, out.height + 26), (245, 240, 228))
        framed.paste(bar, (0, 0))
        framed.paste(out, (0, 26))
        out = framed
    os.makedirs(os.path.dirname(os.path.abspath(spec["out"])), exist_ok=True)
    out.save(spec["out"], quality=90)
    return spec["out"]


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    if not argv:
        print(__doc__)
        return 2
    with open(argv[0], encoding="utf-8") as fh:
        spec = json.load(fh)
    if not picture.available():
        print("the picture of record is not on this disk (%s): no picture" % ", ".join(picture.missing()), file=sys.stderr)
        return 1
    print(draw(spec))
    return 0


if __name__ == "__main__":
    sys.exit(main())
