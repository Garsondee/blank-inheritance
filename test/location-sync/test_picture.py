"""The picture of record (tools/location-sync/core/picture.py, bi-s1l, design/atlas.md section 2).

Every tool that looks at the painting reads it here, as the quarter tiles the live scene shows. On 2026-11-21 every such tool was
found reading a single export older than Ingram's hand edits, so these tests pin the three things that went wrong: the parts must
tile the sheet exactly, a crop across a seam must come out whole, and a part that changed on disk must be noticed.
The last class reads the real quarters and skips loudly when the gitignored artwork tree is absent (testing-strategy rule 5).
"""

import json
import os
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools", "location-sync"))

from core import picture  # noqa: E402

COLOURS = {"nw": (200, 30, 30), "ne": (30, 200, 30), "sw": (30, 30, 200), "se": (200, 200, 30)}


class Sheet:
    """A 40 x 40 sheet in four 20 px quarters, one solid colour each, written to a temp repo."""

    def __init__(self, root):
        from PIL import Image

        self.root = root
        os.makedirs(os.path.join(root, "art"), exist_ok=True)
        self.parts = []
        for qid, (x, y) in {"nw": (0, 0), "ne": (20, 0), "sw": (0, 20), "se": (20, 20)}.items():
            rel = "art/q-%s.png" % qid
            Image.new("RGB", (20, 20), COLOURS[qid]).save(os.path.join(root, rel))
            self.parts.append({"id": qid, "path": rel, "x": x, "y": y, "width": 20, "height": 20,
                               "sha256": picture.sha256_of(os.path.join(root, rel))})
        self.manifest = {"image": {"width": 40, "height": 40, "parts": self.parts}}


class TempRepo(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(prefix="picture-test-")
        self.sheet = Sheet(self.root)
        picture._OPEN.clear()

    def tearDown(self):
        picture._OPEN.clear()
        shutil.rmtree(self.root, ignore_errors=True)


class TestTheParts(TempRepo):
    def test_four_quarters_tile_the_sheet(self):
        parts = picture.parts(self.sheet.manifest, self.root)
        self.assertEqual([p["box"] for p in parts], [(0, 0, 20, 20), (20, 0, 40, 20), (0, 20, 20, 40), (20, 20, 40, 40)])

    def test_a_gap_is_refused(self):
        manifest = json.loads(json.dumps(self.sheet.manifest))
        manifest["image"]["parts"].pop()
        with self.assertRaises(picture.PictureError):
            picture.parts(manifest, self.root)

    def test_an_overlap_is_refused(self):
        manifest = json.loads(json.dumps(self.sheet.manifest))
        manifest["image"]["parts"][1]["x"] = 10
        with self.assertRaises(picture.PictureError):
            picture.parts(manifest, self.root)

    def test_no_parts_means_no_picture_of_record(self):
        with self.assertRaises(picture.PictureError):
            picture.parts({"image": {"width": 40, "height": 40, "path": "old.png"}}, self.root)


class TestReading(TempRepo):
    def test_a_crop_across_the_middle_seam_takes_from_all_four_quarters(self):
        img = picture.crop((10, 10, 30, 30), self.sheet.manifest, self.root)
        self.assertEqual(img.size, (20, 20))
        self.assertEqual(img.getpixel((0, 0)), COLOURS["nw"])
        self.assertEqual(img.getpixel((19, 0)), COLOURS["ne"])
        self.assertEqual(img.getpixel((0, 19)), COLOURS["sw"])
        self.assertEqual(img.getpixel((19, 19)), COLOURS["se"])

    def test_off_the_sheet_is_plain_grey(self):
        img = picture.crop((-5, -5, 5, 5), self.sheet.manifest, self.root)
        self.assertEqual(img.getpixel((0, 0)), picture.FILL)
        self.assertEqual(img.getpixel((9, 9)), COLOURS["nw"])

    def test_the_whole_sheet_assembles(self):
        img = picture.full(self.sheet.manifest, self.root)
        self.assertEqual(img.size, (40, 40))
        self.assertEqual(img.getpixel((39, 39)), COLOURS["se"])

    def test_the_tile_cache_matches_a_direct_crop_and_is_cut_only_once(self):
        tiles = os.path.join(self.root, "tiles")
        picture.ensure_tiles(tiles, 16, self.sheet.manifest, self.root)
        box = (7, 9, 33, 35)
        direct = picture.crop(box, self.sheet.manifest, self.root)
        cached = picture.tiled_crop(box, tiles, 16, self.sheet.manifest)
        self.assertEqual(direct.tobytes(), cached.tobytes())
        stamp = os.path.join(tiles, picture.STAMP)
        before = os.path.getmtime(os.path.join(tiles, "0_0.png"))
        picture.ensure_tiles(tiles, 16, self.sheet.manifest, self.root)
        self.assertEqual(before, os.path.getmtime(os.path.join(tiles, "0_0.png")))
        self.assertTrue(os.path.exists(stamp))

    def test_a_repainted_quarter_recuts_the_cache(self):
        from PIL import Image

        tiles = os.path.join(self.root, "tiles")
        picture.ensure_tiles(tiles, 16, self.sheet.manifest, self.root)
        target = os.path.join(self.root, "art", "q-se.png")
        Image.new("RGB", (20, 20), (9, 9, 9)).save(target)
        os.utime(target, (os.path.getatime(target), os.path.getmtime(target) + 5))
        picture._OPEN.clear()
        picture.ensure_tiles(tiles, 16, self.sheet.manifest, self.root)
        self.assertEqual(picture.tiled_crop((30, 30, 31, 31), tiles, 16, self.sheet.manifest).getpixel((0, 0)), (9, 9, 9))


class TestVerify(TempRepo):
    def test_a_sound_sheet_has_no_problems(self):
        self.assertEqual(picture.verify(self.sheet.manifest, self.root), [])

    def test_a_missing_part_is_named(self):
        os.remove(os.path.join(self.root, "art", "q-ne.png"))
        problems = picture.verify(self.sheet.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("ne", problems[0])
        self.assertFalse(picture.available(self.sheet.manifest, self.root))

    def test_a_part_changed_since_it_was_hashed_is_named(self):
        from PIL import Image

        Image.new("RGB", (20, 20), (1, 2, 3)).save(os.path.join(self.root, "art", "q-sw.png"))
        problems = picture.verify(self.sheet.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("changed", problems[0])


@unittest.skipUnless(picture.available(), "the picture of record (gitignored artwork) is not on this disk")
class TestTheRealPictureOfRecord(unittest.TestCase):
    def test_the_manifest_names_four_quarters_of_a_12400_px_sheet(self):
        parts = picture.parts()
        self.assertEqual(picture.size(), (12400, 12400))
        self.assertEqual(len(parts), 4)
        self.assertTrue(all(p.get("served", {}).get("path", "").startswith("assets/campaign-map-") for p in parts))

    def test_the_quarters_on_disk_are_the_ones_the_manifest_hashed(self):
        self.assertEqual(picture.verify(), [])

    def test_the_modules_fallback_picture_was_made_from_these_quarters(self):
        sys.path.insert(0, os.path.join(picture.REPO, "tools", "location-sync", "map-production"))
        import make_scene_image

        self.assertEqual(make_scene_image.check(), [])


class TestNoToolReadsAPictureOfItsOwn(unittest.TestCase):
    """The bug behind bi-s1l was a path constant in each tool. Code may reach the painting only through core/picture.py."""

    SKIP_DIRS = {"node_modules", "_cache", "_tiles", "out", "foundry-data", "__pycache__"}

    def test_no_code_names_a_campaign_map_image_file(self):
        offenders = []
        for top in (os.path.join(picture.REPO, "tools"), os.path.join(picture.REPO, "module", "blank-inheritance", "scripts")):
            for root, dirs, files in os.walk(top):
                dirs[:] = [d for d in dirs if d not in self.SKIP_DIRS]
                for name in files:
                    if not name.endswith((".py", ".mjs", ".js")):
                        continue
                    path = os.path.join(root, name)
                    with open(path, encoding="utf-8", errors="replace") as fh:
                        text = fh.read()
                    for bad in ("campaign-map.png", "campaign-map-nw.png", "campaign-map-ne.png", "campaign-map-sw.png", "campaign-map-se.png"):
                        if bad in text:
                            offenders.append("%s names %s" % (os.path.relpath(path, picture.REPO), bad))
        self.assertEqual(offenders, [])


if __name__ == "__main__":
    unittest.main()
