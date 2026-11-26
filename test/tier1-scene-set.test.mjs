// Tier 1 — the scene set's own planning (scripts/core/generators/scene-set.mjs):
// what a bad manifest is caught saying, and the order and navigation flags the
// built scenes come out with. (The campaign map's Note pins were retired
// 2026-09-28 -- design/world-map-destinations.md -- and their tests with them.)
//
// Runs against the REAL data/campaign/scene-set.json and the REAL gazetteer
// locations it names, so this doubles as a corpus test: authoring a scene
// against a location that does not exist fails here, not in a live world
// half an hour before a session.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeDisplayPrefixes,
  gridScaleUpdate,
  pinJournalPage,
  sceneSetPlan,
  validateSceneSet
} from "../module/blank-inheritance/scripts/core/generators/scene-set.mjs";
import { sceneCalibration, toScenePoint } from "../module/blank-inheritance/scripts/core/travel-animation.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(repoRoot, rel), "utf8"));

const manifest = readJson("data/campaign/scene-set.json");
const locations = new Map();
for (const ref of [...new Set(manifest.scenes.map((s) => s.locationRef).filter(Boolean))]) {
  const file = `data/locations/${ref}.json`;
  if (existsSync(path.join(repoRoot, file))) locations.set(ref, readJson(file));
}

test("the shipped scene set is internally consistent", () => {
  assert.deepEqual(validateSceneSet(manifest, { locations }), []);
});

test("every scene's artwork actually exists in the module", () => {
  const root = manifest.artRoot.replace("modules/blank-inheritance/", "module/blank-inheritance/");
  for (const scene of manifest.scenes) {
    const file = path.join(repoRoot, root, `${scene.art}.webp`);
    assert.ok(existsSync(file), `${scene.id} names art "${scene.art}.webp", which is not in ${root}`);
  }
});

test("a place on the hub honours a real Scene's own tile origin, not just its scale — the exact bug found live 2026-09-23", () => {
  // The real remote hub scene: four full-resolution tiles at
  // (6200,6200)/(12400,6200)/(6200,12400)/(12400,12400), each 6200 wide --
  // see core/travel-animation.mjs's own header for how this was found and
  // confirmed against the real Tile documents. The FIRST fix (this test's
  // own original version) still used a scale-only round-trip through this
  // same tile data and called it proven; it wasn't. Real Tiles are
  // centre-anchored by Foundry's own default (anchorX/anchorY 0.5,
  // common/documents/tile.mjs), so a real Tile's x/y is NOT its top-left
  // corner, and the origin this test asserts is (3100,3100) — half a tile
  // width/height inside the naive (6200,6200) reading — not the (6200,6200)
  // this test wrongly asserted the first time.
  const tiles = [
    { x: 6200, y: 6200, width: 6200, height: 6200, texture: { anchorX: 0.5, anchorY: 0.5 } },
    { x: 12400, y: 6200, width: 6200, height: 6200, texture: { anchorX: 0.5, anchorY: 0.5 } },
    { x: 6200, y: 12400, width: 6200, height: 6200, texture: { anchorX: 0.5, anchorY: 0.5 } },
    { x: 12400, y: 12400, width: 6200, height: 6200, texture: { anchorX: 0.5, anchorY: 0.5 } }
  ];
  const calibration = sceneCalibration(tiles, 18600, 12400);
  assert.deepEqual(calibration, { originX: 3100, originY: 3100, scale: 1 });

  const location = { id: "x", derived: { centroidPx: [6200, 6200] } };
  const at = toScenePoint({ x: location.derived.centroidPx[0], y: location.derived.centroidPx[1] }, calibration);
  assert.deepEqual(at, { x: 9300, y: 9300 });
  assert.notDeepEqual(
    at,
    { x: location.derived.centroidPx[0], y: location.derived.centroidPx[1] },
    "a scale-only transform with no origin is the bug this replaces, not the fix"
  );
});

test("a hub that still lists map pins is refused: they were retired, and would silently do nothing", () => {
  const stale = {
    groups: [{ id: "g", name: "G" }],
    scenes: [
      { id: "a", name: "A", art: "a", group: "g", kind: "landing" },
      { id: "hub", name: "Hub", art: "m", group: "g", kind: "hub", pins: [{ sceneRef: "a" }] }
    ]
  };
  const problems = validateSceneSet(stale, { locations: new Map() });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /pins were retired/);
  const hub = manifest.scenes.find((s) => s.kind === "hub");
  assert.ok(!("pins" in hub), "the shipped hub carries no pins: destinations are each scene brief's outro.departure");
});

test("a manifest that names a missing location, a missing group or two landing scenes is caught", () => {
  const broken = {
    groups: [{ id: "g", name: "G" }],
    scenes: [
      { id: "a", name: "A", art: "a", group: "nope", kind: "landing" },
      { id: "b", name: "B", art: "b", group: "g", kind: "landing", locationRef: "ghost" },
      { id: "a", name: "dupe", art: "c", group: "g", kind: "beat" }
    ]
  };
  const problems = validateSceneSet(broken, { locations: new Map() });
  assert.ok(problems.some((p) => /group "nope", which does not exist/.test(p)));
  assert.ok(problems.some((p) => /location "ghost", which is not in the gazetteer/.test(p)));
  assert.ok(problems.some((p) => /duplicate scene id "a"/.test(p)));
  assert.ok(problems.some((p) => /2 scenes claim to be the landing scene/.test(p)));
});

// The old plot's scenes (Episodes One and Two, the haunts) were retired on 2026-11-23 (D154): the tests that named them
// are kept, as they were, in attic/quarantine/tests/tier1-scene-set.test.mjs. The order and landing mechanics are tested here on
// a small manifest of their own, so they hold whatever the story's scenes are.
const ORDERED = {
  groups: [{ id: "one", name: "One" }, { id: "hub", name: "Hub" }],
  scenes: [
    { id: "a-beat", name: "A Beat", art: "a", group: "one", kind: "beat", order: 1 },
    { id: "the-hub", name: "The Hub", art: "m", group: "hub", kind: "hub", order: 1 },
    { id: "a-beat-room", name: "A Beat — A Room", art: "b", group: "one", kind: "sub", order: 1 },
    { id: "opening", name: "Opening", art: "o", group: "one", kind: "landing", order: 0 },
    { id: "b-beat", name: "B Beat", art: "c", group: "one", kind: "beat", order: 2 }
  ]
};

test("the plan orders by group then order, and keeps sub-rooms off the navigation bar", () => {
  const plans = sceneSetPlan(ORDERED, (id) => `id-${id}`);
  const names = plans.map((p) => p.sourceId);
  assert.equal(names[0], "opening", "the order-0 landing scene sorts first");
  assert.equal(names[1], "a-beat");
  assert.ok(names.indexOf("the-hub") > names.indexOf("b-beat"), "groups keep their own order: the first group before the hub's");

  const sub = plans.find((p) => p.sourceId === "a-beat-room");
  assert.equal(sub.data.navigation, false, "a sub-room must not take a navigation tab");
  assert.equal(plans.find((p) => p.sourceId === "a-beat").data.navigation, true);

  assert.deepEqual(plans.filter((p) => p.isLanding).map((p) => p.sourceId), ["opening"]);
  assert.equal(plans.find((p) => p.sourceId === "opening").data.navigation, true, "the landing scene keeps its navigation tab");
});

test("scene data carries the v14 shape: background on the level, padding 0, gridless", () => {
  const plan = sceneSetPlan(manifest, (id) => `id-${id}`).find((p) => p.sourceId === "test-bed-office");
  assert.equal(plan.data.padding, 0, "a padded scene draws the art inside a grey border");
  assert.equal(plan.data.levels[0].background.src, `${manifest.artRoot}/${manifest.scenes.find((s) => s.id === "test-bed-office").art}.webp`);
  assert.equal(plan.data.background, undefined, "background is not a Scene field in v14 — writing it there does nothing");
  assert.equal(plan.data.grid.type, 0);
  assert.equal(plan.data.tokenVision, false);

  const hub = sceneSetPlan(manifest, (id) => `id-${id}`).find((p) => p.sourceId === "the-city");
  assert.equal(hub.data.width, 12400, "the map ships at full resolution across four real Tiles, not the old 6200px half-scale derivative");
  assert.equal(hub.data.height, 12400);
});

test("a pin's journal page says where it is and never what is waiting there", () => {
  const page = pinJournalPage(
    { name: "Flood Tunnel Clearance", blurb: "Ferry stages and chandlers." },
    { name: "The Old Landing", derived: { ref: "C2·98" } }
  );
  assert.equal(page.name, "Flood Tunnel Clearance");
  assert.match(page.text.content, /Ferry stages and chandlers\./);
  assert.match(page.text.content, /The Old Landing/);
  assert.match(page.text.content, /C2·98/);
  // Written from the manifest's own blurb only: nothing can reach in here
  // from the scene brief, which is where the centipedes are written down.
  assert.doesNotMatch(page.text.content, /centipede/i);
});

/* ------------------------------------------------------------------ */
/*  Display-order prefixes (2026-09-18: Foundry's own sidebar sorts       */
/*  alphabetically, not by our `sort` field — Ingram's own live finding)  */
/* ------------------------------------------------------------------ */

test("computeDisplayPrefixes: a real beat sequence numbers its beats and letters its subs off the beat they follow", () => {
  const ordered = [
    { id: "a", group: "g", kind: "landing" },
    { id: "b", group: "g", kind: "beat" },
    { id: "b-sub", group: "g", kind: "sub" },
    { id: "c", group: "g", kind: "beat" },
    { id: "c-sub-1", group: "g", kind: "sub" },
    { id: "c-sub-2", group: "g", kind: "sub" },
    { id: "d", group: "g", kind: "beat" }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  assert.equal(prefixes.get("a"), "01");
  assert.equal(prefixes.get("b"), "02");
  assert.equal(prefixes.get("b-sub"), "02a");
  assert.equal(prefixes.get("c"), "03");
  assert.equal(prefixes.get("c-sub-1"), "03a");
  assert.equal(prefixes.get("c-sub-2"), "03b");
  assert.equal(prefixes.get("d"), "04");
});

test("computeDisplayPrefixes: a scene marked numbered:false takes no number and does not advance the count", () => {
  const ordered = [
    { id: "a", group: "g", kind: "beat" },
    { id: "pub", group: "g", kind: "place", numbered: false },
    { id: "b", group: "g", kind: "beat" },
    { id: "pub-2", group: "g", kind: "place", numbered: false }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  assert.equal(prefixes.has("pub"), false, "a place carries no prefix");
  assert.equal(prefixes.has("pub-2"), false);
  assert.equal(prefixes.get("a"), "01");
  assert.equal(prefixes.get("b"), "02", "a place between two beats must not push the next beat's number");
});

test("sceneSetPlan: a scene in a group with numbered:false keeps its clean name, with no number in front of it", () => {
  const plan = sceneSetPlan(
    { groups: [{ id: "g", name: "G", numbered: false }], scenes: [{ id: "x", name: "The Bar", art: "x", group: "g", kind: "place", order: 1 }] },
    (id) => `id-${id}`
  );
  assert.equal(plan[0].data.name, "The Bar");
});

test("computeDisplayPrefixes: restarts at 01 for each new group, so folders read as their own sequence", () => {
  const ordered = [
    { id: "a", group: "one", kind: "beat" },
    { id: "b", group: "one", kind: "beat" },
    { id: "c", group: "two", kind: "beat" }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  assert.equal(prefixes.get("a"), "01");
  assert.equal(prefixes.get("b"), "02");
  assert.equal(prefixes.get("c"), "01", "a new group must restart its own count, not continue the previous one's");
});

test("computeDisplayPrefixes: an order-0 scene is a prologue, '00', and does not renumber anything after it", () => {
  // Added 2026-09-24 with From Up Here, Ingram's "Scene 0" ahead of The Road
  // In. Keyed on order 0, not on kind: the landing scene moved the same day,
  // but "which scene is the landing" and "this comes before scene one" are
  // two separate facts.
  const ordered = [
    { id: "zero", group: "g", kind: "landing", order: 0 },
    { id: "zero-sub", group: "g", kind: "sub", order: 0 },
    { id: "one", group: "g", kind: "beat", order: 1 },
    { id: "two", group: "g", kind: "beat", order: 2 },
    { id: "other", group: "h", kind: "beat", order: 1 }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  assert.equal(prefixes.get("zero"), "00");
  assert.equal(prefixes.get("zero-sub"), "00a", "a room inside the prologue letters off it like any other beat");
  assert.equal(prefixes.get("one"), "01", "the scene that was already first stays 01");
  assert.equal(prefixes.get("two"), "02");
  assert.equal(prefixes.get("other"), "01");
  // "00" still string-sorts ahead of everything, which is the whole point.
  const asStrings = ordered.filter((s) => s.group === "g").map((s) => prefixes.get(s.id));
  assert.deepEqual([...asStrings].sort(), asStrings);
});

test("computeDisplayPrefixes: place and hub kinds number the same way beats do", () => {
  const ordered = [
    { id: "ext", group: "hq", kind: "place" },
    { id: "lobby", group: "hq", kind: "place" },
    { id: "map", group: "the-city", kind: "hub" }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  assert.equal(prefixes.get("ext"), "01");
  assert.equal(prefixes.get("lobby"), "02");
  assert.equal(prefixes.get("map"), "01");
});

test("computeDisplayPrefixes: string-sorts correctly at the real Episode One scale, and would keep doing so past 9 beats", () => {
  const ordered = [
    { id: "s1", group: "g", kind: "landing" },
    { id: "s2", group: "g", kind: "beat" },
    { id: "s3", group: "g", kind: "beat" },
    { id: "s4", group: "g", kind: "beat" },
    { id: "s5", group: "g", kind: "beat" },
    { id: "s6", group: "g", kind: "beat" },
    { id: "s7", group: "g", kind: "beat" },
    { id: "s8", group: "g", kind: "beat" },
    { id: "s9", group: "g", kind: "beat" },
    { id: "s10", group: "g", kind: "beat" },
    { id: "s11", group: "g", kind: "beat" }
  ];
  const prefixes = computeDisplayPrefixes(ordered);
  const asStrings = ordered.map((s) => prefixes.get(s.id));
  const sorted = [...asStrings].sort();
  assert.deepEqual(sorted, asStrings, "zero-padding must make the STRING sort match the intended play order past 9 items");
});

test("sceneSetPlan: the ordering prefix is on the Scene document's own name, landing first, sub-rooms lettered", () => {
  const byId = Object.fromEntries(sceneSetPlan(ORDERED, (id) => `id-${id}`).map((p) => [p.sourceId, p]));
  assert.equal(byId["opening"].data.name, "00. Opening");
  assert.equal(byId["a-beat"].data.name, "01. A Beat");
  assert.equal(byId["a-beat-room"].data.name, "01a. A Beat — A Room");
  assert.equal(byId["b-beat"].data.name, "02. B Beat");
  assert.equal(byId["the-hub"].data.name, "01. The Hub", "a different group restarts its own count");
});

test("sceneSetPlan: cleanName is never prefixed — a player-facing pin/journal must not show GM bookkeeping", () => {
  const plan = sceneSetPlan(ORDERED, (id) => `id-${id}`).find((p) => p.sourceId === "a-beat");
  assert.equal(plan.cleanName, "A Beat");
  assert.equal(plan.data.name, "01. A Beat");
});

test("a proposed location match is labelled as proposed rather than asserted", () => {
  // `approximate` (data/schema/scene-set.schema.json) is the schema's own
  // authoritative "this locationRef is a guess" flag -- the Sign-Off's own
  // P2 check reads it directly (attic/tools/scene-signoff/checklist.mjs). A
  // locationNote's mere existence is NOT that signal, and neither is the
  // word "PROPOSED" appearing in its prose: e1-the-tram-back, e2-as-discussed,
  // e1-assembly and several other scenes all carry a locationNote that states
  // a CONFIRMED fact about a real locationRef, not a guess. Key off
  // `approximate` itself rather than sniffing the note's text.
  for (const scene of manifest.scenes) {
    if (!scene.approximate) continue;
    assert.ok(scene.locationRef, `${scene.id} is flagged approximate but names no locationRef to be approximate about`);
    assert.ok(scene.locationNote, `${scene.id} is flagged approximate but carries no locationNote explaining the guess`);
  }
  // The call was made on 2026-10-07 (attic/canon/decisions/D065.md; Ingram: "Any
  // locations which feel wrong are probably wrong"): the Old Landing is the
  // right district for Flood Tunnel Clearance and The Walk Down, but not the
  // exact chamber, hatch or Dock C the briefs describe, so those entries (and
  // the Flood Tunnel's two rooms) are flagged approximate and the Location
  // Editor's Story tab counts them. Each is tracked by an open request in
  // data/map/gazetteer-requests.json (req-7 to req-9).
  // (The list of the old plot's flagged scenes went to quarantine with them on 2026-11-23, D154.)
});

test("The City's grid reads the map's real scale, 50 m a square, and the sync corrects only that label (Ingram, 24 November 2026)", () => {
  const hub = sceneSetPlan(manifest, (id) => `id-${id}`).find((p) => p.sourceId === "the-city");
  assert.deepEqual(hub.gridScale, { distance: 50, units: "m" }, "a 50 px square on a painting at 1 m a pixel is 50 m");
  // As found on the live server on 24 November: a square grid of 50 px labelled 5 ft, so the ruler read tenfold small.
  assert.deepEqual(gridScaleUpdate({ type: 1, size: 50, distance: 5, units: "ft" }, hub.gridScale), { "grid.distance": 50, "grid.units": "m" });
  assert.equal(gridScaleUpdate({ type: 1, size: 50, distance: 50, units: "m" }, hub.gridScale), null, "nothing to write once it reads true");
  assert.equal(gridScaleUpdate({ type: 1, size: 50, distance: 5, units: "ft" }, null), null, "a scene with no gridScale is left alone");
  const update = gridScaleUpdate({ type: 1, size: 50, distance: 5, units: "ft" }, hub.gridScale);
  assert.deepEqual(Object.keys(update).sort(), ["grid.distance", "grid.units"], "the label only: never the squares' size, the type or a Tile");

  const build = readFileSync(path.join(repoRoot, "module/blank-inheritance/scripts/foundry/scene-build.mjs"), "utf8");
  assert.match(build, /gridScaleUpdate\(adopted\.grid, plan\.gridScale\)/, "the sync corrects the adopted hub's grid label");
});

test("a scene the pipeline builds takes its gridScale into its grid, and one without keeps the default", () => {
  const small = {
    artRoot: "modules/blank-inheritance/assets/scenes",
    groups: [{ id: "g", name: "G" }],
    scenes: [
      { id: "scaled", name: "Scaled", art: "a", group: "g", kind: "beat", order: 1, gridScale: { distance: 10, units: "m" } },
      { id: "plain", name: "Plain", art: "b", group: "g", kind: "beat", order: 2 }
    ]
  };
  const plans = sceneSetPlan(small, (id) => `id-${id}`);
  const scaled = plans.find((p) => p.sourceId === "scaled").data.grid;
  assert.equal(scaled.distance, 10);
  assert.equal(scaled.units, "m");
  assert.equal(scaled.type, 0, "still gridless: the scale is a label");
  const plain = plans.find((p) => p.sourceId === "plain");
  assert.equal(plain.gridScale, null);
  assert.equal(plain.data.grid.distance, undefined, "no gridScale, no distance written: Foundry's and the system's own default stands");
});

test("Foundry's own Scene keeps the two grid fields the label is written to (contract, the local Foundry tree)", (t) => {
  const file = path.join(repoRoot, "foundryvtt/Foundry Virtual Tabletop/resources/app/common/documents/scene.mjs");
  if (!existsSync(file)) return t.skip("the local Foundry tree is not here");
  const source = readFileSync(file, "utf8");
  const grid = source.slice(source.indexOf("grid: new fields.SchemaField"), source.indexOf("grid: new fields.SchemaField") + 1200);
  assert.match(grid, /distance: new fields\.NumberField/, "Scene grid.distance");
  assert.match(grid, /units: new fields\.StringField/, "Scene grid.units");
});
