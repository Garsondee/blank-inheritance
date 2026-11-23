// The Atlas on the real campaign (design/atlas.md section 9). Ingram, 2026-11-21: "Ideally every scene in the adventure would have a location on the
// map (unless it's a dream sequence or something strange) and the player tokens will be travelling between each location between each scene, so we
// need these systems to work well together so that this is smooth and reliable." This holds that, for every page the GM Book runs: a place or an honest
// reason to be off the map, a scene for the Book to cut to, no journey that cannot be walked, and no road ridden across the sea.
import { test } from "node:test";
import assert from "node:assert/strict";

import { loadAtlas } from "../../tools/atlas/load.mjs";
import { checkAtlas } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";

const atlas = loadAtlas({ picture: false });
const report = checkAtlas(atlas);
const errors = (area) => report.issues.filter((i) => i.area === area && i.severity === "error").map((i) => i.text);

test("every GM Book page has a place on the map, or a reason to be off it, and the Book can reach it", () => {
  // Since 2026-11-23 (D154) the Book holds only Plot 2.0's pages, added as each is done, so it may be empty: every
  // page it holds is checked.
  assert.deepEqual(errors("scenes"), []);
});

test("no road the tokens ride runs across painted open sea, and every road edit still fits the graph", () => {
  assert.deepEqual(errors("roads"), []);
  if (atlas.seaRoads) assert.equal(report.sea.present, 0, "a stretch over open sea is still ridden: npm run atlas -- road cut-sea");
});

test("every journey the Book makes between consecutive pages can be walked", () => {
  // As above (D154): every journey between the pages the Book holds.
  assert.deepEqual(errors("journeys"), []);
});

test("every place a Book scene uses is somewhere a token can stand", () => {
  assert.deepEqual(errors("places"), []);
});
