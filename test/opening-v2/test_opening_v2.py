"""Tests for the new opening's tools (tools/opening-v2/, bi-aw6), draft 4.

Run:  npm run test:opening-v2   (python -X utf8 -m unittest discover -s test/opening-v2 -t test/opening-v2)

Several tests pin Ingram's notes, so that a later change cannot quietly undo them. From drafts 1 and 2: less text
that stays long enough to read, text that never jumps, fewer shots, a moving camera, the music's own landmarks, every
kanji checked against JMdict. From draft 3b: camera moves that keep one speed from cut to cut instead of easing in
and out, hits on the music, "a whole range of transitions", LEMON MILK in extra bold with its spacing kept, and the
title's words clear of the kanji.
"""
import gzip
import json
import math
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
import motion as MO        # noqa: E402
import render as R         # noqa: E402

CJK = re.compile(r"[　-鿿豈-﫿]+")
FONTS_PRESENT = os.path.exists(os.path.join(K.FONTS, "lemon-milk", "LEMONMILK-Bold.otf"))
OLD_TIMELINE = os.path.join(ROOT, "data", "title-sequences", "opening.json")
FPS = 24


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

    def test_few_shots_that_linger(self):
        # "You will have to lose a shot or two": draft 2 had 18 shots; and every picture holds long enough to take in
        self.assertLessEqual(len(self.shots), 15)
        for s in self.shots:
            if s["kind"] == "preroll":
                continue
            self.assertGreaterEqual(s["end"] - s["start"], 3.0, s["id"])

    def test_every_kind_has_a_renderer(self):
        import shots as S
        for s in self.shots:
            self.assertIn(s["kind"], S.KINDS, s["id"])

    def test_the_horns_land(self):
        # measured from the horns stem: bar 12 beat 2, bar 14 beat 1, bar 16 beat 2, bar 18 beat 1
        strip = self.by["V09"]
        self.assertAlmostEqual(strip["start"], K.bar_time(12, 1), places=3)
        self.assertAlmostEqual(strip["events"]["one"], K.bar_time(12, 1), places=3)
        self.assertAlmostEqual(strip["events"]["three"], K.bar_time(14, 0), places=3)
        self.assertAlmostEqual(self.by["V11"]["start"], K.bar_time(16, 1), places=3)
        self.assertAlmostEqual(self.by["V12"]["start"], K.bar_time(18, 0), places=3)

    def test_the_ship_is_struck_on_the_swell_and_the_choir_answers(self):
        # her note: the cymbal swell into the choir "could be the mitflit ship being struck in space"
        strike, fall = self.by["V07"], self.by["V08"]
        self.assertEqual(strike["kind"], "strike")
        self.assertAlmostEqual(fall["start"], K.bar_time(11), places=3)
        self.assertLess(strike["events"]["strike"], fall["start"])
        self.assertGreater(strike["events"]["strike"], fall["start"] - 0.6)

    def test_the_picture_moves_on_the_snare(self):
        strokes = [s["t"] for s in R.S.STROKES.get("strokes", [])]
        if not strokes:
            self.skipTest("the strokes file is not on this machine")
        on = lambda t: any(abs(t - s) < 0.002 for s in strokes)
        ev = self.by["V03"]["events"]
        for k in ("name", "strike", "pen", "stamp"):
            self.assertTrue(on(ev[k]), f"the letter's {k} is not on a stroke")
        up = self.by["V02"]["events"]
        for t in [up["flare"], up["burst"]] + up["kicks"]:
            self.assertTrue(on(t), f"the push's hit at {t} is not on a stroke")

    def test_the_intro_leads_with_kurose(self):
        # "I like the shot above of Kurose which might be a good shot to lead with as an intro"
        first = next(s for s in self.shots if s["kind"] not in ("preroll",))
        self.assertEqual(first["kind"], "uphere")
        self.assertIn("place-from-up-here.png", first["image"])
        self.assertEqual(self.by["V03"]["start"], first["events"]["burst"])     # the letter comes out of the burst

    def test_every_line_is_held_long_enough_to_read(self):
        # "by the time it's all appeared there is no time to finish reading it": a line stays at least 2 s
        for s in self.shots:
            for item in s.get("text", {}).get("lines", []):
                at = s["start"] + item[1]
                end = s["end"] - s.get("sweep", 0)
                self.assertGreaterEqual(end - at, 2.0, f"{s['id']}: {item[0]}")
        strip = self.by["V09"]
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

    def test_every_painting_shot_finds_a_picture(self):
        # a painting the Midjourney Agent has not delivered falls back to an approved one; a painting shot with
        # neither would fail at render time, so it fails here first
        import shots as S
        for s in self.shots:
            if s["kind"] == "painting":
                self.assertIsNotNone(S.art_path(*s["image"]), s["id"])
            for key in ("bg",):
                if s.get(key):
                    self.assertIsNotNone(S.art_path(*s[key]), f"{s['id']} {key}")

    def test_kanji_on_a_pale_sky_are_dark(self):
        # draft 4's critique pass: pale kanji vanished on the bells' dusk sky and the rooftop's sepia
        import shots as S
        for s in self.shots:
            name = s.get("text", {}).get("kanjiColour")
            if name:
                self.assertIn(name, S.INKS, s["id"])
        self.assertIn(self.by["V04"]["text"].get("kanjiColour"), ("vermilion", "darkred", "ink"))
        self.assertIn(self.by["V05"]["text"].get("kanjiColour"), ("vermilion", "darkred", "ink"))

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
        for run in cjk_runs(self.cut) + ["空白相続", "第一部"]:      # the title logo carries these two
            if run in composed:
                continue
            self.assertIn(run, words, f"{run} is not in kanji.json, so it has not been checked against JMdict")


class Variants(unittest.TestCase):
    """The options clip: another way to cut a shot, for her to choose (variants.json)."""

    def test_every_variant_names_real_shots_and_leaves_the_rest_alone(self):
        with open(R.VARIANTS, encoding="utf-8") as f:
            variants = {k: v for k, v in json.load(f).items() if not k.startswith("$")}
        main = R.load_cut()
        ids = {s["id"] for s in main["shots"]}
        for name, change in variants.items():
            self.assertTrue(set(change) <= ids, name)
            cut = R.load_cut(variant=name)
            for a, b in zip(main["shots"], cut["shots"]):
                if a["id"] not in change:
                    self.assertEqual(a, b, f"{name} changed {a['id']}")
                self.assertEqual(a["start"], b["start"])               # a variant never moves the cut

    def test_the_italic_variant_sets_the_italic_face(self):
        cut = R.load_cut(variant="italic")
        title = next(s for s in cut["shots"] if s["kind"] == "title")
        self.assertEqual(title["face"], "lemon-xbi")


class Transitions(unittest.TestCase):
    """Her note on draft 3b: "we have a whole range of transitions and ... fades might look nicer from one scene to
    the next than hard edits"."""

    def setUp(self):
        self.cut = R.load_cut()
        self.shots = self.cut["shots"]

    def test_a_range_of_transitions(self):
        kinds = [R.transition_in(s)[0] for s in self.shots[1:]]
        for k in kinds:
            self.assertIn(k, MO.KINDS)
        self.assertGreaterEqual(len(set(kinds)), 4)
        self.assertGreaterEqual(sum(k in ("ol", "luma") for k in kinds), 3)          # dissolves, not only cuts

    def test_dissolves_fit_inside_their_shots(self):
        for a, b in zip(self.shots, self.shots[1:]):
            kind, dur = R.transition_in(b)
            if kind in ("ol", "luma", "white", "black"):
                self.assertGreater(dur, 0, b["id"])
                self.assertLessEqual(dur / 2, (a["end"] - a["start"]) / 3, b["id"])
                self.assertLessEqual(dur / 2, (b["end"] - b["start"]) / 3, b["id"])

    def test_blends_start_on_the_old_shot_and_end_on_the_new(self):
        a = np.full((4, 4, 3), 0.2, np.float32)
        b = np.full((4, 4, 3), 0.7, np.float32)
        for kind in ("ol", "luma", "white", "black"):
            np.testing.assert_allclose(MO.blend(kind, a, b, 0.0), a, atol=1e-5, err_msg=kind)
            np.testing.assert_allclose(MO.blend(kind, a, b, 1.0), b, atol=1e-5, err_msg=kind)
        np.testing.assert_allclose(MO.blend("white", a, b, 0.5), 1.0, atol=1e-5)
        np.testing.assert_allclose(MO.blend("black", a, b, 0.5), 0.0, atol=1e-5)

    def test_a_luma_dissolve_lets_the_light_through_first(self):
        a = np.zeros((40, 40, 3), np.float32)
        b = np.zeros((40, 40, 3), np.float32)
        b[:, :20] = 0.9                                              # a bright half and a dark half
        b[:, 20:] = 0.1
        mid = MO.blend("luma", a, b, 0.5)
        self.assertGreater(mid[:, :20].mean() / 0.9, mid[:, 20:].mean() / 0.1 + 0.3)

    @unittest.skipUnless(FONTS_PRESENT, "the opening's fonts are not downloaded on this machine")
    def test_a_dissolve_shows_both_shots(self):
        b = next(s for s in self.shots if R.transition_in(s)[0] == "ol")
        i = self.shots.index(b)
        img, _, ids = R.picture_at(b["start"], 192, 108, self.shots)
        self.assertEqual(ids, [self.shots[i - 1]["id"], b["id"]])
        only_a = R.draw_shot(self.shots[i - 1], b["start"], 192, 108)[0]
        only_b = R.draw_shot(b, b["start"], 192, 108)[0]
        np.testing.assert_allclose(img, 0.5 * only_a + 0.5 * only_b, atol=1e-4)


class Motion(unittest.TestCase):
    """Her note on draft 3b: easing in "feels like it starts with no energy", easing out "like it's losing energy"."""

    def test_lin_keeps_one_speed_and_carries_on_past_the_cut(self):
        v = [MO.lin(u, 4.0, 10.0, 30.0) for u in (-0.5, 0.0, 0.5, 2.0, 3.5, 4.0, 4.5)]
        steps = np.diff([MO.lin(u, 4.0, 10.0, 30.0) for u in np.arange(-0.5, 4.6, 1 / FPS)])
        self.assertAlmostEqual(v[1], 10.0)
        self.assertAlmostEqual(v[5], 30.0)
        self.assertLess(v[0], 10.0)                                  # still moving before the cut (a dissolve)
        self.assertGreater(v[6], 30.0)
        self.assertLess(np.ptp(steps), 1e-9)

    def test_expo_zooms_at_one_ratio(self):
        r = [MO.expo(u + 1 / FPS, 3.0, 1.0, 2.0) / MO.expo(u, 3.0, 1.0, 2.0) for u in np.arange(0, 3.0, 1 / FPS)]
        self.assertLess(np.ptp(r), 1e-9)

    def test_a_kick_lands_at_once_and_settles(self):
        self.assertEqual(MO.kick(9.99, 10.0, 1.0), 0.0)
        self.assertGreater(MO.kick(10.0 + 2 / FPS, 10.0, 1.0), 0.5)       # most of it in two frames
        self.assertGreater(MO.kick(10.5, 10.0, 1.0), 0.99)                 # and still by half a second
        self.assertLessEqual(MO.kick(20.0, 10.0, 1.0), 1.0)

    def test_a_shake_is_short_dies_away_and_starts_with_the_hit(self):
        hit = 5.0
        self.assertEqual(MO.shake(hit - 0.01, hit, 10.0), (0.0, 0.0))
        self.assertEqual(MO.shake(hit + 12 / FPS + 0.001, hit, 10.0, frames=12), (0.0, 0.0))
        dx0, dy0 = MO.shake(hit + 0.001, hit, 10.0, angle=0.0)
        self.assertGreater(dx0, 7.0)                                 # first move along the hit, near full size
        xs = [MO.shake(hit + (k + 0.5) / FPS, hit, 10.0, frames=12)[0] for k in range(12)]
        signs = np.sign(xs)
        self.assertTrue(all(signs[k] == signs[k + 1] for k in range(0, 12, 2)))   # the dominant axis on twos
        self.assertTrue(all(signs[k] != signs[k + 2] for k in range(0, 10, 2)))
        self.assertGreater(abs(xs[0]), abs(xs[-1]))

    def test_a_flash_holds_then_falls_away(self):
        self.assertEqual(MO.flash(1.0 - 0.01, 1.0), 0.0)
        self.assertEqual(MO.flash(1.0 + 0.5 / FPS, 1.0, hold=1, fade=4), 1.0)
        self.assertEqual(MO.flash(1.0 + 6 / FPS, 1.0, hold=1, fade=4), 0.0)

    def _speeds(self, f, t0, t1):
        """Screen speed (px per frame) and zoom ratio per frame of a camera f(T) -> (x, y, s), at its start, middle
        and end."""
        out = []
        for T in (t0, (t0 + t1) / 2, t1 - 1 / FPS):
            x0, y0, s0 = f(T)
            x1, y1, s1 = f(T + 1 / FPS)
            out.append((math.hypot((x1 - x0) * s0, (y1 - y0) * s0), s1 / s0))
        return out

    def test_no_painting_shot_eases_in_or_out(self):
        import shots as S
        cut = R.load_cut()
        for sh in cut["shots"]:
            if sh["kind"] != "painting" or sh.get("kicks"):
                continue
            path = S.art_path(*sh["image"])
            ih, iw = S.picture(path).shape[:2]
            sp = self._speeds(lambda T: S.painting_camera(T, sh, iw, ih, 1920, 1080), sh["start"], sh["end"])
            (v0, r0), (v1, r1), (v2, r2) = sp
            self.assertAlmostEqual(v0 / v1, 1.0, delta=0.06, msg=f"{sh['id']} starts at another speed")
            self.assertAlmostEqual(v2 / v1, 1.0, delta=0.06, msg=f"{sh['id']} ends at another speed")
            self.assertAlmostEqual(r0, r1, delta=1e-6, msg=sh["id"])
            self.assertAlmostEqual(r2, r1, delta=1e-6, msg=sh["id"])

    def test_the_push_into_kurose_never_slows(self):
        import shots as S
        cut = R.load_cut()
        sh = dict(next(s for s in cut["shots"] if s["kind"] == "uphere"))
        sh["events"] = dict(sh["events"], kicks=[])                        # the steady move under the kicks
        ev = sh["events"]
        cam = lambda T: S._uphere_cam(T, sh, 1920, 1080, 3072, 1536)
        r = [cam(T + 1 / FPS)[0] / cam(T)[0] for T in (ev["in"], (ev["in"] + ev["burst"]) / 2, ev["burst"] - 1 / FPS)]
        self.assertLess(np.ptp(r), 1e-9)
        self.assertGreater(r[0], 1.0)
        bx, by = S._from_old(*S.BURST_OLD, 1920, 1080)
        _, _, _, sx, sy = cam(ev["burst"])
        self.assertAlmostEqual(sx, bx, places=3)                          # the island lands under the burst
        self.assertAlmostEqual(sy, by, places=3)

    def test_the_strike_clip_lands_its_last_frame_on_the_hit(self):
        # the Midjourney Agent's video: calm, then the lightning crawls from frame `crawl`; sped up evenly so that its
        # last frame (which is ship-strike.png) is on screen at the hit, the cymbal's peak
        import shots as S
        cut = R.load_cut()
        sh = next(s for s in cut["shots"] if s["kind"] == "strike")
        go, hit, crawl = sh["clipGo"], sh["events"]["strike"], sh["clipCrawl"]
        last = 121
        self.assertEqual(S.clip_frame(go, go, hit, crawl, last), crawl)
        self.assertEqual(S.clip_frame(hit, go, hit, crawl, last), last)
        self.assertEqual(S.clip_frame(hit + 1, go, hit, crawl, last), last)
        self.assertEqual(S.clip_frame(go - 2, go, hit, crawl, last), 0.0)        # the calm first frame holds
        self.assertAlmostEqual(S.clip_frame(go - 0.5, go, hit, crawl, last), crawl - 12)   # calm at its own speed
        steps = np.diff([S.clip_frame(t, go, hit, crawl, last) for t in np.arange(go, hit, 1 / FPS)])
        self.assertLess(np.ptp(steps), 1e-9)                                       # one even speed
        self.assertGreater(steps[0], 1.0)                                          # faster than life
        self.assertLess(sh["start"] + 0.4, go)                                     # after the dissolve has begun

    def test_the_title_pulls_back_at_one_ratio_then_leans_in(self):
        import shots as S
        cut = R.load_cut()
        sh = next(s for s in cut["shots"] if s["kind"] == "title")
        ev = sh["events"]
        z = lambda T: S.title_camera(T, sh)[0]
        back = [z(T + 1 / FPS) / z(T) for T in np.arange(sh["start"], ev["r08"] - 1 / FPS, 0.5)]
        self.assertLess(np.ptp(back), 1e-9)
        self.assertLess(back[0], 1.0)
        lean = [z(T + 1 / FPS) / z(T) for T in np.arange(ev["r08"], sh["end"] - 1 / FPS, 0.5)]
        self.assertLess(np.ptp(lean), 1e-9)
        self.assertGreater(lean[0], 1.0)


class Critique(unittest.TestCase):
    """The jump scan of a critique pass (critique.py): a sudden change with nothing planned near it is a fault."""

    def test_a_jump_with_nothing_planned_is_reported(self):
        import critique as C
        diffs = [0.01] * 100
        diffs[50] = 0.3                                              # a cut, planned at 50 / 24 s
        diffs[80] = 0.3                                              # and a jump nobody planned
        rows = C.spikes(diffs, [(50 / 24, "cut into V02")])
        self.assertEqual([r["frame"] for r in rows], [50, 80])
        self.assertEqual(rows[0]["planned"], ["cut into V02"])
        self.assertEqual(rows[1]["planned"], [])

    def test_an_effect_running_on_after_its_moment_counts_as_planned(self):
        import critique as C
        diffs = [0.01] * 100
        diffs[60] = 0.2                                              # 0.4 s after a stamp: its shake
        self.assertEqual(C.spikes(diffs, [(50 / 24, "V03 stamp")])[0]["planned"], ["V03 stamp"])

    def test_the_planned_moments_include_every_cut_and_event(self):
        import critique as C
        cut = R.load_cut()
        labels = [p for _, p in C.planned_moments(cut)]
        self.assertIn("cut into V03", labels)
        self.assertIn("V07 strike", labels)
        self.assertIn("V02 kicks", labels)


KANJI_FIXTURE = """<?xml version="1.0" encoding="UTF-8"?>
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
                f.write(KANJI_FIXTURE)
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

    def test_gold_is_found_in_a_marble_photograph_and_stays_gold(self):
        import marble as MB
        tex = np.zeros((20, 20, 3), np.float32) + 0.03               # black stone
        tex[10, :] = [0.85, 0.62, 0.28]                              # one gold vein
        g = MB.gold_of(tex)
        self.assertGreater(g[10].min(), 0.9)
        self.assertLess(g[5].max(), 0.05)
        mask = np.ones((20, 20), np.float32)
        lit = MB.shade_texture(MB.texture_marble(("test-gold", 20, 20), mask, tex), np.ones((20, 20), np.float32),
                               np.ones((20, 20), np.float32))
        r, gg, b = lit[10, 10]
        self.assertGreater(r - b, 0.15)                              # still gold under full light, not white


@unittest.skipUnless(FONTS_PRESENT, "the opening's fonts are not downloaded on this machine")
class TitleType(unittest.TestCase):
    """Her word on draft 3b: "I personally like the Lemon Milk font in extra bold but I'm not sure about italic"."""

    def test_extra_bold_keeps_every_letter_apart(self):
        # growing Bold's outline used to close the gaps (L touched A, R touched I); draw_spaced moves them apart
        import cv2
        import type_ref as TR
        from PIL import ImageFont
        for weight in ("bold", "extrabold", "extrabolditalic"):
            name, grow = TR.WEIGHTS[weight]
            f = ImageFont.truetype(os.path.join(TR.LEMON, name), 200)
            m = TR.draw_spaced("BLANK INHERITANCE", f, int(round(grow * TR.cap_height(f))))
            n, _ = cv2.connectedComponents((m > 0.5).astype(np.uint8))
            self.assertEqual(n - 1, 16, weight)                     # sixteen letters, none touching

    def test_extra_bold_is_heavier_than_bold(self):
        import type_ref as TR
        b = TR.embolden_mask("BLANK", "bold", 800, 300).mean()
        xb = TR.embolden_mask("BLANK", "extrabold", 800, 300).mean()
        self.assertGreater(xb, b * 1.04)

    def test_dressed_letters_land_on_our_letters(self):
        # the Midjourney Agent dresses our set type (type_ref.py); laid back onto the title's wordmark, the dressed
        # letters must cover ours, not drift: here a "dressed" picture is the set type itself, lit white
        import marble as MB
        import nge as N
        import type_ref as TR
        wm = N.title_parts(0.5, "lemon-xb")["wordmark"]
        ref = TR.embolden_mask(TR.TITLE, "extrabold", 1472, 824, fill=0.88, lines=1)
        ys, xs = np.nonzero(ref > 0.5)
        box = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
        dressed = np.repeat(ref[..., None], 3, axis=2).astype(np.float32)
        mat = MB.dressed_marble(("test-dress", wm.shape), wm, dressed, box)
        lit = MO.luminance(mat["tex"]) > 0.5
        ours = wm > 0.5
        iou = (lit & ours).sum() / (lit | ours).sum()
        self.assertGreater(iou, 0.9)
        self.assertTrue(np.all(mat["alpha"][wm > 0.95] > 0.98))      # the cut-out holds every letter whole

    def test_the_words_sit_clear_of_the_kanji(self):
        # draft 4's first critique: LEMON MILK's taller capitals sat under the blade kanji's tops
        import nge as N
        for face in ("lemon-xb", "lemon-xbi"):
            p = N.title_parts(1.0, face)
            wm, ka = p["wordmark"], p["kanji_alpha"]
            self.assertLess(float((wm * ka).sum() / wm.sum()), 0.03, face)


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

    def test_the_speed_lines_fly_from_the_island(self):
        # her note: "use the same wiggly lines" (the old R03/R04 speed lines) on the From Up Here push
        import shots as S
        cut = R.load_cut()
        sh = next(s for s in cut["shots"] if s["kind"] == "uphere")
        clip = S._uphere_lines(sh["id"], 1920, 1080, 3072, 1536)
        self.assertEqual(clip["layer"]["style"], "hand")
        self.assertEqual(clip["on"], 2)
        travel = [k["travel"] for k in clip["keys"]]
        self.assertTrue(all(b >= a for a, b in zip(travel, travel[1:])))
        speeds = np.diff(travel)
        self.assertGreater(speeds[-1], speeds[1])                   # faster as the push goes in
        at_burst = min(clip["keys"], key=lambda k: abs(k["t"] - sh["events"]["burst"]))
        self.assertLessEqual(abs(at_burst["t"] - sh["events"]["burst"]), 1 / 24)
        self.assertAlmostEqual(at_burst["ox"], S.BURST_OLD[0], delta=4)   # fired from where the burst lands
        self.assertAlmostEqual(at_burst["oy"], S.BURST_OLD[1], delta=4)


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

    def test_every_title_face_renders(self):
        for face in ("lemon-xb", "lemon-xbi", "nge"):
            cut = R.load_cut(face=face)
            title = next(s for s in cut["shots"] if s["kind"] == "title")
            img = R.render_frame(title["events"]["ignite"] + 1.0, 192, 108, cut["shots"], label=False)
            self.assertGreater(img.std(), 2, face)

    def test_each_shot_is_rendered_by_its_own_workers(self):
        # the first full-quality render ran out of memory: every worker held every painting. Now each shot's frames
        # go to a fresh set of workers, in order, and no frame is lost or repeated
        cut = R.load_cut()
        times = [i / 24 for i in range(int(cut["duration"] * 24))]
        segs = R.frame_segments(cut["shots"], times)
        self.assertEqual([t for s in segs for t in s], times)
        self.assertEqual(len(segs), len(cut["shots"]))
        for s in segs:
            self.assertEqual(len({R.shot_index(cut["shots"], t) for t in s}), 1)
        self.assertLessEqual(R.default_workers(), R.MAX_WORKERS)

    def test_paintings_are_held_as_bytes(self):
        import shots as S
        im = S.picture(S.art_path("place-from-up-here.png"))
        self.assertEqual(im.dtype, np.uint8)                        # a quarter of the memory of floats
        frame = S.view(S.art_path("place-from-up-here.png"), 64, 36, 1536, 768, 0.03)
        self.assertEqual(frame.dtype, np.float32)
        self.assertLessEqual(frame.max(), 1.0)

    @unittest.skipUnless(os.name == "nt", "the priority class is Windows's")
    def test_renders_run_below_normal_priority(self):
        # a full-quality render pinned the CPU and froze the Midjourney Agent's Chrome
        import subprocess
        code = ("import sys, ctypes; sys.path.insert(0, %r); import render as R; R.lower_priority(); "
                "k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; "
                "k.GetPriorityClass.argtypes = [ctypes.c_void_p]; print(k.GetPriorityClass(k.GetCurrentProcess()))" % TOOL)
        out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(out.stdout.strip(), str(0x00004000), out.stderr)

    def test_full_quality_is_full_size(self):
        self.assertEqual(R.SIZES["full"][:2], (1920, 1080))
        self.assertEqual(R.SIZES["final"], (1920, 1080, 0))


if __name__ == "__main__":
    unittest.main()
