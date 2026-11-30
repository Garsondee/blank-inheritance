// Tier 3 — Perception and the saves as liquid-crystal windows in the four round keys' places (Ingram, 2026-11-30,
// round two of the LCD design, design/ui/lcd-gallery/round-2.html: "the windows replace the round keys").
//
// What this holds: the orb draws four windows and no round keys, each rolling its check and drawing its short name,
// its modifier and its DC through the biSeg helper; the deck registers that helper, shapes the flanks through
// saveWindow, and shows a roll in the window it was made with; sheet-data passes sf2e's own DC on, and sf2e's
// statistic trace data carries one (read from the local sf2e tree, skipping loudly when it is absent); the window fits
// the 64px flank column; its segments are drawn at or above their floors (name 11, modifier 22, DC 10 authored px: 13,
// 27 and 12 at her deck scale of 1.2066), the widest modifier ("+12") fits across its liquid crystal; and the critical
// success's marching line stops for reduced motion.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.join(here, "..", "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const orb = read("templates", "console", "deck", "deck-orb.hbs");
const deck = read("scripts", "foundry", "deck.mjs");
const sheet = read("scripts", "foundry", "sheet-data.mjs");
const css = read("styles", "bi-components.css");
const tokens = read("styles", "bi-tokens.css");
const sf2eBundle = path.join(here, "..", "gamesystems", "sf2e", "sf2e.mjs");

const rule = (selector) => {
  const m = css.match(new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule for ${selector}`);
  return m[1];
};
const px = (body, prop) => Number(body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)px`))?.[1]);

test("the orb draws the windows where the round keys were, each rolling its check through the deck's own action", () => {
  assert.doesNotMatch(orb, /bi-deck-round/, "no round key is left");
  const windows = orb.match(/<button type="button" class="bi-deck-save\{\{#if this\.ask\}\} bi-deck-save--ask\{\{\/if\}\}" data-action="rollCheck" data-slug="\{\{this\.slug\}\}"/g) ?? [];
  assert.equal(windows.length, 2, "one window per defence, in each flank's loop");
  assert.equal((orb.match(/\{\{biSeg this\.short "fourteen"\}\}/g) ?? []).length, 2);
  assert.equal((orb.match(/\{\{biSeg this\.big this\.bigKind\}\}/g) ?? []).length, 2);
  assert.equal((orb.match(/\{\{biSeg this\.low this\.lowKind\}\}/g) ?? []).length, 2);
  assert.equal((orb.match(/bi-deck-save bi-deck-save--blank" aria-hidden="true"/g) ?? []).length, 2, "a missing defence keeps its place, blank");
  // the window's text is drawn, so its name is spoken: the label, the modifier (or ASK) and the DC
  assert.match(orb, /aria-label="\{\{this\.label\}\} \{\{#if this\.ask\}\}\{\{localize 'BLANKINHERITANCE\.Deck\.Ask'\}\}\{\{else\}\}\{\{this\.modLabel\}\}\{\{#if this\.dc\}\}, DC \{\{this\.dc\}\}/);
  assert.equal((orb.match(/class="bi-deck-save__lcd" aria-hidden="true"/g) ?? []).length, 2);
});

test("the deck registers biSeg, shapes the flanks through saveWindow, and shows a roll in its window", () => {
  assert.match(deck, /HB\?\.registerHelper\("biSeg", \(text, kind\) => new HB\.SafeString\(segmentSvg\(/);
  assert.match(deck, /flanks: \{ left: checks\.left\.defences\.map\(saveWindow\), right: checks\.right\.defences\.map\(saveWindow\) \}/);
  assert.match(deck, /const key = lightKeyForRoll\(message\.flags\);\n\s*if \(key\?\.classList\.contains\("bi-deck-save"\)\) showSaveRoll\(key, roll\);/);
  assert.match(deck, /const PRESSABLE = "[^"]*\.bi-deck-save[^"]*";/, "a window goes down when pressed, like the keys");
  assert.match(deck, /closest\?\.\("\.bi-deck-key, \.bi-deck-save, \.bi-deck-map"\)/, "and lights when it fires");
  assert.doesNotMatch(deck, /bi-deck-round/);
});

test("the DC is sf2e's own: sheet-data passes the statistic's trace-data dc on, and sf2e's trace data carries one", (t) => {
  assert.match(sheet, /const dc = Number\.isFinite\(Number\(flat\.dc\)\) && flat\.dc !== null && flat\.dc !== undefined \? Number\(flat\.dc\) : null;/);
  assert.match(sheet, /modLabel: formatMod\(mod\), dc,/);
  if (!existsSync(sf2eBundle)) {
    t.skip("gamesystems/sf2e/sf2e.mjs not present locally (gitignored): skipping loudly rather than failing or silently passing.");
    return;
  }
  const sf2e = readFileSync(sf2eBundle, "utf8");
  const at = sf2e.indexOf("getTraceData(e = {}) {");
  assert.ok(at >= 0, "sf2e.mjs no longer has Statistic#getTraceData");
  assert.match(sf2e.slice(at, at + 700), /dc: n\.value,/, "a statistic's trace data carries its DC");
  assert.match(sf2e, /r\.saves = b\(Pr, \(e\) => \[e, this\.saves\[e\]\.getTraceData\(\)\]\)/, "and the saves are its trace data");
});

test("the window fits the 64px flank column, its segments are drawn at or above their floors, and '+12' fits across", () => {
  const flank = px(rule(".bi-deck-flank"), "width");
  const win = rule(".bi-deck-save");
  assert.ok(px(win, "width") <= flank, `the window (${px(win, "width")}px) fits its column (${flank}px)`);
  assert.match(win, /transition:\s*none/);
  const name = px(rule(".bi-deck-save__name"), "height");
  const big = px(rule(".bi-deck-save__big"), "height");
  const dc = px(rule(".bi-deck-save__dc"), "height");
  assert.ok(name >= 11 && big >= 22 && dc >= 10, `name ${name}, modifier ${big}, DC ${dc}`);
  // the liquid crystal is the window less its 4px of glass each side; "+12" is three cells of twelve units in nineteen
  const lcd = px(win, "width") - 2 * 4;
  const plus12 = (3 * 12 * big) / 19;
  const inset = px(rule(".bi-deck-save__big"), "right");
  assert.ok(plus12 + inset * 2 <= lcd, `"+12" (${plus12.toFixed(1)}px) fits the ${lcd}px crystal`);
  // and "DC18" in fourteen segments
  assert.ok((4 * 12 * dc) / 19 + inset * 2 <= lcd);
  // the three lines stand one under another inside the crystal without touching: name, modifier, DC
  const crystal = px(win, "height") - 2 * 4;
  const nameTop = px(rule(".bi-deck-save__name"), "top");
  const bigTop = px(rule(".bi-deck-save__big"), "top");
  const dcTop = crystal - px(rule(".bi-deck-save__dc"), "bottom") - dc;
  assert.ok(nameTop >= 2 && nameTop + name < bigTop, `the name (${nameTop}-${nameTop + name}) stands above the modifier (${bigTop})`);
  assert.ok(bigTop + big < dcTop, `the modifier (${bigTop}-${bigTop + big}) stands above the DC (${dcTop})`);
  assert.ok(dcTop + dc <= crystal - 1, "and the DC inside the crystal's bottom edge");
});

test("the windows clear the spine's corner screws: the column starts below the top ones and ends above the bottom ones", () => {
  // Found live 2026-11-30: at top 14 the windows' square corners covered half of the top screws (12px, 6px in from each
  // corner, y 6-18), which the round keys' circles had cleared. The bottom screws are y 179-191.
  const flank = rule(".bi-deck-flank");
  assert.ok(px(flank, "top") >= 19, `the column starts at ${px(flank, "top")}, below the top screws (18)`);
  assert.ok(196 - px(flank, "bottom") <= 178, `the column ends at ${196 - px(flank, "bottom")}, above the bottom screws (179)`);
});

test("the liquid crystal and the glass are tokens, and the critical's marching line stops for reduced motion", () => {
  for (const token of ["--bi-lcd-hi", "--bi-lcd", "--bi-lcd-lo", "--bi-lcd-ink", "--bi-lcd-ghost", "--bi-glass-hi", "--bi-glass", "--bi-glass-lo"]) {
    assert.match(tokens, new RegExp(`${token}:\\s*[^;]+;`), `${token} is set`);
  }
  assert.match(rule(".bi-seg__s"), /fill:\s*var\(--bi-lcd-ghost\)/);
  assert.match(css, /\.bi-seg__s\.is-on \{ fill: var\(--bi-lcd-ink\);/);
  assert.match(css, /animation: bi-save-march 0\.9s linear infinite;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s*\.bi-deck-defence:has\(> \.bi-deck-save\[data-roll="crit"\]\)::after \{ animation: none; \}/);
});
