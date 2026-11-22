#!/usr/bin/env python
"""Draw a contact sheet of the painted map for the Map Finder (design/map-finder.md section 2): the candidates outlined
and numbered, the story's places labelled, the start marked, so Claude can look at the real picture before choosing.

    python tools/map-finder/render.py <spec.json>

The spec (written by tools/map-finder/places.mjs):
    { "out": "<png path>", "box": [x0, y0, x1, y1], "width": 1100,
      "candidates": [{ "n": 1, "ring": [[x, y], ...] }],
      "places": [{ "name": "...", "ring": [[x, y], ...] | null, "point": [x, y] | null }],
      "marker": { "x": ..., "y": ..., "label": "..." } | null,
      "title": "..." }
All coordinates are the campaign map's image px (1 px = 1 m).

The painted map is 12,400 px square and slow to decode whole, so the first run cuts it into 1,000 px tiles under
tools/map-finder/_tiles/ (gitignored) and every later picture reads only the tiles it needs.
"""

from __future__ import annotations

import json
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", ".."))
sys.path.insert(0, os.path.join(_REPO, "tools", "location-sync"))
from core import picture  # noqa: E402  the picture of record: the four quarter tiles the live scene shows

TILES = os.path.join(_HERE, "_tiles")
TILE = 1000
SIZE = 12400

VERMILION = (214, 62, 34)
INK = (36, 31, 22)
TEAL = (29, 90, 99)


def ensure_tiles(tiles=TILES):
    """The tile cache, cut from the picture of record once and again whenever a quarter changes (core/picture.py)."""
    return picture.ensure_tiles(tiles, TILE, log=lambda m: print(m, file=sys.stderr))


def crop(box, tiles=TILES):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(SIZE, x1), min(SIZE, y1)
    return picture.tiled_crop((x0, y0, x1, y1), tiles, TILE), (x0, y0)


def draw(spec):
    from PIL import ImageDraw, ImageFont
    box = spec["box"]
    img, (ox, oy) = crop(box)
    scale = spec.get("width", 1100) / img.width
    img = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))))
    d = ImageDraw.Draw(img, "RGBA")
    try:
        font = ImageFont.truetype("arial.ttf", 15)
        small = ImageFont.truetype("arial.ttf", 12)
    except OSError:
        font = small = ImageFont.load_default()
    to = lambda x, y: ((x - ox) * scale, (y - oy) * scale)

    def label(xy, text, fill, f):
        x, y = xy
        w = d.textlength(text, font=f)
        d.rectangle([x - 2, y - 1, x + w + 2, y + f.size + 2], fill=(255, 250, 235, 215))
        d.text((x, y), text, fill=fill, font=f)

    for p in spec.get("places", []):
        if p.get("ring"):
            pts = [to(x, y) for x, y in p["ring"]]
            d.polygon(pts, outline=TEAL + (255,), fill=TEAL + (40,))
            cx = sum(q[0] for q in pts) / len(pts)
            cy = sum(q[1] for q in pts) / len(pts)
        elif p.get("point"):
            cx, cy = to(*p["point"])
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=TEAL + (255,))
        else:
            continue
        label((cx + 4, cy + 4), p.get("name") or "", TEAL, small)
    for c in spec.get("candidates", []):
        pts = [to(x, y) for x, y in c["ring"]]
        d.polygon(pts, outline=VERMILION + (255,), fill=VERMILION + (60,), width=3)
        cx = sum(q[0] for q in pts) / len(pts)
        cy = sum(q[1] for q in pts) / len(pts)
        n = str(c["n"])
        r = 11
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=VERMILION + (255,))
        d.text((cx - d.textlength(n, font=font) / 2, cy - 9), n, fill=(255, 255, 255), font=font)
    m = spec.get("marker")
    if m:
        x, y = to(m["x"], m["y"])
        d.polygon([(x, y - 12), (x + 9, y + 6), (x - 9, y + 6)], fill=INK + (255,))
        if m.get("label"):
            label((x + 10, y - 8), m["label"], INK, font)
    if spec.get("title"):
        label((8, 8), spec["title"], INK, font)
    # A 100 m bar, so distances can be read off the picture.
    bar = 100 * scale
    d.rectangle([10, img.height - 22, 10 + bar, img.height - 16], fill=INK + (255,))
    label((14 + bar, img.height - 28), "100 m", INK, small)
    os.makedirs(os.path.dirname(os.path.abspath(spec["out"])), exist_ok=True)
    img.save(spec["out"])
    return spec["out"]


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    if not argv:
        print(__doc__)
        return 2
    with open(argv[0], encoding="utf-8") as fh:
        spec = json.load(fh)
    if not picture.available():
        print("the picture of record is not here (%s): no picture" % ", ".join(picture.missing()), file=sys.stderr)
        return 1
    ensure_tiles()
    print(draw(spec))
    return 0


if __name__ == "__main__":
    sys.exit(main())
