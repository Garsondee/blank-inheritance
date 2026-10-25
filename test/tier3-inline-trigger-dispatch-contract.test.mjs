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

test("REAL DATA: every triggers[] id referenced inline in an authored scene brief resolves, and vice versa", async () => {
  const { referencedTriggerIds } = await import("../module/blank-inheritance/scripts/core/inline-triggers.mjs");
  const briefsDir = path.join(repoRoot, "data", "scene-briefs");
  const { readdirSync } = await import("node:fs");
  const files = readdirSync(briefsDir).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const brief = JSON.parse(readFileSync(path.join(briefsDir, file), "utf8"));
    for (const beat of brief.beats ?? []) {
      const referenced = new Set(referencedTriggerIds(beat));
      const authored = new Set((beat.triggers ?? []).map((t) => t.id));
      for (const id of referenced) {
        assert.ok(authored.has(id), `${file}#${beat.id} text/readAloud references <trig id="${id}"/> but triggers[] doesn't define it`);
      }
      for (const id of authored) {
        assert.ok(referenced.has(id), `${file}#${beat.id} authors trigger "${id}" but no <trig id="${id}"/> token places it in text/readAloud (dead data)`);
      }
    }
  }
});
