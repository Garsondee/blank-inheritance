// The Atlas's commands (tools/atlas, design/atlas.md sections 4, 7 and 8): what `look` draws, which place a `move` lands on, and the cuts
// `road cut-sea` would write. On the made-up world of test/atlas/fixture.mjs; the writers themselves are core/siting.mjs (tested with siting) and
// core/travel-edits.mjs (test/atlas/travel-edits.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";

import { buildAtlas } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";
import { checkAtlas } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";
import { lookSpec, lookTarget, defaultLayers, LAYERS } from "../../tools/atlas/look.mjs";
import { placeForMove, seaCuts, slotsMovingWith } from "../../tools/atlas/edit.mjs";
import { worldInputs, ghostRun } from "./fixture.mjs";

test("look: a scene is drawn with its dot, numbered, and ringed red when it has an error", () => {
  const atlas = buildAtlas(worldInputs());
  const spec = lookSpec(atlas, lookTarget(atlas, "all"), { layers: ["scenes"], report: checkAtlas(atlas), width: 800 });
  const dots = spec.layers.filter((l) => l.type === "dot");
  assert.deepEqual(dots.map((d) => d.text).sort(), ["1", "2", "h1"]);
  assert.deepEqual(spec.box, [0, 0, 400, 400]);
  const two = dots.find((d) => d.text === "2");
  assert.deepEqual(two.outline, [240, 160, 0, 255], "an approximate place is a warning: amber");
});

test("look: the layers asked for, and only those; every default is a known layer", () => {
  const atlas = buildAtlas(worldInputs({ seaRoads: { runs: [ghostRun] } }));
  const spec = lookSpec(atlas, lookTarget(atlas, "box:0,0,400,400"), { layers: ["sea"] });
  assert.equal(spec.layers.length, 1);
  assert.equal(spec.layers[0].type, "line");
  for (const kind of ["all", "group", "scene", "place", "way", "point"]) assert.ok(defaultLayers(kind).every((l) => LAYERS.includes(l)), kind);
});

test("move lands on a place by id, on the place a building already is, or on the place at a point", () => {
  const atlas = buildAtlas(worldInputs());
  assert.equal(placeForMove(atlas, "hall").id, "hall");
  assert.equal(placeForMove(atlas, "aaaaaaaaaaaaaaaa").id, "school", "a building the story already stands on");
  assert.equal(placeForMove(atlas, "150,50").id, "hall");
});

test("move refuses a building no place stands on yet, and says how to adopt it first", () => {
  const atlas = buildAtlas(worldInputs());
  assert.throws(() => placeForMove(atlas, "cccccccccccccccc"), /adopt it first \(npm run places -- adopt cccccccccccccccc/);
  assert.throws(() => placeForMove(atlas, "120,300"), /no building or place/);
});

test("cut-sea proposes one cut per still-ridden sea stretch, and none for a stretch already cut", () => {
  const atlas = buildAtlas(worldInputs({ seaRoads: { runs: [ghostRun] } }));
  const cuts = seaCuts(atlas, { cuts: [], joins: [] }, { date: "2026-11-21" });
  assert.deepEqual(cuts.map((c) => [c.id, c.way, c.between, c.reason]), [["sea-1", "ghost", ["n2", "s2"], "sea"]]);
  const doc = { kind: "travel-edits", version: 1, cuts, joins: [] };
  assert.deepEqual(seaCuts(buildAtlas(worldInputs({ seaRoads: { runs: [ghostRun] }, edits: doc })), doc), []);
});

test("move carries what agrees with the scene's place today: its own travel points and the options that offer it, as the Story tab does", () => {
  // Found on the first test drive (2026-11-21, D124): the Magic Show's place lives in its scene list entry, its opening and closing travel points,
  // and the "somewhere new" option that offers it; moving the scene alone left the other three on the island.
  const docs = {
    sceneSet: { scenes: [{ id: "s-haunt", briefRef: "bd-haunt", locationRef: "hall" }, { id: "s-haunt-room", briefRef: "bd-haunt", kind: "sub", locationRef: "hall" }] },
    episodes: [],
    briefs: {
      "bd-haunt": { id: "bd-haunt", intro: { position: { locationRef: "hall" } }, outro: { position: { locationRef: "hall" } } },
      "bd-before": { id: "bd-before", outro: { departure: { destinations: [{ id: "new", label: "Somewhere new", briefRef: "bd-haunt", placeRef: "hall" }, { id: "bed", label: "Bed", briefRef: "bd-bed", placeRef: "hall" }] } } }
    }
  };
  const keys = slotsMovingWith(docs, "s-haunt").map((l) => l.key).sort();
  assert.ok(keys.some((k) => /bd-haunt/.test(k) && /intro/.test(k)), keys.join(", "));
  assert.ok(keys.some((k) => /bd-haunt/.test(k) && /outro/.test(k)), keys.join(", "));
  assert.ok(keys.some((k) => /bd-before/.test(k) && /new/.test(k)), "the option that offers the haunt moves with it");
  assert.ok(!keys.some((k) => /bed/.test(k)), "an option to somewhere else that only happens to share the place does not");
  assert.ok(!keys.some((k) => /s-haunt-room/.test(k)), "a room of the scene is listed unticked by the Story tab, so it stays");
  assert.deepEqual(slotsMovingWith(docs, "s-haunt", { alone: true }), []);
});
