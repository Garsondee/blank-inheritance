// Tier 3 — a portrait-less cast member's frame still reads as a PERSON.
//
// Found live 2026-09-19 (Ingram): "Put them on stage does nothing." Reproduced
// against the real world: the write to the scene's stage flag succeeded, the
// StageOverlay genuinely mounted, and Nobu's own <figure class="bi-frame">
// rendered at a real, substantial size (208x355px, fully visible, opacity 1).
// The actual defect was `.bi-frame__art` rendering completely empty whenever
// `img` is falsy — most of this campaign's NPCs have no Actor and no shipped
// stage portrait yet (staging is not chargen, foundry/stage.mjs's own
// header), so this was never a one-NPC problem. A flat --bi-steel-900
// rectangle with nothing in it is visually indistinguishable from the button
// having failed outright, which is exactly what got reported as a bug.
//
// frame.hbs is a plain Handlebars template (no ApplicationV2 to mount), so
// this reads it directly rather than needing the source-regex workaround
// the *.mjs adapter files need.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const frameHbs = readFileSync(path.join(moduleRoot, "templates", "stage", "frame.hbs"), "utf8");
const css = readFileSync(path.join(moduleRoot, "styles", "bi-components.css"), "utf8");

test("a cast member with no img renders a real fallback glyph, not an empty span", () => {
  const artSpan = frameHbs.match(/<span class="bi-frame__art">[\s\S]*?<\/span>/);
  assert.ok(artSpan, "the art span is missing from frame.hbs");
  assert.match(artSpan[0], /\{\{#if img\}\}<img src="\{\{img\}\}" alt="">\{\{else\}\}/, "no longer branches on img being present");
  assert.match(artSpan[0], /class="[^"]*bi-frame__art-fallback[^"]*"/, "no longer renders a fallback element for a portrait-less arrival");
});

test("bi-frame__art-fallback is a real, styled class, not a bare unstyled icon", () => {
  assert.match(css, /\.bi-frame__art-fallback\s*\{/, "bi-frame__art-fallback has no rule in bi-components.css — tier0-architecture would also catch this, but pin it here with the reason");
});

// 1 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is attic/quarantine/tests/tier3-stage-frame-contract.test.mjs.
