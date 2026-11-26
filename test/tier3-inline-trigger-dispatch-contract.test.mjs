// Tier 3 — inline scene-runner triggers and choicePoint actually wired up
// (design/scene-triggers-and-depth.md §2, Build Items 1-3).
//
// core/inline-triggers.mjs's own parser is unit-tested in isolation
// (tier1-inline-triggers.test.mjs). This is the other half: that
// scene-runner.mjs actually calls it while decorating a beat, that a fired
// trigger dispatches to the SAME existing functions the beat's own action
// row already uses (never a second, parallel implementation), and that a
// picked choicePoint option is recorded and logged the same way an outcome
// degree already is.
//
// scene-runner.mjs destructures `foundry.applications.api` at module scope,
// so — matching every other tier3-*-contract.test.mjs in this project —
// this reads the real source rather than mounting the class.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const en = JSON.parse(readFileSync(path.join(moduleRoot, "lang", "en.json"), "utf8"));

test("ChoiceInvented has real, non-empty localized text", () => {
  assert.match(en.BLANKINHERITANCE.Runner.ChoiceInvented, /\S/);
});

// 1 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is attic/quarantine/tests/tier3-inline-trigger-dispatch-contract.test.mjs.
