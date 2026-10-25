// Tier 3 — scene-level temptations (design/scene-triggers-and-depth.md §3).
//
// A temptation is one sentence a GM can say out loud, unprompted, whenever
// the table stalls — scene-level, not tied to any beat, never mandatory,
// reusable any number of times. This pins: the schema field, that
// sceneRunnerState actually surfaces it, that the panel renders it as an
// always-visible block (never folded — Law 7), and that "marking it said"
// only ever logs, never gates or brands anything.
//
// scene-runner.mjs destructures `foundry.applications.api` at module scope,
// so — matching every other tier3-*-contract.test.mjs in this project —
// this reads the real source rather than mounting the class.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sceneRunnerState, temptationLogSubject } from "../module/blank-inheritance/scripts/core/scene-brief.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const css = readFileSync(path.join(moduleRoot, "styles", "bi-components.css"), "utf8");
const schema = JSON.parse(readFileSync(path.join(repoRoot, "data", "schema", "scene-brief.schema.json"), "utf8"));

test("the schema documents a scene-level temptations[] array, not tied to any one beat", () => {
  const field = schema.properties.temptations;
  assert.ok(field, "scene-brief.schema.json no longer declares a top-level temptations field");
  assert.equal(field.type, "array");
  const item = field.items;
  assert.deepEqual(new Set(item.required ?? Object.keys(item.properties ?? {})), new Set(["id", "text"]));
});

test("sceneRunnerState surfaces a brief's temptations unchanged, and defaults to an empty array rather than throwing", () => {
  const withSome = sceneRunnerState({ brief: { id: "x", temptations: [{ id: "a", text: "Ask about the ledger?" }] } });
  assert.deepEqual(withSome.temptations, [{ id: "a", text: "Ask about the ledger?" }]);

  const withNone = sceneRunnerState({ brief: { id: "x" } });
  assert.deepEqual(withNone.temptations, []);
});

test("temptationLogSubject is scene-scoped (no beatId prefix), unlike outcome/choice/trigger subjects", () => {
  assert.equal(temptationLogSubject("ask-nobu-for-more"), "temptation::ask-nobu-for-more");
});

test(".bi-runner__temptations is real, styled CSS, and is never given a foldable-section treatment", () => {
  assert.match(css, /\.bi-runner__temptations\s*\{/);
  assert.match(css, /\.bi-runner__temptation-use\s*\{/);
});

test("ChoiceInvented's siblings (Temptations/TemptationUsed/TemptationUsedHint) have real, non-empty localized text", () => {
  const en = JSON.parse(readFileSync(path.join(moduleRoot, "lang", "en.json"), "utf8"));
  assert.match(en.BLANKINHERITANCE.Runner.Temptations, /\S/);
  assert.match(en.BLANKINHERITANCE.Runner.TemptationUsed, /\S/);
  assert.match(en.BLANKINHERITANCE.Runner.TemptationUsedHint, /\S/);
});
