"""The picture of record: the painted campaign map exactly as the players see it.

The live Campaign Map scene is four quarter tiles of Ingram's hand-finished painting (12,400 px square in all, 1 px = 1 m).
data/map/campaign-map.json's ``image.parts`` names their masters, where each sits, and the hash of each master and of the
WebP copy the server shows. Every tool that looks at the painting reads it through this module and never through a path
of its own: on 2026-11-21 every such tool was found reading a single export from 14 September, older than her hand edits
of 17 and 22 September (bi-s1l, design/atlas.md section 2).

    import picture                      # with tools/location-sync/core on sys.path, or `from core import picture`
    picture.crop((x0, y0, x1, y1))      # an RGB image of that box, wherever the parts' seams fall
    picture.full()                      # the whole sheet, assembled (big: about 460 MB decoded)
    picture.verify()                    # [] or what is wrong: a part missing, or changed since the manifest hashed it
    picture.ensure_tiles(dir)           # a cache of 1,000 px tiles cut from the parts, rebuilt when a part changes

PIL is imported inside the functions that need it, so the manifest checks run without it.
"""

from __future__ import annotations

import hashlib
import json
import os

_HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(_HERE, "..", "..", ".."))
MANIFEST = os.path.join(REPO, "data", "map", "campaign-map.json")
TILE = 1000
STAMP = "SOURCE"
FILL = (200, 200, 200)


class PictureError(Exception):
    """The picture of record cannot be read: no parts declared, a part missing, or parts that do not tile the sheet."""


def load_manifest(path=None):
    with open(path or MANIFEST, encoding="utf-8") as fh:
        return json.load(fh)


def size(manifest=None):
    image = (manifest or load_manifest())["image"]
    return int(image["width"]), int(image["height"])


def parts(manifest=None, repo=REPO):
    """The declared parts, each with its absolute `file` and its box [x0, y0, x1, y1). Raises if they do not tile the sheet."""
    manifest = manifest or load_manifest()
    width, height = size(manifest)
    declared = manifest["image"].get("parts") or []
    if not declared:
        raise PictureError("data/map/campaign-map.json declares no image.parts: the picture of record is not named")
    out = []
    for part in declared:
        x, y, w, h = (int(part[k]) for k in ("x", "y", "width", "height"))
        if x < 0 or y < 0 or w <= 0 or h <= 0 or x + w > width or y + h > height:
            raise PictureError("part %s does not sit inside the %d x %d sheet" % (part.get("id"), width, height))
        out.append(dict(part, file=os.path.join(repo, part["path"]), box=(x, y, x + w, y + h)))
    for i, a in enumerate(out):
        for b in out[i + 1:]:
            if a["box"][0] < b["box"][2] and b["box"][0] < a["box"][2] and a["box"][1] < b["box"][3] and b["box"][1] < a["box"][3]:
                raise PictureError("parts %s and %s overlap" % (a.get("id"), b.get("id")))
    covered = sum((p["box"][2] - p["box"][0]) * (p["box"][3] - p["box"][1]) for p in out)
    if covered != width * height:
        raise PictureError("the parts cover %d px of a %d px sheet: there is a gap" % (covered, width * height))
    return out


def missing(manifest=None, repo=REPO):
    """The parts whose file is not on this disk (the artwork tree is gitignored, so a fresh clone has none)."""
    return [p["path"] for p in parts(manifest, repo) if not os.path.exists(p["file"])]


def available(manifest=None, repo=REPO):
    try:
        return not missing(manifest, repo)
    except (OSError, PictureError, KeyError, ValueError):
        return False


def sha256_of(path, chunk=1 << 20):
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(chunk), b""):
            digest.update(block)
    return digest.hexdigest()


def verify(manifest=None, repo=REPO, hash_fn=sha256_of):
    """What is wrong with the picture of record on this disk, as plain sentences; an empty list when nothing is."""
    problems = []
    try:
        declared = parts(manifest, repo)
    except (PictureError, KeyError, ValueError) as err:
        return [str(err)]
    for part in declared:
        if not os.path.exists(part["file"]):
            problems.append("part %s is missing: %s" % (part.get("id"), part["path"]))
            continue
        want = part.get("sha256")
        if want and hash_fn(part["file"]) != want:
            problems.append("part %s has changed since the manifest hashed it (%s): re-check it, then re-hash" % (part.get("id"), part["path"]))
    return problems


def identity(manifest=None, repo=REPO):
    """A stamp for caches cut from the parts: their declared hashes plus each file's size and time, so a re-export rebuilds them."""
    bits = []
    for part in parts(manifest, repo):
        stat = os.stat(part["file"]) if os.path.exists(part["file"]) else None
        bits.append("%s:%s:%s:%s" % (part.get("id"), part.get("sha256"), stat.st_size if stat else "-", int(stat.st_mtime) if stat else "-"))
    return hashlib.sha256("|".join(bits).encode("utf-8")).hexdigest()


_OPEN = {}


def _part_image(part):
    """A decoded part, kept for the life of the process (each quarter is decoded once, not once per crop)."""
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None
    if part["file"] not in _OPEN:
        if not os.path.exists(part["file"]):
            raise PictureError("part %s is missing: %s" % (part.get("id"), part["path"]))
        with Image.open(part["file"]) as raw:
            _OPEN[part["file"]] = raw.convert("RGB")
    return _OPEN[part["file"]]


def crop(box, manifest=None, repo=REPO):
    """An RGB image of [x0, y0, x1, y1) in sheet px; whatever falls off the sheet is plain grey."""
    from PIL import Image

    x0, y0, x1, y1 = (int(round(v)) for v in box)
    if x1 <= x0 or y1 <= y0:
        raise PictureError("an empty box: %r" % (box,))
    out = Image.new("RGB", (x1 - x0, y1 - y0), FILL)
    for part in parts(manifest, repo):
        px0, py0, px1, py1 = part["box"]
        ix0, iy0, ix1, iy1 = max(x0, px0), max(y0, py0), min(x1, px1), min(y1, py1)
        if ix1 <= ix0 or iy1 <= iy0:
            continue
        piece = _part_image(part).crop((ix0 - px0, iy0 - py0, ix1 - px0, iy1 - py0))
        out.paste(piece, (ix0 - x0, iy0 - y0))
    return out


def full(manifest=None, repo=REPO):
    width, height = size(manifest or load_manifest())
    return crop((0, 0, width, height), manifest, repo)


def ensure_tiles(tiles_dir, tile=TILE, manifest=None, repo=REPO, log=None):
    """Cut the picture into `tile` px squares under `tiles_dir` once, and again whenever a part changes. Returns the dir."""
    manifest = manifest or load_manifest()
    stamp_path = os.path.join(tiles_dir, STAMP)
    want = "%s %d" % (identity(manifest, repo), tile)
    if os.path.exists(stamp_path):
        with open(stamp_path, encoding="utf-8") as fh:
            if fh.read().strip() == want:
                return tiles_dir
    gone = missing(manifest, repo)
    if gone:
        raise PictureError("the picture of record is not on this disk: %s" % ", ".join(gone))
    os.makedirs(tiles_dir, exist_ok=True)
    if log:
        log("cutting the picture of record into %d px tiles (once per change)..." % tile)
    width, height = size(manifest)
    for ty in range(0, height, tile):
        for tx in range(0, width, tile):
            crop((tx, ty, min(tx + tile, width), min(ty + tile, height)), manifest, repo).save(
                os.path.join(tiles_dir, "%d_%d.png" % (tx // tile, ty // tile)))
    with open(stamp_path, "w", encoding="utf-8") as fh:
        fh.write(want)
    return tiles_dir


def tiled_crop(box, tiles_dir, tile=TILE, manifest=None):
    """crop(), read from the tile cache (fast once the cache exists): only the tiles the box touches are opened."""
    from PIL import Image

    manifest = manifest or load_manifest()
    width, height = size(manifest)
    x0, y0, x1, y1 = (int(round(v)) for v in box)
    out = Image.new("RGB", (max(1, x1 - x0), max(1, y1 - y0)), FILL)
    for ty in range(max(0, y0) // tile, (min(height, y1) - 1) // tile + 1):
        for tx in range(max(0, x0) // tile, (min(width, x1) - 1) // tile + 1):
            path = os.path.join(tiles_dir, "%d_%d.png" % (tx, ty))
            if not os.path.exists(path):
                continue
            with Image.open(path) as piece:
                out.paste(piece.convert("RGB"), (tx * tile - x0, ty * tile - y0))
    return out
