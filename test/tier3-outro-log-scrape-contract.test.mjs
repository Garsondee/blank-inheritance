// Tier 3 — the outro surfaces what the session log already has, 2026-09-19.
//
// Found live (Ingram, reading Kit Issue's outro): its own writeDown prompts
// ask the GM to remember things by hand ("What each player picked from the
// catalogue", "Exactly what Nobu's extra item was for each player") that the
// note bar likely already captured live. His framing: "we should be
// scraping this information from the log instead not making me do that
// work." Doctrine's own Law 15: recording is a side effect of doing, never
// a separate task.
//
// Deliberately NOT auto-matching a writeDown prompt to a specific log entry
// (that's a GM judgment call on free-form prose, not a string comparison) --
// this surfaces everything logged during the scene, so writeDown reads as
// "anything still missing?" rather than "remember everything from scratch".
//
// scene-runner.mjs/panel.hbs are read as source/markup, matching every other
// tier3-*-contract.test.mjs in this project (ApplicationV2 destructures
// foundry.applications.api at module scope).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const en = JSON.parse(readFileSync(path.join(moduleRoot, "lang", "en.json"), "utf8"));

test("AlreadyLogged has real localized text", () => {
  assert.match(en.BLANKINHERITANCE.Runner.AlreadyLogged, /\S/);
});
