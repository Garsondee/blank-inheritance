"""Tests for tools/art-grade/grade.py: the shared film-stock grade for campaign art.

Run: npm run test:art-grade   (python -m unittest discover -s test/art-grade -t test/art-grade)
"""
import json
import os
import sys
import tempfile
import unittest

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "tools", "art-grade"))
import grade  # noqa: E402


def flat(rgb, size=(32, 32)):
    return np.ones(size + (3,)) * np.array(rgb, dtype=np.float64)


def ramp(lo, hi, tint=(1.0, 1.0, 1.0), size=64):
    """A grey ramp from lo to hi (0..1), multiplied by a tint: a picture with a known black and white point."""
    v = np.linspace(lo, hi, size)
    img = np.tile(v[None, :, None], (size, 1, 3)) * np.array(tint)
    return np.clip(img, 0, 1)


class ColourSpace(unittest.TestCase):
    def test_round_trip(self):
        rng = np.random.default_rng(1)
        rgb = rng.random((50, 3))
        back = grade.lab_to_srgb(grade.srgb_to_lab(rgb))
        np.testing.assert_allclose(back, rgb, atol=1e-6)

    def test_known_values(self):
        lab = grade.srgb_to_lab(np.array([[1.0, 1.0, 1.0], [0.0, 0.0, 0.0]]))
        self.assertAlmostEqual(lab[0, 0], 100.0, places=3)
        self.assertAlmostEqual(lab[1, 0], 0.0, places=3)
        self.assertLess(abs(lab[0, 1]) + abs(lab[0, 2]), 0.01)


class Grading(unittest.TestCase):
    def test_strength_none_changes_nothing(self):
        img = ramp(0.1, 0.9, tint=(1.0, 0.8, 0.6))
        t = grade.measure(ramp(0.0, 1.0))
        out = grade.grade_rgb(img, t, grade.PRESETS["none"])
        np.testing.assert_allclose(out, img, atol=1 / 255)

    def test_black_points_move_together(self):
        a, b = ramp(0.02, 0.95), ramp(0.25, 0.95)
        stats = [grade.measure(a), grade.measure(b)]
        t = grade.centre(stats)
        after = [grade.measure(grade.grade_rgb(x, t, grade.PRESETS["medium"])) for x in (a, b)]
        self.assertLess(abs(after[0]["black"] - after[1]["black"]), abs(stats[0]["black"] - stats[1]["black"]))

    def test_mood_is_kept(self):
        """A blue neon picture comes closer to the centre but stays blue at the default strength."""
        neon = ramp(0.05, 0.8, tint=(0.55, 0.75, 1.0))
        warm = ramp(0.05, 0.9, tint=(1.0, 0.85, 0.65))
        t = grade.centre([grade.measure(neon), grade.measure(warm)])
        before = grade.measure(neon)
        after = grade.measure(grade.grade_rgb(neon, t, grade.PRESETS["medium"]))
        self.assertLess(after["b"], 0, "still blue")
        self.assertLess(abs(after["b"] - t["b"]), abs(before["b"] - t["b"]), "closer to the centre")

    def test_saturation_change_is_bounded(self):
        dull = ramp(0.1, 0.9, tint=(1.0, 0.85, 0.7))
        loud = ramp(0.1, 0.9, tint=(1.0, 0.2, 0.2))
        t = grade.measure(loud)
        only_chroma = dict(grade.PRESETS["none"], chroma=1.0)
        out = grade.measure(grade.grade_rgb(dull, t, only_chroma))
        self.assertLessEqual(out["chroma"], grade.measure(dull)["chroma"] * grade.CHROMA_LIMITS[1] + 0.5)

    def test_cast_shift_is_capped(self):
        """A grey picture graded towards a very red centre is tinted a little, never painted red."""
        grey = ramp(0.1, 0.9)
        t = grade.measure(flat((1.0, 0.1, 0.1)))
        only_cast = dict(grade.PRESETS["none"], cast=1.0)
        out = grade.measure(grade.grade_rgb(grey, t, only_cast))
        self.assertLessEqual(abs(out["a"]), grade.CAST_LIMIT + 0.5)

    def test_spread_shrinks_on_a_varied_set(self):
        pics = [ramp(0.0, 0.7, (0.6, 0.7, 1.0)), ramp(0.2, 1.0, (1.0, 0.9, 0.7)), ramp(0.1, 0.85)]
        stats = [grade.measure(p) for p in pics]
        t = grade.centre(stats)
        after = [grade.measure(grade.grade_rgb(p, t, grade.PRESETS["medium"])) for p in pics]
        before_s, after_s = grade.spread(stats), grade.spread(after)
        for k in ("black", "white", "b"):
            self.assertLess(after_s[k], before_s[k], k)


class CommandLine(unittest.TestCase):
    def test_apply_writes_pictures_and_a_report(self):
        with tempfile.TemporaryDirectory() as d:
            paths = []
            for i, pic in enumerate([ramp(0.0, 0.8, (0.6, 0.7, 1.0)), ramp(0.2, 1.0, (1.0, 0.9, 0.7))]):
                pth = os.path.join(d, f"p{i}.webp")
                Image.fromarray((pic * 255).astype(np.uint8)).save(pth)
                paths.append(pth)
            out = os.path.join(d, "out")
            self.assertEqual(grade.main(["apply", *paths, "--out", out, "--strength", "light"]), 0)
            self.assertTrue(os.path.exists(os.path.join(out, "p0.png")))
            rep = json.load(open(os.path.join(out, "grade-report.json"), encoding="utf8"))
            self.assertEqual(rep["strength"], "light")
            self.assertIn("spread_after", rep)

    def test_target_file_is_reused(self):
        with tempfile.TemporaryDirectory() as d:
            pth = os.path.join(d, "a.png")
            Image.fromarray((ramp(0.1, 0.9) * 255).astype(np.uint8)).save(pth)
            tfile = os.path.join(d, "t.json")
            grade.main(["target", pth, "--save", tfile])
            saved = json.load(open(tfile, encoding="utf8"))
            self.assertEqual(set(saved["centre"]), set(grade.STAT_KEYS))
            self.assertEqual(grade.main(["apply", pth, "--out", os.path.join(d, "o"), "--target", tfile]), 0)


if __name__ == "__main__":
    unittest.main()
