// The Map Finder (design/map-finder.md; D120): ranking real buildings for a place, telling which are already the
// story's, the streets, and the tool's routing, hand-off and place file over the real map data.
import { test } from "node:test";
import assert from "node:assert/strict";

import { FAMILIES, claimedBy, describeCandidate, findPlaces, prepareFinder, readWants, regionAt, streetIndex, useMatches } from "../module/blank-inheritance/scripts/core/place-finder.mjs";
import { canonPlaceStep, handoffForBuilding, loadWorld, placeFileText, resolveEnd, route } from "../tools/map-finder/places.mjs";
import { parseHandoff } from "../module/blank-inheritance/scripts/core/location-handoff.mjs";

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const building = (id, x, y, s, kind = "yes") => ({ id: id.padEnd(16, "0"), kind, area: s * s, ring: sq(x, y, s) });

const buildings = [
  building("a1", 100, 100, 10), // a tagged pub
  building("b2", 200, 100, 12, "retail"),
  building("c3", 300, 100, 10), // the story already stands here
  building("d4", 400, 100, 70, "warehouse"), // 4,900 m²: far too big for a bar
  building("e5", 1500, 1500, 10) // far away
];
const uses = { ["a1".padEnd(16, "0")]: ["amenity=pub", "building", 2] };
const places = [
  { id: "quarter", name: "The Quarter", tier: "region", rings: [sq(0, 0, 1000)] },
  { id: "the-old-bar", name: "The Old Bar", tier: "site", rings: [sq(298, 98, 14)] }
];
const graph = {
  nodeXy: { n1: [105, 90], n2: [205, 90], n3: [305, 90], n4: [600, 600] },
  wayNodes: { w1: ["n1", "n2"], w2: ["n3"], w3: ["n4"] },
  wayClass: { w1: "residential", w2: "primary", w3: "rail" },
  railWayIds: ["w3"]
};
const finder = prepareFinder({ buildings, uses, places, streets: streetIndex(graph) });

test("a family's words are read, and a use answers by key and value", () => {
  assert.deepEqual(readWants(["pub", "shop=bakery", "food"]), { uses: ["amenity=pub", "shop=bakery"], families: ["food"] });
  assert.ok(useMatches("shop=bakery", ["shop=*"]));
  assert.ok(!useMatches("amenity=pub", ["shop=*"]));
  for (const f of Object.values(FAMILIES)) assert.ok(f.area[0] < f.area[1] && f.label);
});

test("a tagged use outranks a fitting kind, a building the story stands on is left out, and the size must suit", () => {
  const list = findPlaces(finder, { near: { x: 100, y: 100 }, within: 800, families: ["drink"] });
  assert.equal(list[0].building.id, "a1".padEnd(16, "0"), "the pub first");
  assert.match(list[0].reasons.join(" "), /used as pub/);
  const ids = list.map((c) => c.building.id.slice(0, 2));
  assert.ok(!ids.includes("c3"), "the story's Old Bar is not offered");
  assert.ok(!ids.includes("d4"), "a warehouse is not a bar");
  assert.ok(!ids.includes("e5"), "too far");
  const taken = findPlaces(finder, { near: { x: 300, y: 100 }, within: 50, free: false });
  assert.equal(taken.find((c) => c.claimed)?.claimed.id, "the-old-bar");
});

test("streets: the nearest road's class, rail left out, and main or back as asked", () => {
  const near = finder.streets.nearest(305, 100);
  assert.equal(near.cls, "primary");
  assert.ok(near.main);
  assert.equal(finder.streets.nearest(600, 600), null, "a rail node is not a street");
  const back = findPlaces(finder, { near: { x: 250, y: 100 }, within: 200, kinds: ["yes", "retail"], street: "back", free: false });
  assert.match(back[0].reasons.join(" "), /back street/);
});

test("region, claim and a line a GM reads", () => {
  assert.equal(regionAt(finder, 500, 500).id, "quarter");
  assert.equal(claimedBy(finder, finder.byId.get("c3".padEnd(16, "0"))).id, "the-old-bar");
  const [c] = findPlaces(finder, { near: { x: 100, y: 100 }, within: 300, families: ["drink"], limit: 1 });
  assert.equal(describeCandidate(c, { family: "drink", fromName: "the Paper Lantern" }), "A pub, 7 m from the Paper Lantern (100 m²)");
});

test("the tool: a building becomes a hand-off the Location Editor's path reads, and a place file canon accepts", () => {
  const h = parseHandoff(JSON.stringify(handoffForBuilding(finder.byId.get("a1".padEnd(16, "0")))));
  assert.ok(h.ok, h.error);
  assert.equal(h.handoff.items[0].adoptedFrom.buildingId, "a1".padEnd(16, "0"));
  assert.equal(h.handoff.items[0].geometry.rings[0].length, 4);
  assert.equal(placeFileText("The Lantern"), "# The Lantern\nkind: place\n\n## Pencil\n");
  assert.match(placeFileText("The Lantern", { names: ["the lantern bar"] }), /^names: the lantern bar$/m);
});

test("adopt writes a canon place file unless one exists or --no-canon keeps a Plot 2.0 place out of canon", () => {
  assert.deepEqual(canonPlaceStep("the-day-board").write, true);
  assert.match(canonPlaceStep("the-day-board").line, /^Wrote canon\/world\/the-day-board\.md \(kind: place\)/);
  assert.deepEqual(canonPlaceStep("the-day-board", { written: false }), { write: false, line: "Would write canon/world/the-day-board.md (kind: place). File what the story says about it with /lore." });
  const kept = canonPlaceStep("the-day-board", { noCanon: true });
  assert.equal(kept.write, false, "--no-canon never writes in canon/");
  assert.match(kept.line, /^No canon place file \(--no-canon\)/);
  assert.equal(canonPlaceStep("the-paper-lantern", { exists: true }).write, false, "a file that exists is left as it is");
  assert.equal(canonPlaceStep("the-paper-lantern", { exists: true, noCanon: true }).line, "canon/world/the-paper-lantern.md already exists: left as it is.");
});

// Since 2026-11-23 (D154) the old plot's places are in quarantine/old-plot/, and data/locations holds the map's regions
// and the places Plot 2.0 adopted; the Tortoise Bath is one of those, so it stands in for the Paper Lantern here.
test("REAL DATA: the finder finds near a real place, knows the Tortoise Bath's building, and routes a way there", () => {
  const world = loadWorld();
  const bath = resolveEnd(world, "the-tortoise-bath");
  const list = findPlaces(world.finder, { near: bath, within: 500, families: ["food"] });
  assert.ok(list.length > 0, "something to eat within 500 m of the Tortoise Bath");
  assert.ok(list.every((c) => !c.claimed), "nothing the story already uses");
  assert.equal(claimedBy(world.finder, world.finder.byId.get("9bf861332c86d28b"))?.id, "the-tortoise-bath");
  const r = route(world, bath, resolveEnd(world, list[0].building.id));
  assert.equal(r.status, "routed");
  assert.ok(r.metres > 0 && r.realMinutes > 0);
});
