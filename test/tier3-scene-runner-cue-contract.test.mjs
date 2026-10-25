// Tier 3 — the Scene Runner's top-menu redesign, 2026-09-19.
//
// Found live (Ingram, running Kit Issue): "the scene runner is tucked up the
// top left corner... needs a fully featured menu system at the top which
// doesn't scroll." Three concrete, confirmed sub-gaps this closes:
//
//   1. Picking a scene from the running order only ever loaded its script —
//      moving the table there was a SEPARATE, undiscoverable click on that
//      brief's own backdrop thumbnail, which only appeared after the first
//      click. #onCueScene merges both into one action.
//   2. Close Scene lived at the very bottom of a long scrollable document.
//      It is now a real, fixed Tier-1 button in the header (Law 7).
//   3. Summon required scrolling into the document and opening a fold. It
//      had a one-tap entry point in the same fixed row until 2026-10-04
//      (D060), when the stage's own wings took over bringing anyone on and
//      the Summon fold, its key and the Rules key left the Runner.
//
// scene-runner.mjs and panel.hbs are read as source/markup rather than
// mounted, matching every other tier3-*-contract.test.mjs in this project
// (ApplicationV2 destructures foundry.applications.api at module scope).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const css = readFileSync(path.join(moduleRoot, "styles", "bi-components.css"), "utf8");
const en = JSON.parse(readFileSync(path.join(moduleRoot, "lang", "en.json"), "utf8"));

test("every new Tier-1 class is real, styled CSS — not just markup", () => {
  for (const cls of [".bi-runner__tier1", ".bi-runner__tier1-btn", ".bi-runner__tier1-btn--close", ".bi-runner__tier1-palette"]) {
    assert.match(css, new RegExp(cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{|" + cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[,{]"), `${cls} has no rule in bi-components.css`);
  }
});

test("Scene Goals and Entering the Scene are the real, localized section labels now", () => {
  assert.equal(en.BLANKINHERITANCE.Runner.Goal, "Scene Goals");
  assert.equal(en.BLANKINHERITANCE.Runner.Intro, "Entering the Scene");
});

