"""Tests for the new opening's tools (tools/opening-v2/, bi-aw6).

Run:  python -m unittest discover -s test/opening-v2 -t test/opening-v2
"""
import gzip, json, os, re, sys, tempfile, unittest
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


def cjk_runs(obj):
    if isinstance(obj, str):
        return CJK.findall(obj)
    if isinstance(obj, dict):
        return [r for v in obj.values() for r in cjk_runs(v)]
    if isinstance(obj, list):
        return [r for v in obj for r in cjk_runs(v)]
    return []


class Timing(unittest.TestCase):
    def test_bar_grid(self):
        self.assertAlmostEqual(K.BAR, 240 / 78)
        # the overlap cut: snare alone for one bar, then the mix starts (its own bar 1 is silent)
        self.assertAlmostEqual(K.bar_time(1), K.BAR)
        self.assertAlmostEqual(K.bar_time(2), 2 * K.BAR)
        b, beat = K.bar_of(K.bar_time(12, 1))
        self.assertEqual(b, 12)
        self.assertAlmostEqual(beat, 1.0, places=6)


class Cut(unittest.TestCase):
    def setUp(self):
        self.cut = R.load_cut()
        self.shots = self.cut["shots"]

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

    def test_every_shot_long_enough_to_register(self):
        for s in self.shots:
            self.assertGreaterEqual(s["end"] - s["start"], 2.0, s["id"])   # a horn shot on beat 2 is 3 beats

    def test_every_kind_has_a_renderer(self):
        import shots as S
        for s in self.shots:
            self.assertIn(s["kind"], S.KINDS, s["id"])

    def test_horn_shots_land_on_the_horns(self):
        # measured from the horns stem (2026-11-24): bar 12 beat 2, bar 14 beat 1, bar 16 beat 2, bar 18 beat 1
        horns = {1: (12, 1), 3: (14, 0), 7: (16, 1), 19: (18, 0)}
        alarms = [s for s in self.shots if s["kind"] == "alarm"]
        self.assertEqual(len(alarms), 4)
        for s in alarms:
            bar, beat = horns[s["level"]]
            self.assertAlmostEqual(s["start"], K.bar_time(bar, beat), places=6, msg=s["id"])

    def test_the_erhu_cut(self):
        # the second shot begins on the erhu's first note, where the snare roll cuts dead
        self.assertAlmostEqual(self.shots[1]["start"], 5.742, places=3)

    def test_no_word_near_the_great_secrets(self):
        # the Plot Agent's list (2026-11-24): never drawn, not even under a bar
        import shots as S
        text = (json.dumps(self.cut, ensure_ascii=False) + " ".join(S.TITLE_VEINS)).lower()
        for bad in ("shaft", " lid", "sleeper", "inventory", "not to be opened", "under the rock", "first rift",
                    "high mitflit", "it is looking", "stand still", "baldwin", "croglang"):
            self.assertNotIn(bad, text, bad)

    def test_twenty_different_bells_and_never_the_cracked_one(self):
        bells = next(s for s in self.shots if s["id"] == "V03")["bells"]
        self.assertEqual(len(bells), 20)
        self.assertEqual(len(set(bells)), 20)
        # bell-14 is cracked: "one bell does not fit", so no cracked bell may stand on the hill
        self.assertNotIn("bell-14.png", bells)

    @unittest.skipUnless(os.path.isdir(K.MASKS), "the masks are not on this machine")
    def test_every_named_mask_exists(self):
        for s in self.shots:
            for name in ([s["mask"]] if s.get("mask") else []) + [os.path.join("m2-bells", b) for b in s.get("bells", [])]:
                self.assertTrue(os.path.exists(os.path.join(K.MASKS, name)), f"{s['id']}: {name}")

    def test_no_tall_near_a_mitflit(self):
        # that mitflits were once tall is a secret (Plot Agent, 2026-11-24)
        for s in self.cut["shots"]:
            if s["kind"] == "heat":
                self.assertNotIn("tall", json.dumps(s, ensure_ascii=False).lower(), s["id"])

    def test_whale_night_never_reads_as_a_year(self):
        # "WHALE NIGHT · 212" beside 4721 read as a year (Plot Agent, H6): 212 is always "212 dead" or spelt out
        for run in re.findall(r"212(?! dead)", json.dumps(self.cut, ensure_ascii=False).lower()):
            self.fail("a bare 212 in cut.json")

    def test_every_kanji_is_a_checked_word(self):
        words = {w["kanji"] for w in json.load(open(os.path.join(TOOL, "kanji.json"), encoding="utf-8"))["words"]}
        for run in cjk_runs(self.cut):
            if run == "空白相続":                      # the title: each half is a checked word
                self.assertIn("空白", words)
                self.assertIn("相続", words)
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
        rng = np.random.default_rng(1)
        stem = rng.normal(0, 1, 4 * n).astype(np.float32)          # a 4-bar loop
        mix = np.zeros(6 * n, np.float32)
        mix[2 * n:6 * n] = stem                                      # enters at bar 3
        rows = AM.presence(mix, stem, 6, n)
        self.assertEqual([r["corr"] > 0.9 for r in rows], [False, False, True, True, True, True])
        self.assertEqual([r["loopBar"] for r in rows][2:], [0, 1, 2, 3])


class Drawing(unittest.TestCase):
    def test_redaction_marks_are_drawn_bars(self):
        lay = K.text_layer(100, 400, [dict(text="AB ████ CD", face="mono", size=0.3, x=0.05, y=0.2)])
        # the middle of the run is solid ink, whatever glyph the font has for the block
        col = lay[:, 100]
        self.assertGreater(col.max(), 0.99)
        self.assertGreater((col > 0.99).sum(), 15)

    def test_redaction_bar_may_run_off_the_frame(self):
        # regression: V14's last sweep starts at x = -0.02 and crashed the first full render
        m = K.redaction_bar(90, 160, -0.02, -0.01, 1.02, 0.07, 0.7, seed=1)
        self.assertEqual(m.shape, (90, 160))
        self.assertGreater(m[:5, :100].mean(), 0.5)

    def test_kanji_get_a_japanese_face(self):
        self.assertEqual(K.face_for("cond", "義務"), "mincho")
        self.assertEqual(K.face_for("cond", "DUTY"), "cond")

    def test_stamp_lands(self):
        a0, _ = K.stamp(90, 160, "X", 0.5, 0.5, 0.2, 0, 0.0)
        a1, _ = K.stamp(90, 160, "X", 0.5, 0.5, 0.2, 0, 1.0)
        self.assertEqual(a0.max(), 0)
        self.assertGreater(a1.max(), 0.5)


@unittest.skipUnless(FONTS_PRESENT, "the opening's fonts are not downloaded on this machine")
class Frames(unittest.TestCase):
    def test_every_shot_renders_a_frame(self):
        cut = R.load_cut()
        for s in cut["shots"]:
            T = (s["start"] + s["end"]) / 2
            img = R.render_frame(T, 256, 144, cut["shots"], label=True, strip=12)
            self.assertEqual(img.shape, (156, 256, 3), s["id"])
            self.assertGreater(img.std(), 2, f"{s['id']} rendered a flat frame")

    def test_every_shot_renders_its_first_and_last_frames(self):
        # the ends of a shot are where its moves begin and finish (V14's sweep lives in its last beat)
        cut = R.load_cut()
        for s in cut["shots"]:
            for T in (s["start"], s["end"] - 1 / 24):
                img = R.render_frame(T, 192, 108, cut["shots"], label=False)
                self.assertEqual(img.shape, (108, 192, 3), s["id"])


if __name__ == "__main__":
    unittest.main()
