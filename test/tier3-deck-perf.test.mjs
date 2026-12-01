// The deck's frame rate (1 Dec 2026, her report: "FPS dropped below 20. Something we've done recently caused this
// massive performance loss"). The orb's day arc breathes every frame; sharing a paint layer with the spine, it
// re-rasterised the save windows and every glowing segment digit each frame: the GM's page ran at 18 fps in the local
// Foundry, and 143 with the orb on its own layer (interface-agent/casio/PERF-2026-12-01.md). This holds the fix.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance");
const css = readFileSync(join(root, "styles", "bi-components.css"), "utf8");
const deck = readFileSync(join(root, "scripts", "foundry", "deck.mjs"), "utf8");

test("the orb is its own compositor layer, so its breathing arc never repaints the spine (regression: 18 fps)", () => {
  const orb = css.match(/\n\.bi-orb \{[^}]*\}/)?.[0] ?? "";
  assert.match(orb, /will-change: transform;/);
});

test("the orb holds still while the game is paused", () => {
  // it must outrank the arc's own animation rule, .bi-orb-deck[data-bezel="day"] .bi-orb__arc[data-state="current"]
  // (0,4,0), whose shorthand sets the play state back to running (found live: a weaker rule left it breathing)
  assert.match(css, /\nbody\.bi-paused \.bi-orb-deck \.bi-orb__arc\[data-state="current"\],\nbody\.bi-paused \.bi-orb__lamp \{ animation-play-state: paused; \}/);
  assert.match(deck, /Hooks\.on\("pauseGame", markPaused\);\n\s*markPaused\(game\.paused\);/);
});

test("the arc still keeps still for anyone who asked for less motion", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.bi-orb-deck\[data-bezel="day"\] \.bi-orb__arc\[data-state="current"\] \{ animation: none; \}/);
});
