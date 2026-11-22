#!/usr/bin/env python
"""Export what each building on the campaign map is USED for, beside the buildings index.

    python tools/location-sync/export_building_uses.py              write data/map/building-uses.json
    python tools/location-sync/export_building_uses.py --check      exit 1 if that file is not what the store gives now
    python tools/location-sync/export_building_uses.py --stats      print what would be written, write nothing

Why (design/map-finder.md section 1): the buildings index says what a building IS (OSM `building=*`: house, commercial,
retail...), not what happens inside it, and a scene needs the second: a bar, a clinic, a shrine, a convenience store. The
store holds that as OpenStreetMap tags, in three places, and this joins each to the buildings the index already has:

    on the building    a building that carries amenity/shop/tourism/... itself              source "building"
    a point inside     a shop or amenity mapped as a point within the footprint             source "inside"
    its grounds        a building whose middle lies in a tagged area (a temple's grounds,   source "grounds"
                       a school's site, a hospital's campus)

The first found wins, in that order; among grounds, the smallest area. A real business's NAME is never copied: these are
real shops in a real city, and the story's places are its own. Only the use (`amenity=pub`), and the storeys if tagged.

Format (version 1; data/schema/building-uses.schema.json): { "$schema": ..., "kind": "building-uses", "version": 1, "uses": { "<building id>": ["amenity=pub", "inside", 3|null], ... } }
Only buildings in data/map/buildings-index.json are listed, so the two files always agree on which buildings exist.
"""

from __future__ import annotations

import argparse
import json
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", ".."))
for p in (_HERE, os.path.join(_REPO, "tools", "city-map")):
    if p not in sys.path:
        sys.path.insert(0, p)

STORE = os.path.join(_REPO, "data", "map", "kurose.gpkg")
INDEX = os.path.join(_REPO, "data", "map", "buildings-index.json")
OUTPUT = os.path.join(_REPO, "data", "map", "building-uses.json")
VERSION = 1

#: The tag keys that say what a place is used for, most telling first.
USE_KEYS = ("amenity", "shop", "tourism", "healthcare", "craft", "office", "leisure", "club")
#: Uses that say nothing about a building inside them (a car park, a park, a pitch): never a building's use.
NOT_A_USE = {
    "amenity=parking", "amenity=bicycle_parking", "amenity=motorcycle_parking", "amenity=parking_space", "amenity=parking_entrance",
    "amenity=bench", "amenity=vending_machine", "amenity=waste_basket", "amenity=fountain", "amenity=shelter", "amenity=atm",
    "amenity=bicycle_rental", "amenity=telephone", "amenity=drinking_water", "amenity=recycling",
    "leisure=park", "leisure=garden", "leisure=pitch", "leisure=playground", "leisure=nature_reserve", "leisure=common",
    "leisure=track", "leisure=dog_park", "leisure=picnic_table", "leisure=slipway", "leisure=marina", "leisure=golf_course",
}
#: A tagged area larger than this is a district, not a building's grounds.
MAX_GROUNDS_M2 = 250_000


def use_of(tags):
    """The first telling `key=value` in a tag dict, or None."""
    for key in USE_KEYS:
        value = tags.get(key)
        if not value or value in ("yes", "no"):
            continue
        use = "%s=%s" % (key, str(value).split(";")[0].strip())
        if use not in NOT_A_USE:
            return use
    return None


def levels_of(tags):
    try:
        n = int(float(str(tags.get("building:levels", "")).split(";")[0]))
        return n if 0 < n < 200 else None
    except ValueError:
        return None


def decode_index(doc):
    """buildings-index.json -> {id: [(x, y), ...]} in image px (the same decoding as core/buildings-index.mjs)."""
    out = {}
    for row in doc["buildings"]:
        flat = row[4]
        x, y = flat[0], flat[1]
        ring = [(x, y)]
        for i in range(2, len(flat), 2):
            x += flat[i]
            y += flat[i + 1]
            ring.append((x, y))
        out[row[0]] = ring
    return out


def join(index_rings, features, to_px):
    """The uses, as {id: [use, source, levels]}. `features` are (id, tags, shapely geometry in store coordinates)."""
    from shapely.geometry import Point, Polygon
    from shapely.strtree import STRtree

    ids = sorted(index_rings)
    polys = [Polygon(index_rings[i]) for i in ids]
    centres = [p.representative_point() for p in polys]
    by_poly = STRtree(polys)
    by_centre = STRtree(centres)
    found = {}
    grounds = {}                                  # id -> (area, use, levels)
    for fid, tags, geom in features:
        use = use_of(tags)
        if use is None or geom is None:
            continue
        levels = levels_of(tags)
        if tags.get("building"):
            if fid in index_rings:
                found[fid] = [use, "building", levels]
            continue
        if geom.geom_type == "Point":
            x, y = to_px(geom.x, geom.y)
            pt = Point(x, y)
            for k in by_poly.query(pt):
                if polys[k].contains(pt) and ids[k] not in found:
                    found[ids[k]] = [use, "inside", levels]
            continue
        if geom.geom_type in ("Polygon", "MultiPolygon"):
            parts = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
            for part in parts:
                area_poly = Polygon([to_px(x, y) for x, y in part.exterior.coords])
                if not area_poly.is_valid:
                    area_poly = area_poly.buffer(0)
                if area_poly.area > MAX_GROUNDS_M2 or area_poly.area <= 0:
                    continue
                for k in by_centre.query(area_poly):
                    if area_poly.contains(centres[k]):
                        best = grounds.get(ids[k])
                        if best is None or area_poly.area < best[0]:
                            grounds[ids[k]] = (area_poly.area, use, levels)
    for bid, (_, use, _levels) in grounds.items():
        if bid not in found:
            found[bid] = [use, "grounds", None]
    return found


def collect(store_path=STORE, index_path=INDEX):
    from citymap.store import gpkg
    from core.georef import MapGeoref

    georef = MapGeoref.load()
    with open(index_path, encoding="utf-8") as fh:
        rings = decode_index(json.load(fh))
    conn = gpkg.connect(store_path)
    try:
        rows = gpkg.query_features_bbox(conn, -1e12, -1e12, 1e12, 1e12)
    finally:
        conn.close()
    features = []
    for kw in rows:
        tags = kw.get("tags") or {}
        if isinstance(tags, str):
            tags = json.loads(tags)
        if use_of(tags) is None:
            continue
        features.append((kw["id"], tags, kw["geom"]))
    return join(rings, features, georef.source_to_image_px)


def document(uses):
    return {"$schema": "../schema/building-uses.schema.json", "kind": "building-uses", "version": VERSION, "uses": {k: uses[k] for k in sorted(uses)}}


def serialise(doc):
    return json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--stats", action="store_true")
    ap.add_argument("--out", default=OUTPUT)
    args = ap.parse_args(argv)
    uses = collect()
    text = serialise(document(uses))
    by_source = {}
    for use, source, _ in uses.values():
        by_source[source] = by_source.get(source, 0) + 1
    print("%d buildings with a use (%s), %.2f MB" % (len(uses), ", ".join("%s %d" % kv for kv in sorted(by_source.items())), len(text.encode("utf-8")) / 1e6))
    if args.stats:
        return 0
    if args.check:
        try:
            have = open(args.out, encoding="utf-8").read()
        except OSError:
            have = ""
        if have != text:
            print("%s is not what the store gives now: run python tools/location-sync/export_building_uses.py" % os.path.relpath(args.out, _REPO), file=sys.stderr)
            return 1
        print("%s is current" % os.path.relpath(args.out, _REPO))
        return 0
    with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    print("wrote %s" % os.path.relpath(args.out, _REPO))
    return 0


if __name__ == "__main__":
    sys.exit(main())
