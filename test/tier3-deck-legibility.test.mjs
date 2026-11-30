// Tier 3 — the deck's lettering stays readable (Ingram, 2026-11-26: "make the buttons a bit more readable on the lower
// UI panel"). Measured that day at her window (the deck drawn at 1.21 times its authored size): "Ask" was 10.9 px on
// screen, the pills 11.5, the round keys' names 12.7, the skill names 13.3, all in thin Signika. The pass set a floor
// in AUTHORED px (multiply by about 1.2 for her screen); this test holds each legend to it, so it cannot creep back.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const styles = path.join(here, "..", "module", "blank-inheritance", "styles");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const css = strip(readFileSync(path.join(styles, "bi-components.css"), "utf8")) + strip(readFileSync(path.join(styles, "bi-objectives.css"), "utf8"));

/** Every font-size set for a selector that ends in `cls` (a state or an ancestor before it is fine). */
function sizesFor(cls) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const sels = m[1].split(",").map((s) => s.trim());
    if (!sels.some((s) => new RegExp(`\\.${cls}$`).test(s))) continue;
    const size = m[2].match(/font-size:\s*([\d.]+)px/);
    if (size) out.push({ sel: m[1].trim(), px: Number(size[1]), body: m[2] });
  }
  return out;
}

const FLOORS = {
  "bi-deck-key__label": 13,   // skill names on the keys
  "bi-deck-key__ask": 12.5,   // "ASK" on the keys
  "bi-deck-round__mod": 12.5, // a round key's modifier or "ASK"
  "bi-deck-round__label": 12, // Perception, Fortitude, Reflex, Will (13 crowded the keys: C158, 2026-11-28)
  "bi-deck-pill__label": 12,  // Book, Sound, Find, Console, Comms, Demo, Init, Fight
  "bi-deck__legend": 15,      // SKILLS and the other section legends
  "bi-deck__engraved": 12,    // LOG and the other engraved plates
  "bi-deck-face__key": 12.5,  // OBJECTIVES / CAST
  "bi-deck-log__entry": 12    // the log's lines
};

test("every deck legend is set at or above its floor", () => {
  const low = [];
  for (const [cls, floor] of Object.entries(FLOORS)) {
    const sizes = sizesFor(cls);
    assert.ok(sizes.length, `no font-size found for .${cls}`);
    // A selector cell is 81px wide: its legend is held to 13px, the key banks' to 15px (2026-11-30: DOWNTIME was cut off).
    for (const s of sizes) {
      const own = /\.bi-deck-selector > \.bi-deck__legend$/.test(s.sel) ? 13 : floor;
      if (s.px < own && !/\.bi-comms__head/.test(s.sel)) low.push(`${s.sel}: ${s.px}px < ${own}px`);
    }
  }
  assert.deepEqual(low, [], `deck lettering under its floor:\n  ${low.join("\n  ")}`);
});

test("names on keys use the narrow, heavier face, so the larger size fits the same nameplates", () => {
  for (const cls of ["bi-deck-key__label", "bi-deck-key__ask", "bi-deck-round__label", "bi-deck-pill__label", "bi-deck__legend"]) {
    const main = sizesFor(cls).find((s) => /font-family:\s*var\(--bi-font-condensed\)/.test(s.body));
    assert.ok(main, `.${cls} is set in --bi-font-condensed (Rajdhani)`);
    assert.match(main.body, /font-weight:\s*(600|700)/, `.${cls} is semibold or bold`);
  }
});

test("the unchosen OBJECTIVES / CAST tab reads on the silver (regression: #6a7074 was 2.9:1)", () => {
  const tab = sizesFor("bi-deck-face__key")[0];
  assert.match(tab.body, /color:\s*#4a5155/);
});
