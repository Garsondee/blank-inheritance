// The Atlas engine (module core/atlas/, design/atlas.md sections 3 to 5), on a small made-up world (test/atlas/fixture.mjs): where each Book page
// happens, the journeys the Book makes, what is at a point, and every check -- each fault planted once and found once.
import { test } from "node:test";
import assert from "node:assert/strict";

import { buildAtlas, findScene, scenePoint, setEntryFor } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";
import { whatAt, resolve, buildingAt } from "../../module/blank-inheritance/scripts/core/atlas/query.mjs";
import { checkAtlas, sceneSeverity, seaRuns } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";
import { worldInputs, ghostRun } from "./fixture.mjs";

const ids = (report, area, id) => report.issues.filter((i) => i.area === area && (!id || i.id === id));

test("each Book page reaches its place through its backdrop's scene list entry, never a room of it", () => {
  const atlas = buildAtlas(worldInputs());
  const two = findScene(atlas, "p-two");
  assert.equal(two.setId, "s-two");
  assert.equal(two.placeId, "hall", "the main entry's place, not the room's (boat)");
  assert.equal(two.approximate, true);
  assert.equal(findScene(atlas, "p-three").offMap, "vision");
  assert.equal(findScene(atlas, "p-four").placeId, null);
  assert.deepEqual(scenePoint(atlas, findScene(atlas, "p-one")), { x: 50, y: 50 });
  assert.equal(setEntryFor(worldInputs().sceneSet, "bd-two").id, "s-two");
});

test("the journeys are each episode's pages in order; haunts make none", () => {
  const atlas = buildAtlas(worldInputs());
  assert.deepEqual(atlas.legs.map((l) => l.id), ["leg:p-one>p-two", "leg:p-two>p-three", "leg:p-three>p-four"]);
  assert.deepEqual(atlas.unusedSetEntries.map((e) => e.id), ["s-old"], "an entry no Book page uses is listed apart");
});

test("what is at a point: the building, the places holding it, the district, the nearest street and the scenes there", () => {
  const atlas = buildAtlas(worldInputs());
  const w = whatAt(atlas, 50, 50);
  assert.equal(w.building.id, "aaaaaaaaaaaaaaaa");
  assert.equal(w.building.use, "amenity=school");
  assert.deepEqual(w.places.map((p) => p.id), ["school", "district"]);
  assert.equal(w.region.id, "district");
  assert.equal(w.street.metres, 20);
  assert.deepEqual(w.scenes.map((s) => s.id), ["p-one"]);
  assert.equal(whatAt(atlas, 300, 300).water, true);
  assert.equal(buildingAt(atlas, 100, 100), null, "nothing within reach of an empty yard");
});

test("a name resolves to the thing it names, whichever kind it is", () => {
  const atlas = buildAtlas(worldInputs());
  assert.equal(resolve(atlas, "p-one").kind, "scene");
  assert.equal(resolve(atlas, "s-two").scene.id, "p-two", "a scene list id finds its page");
  assert.equal(resolve(atlas, "hall").kind, "place");
  assert.equal(resolve(atlas, "bbbbbbbbbbbbbbbb").kind, "building");
  assert.equal(resolve(atlas, "ghost").kind, "way");
  assert.equal(resolve(atlas, "e1").kind, "group");
  assert.deepEqual(resolve(atlas, "10,20,5").box, [5, 15, 15, 25]);
  assert.equal(resolve(atlas, "nothing-called-this"), null);
});

test("the checks find each planted fault once: no place, approximate, two records disagreeing, and a stand-point outside its outline", () => {
  const report = checkAtlas(buildAtlas(worldInputs()));
  assert.deepEqual(ids(report, "scenes", "no-place").map((i) => i.where.scene), ["p-four"]);
  assert.deepEqual(ids(report, "scenes", "approximate").map((i) => i.where.scene), ["p-two"]);
  assert.deepEqual(ids(report, "scenes", "two-places").map((i) => i.where.scene), ["h-one"]);
  assert.deepEqual(ids(report, "places", "stand-outside").map((i) => i.where.place), ["ell"]);
  assert.equal(ids(report, "scenes").some((i) => i.where.scene === "p-three"), false, "a scene off the map on purpose is not a fault");
  assert.equal(sceneSeverity(report).get("p-four"), "error");
});

test("a page whose backdrop has no scene list entry is an error: the Book has nothing to cut to", () => {
  const inputs = worldInputs();
  inputs.book.groups[0].scenes.push({ id: "p-five", title: "Five", order: 5, backdrop: "bd-nowhere" });
  const report = checkAtlas(buildAtlas(inputs));
  assert.deepEqual(ids(report, "scenes", "no-set-entry").map((i) => i.where.scene), ["p-five"]);
});

test("a road across open sea that is still ridden is an error; once cut, it is gone from the report", () => {
  const audited = worldInputs({ seaRoads: { runs: [ghostRun] } });
  const before = checkAtlas(buildAtlas(audited));
  assert.equal(ids(before, "roads", "sea-road").length, 1);
  assert.equal(before.sea.present, 1);
  const cut = worldInputs({ seaRoads: { runs: [ghostRun] }, edits: { kind: "travel-edits", version: 1, cuts: [{ id: "sea-1", way: "ghost", between: ["n2", "s2"], reason: "sea" }], joins: [] } });
  const after = checkAtlas(buildAtlas(cut));
  assert.equal(ids(after, "roads", "sea-road").length, 0);
  assert.deepEqual(seaRuns(buildAtlas(cut)).map((r) => r.present), [false]);
});

test("an edit that no longer fits the graph is an error the check names", () => {
  const report = checkAtlas(buildAtlas(worldInputs({ edits: { kind: "travel-edits", version: 1, cuts: [{ id: "old", way: "renumbered", all: true, reason: "sea" }], joins: [] } })));
  assert.deepEqual(ids(report, "roads", "edit-unfit").map((i) => i.text.slice(0, 13)), ["Road edit old"]);
});

test("a problem with the picture of record is an error; a disk without the artwork says it could not look", () => {
  assert.equal(ids(checkAtlas(buildAtlas(worldInputs({ picture: { problems: ["part se has changed"] } }))), "picture", "picture").length, 1);
  assert.equal(ids(checkAtlas(buildAtlas(worldInputs({ picture: null }))), "picture", "picture-unchecked")[0].severity, "info");
});

test("a journey is planned with the module's own leg checks, from the scene's place to the next", () => {
  const atlas = buildAtlas(worldInputs());
  const report = checkAtlas(atlas);
  const leg = report.legs.get("leg:p-one>p-two");
  assert.equal(leg.status, "routed");
  assert.ok(leg.metres > 99 && leg.metres < 160, `about 100 m along the top street (${leg.metres})`);
  assert.equal(report.legs.get("leg:p-two>p-three").status, "offmap");
});

test("a backdrop finds its Scene Set entry by brief, else by the entry's own id (2.0's entries have no brief)", () => {
  const sceneSet = { scenes: [{ id: "e1-old", briefRef: "old-brief" }, { id: "lobby", kind: "landing" }, { id: "lobby-sub", briefRef: "lobby", kind: "sub" }] };
  assert.equal(setEntryFor(sceneSet, "old-brief")?.id, "e1-old");
  assert.equal(setEntryFor(sceneSet, "lobby")?.id, "lobby", "the landing, by its id, before a sub-scene that names it as a brief");
  assert.equal(setEntryFor(sceneSet, "nothing"), null);
});
