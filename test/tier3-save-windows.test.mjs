// Tier 3 — Perception and the saves as liquid-crystal windows in the four round keys' places (Ingram, 2026-11-30,
// round two of the LCD design, design/ui/lcd-gallery/round-2.html: "the windows replace the round keys").
//
// What this holds: the orb draws four windows and no round keys, each rolling its check and drawing its short name,
// its modifier and its DC through the biSeg helper; the deck registers that helper, shapes the flanks through
// saveWindow, and shows a roll in the window it was made with; sheet-data passes sf2e's own DC on, and sf2e's
// statistic trace data carries one (read from the local sf2e tree, skipping loudly when it is absent); its segments are
// drawn at or above their floors (name 11, modifier 22, DC 10 authored px: 13, 27 and 12 at her deck scale of 1.2066);
// since round three (2026-11-30) each window is shaped to the orb on the 510 spine, clear of the plate's edges, its
// screws and the collar, and its fields end on one column, mirrored about the orb; and the critical success's marching
// line stops for reduced motion.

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

// rules are read with the comments out, so a rule that follows a comment is still found
const plainCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (selector) => {
  const m = plainCss.match(new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule for ${selector}`);
  return m[1];
};
const px = (body, prop) => Number(body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)px`))?.[1]);

test("the orb draws the windows where the round keys were, each rolling its check through the deck's own action", () => {
  assert.doesNotMatch(orb, /bi-deck-round/, "no round key is left");
  const windows = orb.match(/<button type="button" class="bi-deck-save" data-action="rollCheck" data-slug="\{\{this\.slug\}\}"/g) ?? [];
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
  // each window in its place, shaped to the orb (round three): { win, shape } for each defence, a missing one blank
  assert.match(deck, /const SAVE_WINDOW_SHAPES = saveWindowShapes\(\);/);
  assert.match(deck, /const flank = \(defences, shapes\) => defences\.map\(\(entry, i\) => \(\{ win: saveWindow\(entry\), shape: shapes\[i\] \}\)\);/);
  assert.match(deck, /flanks: \{ left: flank\(checks\.left\.defences, SAVE_WINDOW_SHAPES\.left\), right: flank\(checks\.right\.defences, SAVE_WINDOW_SHAPES\.right\) \}/);
  for (const v of ["left", "top", "width", "height"]) assert.ok(orb.includes(`${v}: {{this.shape.${v}}}px;`), `the window's ${v} comes from its shape`);
  for (const s of ["s0", "s1", "s2", "s4"]) assert.ok(orb.includes(`--${s}: {{this.shape.clip.${s}}};`), `--${s} comes from its shape`);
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

// Round three (Ingram, 2026-11-30): "Watch the alignment of elements in the LCD displays around the round one."
test("every window's fields end on one column inside its crystal, at or above their floors, clear of the name", async () => {
  const { SAVE_WINDOW_LAYOUT } = await import("../module/blank-inheritance/scripts/core/save-windows.mjs");
  assert.match(rule(".bi-deck-save"), /transition:\s*none/);
  const name = px(rule(".bi-deck-save__name"), "height");
  const big = px(rule(".bi-deck-save__big"), "height");
  const dc = px(rule(".bi-deck-save__dc"), "height");
  assert.ok(name >= 11 && big >= 22 && dc >= 10, `name ${name}, modifier ${big}, DC ${dc}: round two's floors`);
  // the DC and the modifier END on one column, 73 in from the crystal's outer edge; the right-hand windows mirror it
  const column = 73;
  assert.match(css, /\.bi-deck-flank--left \.bi-deck-save__dc,\n\.bi-deck-flank--left \.bi-deck-save__big \{ left: 73px; transform: translateX\(-100%\); \}/);
  assert.match(css, /\.bi-deck-flank--right \.bi-deck-save__dc,\n\.bi-deck-flank--right \.bi-deck-save__big \{ right: 73px; transform: translateX\(100%\); \}/);
  assert.equal(px(rule(".bi-deck-flank--left .bi-deck-save__name"), "left"), px(rule(".bi-deck-flank--right .bi-deck-save__name"), "right"), "the names mirror too");
  // the column stands inside every crystal at both lines' heights (each crystal is its window inset 4, its inner edge on
  // the curve)
  const { spine: W, collar, crown, gap, margin, rows } = SAVE_WINDOW_LAYOUT;
  const R = collar / 2, cx = W / 2, cy = R - crown;
  for (const [y0] of rows) {
    for (const line of [px(rule(".bi-deck-save__dc"), "top"), px(rule(".bi-deck-save__big"), "top")]) {
      const y = y0 + 4 + line;
      const crystal = cx - Math.sqrt((R + gap + 4) ** 2 - (y - cy) ** 2) - (margin + 4);
      assert.ok(column + 2 <= crystal, `the column (${column}) stands inside the crystal (${crystal.toFixed(1)} wide) at y ${y}`);
    }
  }
  // a segment drawing is n cells of twelve units and one more, in nineteen: "+12" (three) and a roll's "CRIT+" (five,
  // in the DC's place) end on the column clear of the widest name ("FORT", four) on the line they share
  const cells = (n, h) => (h * (12 * n + 1)) / 19;
  const nameEnd = px(rule(".bi-deck-flank--left .bi-deck-save__name"), "left") + cells(4, name);
  assert.ok(column - cells(5, dc) - nameEnd >= 6, `"CRIT+" starts ${(column - cells(5, dc) - nameEnd).toFixed(1)}px after the name`);
  assert.ok(column - cells(3, big) >= 3, `"+12" fits left of the column`);
  // the lines stand one under another: the name and the DC above the modifier, the modifier inside the crystal
  const crystalHeight = rows[0][1] - rows[0][0] - 8;
  const bigTop = px(rule(".bi-deck-save__big"), "top");
  assert.ok(px(rule(".bi-deck-save__name"), "top") + name < bigTop && px(rule(".bi-deck-save__dc"), "top") + dc < bigTop, "the first line stands above the modifier");
  assert.ok(bigTop + big <= crystalHeight - 2, `the modifier ends at ${bigTop + big}, inside the ${crystalHeight}px crystal`);
});

// Round three (Ingram, 2026-11-30, F1 and her sketch): "the LCD displays have no space around them to breath and they
// don't really conform to the rest of the physical object and they overlap screws." Found live the same day: the windows'
// square corners covered the top screws.
test("the windows clear the plate's edges, its corner screws and the collar, their inner edge on the orb's curve as she drew it", async () => {
  const { saveWindowShapes, SAVE_WINDOW_LAYOUT } = await import("../module/blank-inheritance/scripts/core/save-windows.mjs");
  const { spine: W, collar, crown, gap, rows } = SAVE_WINDOW_LAYOUT;
  const R = collar / 2, cx = W / 2, cy = R - crown;
  assert.equal(W, 510, "the spine she chose: B, 72px wider");
  assert.ok(rows[1][0] - rows[0][1] >= 7, "the two rows apart");
  const shapes = saveWindowShapes();
  const screws = [[6, 9], [W - 18, 9], [6, 179], [W - 18, 179]].map(([x, y]) => [x, y, x + 12, y + 12]);
  for (const side of ["left", "right"]) {
    shapes[side].forEach((s, i) => {
      const box = [s.left, s.top, s.left + s.width, s.top + s.height];
      const what = `${side} ${i ? "lower" : "upper"}`;
      assert.ok(Math.min(box[0], W - box[2]) >= 9, `${what}: 9 or more from the plate's edges`);
      for (const sc of screws) {
        const apart = Math.max(sc[0] - box[2], box[0] - sc[2], sc[1] - box[3], box[1] - sc[3]);
        assert.ok(apart >= 6, `${what}: ${apart}px from a screw`);
      }
      // the outline, back in the plate's pixels: never nearer the collar than the gap, and along it, not merely clear
      const points = [...s.clip.s0.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => [s.left + Number(m[1]), s.top + Number(m[2])]);
      const fromCollar = points.map(([x, y]) => Math.hypot(x - cx, y - cy) - R);
      assert.ok(Math.min(...fromCollar) >= gap - 0.05, `${what}: ${Math.min(...fromCollar).toFixed(2)}px from the collar`);
      assert.ok(fromCollar.filter((d) => d < gap + 0.5).length >= 8, `${what}: its inner edge runs along the curve`);
    });
    assert.ok(shapes[side][1].width > shapes[side][0].width + 15, `${side}: the lower window reaches in under the curve`);
  }
});

// Ingram, 2026-11-30, watching a critical's marching line drawn round the outside of a window: "Keep any crit effects
// 'INSIDE' of the LCD display for it to look good please. You could have it flash green like this." (a G-Shock lit by its
// Illuminator); "Crit fail could be LCD segments flickering and failing."
test("the liquid crystal and the glass are tokens; a critical lights the crystal, a fumble fails its segments, all inside it", () => {
  for (const token of ["--bi-lcd-hi", "--bi-lcd", "--bi-lcd-lo", "--bi-lcd-ink", "--bi-lcd-ghost", "--bi-glass-hi", "--bi-glass", "--bi-glass-lo"]) {
    assert.match(tokens, new RegExp(`${token}:\\s*[^;]+;`), `${token} is set`);
  }
  assert.match(rule(".bi-seg__s"), /fill:\s*var\(--bi-lcd-ghost\)/);
  assert.match(css, /\.bi-seg__s\.is-on \{ fill: var\(--bi-lcd-ink\);/);
  // nothing outside the window: no marching line round it, no glow off it while a roll shows
  assert.doesNotMatch(plainCss, /\.bi-deck-defence:has\(> \.bi-deck-save\[data-roll[^)]*\]\)(::after)?\s*\{/, "no effect is hung on the window's cell, outside its glass");
  assert.doesNotMatch(css, /bi-save-march|var\(--sr\)/, "the marching line is gone");
  assert.doesNotMatch(orb, /clip\.ring/);
  // the critical: the crystal's own light, flashing then lit, the segments dark on it
  assert.match(rule('.bi-deck-save[data-roll="crit"] .bi-deck-save__lcd'), /animation: bi-save-illuminate 8s linear 1 forwards;/);
  assert.match(css, /@keyframes bi-save-illuminate \{\n\s*0%, 3\.9%, 8%, 11\.9%, 16%, 100% \{/, "three flashes, then lit to the end of the hold");
  // the fumble: the lit segments stutter, every third in a cell fails, a dark bleed spreads inside the crystal
  assert.match(rule('.bi-deck-save[data-roll="fumble"] .bi-seg__s.is-on'), /animation: bi-save-flicker 8s linear 1 forwards;/);
  assert.match(rule('.bi-deck-save[data-roll="fumble"] .bi-seg__s:nth-child(3n + 2 of .is-on)'), /animation-name: bi-save-fail;/);
  assert.match(rule('.bi-deck-save[data-roll="fumble"] .bi-deck-save__lcd::before'), /inset: 0;/, "the bleed fills the crystal, and the crystal's outline clips it");
  // the hold the animations last is the hold the window keeps the roll
  assert.match(read("scripts", "core", "save-windows.mjs"), /export const SAVE_ROLL_HOLD_MS = 8000;/);
  // without motion each lands at once on how it ends
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s*\.bi-deck-save\[data-roll\] \.bi-deck-save__lcd,\n\s*\.bi-deck-save\[data-roll\] \.bi-deck-save__lcd::before,\n\s*\.bi-deck-save\[data-roll\] \.bi-seg__s \{ animation-duration: 0\.01s; animation-delay: 0s; \}/);
});
