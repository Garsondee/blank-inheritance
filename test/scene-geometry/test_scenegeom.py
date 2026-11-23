"""Scene geometry's pure parts: vanishing points, the camera port, lamps, floor and shape helpers, the judgement.

Run: python -m unittest discover -s test/scene-geometry -t test/scene-geometry
"""

import math
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools", "scene-geometry"))

import cv2  # noqa: E402
import numpy as np  # noqa: E402

from scenegeom import floor, judge, lamps, rig, shapes, stage, stagefile, vanishing  # noqa: E402


def radiating(vp, n=40, seed=1, w=1920, h=960):
    """Segments lying on lines through vp, scattered over the picture."""
    rng = np.random.default_rng(seed)
    segs = []
    while len(segs) < n:
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        d = np.array([vp[0] - x, vp[1] - y])
        d /= np.linalg.norm(d)
        L = rng.uniform(60, 200)
        seg = [x, y, x + d[0] * L, y + d[1] * L]
        if vanishing.classify([seg])[0] == "o":
            segs.append(seg)
    return np.array(segs)


class TestVanishing(unittest.TestCase):
    def test_classify(self):
        k = vanishing.classify([[0, 0, 100, 0], [0, 0, 0, 100], [0, 0, 100, 50], [0, 0, 100, 3]])
        self.assertEqual(list(k), ["h", "v", "o", "h"])

    def test_intersect(self):
        p = vanishing.intersect(vanishing.homogeneous([[0, 0, 1, 1]])[0], vanishing.homogeneous([[0, 2, 1, 1]])[0])
        self.assertAlmostEqual(p[0], 1)
        self.assertAlmostEqual(p[1], 1)
        self.assertIsNone(vanishing.intersect(vanishing.homogeneous([[0, 0, 1, 0]])[0], vanishing.homogeneous([[0, 1, 1, 1]])[0]))

    def test_finds_one_point_through_noise(self):
        vp = (950.0, 760.0)
        segs = np.vstack([radiating(vp, 40), np.random.default_rng(7).uniform(0, 900, (25, 4))])
        found = vanishing.find_vanishing_points(segs, 1920, 960)
        self.assertGreaterEqual(len(found), 1)
        self.assertLess(math.dist((found[0]["x"], found[0]["y"]), vp), 3.0)
        cam = vanishing.camera_from(found[:1], 1920, 960)
        self.assertEqual(cam["kind"], "one-point")
        self.assertAlmostEqual(cam["horizon"], 760 / 960, places=2)

    def test_refuses_a_few_stray_lines(self):
        segs = radiating((900, 20), 4)
        self.assertEqual(vanishing.find_vanishing_points(segs, 1920, 960), [])

    def test_two_points_give_horizon_and_lens(self):
        f = 2000.0
        cx, cy = 960.0, 480.0
        # A camera at 40 degrees to a room's walls: the two points lie at cx - f tan(40) and cx + f / tan(40).
        a = (cx - f * math.tan(math.radians(40)), 600.0)
        b = (cx + f / math.tan(math.radians(40)), 600.0)
        self.assertAlmostEqual(vanishing.focal_from_two(a, b, (cx, 600.0)), f, places=6)
        self.assertIsNone(vanishing.focal_from_two((1500, 600), (1800, 600), (cx, 600)))
        vps = [{"x": a[0], "y": a[1]}, {"x": b[0], "y": b[1]}]
        cam = vanishing.camera_from(vps, 1920, 960)
        self.assertEqual(cam["kind"], "two-point")
        self.assertAlmostEqual(cam["horizon"], 600 / 960)
        self.assertAlmostEqual(cam["roll"], 0.0)
        self.assertEqual(cam["vanish"], 0.5)

    def test_no_lens_when_a_point_is_near_the_middle(self):
        # A hall's one-point vanishing point near the middle, and a stair's slant meeting far off to the right.
        vps = [{"x": 760.0, "y": 800.0}, {"x": 2460.0, "y": 750.0}]
        cam = vanishing.camera_from(vps, 1920, 960)
        self.assertEqual(cam["kind"], "one-point")
        self.assertIsNone(cam["focal"])
        self.assertAlmostEqual(cam["horizon"], 800 / 960)

    def test_upright_lean(self):
        straight = [[x, 0, x, 300] for x in range(0, 1000, 100)]
        self.assertAlmostEqual(vanishing.upright_lean(straight), 0.0)
        leaning = [[x, 0, x + 300 * math.tan(math.radians(3)), 300] for x in range(0, 1000, 100)]
        self.assertAlmostEqual(vanishing.upright_lean(leaning), 3.0, places=4)
        self.assertIsNone(vanishing.upright_lean([[0, 0, 0, 10]]))


class TestRigParity(unittest.TestCase):
    """Numbers from module/stagecraft/scripts/core/rigspace.mjs for the same painting and rig."""

    def setUp(self):
        self.r = rig.Rig((1920, 960), {"horizon": 0.56, "floorFront": 0.935, "depth": 1.1, "vanish": 0.52, "lift": 250})

    def test_camera(self):
        self.assertAlmostEqual(self.r.f, 2816)
        self.assertAlmostEqual(self.r.cx, 1337.6, places=6)
        self.assertAlmostEqual(self.r.cy, 556.4, places=6)
        self.assertAlmostEqual(self.r.floor_y, 1096.4, places=6)

    def test_standing_and_back(self):
        X, Z = self.r.standing((0.4, 0.93))
        self.assertAlmostEqual(X, -350.27027027027043, places=6)
        self.assertAlmostEqual(Z, -38.05405405405418, places=6)
        X, Z = self.r.standing((0.5, 0.782))
        self.assertAlmostEqual(Z, -1940.7567567567585, places=6)
        fx, fy = self.r.fraction_of(-300, -2000)
        self.assertAlmostEqual(fx, 0.459091915836102, places=9)
        self.assertAlmostEqual(fy, 0.7792691029900334, places=9)
        sx, sy, k = self.r.screen_of(100, 200, -1000)
        self.assertAlmostEqual(sx, 1411.3945492662474, places=6)
        self.assertAlmostEqual(sy, 807.3014675052411, places=6)
        self.assertAlmostEqual(k, 0.7379454926624738, places=9)

    def test_above_horizon_is_no_floor(self):
        self.assertIsNone(self.r.standing((0.5, 0.3)))

    def test_depth_from_focal(self):
        # 1920 x 960 covers the 2560 x 1440 page at a scale of 1.5: a focal length of one painting width is 1.125 pages.
        self.assertAlmostEqual(rig.depth_from_focal(1920, (1920, 960)), 1.125)

    def test_box_front_face_stands_where_drawn(self):
        box = {"x": [0.3, 0.6], "top": 0.75, "base": 0.88, "depth": 300}
        pts = rig.box_corners(self.r, box)
        self.assertEqual(len(pts), 8)
        (l0, b0), (r0, b1), (r1, t1), (l1, t0) = pts[:4]
        self.assertAlmostEqual(l0, 0.3, places=6)
        self.assertAlmostEqual(r0, 0.6, places=6)
        self.assertAlmostEqual(b0, 0.88, places=6)
        self.assertAlmostEqual(t0, 0.75, places=6)
        # The back face is further away, so nearer the horizon (0.56) than the front.
        self.assertLess(pts[4][1], 0.88)
        self.assertGreater(pts[4][1], 0.56)
        self.assertIsNone(rig.box_corners(self.r, {"x": [0.3, 0.6], "top": 0.2, "base": 0.4, "depth": 100}))


class TestLamps(unittest.TestCase):
    def picture(self):
        img = np.full((200, 400, 3), 20, np.uint8)
        cv2.circle(img, (80, 50), 12, (60, 160, 255), -1)       # an orange lantern (BGR)
        cv2.circle(img, (80, 50), 4, (250, 250, 255), -1)       # its hot core
        cv2.rectangle(img, (250, 20), (330, 90), (235, 235, 230), -1)   # a pale window
        cv2.circle(img, (200, 170), 15, (90, 180, 250), -1)     # light lying on the floor
        return img

    def test_kinds(self):
        img = self.picture()
        fl = np.zeros(img.shape[:2], np.uint8)
        fl[150:, :] = 1
        found = {c["kind"]: c for c in lamps.candidates(img, floor=fl, min_area=0.0005)}
        self.assertEqual(set(found), {"lamp", "window", "pool"})
        self.assertAlmostEqual(found["lamp"]["at"][0], 0.2, places=2)
        r, g, b = found["lamp"]["colour"]
        self.assertGreater(r, b)

    def test_no_floor_no_pools(self):
        kinds = [c["kind"] for c in lamps.candidates(self.picture(), min_area=0.0005)]
        self.assertNotIn("pool", kinds)

    def test_match(self):
        cands = [{"at": [0.2, 0.2]}, {"at": [0.8, 0.3]}]
        lights = [{"id": "a", "at": [0.22, 0.21]}, {"id": "b", "at": [0.5, 0.9]}]
        pairs, lone_c, lone_l = lamps.match(cands, lights)
        self.assertEqual(len(pairs), 1)
        self.assertEqual(pairs[0][1]["id"], "a")
        self.assertEqual(lone_c, [cands[1]])
        self.assertEqual(lone_l, [lights[1]])


class TestFloorAndShapes(unittest.TestCase):
    def test_keep_seeded(self):
        m = np.zeros((50, 50), np.uint8)
        m[40:, :] = 1
        m[5:10, 5:10] = 1
        kept = floor.keep_seeded(m, (20, 45, 30, 50))
        self.assertEqual(kept[7, 7], 0)
        self.assertEqual(kept[45, 0], 1)

    def test_fill_holes(self):
        m = np.ones((100, 100), np.uint8)
        m[50:52, 50:52] = 0
        m[0:30, 0:30] = 0
        out = floor.fill_holes(m)
        self.assertEqual(out[50, 50], 1)
        self.assertEqual(out[5, 5], 0)

    def test_paint_and_far_edge(self):
        m = floor.paint_polys(np.zeros((100, 200), np.uint8), [[[0, 0.8], [1, 0.8], [1, 1], [0, 1]]], 1)
        self.assertAlmostEqual(floor.far_edge(m, 0.5), 0.8, places=2)
        m = floor.paint_polys(m, [[[0, 0], [0.5, 0], [0.5, 1], [0, 1]]], 0)
        self.assertEqual(m[90, 10], 0)
        self.assertEqual(m[90, 150], 1)

    def test_shape_candidates(self):
        fl = np.zeros((100, 200), np.uint8)
        fl[70:, :] = 1
        fl[75:90, 40:120] = 0   # a counter standing on the floor
        found = shapes.candidates(fl, 0.7)
        self.assertEqual(len(found), 1)
        s = found[0]
        self.assertAlmostEqual(s["x"][0], 0.2, places=2)
        self.assertAlmostEqual(s["x"][1], 0.6, places=2)
        self.assertAlmostEqual(s["base"], 0.89, places=2)
        self.assertFalse(s["cut"])
        self.assertEqual(s["id"], "S1")


class TestJudge(unittest.TestCase):
    def proposal(self):
        return {"camera": {"horizon": 0.7, "vanish": 0.5}, "shapes": [{"id": "S1", "x": [0, 1], "top": 0.7, "base": 0.8, "depth": 100}],
                "lamps": [{"id": "L1", "at": [0.1, 0.1], "colour": [255, 200, 100], "kind": "lamp"}]}

    def test_a_reason_is_required(self):
        with self.assertRaises(judge.JudgementError):
            judge.apply(self.proposal(), {"corrections": [{"what": "horizon", "value": 0.6}]})
        with self.assertRaises(judge.JudgementError):
            judge.apply(self.proposal(), {"corrections": [{"what": "lamp", "action": "reject", "reason": "x"}]})
        with self.assertRaises(judge.JudgementError):
            judge.apply(self.proposal(), {"corrections": [{"what": "shape", "id": "S9", "action": "reject", "reason": "x"}]})

    def test_corrections(self):
        j = {"corrections": [
            {"what": "horizon", "value": 0.65, "reason": "r"},
            {"what": "note", "reason": "checked, stands"},
            {"what": "shape", "id": "S1", "action": "adjust", "box": {"top": 0.72}, "name": "counter", "reason": "r"},
            {"what": "shape", "action": "add", "box": {"x": [0, 0.2], "top": 0.8, "base": 0.95, "depth": 50}, "reason": "r"},
            {"what": "lamp", "id": "L1", "action": "reject", "reason": "r"},
            {"what": "lamp", "action": "add", "at": [0.5, 0.1], "reason": "r"},
            {"what": "floor", "replace": [[[0, 0.8], [1, 0.8], [1, 1]]], "cut": [[[0, 0.9], [0.1, 0.9], [0.1, 1]]], "reason": "r"},
        ]}
        out = judge.apply(self.proposal(), j)
        self.assertEqual(out["camera"]["horizon"], 0.65)
        self.assertEqual(out["camera"]["by"], {"horizon": "judged", "vanish": "machine"})
        s1 = out["shapes"][0]
        self.assertEqual((s1["top"], s1["name"], s1["by"], s1["base"]), (0.72, "counter", "judged", 0.8))
        self.assertEqual(out["shapes"][1]["by"], "judged")
        self.assertEqual([l["id"] for l in out["lamps"]], ["JL1"])
        self.assertEqual([op for op, _ in out["floor_edits"]], ["cut", "add", "cut"])
        self.assertEqual(out["floor_edits"][0][1], judge.EVERYWHERE)
        self.assertEqual(len(out["corrections"]), 7)
        # The proposal itself is untouched.
        self.assertEqual(self.proposal()["shapes"][0]["top"], 0.7)


class TestStage(unittest.TestCase):
    RIG = {"horizon": 0.6, "floorFront": 0.99, "depth": 1.1, "vanish": 0.5, "lift": 250}

    def judged(self):
        return {
            "lamps": [
                {"id": "L1", "kind": "lamp", "at": [0.2, 0.2], "colour": [255, 180, 100], "area": 0.001, "by": "machine"},
                {"id": "L2", "kind": "window", "at": [0.8, 0.3], "colour": [220, 230, 240], "area": 0.004, "by": "judged"},
                {"id": "sun", "kind": "window", "at": [0.9, 0.05], "colour": [255, 220, 170], "key": True, "below": 0.95, "by": "judged"},
                {"id": "L3", "kind": "pool", "at": [0.5, 0.95], "area": 0.01, "by": "machine"},
            ],
            "shapes": [{"id": "J1", "name": "desk", "x": [0.3, 0.7], "top": 0.65, "base": 0.94, "by": "judged"},
                       {"id": "J2", "name": "tram", "x": [0.1, 0.2], "top": 0.3, "base": 0.7, "riser": False, "by": "judged"}],
        }

    def entry(self, rig=None):
        return stage.stage_entry("modules/x/y.webp", (1920, 960), rig or self.RIG, self.judged(), 0.9, lambda fx, fy: fx < 0.6)

    def test_lights_key_first_one_shadow_no_pools(self):
        lights = self.entry()["description"]["lights"]
        self.assertEqual([l["id"] for l in lights], ["sun", "window-2", "lamp-3"])
        self.assertEqual([l.get("shadow", False) for l in lights], [True, False, False])
        self.assertEqual(lights[0]["below"], 0.95)
        self.assertEqual(lights[0]["intensity"], 1.0)
        self.assertLess(lights[2]["intensity"], lights[1]["intensity"])

    def test_occluders_marks_and_rig(self):
        d = self.entry()["description"]
        desk, tram = d["occluders"]
        self.assertEqual(desk, {"id": "desk", "poly": [[0.3, 0.65], [0.7, 0.65], [0.7, 0.94], [0.3, 0.94]], "base": 0.94, "x": 0.5})
        self.assertIs(tram["riser"], False)
        # the floor's far edge 0.9, its front 0.99: marks 0.927, past 0.9, so no middle mark in front of the deck's orb
        self.assertEqual([m["at"] for m in d["marks"]], [[0.32, 0.927]])     # and the one off the floor is dropped
        self.assertEqual(d["rig"], self.RIG)
        self.assertEqual(d["cardScale"], stage.card_scale(self.RIG, (1920, 960)))
        self.assertEqual(self.entry()["partyRow"]["y"], 0.975)

    def test_marks_find_the_floor_column_by_column(self):
        # a room over a desk: floor from 0.94 in the middle (in front of the desk), from 0.9 at the sides
        floor_at = lambda fx, fy: fy >= (0.94 if 0.28 < fx < 0.72 else 0.9)
        marks = stage.marks_of(floor_at, 0.85, 0.99)
        self.assertEqual([m["at"] for m in marks], [[0.32, 0.955], [0.68, 0.955]])   # none on the desk; no middle one

    def test_marks_with_room_have_a_middle_one(self):
        e = stage.stage_entry("s", (1920, 960), self.RIG, self.judged(), 0.8, lambda fx, fy: True)
        self.assertEqual([m["at"][0] for m in e["description"]["marks"]], [0.32, 0.5, 0.68])

    def test_a_short_floor_moves_the_party_and_the_chalk_box(self):
        e = self.entry(dict(self.RIG, floorFront=0.94))
        self.assertEqual(e["partyRow"]["y"], 0.928)
        self.assertEqual(e["partyRow"]["step"], stage.party_row(e["description"]["cardScale"], (1920, 960), 0.94)["step"])
        self.assertEqual(e["description"]["chalk"]["box"], [0.405, 0.93])

    def test_life_size(self):
        # the camera 0.39 of the picture above the floor's front: 0.39 * 960 * 1.5 page pixels = 561.6 for 1.55 m of
        # eye; a 1.65 m person is that times 1.65 / 1.55, over a 468 card
        self.assertAlmostEqual(stage.life_size_scale(self.RIG, (1920, 960)), 561.6 * 1.65 / 1.55 / 468)
        # a seated painter (0.9 m): the same picture holds people nearly twice as tall
        self.assertAlmostEqual(stage.life_size_scale(self.RIG, (1920, 960), 0.9), 561.6 * 1.65 / 0.9 / 468)

    def test_card_scale_is_real_a_little_big_and_fits_the_party(self):
        far = dict(self.RIG, horizon=0.8, floorFront=0.94)      # a painter far back: people small
        life = stage.life_size_scale(far, (1920, 960))
        self.assertEqual(stage.card_scale(far, (1920, 960)), round(life * stage.BIG, 2))
        # close up and seated: real size would crowd the party out, so it stops at the crowd cap
        self.assertEqual(stage.card_scale(self.RIG, (1920, 960), 0.9), round(stage.crowd_cap((1920, 960)), 2))
        # never so small a face cannot be read
        tiny = dict(self.RIG, horizon=0.97, floorFront=0.99)
        self.assertEqual(stage.card_scale(tiny, (1920, 960)), stage.SCALE_RANGE[0])

    def test_the_party_fits_at_the_crowd_cap(self):
        cap = stage.crowd_cap((1920, 960))
        row = stage.party_row(cap, (1920, 960), 0.99)
        card_w = 280 * cap / 2880
        inner_left_edge = row["wings"][0] + 2 * row["step"] + card_w / 2
        self.assertAlmostEqual(inner_left_edge, 0.5 - stage.MIDDLE_OPEN / 2, places=3)   # the row is rounded to 0.001
        self.assertAlmostEqual(row["wings"][0] - card_w / 2, (2880 - 2560) / 2 / 2880 + stage.WINGS_MARGIN, places=3)
        # at the old house size the step is the hand-set stages' own (0.078 to 0.088)
        self.assertTrue(0.075 < stage.party_row(0.93, (1920, 960), 0.99)["step"] < 0.09)

    def test_depth_grow_matches_stagecraft(self):
        r = rig.Rig((1920, 960), {"horizon": 0.56, "floorFront": 0.935, "depth": 1.1, "vanish": 0.52, "lift": 250})
        self.assertAlmostEqual(rig.depth_grow(r, -2000), 1.3077565800741637)   # rigspace.mjs#depthGrow
        self.assertEqual(rig.depth_grow(r, -40000), 2.2)
        self.assertEqual(rig.depth_grow(r, 10), 1.0)


class TestStageFile(unittest.TestCase):
    TEXT = '{\n  "$comment": "x",\n  "stages": {\n    "a": {\n      "description": { "rig": {"horizon":0.5} }\n    }\n  }\n}\n'

    def test_adds_then_replaces_in_place(self):
        once = stagefile.upsert(self.TEXT, {"b": {"description": {"rig": {"horizon": 0.6}}}})
        self.assertTrue(once.startswith(self.TEXT[:self.TEXT.index("\n  }\n}")]))   # "a" untouched, byte for byte
        import json
        self.assertEqual(json.loads(once)["stages"]["b"]["description"]["rig"]["horizon"], 0.6)
        twice = stagefile.upsert(once, {"b": {"description": {"rig": {"horizon": 0.7}}, "partyRow": {"y": 0.9}}})
        self.assertEqual(json.loads(twice)["stages"]["b"]["partyRow"], {"y": 0.9})
        self.assertEqual(json.loads(twice)["stages"]["a"], json.loads(self.TEXT)["stages"]["a"])
        self.assertEqual(stagefile.upsert(twice, {"b": json.loads(twice)["stages"]["b"]}), twice)


if __name__ == "__main__":
    unittest.main()


class TestApproval(unittest.TestCase):
    """Pass 4 records who approved a painting (the Boss Agent under D153, 23 November 2026); only an approved new story
    painting may have its stage written, and an approval that does not say who gave it is no approval."""

    def test_approval_needs_who_and_when(self):
        from scenegeom import judge
        self.assertIsNone(judge.approval_of({"corrections": []}))
        self.assertIsNone(judge.approval_of({"approved": {"date": "2026-11-23"}}))
        self.assertIsNone(judge.approval_of({"approved": {"by": "  ", "date": "2026-11-23"}}))
        self.assertIsNone(judge.approval_of({"approved": True}))
        self.assertEqual(judge.approval_of({"approved": {"by": "the Boss, under D153", "date": "2026-11-23"}}),
                         {"by": "the Boss, under D153", "date": "2026-11-23"})

    def test_who_may_have_a_stage_written(self):
        from scenegeom import judge
        ok = {"approved": {"by": "the Boss, under D153", "date": "2026-11-23"}}
        self.assertTrue(judge.may_write_stage("test-bed", {}))
        self.assertFalse(judge.may_write_stage("new-painting", {}))
        self.assertTrue(judge.may_write_stage("new-painting", ok))
        self.assertFalse(judge.may_write_stage("stage", ok), "an existing stage is never rewritten by the tool")


class TestShaftsAndDust(unittest.TestCase):
    """Shafts of light and the air's dust, judged by eye and carried into the stage (Ingram, 2026-11-23)."""

    def test_a_shaft_and_a_dust_amount_reach_the_judged_geometry(self):
        from scenegeom import judge
        proposal = {"camera": {"horizon": 0.6, "vanish": 0.5}, "shapes": [], "lamps": []}
        j = {"corrections": [
            {"what": "shaft", "id": "door-sun", "from": [0.8, 0.2], "to": [0.7, 0.85], "width": [0.08, 0.2], "reason": "the sun through the door"},
            {"what": "dust", "value": 0, "reason": "a night window: no dust"}]}
        out = judge.apply(proposal, j)
        self.assertEqual(out["shafts"], [{"id": "door-sun", "from": [0.8, 0.2], "to": [0.7, 0.85], "width": [0.08, 0.2]}])
        self.assertEqual(out["dust"], 0)

    def test_a_shaft_needs_both_ends(self):
        from scenegeom import judge
        with self.assertRaises(judge.JudgementError):
            judge.apply({"camera": {"horizon": 0.6}, "shapes": [], "lamps": []},
                        {"corrections": [{"what": "shaft", "from": [0.8, 0.2], "reason": "half a shaft"}]})
