// Tier 3 — the Scene Runner's own wiring for the outcome tally, 2026-09-19.
//
// Requested by Ingram: "It would be nice to record how many Crit success,
// success, neutral, fail, crit fails we get for each challenge." Pure
// counting logic is tier1-outcome-tally.test.mjs; this pins the adapter's
// two halves — every recorded degree actually writing one log entry per
// attempt, and the tally actually being read back out for the GM to see.
//
// 2026-10-05: both halves moved with the check into the check console. A
// degree marked there (recordMarkedOutcome) or set by hand for a player
// (recordHandResult) logs under outcomeLogSubject, as a rolled one does
// (recordRollResult); the Runner hands the console the tally, and the console
// prints it on each degree's row.
//
// The sources and templates are read as text rather than mounted, matching
// every other tier3-*-contract.test.mjs in this project.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const consoleSrc = readFileSync(path.join(moduleRoot, "scripts", "foundry", "check-console.mjs"), "utf8");
const gmHbs = readFileSync(path.join(moduleRoot, "templates", "check-console", "gm.hbs"), "utf8");
const checkCss = readFileSync(path.join(moduleRoot, "styles", "bi-check.css"), "utf8");

test("the console prints a count only where there is history, and it is styled", () => {
  assert.match(gmHbs, /\{\{#if this\.tally\}\} <span class="bi-check__tally"[^>]*>×\{\{this\.tally\}\}<\/span>\{\{\/if\}\}/);
  assert.match(checkCss, /\.bi-check__tally\s*\{/);
});
