"""What each building is used for (tools/location-sync/export_building_uses.py; design/map-finder.md section 1).

Held here: a use comes from the building's own tags first, then a point inside it, then the smallest tagged grounds round
it; uses that say nothing about a building (a car park, a park) are never used; a business's name is never copied; and
the file on disk is what the store gives now.
"""

import json
import os
import sys
import unittest

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO = os.path.abspath(os.path.join(_HERE, "..", ".."))
sys.path.insert(0, os.path.join(_REPO, "tools", "location-sync"))
sys.path.insert(0, os.path.join(_REPO, "tools", "city-map"))

try:
    from shapely.geometry import Point, Polygon
    import export_building_uses as ebu
    HAVE = True
except Exception:       # shapely not installed: skip loudly, never pass silently
    HAVE = False

IDENTITY = lambda x, y: (x, y)
SQUARE = lambda x, y, s: [(x, y), (x + s, y), (x + s, y + s), (x, y + s)]


@unittest.skipUnless(HAVE, "shapely is needed (python -m pip install shapely)")
class Uses(unittest.TestCase):
    def test_the_first_telling_tag_is_the_use_and_empty_ones_are_not(self):
        self.assertEqual(ebu.use_of({"amenity": "pub", "shop": "alcohol"}), "amenity=pub")
        self.assertEqual(ebu.use_of({"amenity": "parking", "shop": "convenience"}), "shop=convenience")
        self.assertIsNone(ebu.use_of({"amenity": "parking"}))
        self.assertIsNone(ebu.use_of({"leisure": "park"}))
        self.assertIsNone(ebu.use_of({"shop": "yes"}))
        self.assertEqual(ebu.use_of({"amenity": "restaurant;bar"}), "amenity=restaurant")

    def test_building_then_point_inside_then_smallest_grounds(self):
        rings = {"a" * 16: SQUARE(0, 0, 10), "b" * 16: SQUARE(100, 0, 10), "c" * 16: SQUARE(200, 0, 10), "d" * 16: SQUARE(300, 0, 10)}
        features = [
            ("a" * 16, {"building": "yes", "amenity": "pub", "name": "Real Pub Ltd", "building:levels": "2"}, Polygon(SQUARE(0, 0, 10))),
            ("p1", {"shop": "convenience", "name": "A Real Chain"}, Point(105, 5)),
            ("p2", {"amenity": "restaurant"}, Point(5, 5)),                       # inside a, which has its own use already
            ("g1", {"amenity": "place_of_worship"}, Polygon(SQUARE(190, -10, 40))),
            ("g2", {"amenity": "school"}, Polygon(SQUARE(150, -50, 300))),         # bigger grounds: the smaller one wins for c
            ("g3", {"amenity": "parking"}, Polygon(SQUARE(290, -10, 40))),         # a car park is no use
        ]
        uses = ebu.join(rings, features, IDENTITY)
        self.assertEqual(uses["a" * 16], ["amenity=pub", "building", 2])
        self.assertEqual(uses["b" * 16], ["shop=convenience", "inside", None])
        self.assertEqual(uses["c" * 16], ["amenity=place_of_worship", "grounds", None])
        self.assertEqual(uses["d" * 16], ["amenity=school", "grounds", None], "the car park says nothing; the school's site holds it")
        self.assertNotIn("Real", json.dumps(ebu.document(uses)), "a real business's name is never copied")

    def test_the_file_is_what_the_store_gives_now(self):
        if not os.path.exists(os.path.join(_REPO, "data", "map", "kurose.gpkg")):
            self.skipTest("the store is not in this checkout")
        self.assertEqual(ebu.main(["--check"]), 0, "run python tools/location-sync/export_building_uses.py")


if __name__ == "__main__":
    unittest.main()
