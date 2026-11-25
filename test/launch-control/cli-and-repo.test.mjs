// The command line, and one pass over the real repository (skipped where bd is not installed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ACTIONS } from "../../tools/launch-control/actions.mjs";
import { buildSnapshot } from "../../tools/launch-control/core/snapshot.mjs";
import { gather } from "../../tools/launch-control/sources/index.mjs";
import { SNAPSHOT_VERSION } from "../../tools/launch-control/core/snapshot.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const LC = path.join(ROOT, "tools", "launch-control", "lc.mjs");
const lc = (...args) => spawnSync(process.execPath, [LC, ...args], { cwd: ROOT, encoding: "utf8", timeout: 60_000 });

test("`actions` lists exactly the allow-listed actions", () => {
  const r = lc("actions");
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout), [...ACTIONS]);
});

test("an unknown command prints the usage and fails", () => {
  const r = lc("nonsense");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Usage: lc\.mjs snapshot/);
});

test("an unknown action is { ok: false } with exit code 1, and bad JSON is the same", () => {
  const a = lc("act", "no-such-action", "{}");
  assert.equal(a.status, 1);
  assert.deepEqual(JSON.parse(a.stdout), { ok: false, error: 'There is no action called "no-such-action".' });
  const b = lc("act", "park", "{ not json");
  assert.equal(b.status, 1);
  assert.equal(JSON.parse(b.stdout).ok, false);
});

const hasBd = spawnSync("bd", ["--version"], { encoding: "utf8" }).status === 0;

test("the real repository reads into a whole snapshot (needs bd)", { skip: !hasBd, timeout: 90_000 }, async () => {
  const input = await gather({ root: ROOT });
  const s = buildSnapshot(input);
  assert.equal(s.v, SNAPSHOT_VERSION);
  assert.ok(input.cards.length > 50, "the board has cards");
  // The launch gates may have no dates: Ingram, 25 November, "Do not worry about exactly when things will start any
  // more", so their due dates were cleared. The clock still reads whatever gates are dated.
  assert.ok(Array.isArray(s.clock.gates), "the clock reads the gates, dated or not");
  assert.ok(s.queue.totals.count > 0 && s.queue.totals.minutes > 0);
  assert.ok(s.scenes.rows.length > 20, "the plan has scenes");
  assert.ok(s.scenes.rows.every((r) => Object.keys(r.rungs).length === 8));
  assert.equal(s.safety.lights.length, 4);
  assert.equal(s.worries.length >= 8, true);
  assert.deepEqual(input.errors, [], `no source failed: ${input.errors.join("; ")}`);
  assert.ok(JSON.stringify(s).length < 400_000, "the snapshot stays small enough to draw");
  assert.match(s.line, /^(Session \d+ in \d+ days · )?waiting on you: \d+/);
});
