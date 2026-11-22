#!/usr/bin/env python
"""Measure every road and rail line of the travel graph against the painting: where does one run across open sea?

    python tools/location-sync/sea_roads.py              write data/map/sea-roads.json
    python tools/location-sync/sea_roads.py --stats      print what it found, write nothing

Why (bi-rkz, design/atlas.md section 6): the travel graph is exported from OpenStreetMap and the map's operation log, the painting is hand-made, and
on 2026-11-21 the graph still ran roads straight across water the painting shows as open sea -- streets of land the map returned to the sea, and
crossings with no bridge painted. Ingram saw them at once: "There's a bunch of orange lines there that make no sense, they are out in the water..."
A token can be routed along any of them. The land grid (25 m cells) cannot tell a painted bridge from a ghost road, so this reads the painting
itself, the picture of record (core/picture.py), at 2 m:

  a pixel is WATER when it is bluer than it is red and bright (landmask.py's own rule), DARK (ignored) when it is ink -- the printed grid,
  its numbers, a shadow -- and LAND otherwise (tan ground, a cream road, a painted bridge, a breakwater);
  a point on a road is OPEN SEA when, of the pixels round it in a 14 m square, nearly all that are not ink are water, AND the land grid
  (25 m cells, landmask.py's majority vote over the same painting) calls it water too -- without that second test the blue-grey hill
  shading of the mountains reads as sea in places (found on the first run, 2026-11-21: a scatter of "sea" roads up the Rail Cut).

A stretch of open sea along one edge (two consecutive nodes of a way) of 20 m or more is a run. data/map/sea-roads.json lists every run, with the
edge's two node ids and positions, so `npm run atlas -- road cut-sea` can cut exactly those edges (data/map/travel-edits.json) and the Atlas check
can say which are still ridden. Generated; never hand-edited. Regenerate after a repaint or a re-export.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", ".."))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

from core import picture  # noqa: E402

GRAPH = os.path.join(_REPO, "data", "map", "travel-graph.json")
LAND_GRID = os.path.join(_REPO, "data", "map", "land-grid.json")
OUTPUT = os.path.join(_REPO, "data", "map", "sea-roads.json")
VERSION = 1
CELL = 2             # px (1 px = 1 m) per audit cell
WINDOW = 7           # cells across the square read round each sample: 14 m
SEA_FRACTION = 0.9   # this share of the non-ink pixels in the square must be water
STEP = 2.0           # px between samples along an edge
MIN_RUN_M = 20.0     # a shorter stretch over water is a quay edge or a bridge's shoulder, not a road at sea
BLUE_EXCESS = 3      # landmask.py's WATER_BLUE_EXCESS
MIN_BRIGHTNESS = 140  # landmask.py's WATER_MIN_BRIGHTNESS


def cell_counts(manifest=None):
    """Two (rows, cols) uint8 arrays over the whole sheet at CELL px: how many WATER and how many LAND pixels each cell holds."""
    import numpy as np

    width, height = picture.size(manifest)
    cols, rows = width // CELL, height // CELL
    water = np.zeros((rows, cols), dtype=np.uint8)
    land = np.zeros((rows, cols), dtype=np.uint8)
    for part in picture.parts(manifest):
        x0, y0, x1, y1 = part["box"]
        rgb = np.asarray(picture._part_image(part), dtype=np.int16)
        red, blue = rgb[:, :, 0], rgb[:, :, 2]
        bright = rgb.max(axis=2)
        is_water = ((blue - red) >= BLUE_EXCESS) & (bright >= MIN_BRIGHTNESS)
        is_land = (~is_water) & (bright >= MIN_BRIGHTNESS)
        h, w = is_water.shape
        h2, w2 = h // CELL * CELL, w // CELL * CELL
        fold = lambda m: m[:h2, :w2].reshape(h2 // CELL, CELL, w2 // CELL, CELL).sum(axis=(1, 3)).astype(np.uint8)
        water[y0 // CELL:(y0 + h2) // CELL, x0 // CELL:(x0 + w2) // CELL] = fold(is_water)
        land[y0 // CELL:(y0 + h2) // CELL, x0 // CELL:(x0 + w2) // CELL] = fold(is_land)
        picture._OPEN.pop(part["file"], None)
    return water, land


class LandGrid:
    """data/map/land-grid.json, asked "is (x, y) water?" (None outside the grid)."""

    def __init__(self, doc):
        self.cols, self.rows, self.step = int(doc["cols"]), int(doc["rows"]), float(doc["step"])
        self.x0 = float(doc["origin"][0]) - self.step / 2.0
        self.y0 = float(doc["origin"][1]) - self.step / 2.0
        bits = bytearray()
        for value, length in doc["runs"]:
            bits.extend([int(value)] * int(length))
        self.bits = bits

    @classmethod
    def load(cls, path=LAND_GRID):
        with open(path, encoding="utf-8") as fh:
            return cls(json.load(fh))

    def is_water(self, x, y):
        c, r = int((x - self.x0) // self.step), int((y - self.y0) // self.step)
        if c < 0 or r < 0 or c >= self.cols or r >= self.rows:
            return None
        return self.bits[r * self.cols + c] == 1


class SeaTest:
    """Is a point open sea? Integral images of the cell counts make each question four lookups."""

    def __init__(self, water, land, grid=None):
        import numpy as np

        self.grid = grid
        self.rows, self.cols = water.shape
        self.iw = np.pad(water.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        self.il = np.pad(land.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        self.half = WINDOW // 2

    def _sum(self, table, r0, c0, r1, c1):
        return int(table[r1, c1] - table[r0, c1] - table[r1, c0] + table[r0, c0])

    def fraction(self, x, y):
        cx, cy = int(x // CELL), int(y // CELL)
        r0, r1 = max(0, cy - self.half), min(self.rows, cy + self.half + 1)
        c0, c1 = max(0, cx - self.half), min(self.cols, cx + self.half + 1)
        if r1 <= r0 or c1 <= c0:
            return None
        w = self._sum(self.iw, r0, c0, r1, c1)
        lnd = self._sum(self.il, r0, c0, r1, c1)
        return None if w + lnd == 0 else w / float(w + lnd)

    def is_sea(self, x, y):
        if self.grid is not None and self.grid.is_water(x, y) is not True:
            return False
        f = self.fraction(x, y)
        return f is not None and f >= SEA_FRACTION


def runs_along(test, a, b, step=STEP):
    """[(start_m, end_m)] stretches of open sea along the straight edge a -> b."""
    length = math.hypot(b[0] - a[0], b[1] - a[1])
    n = max(1, int(math.ceil(length / step)))
    out, start = [], None
    for i in range(n + 1):
        t = i / float(n)
        here = test.is_sea(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        d = length * t
        if here and start is None:
            start = d
        elif not here and start is not None:
            out.append((start, d))
            start = None
    if start is not None:
        out.append((start, length))
    return out


def audit(graph, test, min_run=MIN_RUN_M):
    rail = set(map(str, graph.get("railWayIds", [])))
    xy = graph["nodeXy"]
    found = []
    for way, nodes in graph["wayNodes"].items():
        for i in range(1, len(nodes)):
            a, b = xy.get(str(nodes[i - 1])), xy.get(str(nodes[i]))
            if not a or not b:
                continue
            runs = [r for r in runs_along(test, a, b) if r[1] - r[0] >= min_run]
            if not runs:
                continue
            sea = sum(r[1] - r[0] for r in runs)
            longest = max(runs, key=lambda r: r[1] - r[0])
            length = math.hypot(b[0] - a[0], b[1] - a[1])
            mid = (longest[0] + longest[1]) / 2.0 / length if length else 0.5
            found.append({
                "way": str(way),
                "cls": graph.get("wayClass", {}).get(way),
                "rail": str(way) in rail,
                "nodes": [str(nodes[i - 1]), str(nodes[i])],
                "edge": [[round(a[0], 2), round(a[1], 2)], [round(b[0], 2), round(b[1], 2)]],
                "seaMetres": round(sea, 1),
                "edgeMetres": round(length, 1),
                "at": [round(a[0] + (b[0] - a[0]) * mid, 1), round(a[1] + (b[1] - a[1]) * mid, 1)],
            })
    found.sort(key=lambda r: -r["seaMetres"])
    return found


def document(runs, manifest=None):
    return {
        "$schema": "../schema/sea-roads.schema.json",
        "kind": "sea-roads",
        "version": VERSION,
        "note": "Generated by tools/location-sync/sea_roads.py from the picture of record and travel-graph.json; never hand-edited.",
        "picture": picture.identity(manifest),
        "rule": {"cellPx": CELL, "windowCells": WINDOW, "seaFraction": SEA_FRACTION, "stepPx": STEP, "minRunMetres": MIN_RUN_M},
        "runs": runs,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--stats", action="store_true")
    args = parser.parse_args(argv)
    manifest = picture.load_manifest()
    with open(GRAPH, encoding="utf-8") as fh:
        graph = json.load(fh)
    test = SeaTest(*cell_counts(manifest), grid=LandGrid.load())
    runs = audit(graph, test)
    total = sum(r["seaMetres"] for r in runs)
    print("%d edges run across open sea for %d m in all (longest %d m); rail edges among them: %d"
          % (len(runs), total, runs[0]["seaMetres"] if runs else 0, sum(1 for r in runs if r["rail"])))
    if args.stats:
        for r in runs[:25]:
            print("  %6.0f m of %6.0f m  %-10s %-24s at %s" % (r["seaMetres"], r["edgeMetres"], r["cls"], r["way"], r["at"]))
        return 0
    with open(OUTPUT, "w", encoding="utf-8") as fh:
        json.dump(document(runs, manifest), fh, indent=1)
        fh.write("\n")
    print("wrote %s" % os.path.relpath(OUTPUT, _REPO))
    return 0


if __name__ == "__main__":
    sys.exit(main())
