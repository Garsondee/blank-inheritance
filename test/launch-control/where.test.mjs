// Where a problem on a scene's ladder can best be fixed: the file it lives in, the plan row, the Timeline item.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { annotateItems } from "../../tools/launch-control/core/where.mjs";
import { evaluateLadder } from "../../tools/launch-control/core/ladder.mjs";
import { planRows } from "../../tools/launch-control/sources/canon.mjs";

const files = { scene: "canon/scenes/episode-c1e1--assembly.json", place: "the-drill-hall" };

test("a failing check about the place is mended on the location, any other in the scene", () => {
  const rungs = { checks: { state: "fail", why: "2 required checks failing.", items: [{ tag: "P2", pass: "place", text: "marked approximate" }, { tag: "S1", pass: "seam", text: "opens with no locationRef" }, { tag: "M10", pass: "completeness", text: "no readAloud" }] } };
  annotateItems(rungs, files);
  assert.equal(rungs.checks.items[0].file, "data/locations/the-drill-hall.json");
  assert.equal(rungs.checks.items[1].file, files.scene);
  assert.equal(rungs.checks.items[2].file, files.scene);
});

test("a place check with no place yet falls back to the scene, and a scene with no file points at nothing", () => {
  const rungs = { checks: { items: [{ tag: "P2", pass: "place", text: "x" }] } };
  annotateItems(rungs, { scene: "canon/scenes/a.json", place: null });
  assert.equal(rungs.checks.items[0].file, "canon/scenes/a.json");
  const none = { checks: { items: [{ tag: "M10", pass: "completeness", text: "x" }] } };
  annotateItems(none, { scene: null, place: null });
  assert.equal(none.checks.items[0].file, undefined);
});

test("a fact the scene promises and does not tell points at the fact on the Timeline and the entity's file", () => {
  const rungs = { seams: { items: [{ text: "nobu → nobu.off-book: promised here, not told yet", scene: null }, { text: "silent hard cut into it: a has no location to arrive at", scene: null }] } };
  annotateItems(rungs, files);
  assert.equal(rungs.seams.items[0].point, "nobu.off-book");
  assert.equal(rungs.seams.items[0].file, "canon/world/nobu.md");
  assert.equal(rungs.seams.items[1].point, undefined);
  assert.equal(rungs.seams.items[1].file, files.scene);
});

test("the ladder carries what is wrong: the failing checks in their own words, and every hand-off that does not hold", () => {
  const ladder = evaluateLadder({
    plan: { state: "awaiting-read" },
    reread: { against: 6 },
    rereadNow: 6,
    signoff: { requiredFail: 1, sited: true, failing: [{ id: "S1", pass: "seam", question: "q", detail: "opens with no locationRef" }] },
    seam: {
      state: "fail",
      why: "silent hard cut into it",
      ins: [{ id: "episode-c1e1--road", state: "warn", why: "follows The Road, a day too late" }, { id: "group:ways", state: "fail", why: "After points at group ways, which has no scenes" }],
      outs: [{ id: "episode-c1e1--next", state: "ok", why: "leads to Next" }],
      notes: [{ state: "fail", why: "silent hard cut into it" }],
    },
  });
  assert.deepEqual(ladder.rungs.checks.items, [{ tag: "S1", pass: "seam", text: "opens with no locationRef", state: "fail" }]);
  assert.deepEqual(ladder.rungs.seams.items.map((i) => [i.text, i.scene, i.state]), [["follows The Road, a day too late", "episode-c1e1--road", "warn"], ["After points at group ways, which has no scenes", null, "fail"], ["silent hard cut into it", null, "fail"]]);
  assert.equal(ladder.rungs.written.items, undefined);
});

test("a rung that is fine carries no items", () => {
  const ladder = evaluateLadder({ plan: { state: "awaiting-read" }, reread: { against: 6 }, rereadNow: 6, signoff: { requiredFail: 0, sited: true, failing: [] }, seam: { state: "ok", why: "enters and leaves cleanly", ins: [], outs: [], notes: [] } });
  assert.equal(ladder.rungs.checks.items, undefined);
  assert.equal(ladder.rungs.seams.items, undefined);
});

test("the plan rows are found by their scene id, with the file and the line", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lc-plan-"));
  try {
    fs.mkdirSync(path.join(root, "canon", "plan"), { recursive: true });
    fs.writeFileSync(path.join(root, "canon", "plan", "chapter-01.md"), "# Chapter 1\n\n| n | Scene | id | day | time | state | note |\n|---|---|---|---|---|---|---|\n| 1 | One | `episode-c1e1--one` | 0 | morning | awaiting-read | a // b |\n| 2 | Two | `episode-c1e1--two` | 0 | noon | unwritten | c |\n");
    fs.writeFileSync(path.join(root, "canon", "plan", "chapter-02.md"), "| 1 | Three | `episode-c2e1--three` | 1 | noon | unwritten | d |\n");
    fs.writeFileSync(path.join(root, "canon", "plan", "books.md"), "| 1 | Not | `episode-books--no` | 1 | noon | x | y |\n");
    const rows = planRows(root);
    assert.deepEqual(rows.get("episode-c1e1--one"), { path: "canon/plan/chapter-01.md", line: 5 });
    assert.deepEqual(rows.get("episode-c1e1--two"), { path: "canon/plan/chapter-01.md", line: 6 });
    assert.deepEqual(rows.get("episode-c2e1--three"), { path: "canon/plan/chapter-02.md", line: 1 });
    assert.equal(rows.has("episode-books--no"), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("no plan folder is no rows, not an error", () => {
  assert.equal(planRows(path.join(os.tmpdir(), "lc-no-such-repo")).size, 0);
});
