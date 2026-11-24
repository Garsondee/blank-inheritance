"""Tests for the new opening's tools (tools/opening-v2/, bi-aw6), draft 3.

Run:  npm run test:opening-v2   (python -X utf8 -m unittest discover -s test/opening-v2 -t test/opening-v2)

Several tests pin Ingram's notes of 24 November 2026, so that a later change cannot quietly undo them:
less text that stays long enough to read, text that never jumps, fewer shots, a moving camera, the music's own
landmarks, and every kanji checked against JMdict.
"""
import gzip
import json
import os
import re
import sys
import tempfile
import unittest

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TOOL = os.path.join(ROOT, "tools", "opening-v2")
sys.path.insert(0, TOOL)

import kit as K            # noqa: E402
import kanji_check as KC   # noqa: E402
import analyse_music as AM # noqa: E402
import render as R         # noqa: E402

CJK = re.compile(r"[　-鿿豈-﫿]+")
FONTS_PRESENT = os.path.exists(os.path.join(K.FONTS, "lemon-milk", "LEMONMILK-BoldItalic.otf"))
OLD_TIMELINE = os.path.join(ROOT, "data", "title-sequences", "opening.json")


def cjk_runs(obj):
    if isinstance(obj, str):
        return CJK.findall(obj)
    if isinstance(obj, dict):
        return [r for v in obj.values() for r in cjk_runs(v)]
    if isinstance(obj, list):
        return [r for v in obj for r in cjk_runs(v)]
    return []


class Timing(unittest.TestCase):
    def test_bar_grid_follows_the_mix_start(self):
        R.load_cut()
        self.assertAlmostEqual(K.BAR, 240 / 78)
        self.assertAlmostEqual(K.bar_time(1), 4.6769, places=4)        # the v3 track's mix starts there
        b, beat = K.bar_of(K.bar_time(12, 1))
        self.assertEqual(b, 12)
        self.assertAlmostEqual(beat, 1.0, places=6)


class Cut(unittest.TestCase):
    def setUp(self):
        self.cut = R.load_cut()
        self.shots = self.cut["shots"]
        self.by = {s["id"]: s for s in self.shots}

    def test_covers_the_track_without_gaps(self):
        self.assertEqual(self.shots[0]["start"], 0.0)
        for a, b in zip(self.shots, self.shots[1:]):
            self.assertEqual(a["end"], b["start"])
            self.assertLess(a["start"], b["start"])
        self.assertAlmostEqual(self.shots[-1]["end"], self.cut["duration"])

    def test_ids_unique_and_ordered(self):
        ids = [s["id"] for s in self.shots]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(ids, sorted(ids))

    def test_fewer_shots_that_linger(self):
        # "You will have to lose a shot or two": draft 2 had 18 shots; and every picture holds long enough to take in
        self.assertLessEqual(len(self.shots), 14)
        for s in self.shots:
            if s["kind"] in ("preroll", "splash"):
                continue
            self.assertGreaterEqual(s["end"] - s["start"], 3.0, s["id"])

    def test_every_kind_has_a_renderer(self):
        import shots as S
        for s in self.shots:
            self.assertIn(s["kind"], S.KINDS, s["id"])

    def test_the_horns_land(self):
        # measured from the horns stem: bar 12 beat 2, bar 14 beat 1, bar 16 beat 2, bar 18 beat 1
        strip = self.by["V08"]
        self.assertAlmostEqual(strip["start"], K.bar_time(12, 1), places=3)
        self.assertAlmostEqual(strip["events"]["one"], K.bar_time(12, 1), places=3)
        self.assertAlmostEqual(strip["events"]["three"], K.bar_time(14, 0), places=3)
        self.assertAlmostEqual(self.by["V10"]["start"], K.bar_time(16, 1), places=3)
        self.assertAlmostEqual(self.by["V11"]["start"], K.bar_time(18, 0), places=3)

    def test_the_ship_is_struck_on_the_swell_and_the_choir_answers(self):
        # her note: the cymbal swell into the choir "could be the mitflit ship being struck in space"
        space, fall = self.by["V06"], self.by["V07"]
        self.assertAlmostEqual(fall["start"], K.bar_time(11), places=3)
        self.assertLess(space["events"]["strike"], fall["start"])
        self.assertGreater(space["events"]["strike"], fall["start"] - 0.6)

    def test_the_letter_moves_on_the_snare(self):
        strokes = [s["t"] for s in R.S.STROKES.get("strokes", [])]
        if not strokes:
            self.skipTest("the strokes file is not on this machine")
        ev = self.by["V03"]["events"]
        for k in ("name", "strike", "pen", "stamp"):
            self.assertTrue(any(abs(ev[k] - t) < 0.002 for t in strokes), f"{k} is not on a stroke")
        splash = self.by["V02"]
        self.assertTrue(any(abs(splash["flareAt"] - t) < 0.002 for t in strokes))
        self.assertTrue(any(abs(splash["burstAt"] - t) < 0.002 for t in strokes))

    def test_every_line_is_held_long_enough_to_read(self):
        # "by the time it's all appeared there is no time to finish reading it": a line stays at least 2 s
        checks = [("V04", self.by["V04"]["start"] + 0.5), ("V05", self.by["V05"]["lineAt"]),
                  ("V06", self.by["V06"]["start"] + 0.5), ("V07", self.by["V07"]["start"] + 0.7),
                  ("V10", self.by["V10"]["start"] + self.by["V10"]["text"]["lines"][-1][1]),
                  ("V11", self.by["V11"]["start"] + self.by["V11"]["text"]["lines"][-1][1])]
        for sid, at in checks:
            sh = self.by[sid]
            end = sh["events"]["lash"] + 0.6 if sid == "V06" else sh["end"] - sh.get("sweep", 0)
            self.assertGreaterEqual(end - at, 2.0, sid)
        strip = self.by["V08"]
        self.assertGreaterEqual(strip["events"]["three"] - 0.8 - (strip["events"]["one"] + 0.15), 2.0)
        self.assertGreaterEqual(strip["end"] - (strip["events"]["three"] + 0.15), 2.0)

    def test_twenty_different_bells_and_never_the_cracked_one(self):
        bells = self.by["V04"]["bells"]
        self.assertEqual(len(bells), 20)
        self.assertEqual(len(set(bells)), 20)
        self.assertNotIn("bell-14.png", bells)                       # "one bell does not fit"

    @unittest.skipUnless(os.path.isdir(K.MASKS), "the masks are not on this machine")
    def test_every_named_mask_exists(self):
        for s in self.shots:
            names = [s[k] for k in ("mask", "ship") if s.get(k)] + [os.path.join("m2-bells", b) for b in s.get("bells", [])]
            for name in names:
                self.assertTrue(os.path.exists(os.path.join(K.MASKS, name)), f"{s['id']}: {name}")

    def test_no_word_near_the_great_secrets(self):
        text = json.dumps(self.cut, ensure_ascii=False).lower()
        for bad in ("shaft", " lid", "sleeper", "inventory", "not to be opened", "under the rock", "first rift",
                    "high mitflit", "baldwin", "croglang"):
            self.assertNotIn(bad, text, bad)

    def test_whale_night_never_reads_as_a_year(self):
        self.assertFalse(re.findall(r"212(?! dead)", json.dumps(self.cut, ensure_ascii=False).lower()))

    def test_no_tall_near_a_mitflit(self):
        self.assertNotIn("tall", json.dumps(self.by["V05"], ensure_ascii=False).lower())

    def test_every_kanji_is_a_checked_word(self):
        doc = json.load(open(os.path.join(TOOL, "kanji.json"), encoding="utf-8"))
        words = {w["kanji"] for w in doc["words"]}
        composed = {c["phrase"]: c["parts"] for c in doc.get("composed", [])}
        for parts in composed.values():
            for p in parts:
                self.assertIn(p, words)
        import nge
        for run in cjk_runs(self.cut) + ["空白相続", "第一部"]:      # the title logo carries these two
            if run in composed:
                continue
            self.assertIn(run, words, f"{run} is not in kanji.json, so it has not been checked against JMdict")


FIXTURE = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE JMdict [<!ENTITY n "noun (common) (futsuumeishi)">]>
<JMdict>
<entry><ent_seq>1</ent_seq><k_ele><keb>空白</keb></k_ele><r_ele><reb>くうはく</reb></r_ele>
<sense><pos>&n;</pos><gloss>blank space (in a document)</gloss><gloss>void</gloss></sense></entry>
<entry><ent_seq>2</ent_seq><k_ele><keb>鐘</keb></k_ele><r_ele><reb>かね</reb></r_ele>
<sense><gloss>bell</gloss></sense></entry>
</JMdict>
"""


class KanjiCheck(unittest.TestCase):
    def run_check(self, words):
        with tempfile.TemporaryDirectory() as d:
            dic = os.path.join(d, "jm.gz")
            with gzip.open(dic, "wt", encoding="utf-8") as f:
                f.write(FIXTURE)
            wp = os.path.join(d, "w.json")
            json.dump({"words": words}, open(wp, "w", encoding="utf-8"), ensure_ascii=False)
            return KC.main(["--dict", dic, "--words", wp])

    def test_passes_a_correct_word(self):
        self.assertEqual(self.run_check([{"kanji": "空白", "reading": "くうはく", "means": "blank"}]), 0)

    def test_fails_a_wrong_reading(self):
        self.assertEqual(self.run_check([{"kanji": "空白", "reading": "そらしろ", "means": "blank"}]), 1)

    def test_fails_a_wrong_meaning(self):
        self.assertEqual(self.run_check([{"kanji": "鐘", "reading": "かね", "means": "money"}]), 1)

    def test_fails_a_word_not_in_the_dictionary(self):
        self.assertEqual(self.run_check([{"kanji": "相続空", "reading": "x", "means": "x"}]), 1)


class MusicAnalysis(unittest.TestCase):
    def test_presence_finds_the_bars_a_stem_plays(self):
        n = 1000
        stem = np.random.default_rng(1).normal(0, 1, 4 * n).astype(np.float32)
        mix = np.zeros(6 * n, np.float32)
        mix[2 * n:6 * n] = stem
        rows = AM.presence(mix, stem, 6, n)
        self.assertEqual([r["corr"] > 0.9 for r in rows], [False, False, True, True, True, True])
        self.assertEqual([r["loopBar"] for r in rows][2:], [0, 1, 2, 3])


class Drawing(unittest.TestCase):
    def test_redaction_marks_are_drawn_bars(self):
        lay = K.text_layer(100, 400, [dict(text="AB ████ CD", face="mono", size=0.3, x=0.05, y=0.2)])
        col = lay[:, 100]
        self.assertGreater(col.max(), 0.99)
        self.assertGreater((col > 0.99).sum(), 15)

    def test_redaction_bar_may_run_off_the_frame(self):
        m = K.redaction_bar(90, 160, -0.02, -0.01, 1.02, 0.07, 0.7, seed=1)
        self.assertEqual(m.shape, (90, 160))
        self.assertGreater(m[:5, :100].mean(), 0.5)

    def test_a_typed_line_never_moves(self):
        # her note: text must not "jump sharply about"; a centred line typed out used to re-centre on every key
        cap = K.caption(80, 400, "Recorded, and not counted.", "type", 0.3, 0.5, 0.3, "ma", 0.0)
        full = cap[0]
        left_edge = lambda a: np.nonzero(a.max(axis=0) > 0.5)[0].min()
        for n in (3, 10, 20):
            part = K.reveal(cap, n)
            self.assertEqual(left_edge(part), left_edge(full))
            self.assertTrue(np.all(part <= full + 1e-6))

    def test_kanji_get_a_japanese_face(self):
        self.assertEqual(K.face_for("cond", "義務"), "mincho")
        self.assertEqual(K.face_for("cond", "DUTY"), "cond")

    def test_stamp_lands(self):
        a0, _ = K.stamp(90, 160, "X", 0.5, 0.5, 0.2, 0, 0.0)
        a1, _ = K.stamp(90, 160, "X", 0.5, 0.5, 0.2, 0, 1.0)
        self.assertEqual(a0.max(), 0)
        self.assertGreater(a1.max(), 0.5)

    def test_gold_veins_keep_their_width(self):
        import marble as MB
        yy, xx = np.mgrid[0:200, 0:200].astype(np.float32)
        gentle = MB.contour(xx / 200.0, 0.5, 2.0)                  # a contour at x = 100 of a gentle field
        steep = MB.contour(xx / 50.0, 2.0, 2.0)                      # and of a field four times steeper
        w1, w2 = int((gentle[100] > 0.4).sum()), int((steep[100] > 0.4).sum())
        self.assertEqual(w1, w2)                                     # the same width in pixels either way
        self.assertLessEqual(w1, 4)


@unittest.skipUnless(os.path.exists(OLD_TIMELINE), "the old opening's timeline is not here")
class OldEngine(unittest.TestCase):
    def test_the_bubble_splash_is_the_old_one(self):
        import nge as N
        clips = N.clips(["r01-donut"], N.old_t(8), 1.6)
        img, _ = N.compose(clips, 1.6 + 0.01)
        blue = img[..., 2] - img[..., 0]
        self.assertGreater(blue.max(), 0.4)                         # the blue raindrop ring is drawn

    def test_clips_move_in_time_whole(self):
        import nge as N
        a = N.clips(["r05-ring-a"], N.old_t(314), 10.0)[0]
        b = N.clips(["r05-ring-a"], N.old_t(314), 20.0)[0]
        self.assertAlmostEqual(b["start"] - a["start"], 10.0)
        self.assertAlmostEqual(b["keys"][-1]["t"] - a["keys"][-1]["t"], 10.0)

    def test_captions_come_apart_from_the_picture(self):
        import nge as N
        clips = N.clips(["osd-play"], N.old_t(-12), 1.25)
        img, cap = N.compose(clips, 0.5)
        self.assertIsNotNone(cap)
        rgb, a = cap
        self.assertGreater(a.max(), 0.9)
        green = rgb[a > 0.9]
        self.assertTrue((green[:, 1] > green[:, 0]).any())          # PLAY is the VCR's green


@unittest.skipUnless(FONTS_PRESENT, "the opening's fonts are not downloaded on this machine")
class Frames(unittest.TestCase):
    def test_every_shot_renders_its_first_middle_and_last_frames(self):
        cut = R.load_cut()
        for s in cut["shots"]:
            for T in (s["start"], (s["start"] + s["end"]) / 2, s["end"] - 1 / 24):
                img = R.render_frame(T, 192, 108, cut["shots"], label=False)
                self.assertEqual(img.shape, (108, 192, 3), s["id"])

    def test_the_title_reads_on_a_dim_screen(self):
        # the Boss's check on draft 3: black marble on near-black vanished on a dim screen. The frame stays dark
        # (her "very dark one with a slight soft spotlight"), but its lit edges and the pool behind the words must
        # stand well clear of the black.
        cut = R.load_cut()
        title = next(s for s in cut["shots"] if s["kind"] == "title")
        for T in (title["start"] + 0.6, title["events"]["r08"] - 1.0):
            img = R.render_frame(T, 480, 270, cut["shots"], label=False, vhs=False).astype(np.float32) / 255
            lum = 0.299 * img[..., 0] + 0.587 * img[..., 1] + 0.114 * img[..., 2]
            self.assertLessEqual(lum.mean(), 0.20, T)
            self.assertGreaterEqual(np.percentile(lum, 99), 0.25, T)

    def test_both_title_faces_render(self):
        for face in ("nge", "lemon"):
            cut = R.load_cut(face=face)
            title = next(s for s in cut["shots"] if s["kind"] == "title")
            img = R.render_frame(title["events"]["ignite"] + 1.0, 192, 108, cut["shots"], label=False)
            self.assertGreater(img.std(), 2, face)


if __name__ == "__main__":
    unittest.main()
