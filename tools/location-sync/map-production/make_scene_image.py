#!/usr/bin/env python
"""Make the module's fallback Campaign Map picture from the picture of record.

    python tools/location-sync/map-production/make_scene_image.py           write it, and the record of what it was made from
    python tools/location-sync/map-production/make_scene_image.py --check   exit 1 if it was made from an older picture

The live Campaign Map scene is four quarter tiles uploaded by hand to the Foundry data root (data/map/campaign-map.json's
image.parts, `served`). A world that builds the hub itself -- the local test world, the playtest rig -- uses this smaller
copy instead: module/blank-inheritance/assets/scenes/campaign-map.webp, half size (6,200 px), stretched over the same
12,400 px scene. Until 2026-11-21 it was a hand-made copy of the 14 September export, older than her edits (bi-s1l);
now it is made here, and scene-image.json records the quarters it was made from so a test can tell when it falls behind.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(_REPO, "tools", "location-sync"))

from core import picture  # noqa: E402

OUT = os.path.join(_REPO, "module", "blank-inheritance", "assets", "scenes", "campaign-map.webp")
RECORD = os.path.join(_HERE, "scene-image.json")
SIZE = 6200
QUALITY = 85


def sources(manifest=None):
    return {p["id"]: p["sha256"] for p in picture.parts(manifest)}


def make(out=OUT, record=RECORD, size=SIZE, quality=QUALITY):
    from PIL import Image

    manifest = picture.load_manifest()
    problems = picture.verify(manifest)
    if problems:
        raise picture.PictureError("; ".join(problems))
    sheet = picture.full(manifest)
    small = sheet.resize((size, size), Image.LANCZOS)
    small.save(out, "WEBP", quality=quality, method=6)
    with open(out, "rb") as fh:
        digest = hashlib.sha256(fh.read()).hexdigest()
    doc = {
        "note": "What module/blank-inheritance/assets/scenes/campaign-map.webp was made from (make_scene_image.py). Never hand-edited.",
        "sources": sources(manifest),
        "size": size,
        "quality": quality,
        "sha256": digest,
    }
    with open(record, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=2)
        fh.write("\n")
    return doc


def check(record=RECORD):
    """[] or why the fallback picture is behind the picture of record."""
    if not os.path.exists(record):
        return ["no record of what the fallback picture was made from: run make_scene_image.py"]
    with open(record, encoding="utf-8") as fh:
        doc = json.load(fh)
    problems = []
    if doc.get("sources") != sources():
        problems.append("the fallback picture was made from older quarters than the picture of record: run make_scene_image.py")
    if os.path.exists(OUT):
        with open(OUT, "rb") as fh:
            if hashlib.sha256(fh.read()).hexdigest() != doc.get("sha256"):
                problems.append("the fallback picture is not the file make_scene_image.py wrote")
    else:
        problems.append("the fallback picture is missing: %s" % OUT)
    return problems


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)
    if args.check:
        problems = check()
        for p in problems:
            print(p)
        return 1 if problems else 0
    doc = make()
    print("wrote %s (%d px, %.1f MB) from quarters %s" % (os.path.relpath(OUT, _REPO), doc["size"], os.path.getsize(OUT) / 1e6, ", ".join(sorted(doc["sources"]))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
