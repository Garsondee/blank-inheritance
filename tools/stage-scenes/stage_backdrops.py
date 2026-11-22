"""Stage the backdrop library into the Foundry module (design/improv-kit.md section 1).

`data/campaign/backdrops.json` lists the unused scene paintings the GM can make a scene from at the table. Each master is
a multi-megabyte PNG in artwork/in-tray/; a Foundry scene needs a WebP in the module, and the Book's picker a small
thumbnail. This writes, for every backdrop:

    module/blank-inheritance/assets/backdrops/<id>.webp         long edge 1920 (the same as every scene backdrop)
    module/blank-inheritance/assets/backdrops/<id>-thumb.webp   long edge 360, for the picker
    module/blank-inheritance/assets/backdrops/sizes.json        { id: [width, height] } of the staged pictures
    module/blank-inheritance/assets/people/<id>.webp            the portraits for someone made at the table, and index.json

The folder is gitignored (the masters are not in git either); `npm run deploy`'s art step runs this, so a backdrop is on
the server before anyone picks it. A picture already staged and newer than its master is left alone.

Usage:
    python tools/stage-scenes/stage_backdrops.py            # stage what is missing or stale
    python tools/stage-scenes/stage_backdrops.py --check    # report, write nothing (exit 1 if a master is missing)
"""

from __future__ import annotations

import argparse
import json
import os
import sys

from PIL import Image

MAX_EDGE = 1920
THUMB_EDGE = 360
WEBP_QUALITY = 86

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEFAULT_CATALOGUE = os.path.join(REPO_ROOT, "data", "campaign", "backdrops.json")
DEFAULT_OUT = os.path.join(REPO_ROOT, "module", "blank-inheritance", "assets", "backdrops")


def plan(catalogue: dict, repo_root: str = REPO_ROOT):
    """[(id, master path)] for every backdrop, and the ids whose master is missing."""
    items, missing = [], []
    for b in catalogue.get("backdrops", []):
        src = os.path.join(repo_root, b["file"])
        (items if os.path.exists(src) else missing).append((b["id"], src))
    return items, [m[0] for m in missing]


def fit(size, edge):
    w, h = size
    scale = min(1.0, edge / max(w, h))
    return max(1, round(w * scale)), max(1, round(h * scale))


def stage(items, out_dir: str = DEFAULT_OUT, *, write: bool = True):
    os.makedirs(out_dir, exist_ok=True) if write else None
    sizes_path = os.path.join(out_dir, "sizes.json")
    sizes = json.load(open(sizes_path, encoding="utf-8")) if os.path.exists(sizes_path) else {}
    done = 0
    for bid, src in items:
        full = os.path.join(out_dir, f"{bid}.webp")
        thumb = os.path.join(out_dir, f"{bid}-thumb.webp")
        fresh = all(os.path.exists(p) and os.path.getmtime(p) >= os.path.getmtime(src) for p in (full, thumb)) and bid in sizes
        if fresh:
            continue
        done += 1
        if not write:
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            big = im.resize(fit(im.size, MAX_EDGE), Image.LANCZOS)
            big.save(full, "WEBP", quality=WEBP_QUALITY, method=6)
            big.resize(fit(big.size, THUMB_EDGE), Image.LANCZOS).save(thumb, "WEBP", quality=80, method=6)
            sizes[bid] = list(big.size)
    if write:
        with open(sizes_path, "w", encoding="utf-8", newline="\n") as fh:
            json.dump({k: sizes[k] for k in sorted(sizes)}, fh, indent=0)
    return done


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--catalogue", default=DEFAULT_CATALOGUE)
    ap.add_argument("--out", default=DEFAULT_OUT)
    args = ap.parse_args(argv)
    with open(args.catalogue, encoding="utf-8") as fh:
        catalogue = json.load(fh)
    items, missing = plan(catalogue)
    if missing:
        print(f"{len(missing)} backdrop master(s) missing: {', '.join(missing)}", file=sys.stderr)
    n = stage(items, args.out, write=not args.check)
    print(f"{len(items)} backdrops; {n} {'would be' if args.check else ''} staged{' (nothing to do)' if n == 0 else ''}")
    return 1 if (args.check and missing) else 0




# ---------------------------------------------------------------- the people library (design/improv-kit.md section 2)
#
# Portraits for someone made at the table: every unassigned portrait in artwork/in-tray/character-portraits (the loose ones
# are "people", and the aliens, enemies and mitflits folders keep their names), staged to assets/people/ with an index the
# Book reads. Vehicles and environment pictures are not people and are left out; a portrait the asset registry already
# assigned (by its source file name), or one marked superseded, is not offered.

PEOPLE_SRC = os.path.join(REPO_ROOT, "artwork", "in-tray", "character-portraits")
PEOPLE_OUT = os.path.join(REPO_ROOT, "module", "blank-inheritance", "assets", "people")
PEOPLE_FOLDERS = {"": "people", "aliens": "aliens", "enemies": "enemies", "mitflits": "mitflits"}
PEOPLE_LABELS = {"people": "People", "aliens": "Aliens", "enemies": "Enemies", "mitflits": "Mitflits"}
PORTRAIT_EDGE = 768
PORTRAIT_THUMB = 180


def people_plan(src_root: str = PEOPLE_SRC, registry_path: str = os.path.join(REPO_ROOT, "data", "campaign", "asset-registry.json")):
    used = set()
    if os.path.exists(registry_path):
        used = {a.get("sourceFilename") for a in json.load(open(registry_path, encoding="utf-8")).get("assets", [])}
    items = []
    for folder, cat in PEOPLE_FOLDERS.items():
        d = os.path.join(src_root, folder)
        if not os.path.isdir(d):
            continue
        names = sorted(f for f in os.listdir(d) if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp")) and os.path.isfile(os.path.join(d, f)))
        n = 0
        for f in names:
            if f in used or "superseded" in f:
                continue
            n += 1
            items.append({"id": f"{cat}-{n:02d}", "category": cat, "src": os.path.join(d, f)})
    return items


def stage_people(items, out_dir: str = PEOPLE_OUT, *, write: bool = True):
    done = 0
    if write:
        os.makedirs(out_dir, exist_ok=True)
    for it in items:
        full = os.path.join(out_dir, f"{it['id']}.webp")
        thumb = os.path.join(out_dir, f"{it['id']}-thumb.webp")
        if all(os.path.exists(p) and os.path.getmtime(p) >= os.path.getmtime(it["src"]) for p in (full, thumb)):
            continue
        done += 1
        if not write:
            continue
        with Image.open(it["src"]) as im:
            im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
            big = im.resize(fit(im.size, PORTRAIT_EDGE), Image.LANCZOS)
            big.save(full, "WEBP", quality=WEBP_QUALITY, method=6)
            big.resize(fit(big.size, PORTRAIT_THUMB), Image.LANCZOS).save(thumb, "WEBP", quality=80, method=6)
    if write:
        index = {"categories": [{"id": c, "label": PEOPLE_LABELS[c]} for c in PEOPLE_FOLDERS.values() if any(i["category"] == c for i in items)],
                 "items": [{"id": i["id"], "category": i["category"]} for i in items]}
        with open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8", newline="\n") as fh:
            json.dump(index, fh, indent=0)
    return done


def main_people(write=True):
    items = people_plan()
    n = stage_people(items, write=write)
    print(f"{len(items)} portraits for people made at the table; {n} staged")


if __name__ == "__main__":
    code = main([a for a in sys.argv[1:] if a != "--people-only"]) if "--people-only" not in sys.argv else 0
    main_people(write="--check" not in sys.argv)
    sys.exit(code)
