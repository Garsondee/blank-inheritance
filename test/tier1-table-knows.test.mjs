// Tier 1 — core/table-knows.mjs and data/campaign/told-facts.json: what the
// table has been told so far (2026-10-04, D059).
//
// "What did they say about the founders?" gets the same answer every time:
// every fact a ticked beat says out loud, scene by scene, from the words the
// story build writes out of canon/world/.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { toldCount, toldSoFar } from "../module/blank-inheritance/scripts/core/table-knows.mjs";
import { loadModel, toldFactsFile } from "../tools/story/lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const briefs = {
  a: { id: "a", title: "Scene A", beats: [{ id: "one", facts: ["x.one", "x.two"] }, { id: "two", facts: ["x.three"] }] },
  b: { id: "b", title: "Scene B", beats: [{ id: "one", facts: ["x.two", "x.four"] }] }
};
const facts = { "x.one": { text: "One." }, "x.two": { text: "Two." }, "x.four": { text: "Four." } };

test("only beats that have happened tell the table anything, in episode order", () => {
  const groups = toldSoFar({ order: [{ briefRef: "a", title: "Scene A" }, { briefRef: "b", title: "Scene B" }], briefs, runs: { a: { ticked: { one: {} } } }, facts });
  assert.deepEqual(groups.map((g) => g.title), ["Scene A"]);
  assert.deepEqual(groups[0].items.map((i) => i.text), ["One.", "Two."]);
  assert.equal(toldCount(groups), 2);
});

test("a fact told twice is listed where it was first told, and a fact with no words still shows by its id", () => {
  const groups = toldSoFar({
    order: [{ briefRef: "a", title: "Scene A" }, { briefRef: "b", title: "Scene B" }],
    briefs,
    runs: { a: { ticked: { one: {}, two: {} } }, b: { ticked: { one: {} } } },
    facts
  });
  assert.deepEqual(groups.map((g) => g.items.map((i) => i.id)), [["x.one", "x.two", "x.three"], ["x.four"]]);
  assert.equal(groups[0].items[2].text, "x.three", "an unknown id is shown rather than dropped");
  assert.equal(toldCount([]), 0);
});

test("told-facts.json is exactly what the story build makes from canon (story check fails otherwise)", () => {
  const model = loadModel(ROOT);
  const onDisk = readFileSync(path.join(ROOT, "data", "campaign", "told-facts.json"), "utf8").replace(/\r\n/g, "\n");
  assert.equal(onDisk, toldFactsFile(model), "run `node tools/story/story.mjs build`");
});

// 1 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/tier1-table-knows.test.mjs.
