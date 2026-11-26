// Tier 3 — the demo/walkthrough runner's contract with itself.
//
// foundry/demo-runner.mjs touches real ApplicationV2/Foundry-canvas APIs
// test/support/mock-foundry.mjs does not model (see tier3-deck-contract.test.mjs
// and tier3-travel-contract.test.mjs for the same situation, and why this
// project's own convention is to read the real source rather than mount the
// class). What matters here is proven for real instead: core/demo.mjs's own
// walk logic is unit-tested in tier1-demo.test.mjs, and the actual demo runs
// live against the local Foundry test world
// (reference_local_foundry_test_environment) — this file only pins the
// handful of facts that would otherwise let the two silently drift apart.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.resolve(here, "..", "module", "blank-inheritance", "scripts");
const demoRunner = readFileSync(path.join(moduleRoot, "foundry", "demo-runner.mjs"), "utf8");
const entry = readFileSync(path.join(moduleRoot, "blank-inheritance.mjs"), "utf8");
const stageLayout = readFileSync(path.join(moduleRoot, "core", "stage-layout.mjs"), "utf8");

test("demo-runner builds on core/demo.mjs's own walk, not a second one", () => {
  assert.match(demoRunner, /import\s*\{\s*advanceDemo,\s*demoState,\s*retreatDemo,\s*validateDemo\s*\}\s*from\s*"\.\.\/core\/demo\.mjs"/);
});

test("the demo reads the same sting field name the stage's own publish boundary carries (regression: a silent rename would make every wait time out instead of fail loudly)", () => {
  assert.match(stageLayout, /"sting"/, "core/stage-layout.mjs's PUBLISHABLE allow-list no longer carries \"sting\"");
  assert.match(demoRunner, /\.sting\s*\?\?\s*null/);
});

test("the DemoRunner panel wires a reset action, gated on the running demo actually defining one, and restarts its step sequence from the top", () => {
  assert.match(demoRunner, /reset:\s*DemoRunner\.#onReset/, "reset is no longer a registered ApplicationV2 action");
  const fn = demoRunner.match(/static async #onReset\(\)[\s\S]*?\n  \}/);
  assert.ok(fn, "#onReset is missing");
  assert.match(fn[0], /if\s*\(this\.#busy \|\| !this\.#demo\?\.reset\)\s*return;/, "no longer refuses to run when the current demo has no reset of its own");
  assert.match(fn[0], /await this\.#demo\.reset\(\);/);
  assert.match(fn[0], /this\.#index = 0;/, "no longer restarts the step sequence from the top after a reset");
});

test("blank-inheritance.mjs mounts the demo runner, creates its macro, and exposes toggleDemoRunner on the module API", () => {
  assert.match(entry, /import\s*\{\s*createDemoMacroIfMissing,\s*mountDemoRunner,\s*toggleDemoRunner\s*\}\s*from\s*"\.\/foundry\/demo-runner\.mjs"/);
  assert.match(entry, /mountDemoRunner\(\);/);
  assert.match(entry, /await createDemoMacroIfMissing\(\);/);
  assert.match(entry, /^\s*toggleDemoRunner,?\s*$/m, "toggleDemoRunner no longer sits on mod.api");
});

// The tests of the two OLD demos (Episode One's integration walk and The Road In's map walk) are retired with the old plot
// (D154, card bi-a67, 2026-11-23); the whole original is attic/quarantine/tests/tier3-demo-contract.test.mjs.

test("no registered demo walks the retired old plot; the menu is empty until 2.0 has scenes to walk", () => {
  assert.match(demoRunner, /export const DEMOS = Object\.freeze\(\[\]\);/);
  assert.doesNotMatch(demoRunner, /"e1-|"c1e1-|"c1e1"/, "no old Episode One scene, page or episode id is named");
  assert.doesNotMatch(demoRunner, /scatterDemoParty|resetRoadInDemo|SESSION_INTEGRATION_DEMO|ROAD_IN_TRAVEL_DEMO/);
});
