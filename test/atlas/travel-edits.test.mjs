// Authored road edits on the generated graph (module core/travel-edits.mjs, design/atlas.md section 7). The graph is generated and never hand-edited;
// cuts and joins live beside it and every reader applies them the same way. These pin what a cut and a join do, that the generated graph is never
// changed, and that an edit which no longer fits is reported rather than half applied.
import { test } from "node:test";
import assert from "node:assert/strict";

import { applyGraphEdits, emptyEdits, validateEdits, SNAP_PX } from "../../module/blank-inheritance/scripts/core/travel-edits.mjs";
import { createRouter } from "../../module/blank-inheritance/scripts/core/travel-route.mjs";

// A street A-B-C-D along y = 0, and a ghost road from D straight out to sea at E.
const graph = () => ({
  nodeXy: { A: [0, 0], B: [100, 0], C: [200, 0], D: [300, 0], E: [300, 900] },
  wayNodes: { street: ["A", "B", "C", "D"], ghost: ["D", "E"], line: ["A", "D"] },
  wayClass: { street: "residential", ghost: "service", line: "rail" },
  railWayIds: ["line"]
});

test("no edits: the same roads, and the generated graph is a copy, never the same object", () => {
  const g = graph();
  const { graph: out, results } = applyGraphEdits(g, null);
  assert.deepEqual(out.wayNodes, g.wayNodes);
  assert.notEqual(out.wayNodes, g.wayNodes);
  assert.deepEqual(results, []);
});

test("cutting a whole way removes it and nothing else", () => {
  const g = graph();
  const { graph: out, results } = applyGraphEdits(g, { ...emptyEdits(), cuts: [{ id: "sea-1", way: "ghost", all: true, reason: "sea" }] });
  assert.equal(out.wayNodes.ghost, undefined);
  assert.equal(out.wayClass.ghost, undefined);
  assert.deepEqual(out.wayNodes.street, ["A", "B", "C", "D"]);
  assert.deepEqual(results, [{ id: "sea-1", kind: "cut", applied: true, why: null }]);
  assert.deepEqual(g.wayNodes.ghost, ["D", "E"], "the generated graph is untouched");
});

test("cutting a stretch splits the way in two, each keeping its class", () => {
  const { graph: out } = applyGraphEdits(graph(), { ...emptyEdits(), cuts: [{ id: "c1", way: "street", between: ["C", "B"] }] });
  assert.deepEqual(out.wayNodes.street, ["A", "B"]);
  assert.deepEqual(out.wayNodes["street~c1"], ["C", "D"]);
  assert.equal(out.wayClass["street~c1"], "residential");
});

test("a cut at the end of a way leaves one piece under the way's own id", () => {
  const { graph: out } = applyGraphEdits(graph(), { ...emptyEdits(), cuts: [{ id: "c2", way: "street", between: ["A", "B"] }] });
  assert.deepEqual(out.wayNodes.street, ["B", "C", "D"]);
  assert.equal(out.wayNodes["street~c2"], undefined);
});

test("a rail way cut in two stays rail in both pieces", () => {
  const g = { ...graph(), wayNodes: { ...graph().wayNodes, line: ["A", "B", "C", "D"] } };
  const { graph: out } = applyGraphEdits(g, { ...emptyEdits(), cuts: [{ id: "r", way: "line", between: ["B", "C"] }] });
  assert.ok(out.railWayIds.includes("line"));
  assert.ok(out.railWayIds.includes("line~r"));
});

test("an edit that no longer fits is reported, not half applied", () => {
  const { graph: out, results } = applyGraphEdits(graph(), {
    ...emptyEdits(),
    cuts: [{ id: "gone", way: "no-such-way", all: true }, { id: "wrong", way: "street", between: ["A", "E"] }]
  });
  assert.equal(results[0].applied, false);
  assert.match(results[0].why, /no way no-such-way/);
  assert.equal(results[1].applied, false);
  assert.deepEqual(out.wayNodes.street, ["A", "B", "C", "D"]);
});

test("a join snaps its ends to nodes within reach and makes new nodes elsewhere", () => {
  const { graph: out, results } = applyGraphEdits(graph(), {
    ...emptyEdits(),
    joins: [{ id: "pier", class: "service", points: [[200 + SNAP_PX - 2, 3], [200, -400]] }]
  });
  assert.deepEqual(out.wayNodes["join:pier"], ["C", "join:pier:1"]);
  assert.deepEqual(out.nodeXy["join:pier:1"], [200, -400]);
  assert.equal(out.wayClass["join:pier"], "service");
  assert.equal(results[0].applied, true);
});

test("the router rides a join and stops riding a cut", () => {
  const before = createRouter(graph()).plan({ start: { x: 300, y: 0 }, end: { x: 300, y: 900 } });
  assert.equal(before.usedNetwork, true, "the ghost road is ridden before the cut");
  const { graph: cut } = applyGraphEdits(graph(), { ...emptyEdits(), cuts: [{ id: "sea", way: "ghost", all: true }] });
  const after = createRouter(cut).plan({ start: { x: 300, y: 0 }, end: { x: 300, y: 900 } });
  const rodeGhost = after.segments.some((s) => s.kind !== "walk" && s.points.some((p) => p.y > 100));
  assert.equal(rodeGhost, false, "nothing rides out to sea once the ghost road is cut");
});

test("validation names what is wrong with an edits document", () => {
  assert.deepEqual(validateEdits(emptyEdits()), []);
  const bad = validateEdits({ kind: "travel-edits", version: 1, cuts: [{ id: "x", way: "w" }, { id: "x", way: "w", all: true }], joins: [{ id: "j", points: [[1, 2]] }] });
  assert.ok(bad.some((p) => /between/.test(p)));
  assert.ok(bad.some((p) => /two edits are called x/.test(p)));
  assert.ok(bad.some((p) => /at least two/.test(p)));
});

// ---- every reader of the graph applies the edits ------------------------------------------------------------------------------------------------------

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SKIP = new Set(["node_modules", "foundry-data", "_cache", "out", "_tiles"]);
const codeFiles = (dir) => {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...codeFiles(full));
    else if (/\.(mjs|js)$/.test(name)) out.push(full);
  }
  return out;
};
const codeLines = (text) => text.split("\n").filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l)).join("\n");

test("every piece of code that loads travel-graph.json applies the road edits, so a token and a check ride the same roads", () => {
  const loaders = [];
  for (const file of [...codeFiles(path.join(REPO, "module", "blank-inheritance", "scripts")), ...codeFiles(path.join(REPO, "tools"))]) {
    const code = codeLines(fs.readFileSync(file, "utf8"));
    if (!/travel-graph\.json/.test(code)) continue;
    const rel = path.relative(REPO, file).split(path.sep).join("/");
    if (rel === "tools/module-sync/stage-campaign-data.mjs") continue; // ships the file, reads nothing
    loaders.push(rel);
    // It applies the edits itself, or hands both files to the Atlas model, whose buildAtlas applies them (test/atlas/model.test.mjs holds that).
    assert.ok(/applyGraphEdits/.test(code) || (/travel-edits.json/.test(code) && /buildAtlas/.test(code)), `${rel} loads travel-graph.json without applying travel-edits.json`);
  }
  assert.deepEqual(loaders.sort(), ["module/blank-inheritance/scripts/foundry/travel.mjs", "tools/atlas/load.mjs", "tools/location-sync/journey-world.mjs"]);
});

test("the edits file in the repo is valid, ships to Foundry, and every edit in it still fits the graph", async () => {
  const { SYNCED_MAP_FILES } = await import("../../tools/module-sync/stage-campaign-data.mjs");
  assert.ok(SYNCED_MAP_FILES.includes("travel-edits.json"));
  const edits = JSON.parse(fs.readFileSync(path.join(REPO, "data", "map", "travel-edits.json"), "utf8"));
  assert.deepEqual(validateEdits(edits), []);
  const generated = JSON.parse(fs.readFileSync(path.join(REPO, "data", "map", "travel-graph.json"), "utf8"));
  const { results } = applyGraphEdits(generated, edits);
  assert.deepEqual(results.filter((r) => !r.applied), [], "an edit no longer fits the graph: re-check it with `npm run atlas -- check`");
});

test("several cuts on one way each find their stretch, whichever piece an earlier cut left it in", () => {
  const g = { ...graph(), wayNodes: { street: ["A", "B", "C", "D", "E"] }, wayClass: { street: "residential" }, railWayIds: [] };
  const { graph: out, results } = applyGraphEdits(g, {
    ...emptyEdits(),
    cuts: [{ id: "first", way: "street", between: ["A", "B"] }, { id: "second", way: "street", between: ["D", "E"] }, { id: "third", way: "street", between: ["B", "C"] }]
  });
  assert.deepEqual(results.map((r) => r.applied), [true, true, true]);
  const left = Object.values(out.wayNodes);
  assert.deepEqual(left, [["C", "D"]], "only the stretch C-D survives three cuts");
});
