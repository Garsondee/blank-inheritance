// Tier 3 — a beat's own gmTool button (#176).
//
// Found live (Ingram, running Kit Issue): the pick-your-kit beat's text says
// "show every player the real catalogue," but the only way to actually open
// the Equipment Locker was a macro UUID buried in the episode journal's
// description field, which the Scene Runner never surfaces. This pins the
// fix: a beat can carry a `gmTool` the panel renders as a real one-click
// button, resolved through a small registry rather than a free string a
// typo could silently break.
//
// scene-runner.mjs/beat.hbs are read as source, matching every other
// tier3-*-contract.test.mjs in this project.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const css = readFileSync(path.join(moduleRoot, "styles", "bi-components.css"), "utf8");
const schema = JSON.parse(readFileSync(path.join(repoRoot, "data", "schema", "scene-brief.schema.json"), "utf8"));

test("--sr-info, the tool colour, is defined in both themes", () => {
  // 2026-09-19: the Runner's tool stamp migrated from a hardcoded
  // --bi-cyan-dim (a dark teal that went near-illegible on the dark theme) to
  // the theme-aware --sr-info, retinted per theme the same way
  // --sr-good/--sr-warn already are. The stamp went with the Scene Runner
  // (2026-10-25); the token is still what a tool chip is coloured with.
  assert.match(css, /--sr-info:\s*var\(--bi-cyan-dim\)/, "light theme's --sr-info is no longer defined");
  assert.match(css, /--sr-info:\s*var\(--bi-cyan\)/, "dark theme's --sr-info override is no longer defined");
});

test("the schema documents gmTool on a beat, requiring both id and label", () => {
  const beatSchema = schema.properties.beats.items;
  const gmTool = beatSchema.properties.gmTool;
  assert.ok(gmTool, "scene-brief.schema.json's beat items no longer define gmTool");
  assert.deepEqual(new Set(gmTool.required), new Set(["id", "label"]));
});

test("REAL DATA: Kit Issue's pick-your-kit beat -- the beat this was found on -- actually carries the gmTool that was missing", () => {
  const brief = JSON.parse(readFileSync(path.join(repoRoot, "data", "scene-briefs", "episode-c1e1--kit-issue.json"), "utf8"));
  const beat = brief.beats.find((b) => b.id === "pick-your-kit");
  assert.ok(beat, "pick-your-kit is missing from Kit Issue's scene brief");
  assert.deepEqual(beat.gmTool, { id: "equipment-locker", label: "Open Equipment Locker" });
});
