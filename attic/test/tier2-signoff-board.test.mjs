// Tier 2 — the Sign-Off against the real corpus (design/scene-signoff.md §6).
//
// Tier 1 proves the logic on fixtures. This proves it survives contact with the
// actual files, and holds two invariants that only a real-corpus test can:
//
//   - No scene is `live` without a complete review record. seal() cannot produce
//     one, so a violation means somebody hand-edited an episode file, which is
//     exactly the drift design/data-ownership.md exists to catch.
//   - Every evaluator survives every real scene without throwing. An evaluator
//     that crashes on one scene would otherwise report as that scene's finding
//     and quietly go uninvestigated.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadCorpus, scenesInPlayOrder, findScene } from "../tools/scene-signoff/corpus.mjs";
import { buildBoard, headline } from "../tools/scene-signoff/board.mjs";
import { runAutoChecks } from "../tools/scene-signoff/checklist.mjs";
import { SIGNOFF_PASSES } from "../module/blank-inheritance/scripts/core/promote.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

const corpus = loadCorpus();
const board = buildBoard(corpus);

test("every scene in an episode has a brief file -- a scene with no brief cannot be reviewed", () => {
  const orphans = board.rows.filter((r) => !r.hasBrief).map((r) => `${r.episodeId}#${r.sceneId}`);
  assert.deepEqual(orphans, [], `scenes with a briefRef that does not resolve: ${orphans.join(", ")}`);
});

test("no evaluator throws on any real scene", () => {
  const allScenes = scenesInPlayOrder(corpus);
  const thrown = [];
  for (const bundle of allScenes) {
    for (const result of runAutoChecks(bundle, corpus, { allScenes })) {
      if (result.detail?.startsWith("evaluator threw")) thrown.push(`${bundle.key} ${result.id}: ${result.detail}`);
      if (result.state === "broken") thrown.push(`${bundle.key} ${result.id}: ${result.detail}`);
    }
  }
  assert.deepEqual(thrown, [], thrown.join("\n"));
  assert.equal(board.totals.brokenEvaluators, 0);
});

test("INVARIANT: no scene is live without a complete review record", () => {
  for (const row of board.rows.filter((r) => r.live)) {
    assert.ok(row.sealedVersion, `${row.sceneId} is live with no checklistVersion -- hand-edited?`);
    assert.ok(row.sealedBy, `${row.sceneId} is live with no gradedBy`);
    assert.equal(
      row.passesClear,
      SIGNOFF_PASSES.length,
      `${row.sceneId} is live with only ${row.passesClear}/4 passes clear -- seal() cannot produce this, so it was written by hand`
    );
  }
});

test("INVARIANT: no scene carries a status outside the schema's enum", () => {
  const legal = new Set(["needs-lore", "drafted", "sound", "final", "live", "cut"]);
  for (const row of board.rows) {
    assert.ok(legal.has(row.status), `${row.sceneId} has status "${row.status}"`);
  }
});

test("INVARIANT: a scene's review, if present, only names real checks and real passes", () => {
  const checkIds = new Set(corpus.checklist.checks.map((c) => c.id));
  for (const bundle of scenesInPlayOrder(corpus)) {
    const review = bundle.scene.authoring?.review;
    if (!review) continue;
    for (const name of Object.keys(review.passes ?? {})) {
      assert.ok(SIGNOFF_PASSES.includes(name), `${bundle.key} records a pass called "${name}"`);
    }
    for (const w of review.waived ?? []) {
      assert.ok(checkIds.has(w.check), `${bundle.key} waives "${w.check}", which is not in checklist v${corpus.checklist.version}`);
      assert.ok(w.why?.length > 3, `${bundle.key}'s waiver of ${w.check} has no reason`);
    }
  }
});

test("INVARIANT: a row is only sited-without-a-location when P1 was waived or excepted, or the scene is marked off the map with a stated reason, never by a bare note", () => {
  // A locationNote in scene-set.json (e.g. From Up Here's) explains a case
  // FOR an exception; it is not itself the exception. Only a recorded waiver,
  // made at an actual Place pass, may excuse P1 -- design/scene-signoff.md's
  // own rule that Place's verdict is "genuinely hers rather than mine".
  for (const row of board.rows) {
    if (row.locationRef || !row.sited) continue;
    assert.ok(row.locationWaived || row.offMap, `${row.sceneId} counts as sited with no locationRef but P1 was neither waived nor excepted, and the scene is not marked off the map`);
  }
});

test("the console CLI runs, and --line produces one usable line", () => {
  const out = execFileSync(process.execPath, [path.join(repoRoot, "tools", "scene-signoff", "console.mjs"), "--line"], {
    encoding: "utf8",
    cwd: repoRoot
  }).trim();
  assert.match(out, /^Sign-Off:/);
  assert.equal(out.split("\n").length, 1);
  assert.equal(out, headline(board));
});

test("the console CLI's board mode runs and mentions every episode", () => {
  const out = execFileSync(process.execPath, [path.join(repoRoot, "tools", "scene-signoff", "console.mjs")], {
    encoding: "utf8",
    cwd: repoRoot
  });
  assert.match(out, /SIGN-OFF BOARD/);
  for (const ep of corpus.episodes) assert.ok(out.includes(ep.id), `board does not mention ${ep.id}`);
  assert.match(out, /Place:/);
});

test("the checklist's own auto-check coverage is worth having -- at least a quarter of checks are mechanised", () => {
  const total = corpus.checklist.checks.length;
  const auto = corpus.checklist.checks.filter((c) => c.auto).length;
  assert.ok(auto / total >= 0.25, `only ${auto}/${total} checks are mechanised; the console would be mostly decoration`);
});

// 4 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/tier2-signoff-board.test.mjs.
