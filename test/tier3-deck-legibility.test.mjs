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

// Ingram, 2026-11-30: "Examine every use of text in the UI and let's do a pass to bring some more consistency to font
// choice / size and use of bold / italics and capitals." The deck now has one type, 14px Rajdhani in three roles (the
// end of bi-components.css): the legends came down from 15px to it, the engraved plates and the tabs up from 12.5px.
const FLOORS = {
  "bi-deck-key__label": 14,   // skill names on the keys
  // "ASK" on the keys is drawn in segments since 2026-11-30 (test/tier3-deck-keys-contract.test.mjs).
  // Perception and the saves were round keys with 12px names until 2026-11-30; their windows draw segments, held by
  // test/tier3-save-windows.test.mjs.
  "bi-deck-pill__label": 14,  // Console, Notes, Journal, Comms, Init, Fight (the GM's row of six keeps 12px until phase 5)
  "bi-deck__legend": 14,      // SKILLS and the other section legends (DOWNTIME's cell keeps a tighter letter-spacing)
  "bi-deck__engraved": 14,    // LOG and the other engraved plates (the comms head keeps 12px until phase 3 rebuilds it)
  "bi-deck-face__key": 14,    // OBJECTIVES / CAST
  "bi-deck-log__entry": 12    // the log's lines: the GM's dense list keeps its own size
};

test("every deck legend is set at or above its floor", () => {
  const low = [];
  for (const [cls, floor] of Object.entries(FLOORS)) {
    const sizes = sizesFor(cls);
    assert.ok(sizes.length, `no font-size found for .${cls}`);
    for (const s of sizes) {
      // Measured exceptions (2026-11-30): the comms head until phase 3, the GM's row of six doors until phase 5.
      const own = /\.bi-deck__pills--six/.test(s.sel) ? 12 : floor;
      if (s.px < own && !/\.bi-comms__head/.test(s.sel)) low.push(`${s.sel}: ${s.px}px < ${own}px`);
    }
  }
  assert.deepEqual(low, [], `deck lettering under its floor:\n  ${low.join("\n  ")}`);
});

test("names on keys use the narrow, heavier face, so the larger size fits the same nameplates", () => {
  for (const cls of ["bi-deck-key__label", "bi-deck-pill__label", "bi-deck__legend"]) {
    const main = sizesFor(cls).find((s) => /font-family:\s*var\(--bi-font-condensed\)/.test(s.body));
    assert.ok(main, `.${cls} is set in --bi-font-condensed (Rajdhani)`);
    assert.match(main.body, /font-weight:\s*(600|700)/, `.${cls} is semibold or bold`);
  }
});

test("the unchosen OBJECTIVES / CAST tab reads on the silver (regression: #6a7074 was 2.9:1)", () => {
  const tab = sizesFor("bi-deck-face__key")[0];
  assert.match(tab.body, /color:\s*#4a5155/);
});
