// Tier 3 — the deck's display, wired (Ingram, 2026-11-30, round two of the LCD design; phase 2a of the build): a glass
// panel over the left of the deck in the hotbar's place, CHAR showing the conditions as lamps and three gauges, MODE
// turning the glass to Foundry's own hotbar, keys opening sf2e's sheet at a tab; the dossier's Spells and Gear pills
// gone to those keys.
//
// What this holds: the deck renders the display as a constant part and fills it from the same subject as the banks; the
// template's MODE pusher, lamps, gauges and sheet keys, and no PHOSPHOR or SET until their phases (no button that does
// nothing); the per-person mode is a client setting; the sheet keys use sf2e's own openTab, the unlit lamps sf2e's own
// ConditionManager through rolls.mjs; Foundry's #hotbar is laid into the glass from the display's measures, put away in
// CHAR (letting a hand through to the lamps) and set two rows of five in MACRO; the display stands no higher than the
// orb's crown; and, from the local sf2e tree, the facts it relies on (skipping loudly when that tree is absent).

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const moduleRoot = path.join(root, "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const hbs = read("templates", "console", "deck", "deck-display.hbs");
const ident = read("templates", "console", "deck", "deck-ident.hbs");
const bar = read("scripts", "foundry", "command-bar.mjs");
const display = read("scripts", "foundry", "display.mjs");
const deck = read("scripts", "foundry", "deck.mjs");
const rolls = read("scripts", "foundry", "rolls.mjs");
const main = read("scripts", "blank-inheritance.mjs");
const css = read("styles", "bi-components.css");
const bridge = read("styles", "bi-foundry-bridge.css");
const sf2eDir = path.join(root, "gamesystems", "sf2e");

const rule = (sheet, selector) => {
  const at = sheet.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `no "${selector}" rule`);
  return sheet.slice(at, sheet.indexOf("}", sheet.indexOf("{", at)) + 1);
};
const px = (block, prop) => Number(block.match(new RegExp(`[\\s;{]${prop}: (-?[\\d.]+)px;`))?.[1]);

test("the deck renders the display as a constant part, filled from the banks' own subject, with its two actions", () => {
  assert.match(bar, /display: \{ template: `\$\{TEMPLATE_ROOT\}\/deck\/deck-display\.hbs`, templates: PARTIAL_PATHS \}/);
  assert.match(bar, /layout\.display = deckDisplayFor\(actor, \{ seat, deckMode: mode \}\);/);
  assert.match(bar, /displayMode: CommandBar\.#onDisplayMode,\n\s*openSheetTab: CommandBar\.#onOpenSheetTab/);
  assert.match(bar, /openSheetAt\(actorForSeat\(this\.constructor\.SEAT\), target\.dataset\.tab\);/);
  assert.match(main, /registerDisplay\(\);/, "its setting and its lamps' helper are registered at init");
});

test("the template: MODE on the case's side, the lamps with sf2e's name and rule on hover, the gauges, the sheet keys; no inert button", () => {
  assert.match(hbs, /<div class="bi-display" data-mode="\{\{display\.mode\}\}"/);
  assert.match(hbs, /<button type="button" class="bi-display__pusher" data-action="displayMode"/);
  assert.match(hbs, /<span class="bi-cond\{\{#if this\.lit\}\} is-lit\{\{\/if\}\}" data-tone="\{\{this\.tone\}\}" role="listitem"\{\{#if this\.tooltip\}\} data-tooltip="\{\{this\.tooltip\}\}"/);
  assert.match(hbs, /\{\{biLamp this\.icon\}\}/);
  assert.match(hbs, /<span class="bi-cond__name">\{\{biSeg this\.short "fourteen"\}\}<\/span>/);
  for (const gauge of ["display.focus", "display.shield", "display.bulk"]) assert.match(hbs, new RegExp(`\\{\\{#if ${gauge.replace(".", "\\.")}\\}\\}`));
  assert.match(hbs, /data-action="openSheetTab" data-tab="\{\{this\.tab\}\}"/);
  assert.match(hbs, /data-action="displayPhosphor"/, "PHOSPHOR, phase 4 (its own test below)");
  assert.match(display, /scope: "client",/, "each person's own mode, on their own screen");
  assert.match(display, /sheet\.openTab\?\.\(tab\);/, "sf2e's own tab switch");
  assert.match(display, /import \{ actionRegistryFor, sf2eCondition \} from "\.\/rolls\.mjs";/);
  assert.match(rolls, /game\.pf2e\?\.ConditionManager\?\.getCondition\?\.\(slug\)/);
  assert.match(display, /const esc = foundry\.utils\.escapeHTML;/, "the tooltip is shown as HTML, so its text is escaped");
});

test("Foundry's hotbar is laid into the glass from the display's measures: put away in CHAR, two rows of five in MACRO", () => {
  assert.match(deck, /placeDisplayHotbar\(\);\n\s*\/\/ The admin key stands at the right-hand end/, "measured at the end of every fit");
  for (const v of ["--bi-display-x", "--bi-display-y", "--bi-display-w", "--bi-display-h"]) assert.ok(display.includes(`style.setProperty("${v}"`), `${v} is measured`);
  const placed = rule(bridge, "body.bi-theme:has(#bi-command-bar .bi-display) #interface > #hotbar");
  assert.match(placed, /left: var\(--bi-display-x\);/);
  assert.match(placed, /top: var\(--bi-display-y\);/);
  assert.match(placed, /transform: none;/);
  // the bars show in MACRO only (regression, 2026-11-30: keyed on CHAR alone, SET's choices lay under the hotbar's slots)
  assert.match(bridge, /\.bi-display:not\(\[data-mode="macro"\]\)\) #hotbar #action-bar,\nbody\.bi-theme:has\(#bi-command-bar \.bi-display:not\(\[data-mode="macro"\]\)\) #hotbar #hotbar-controls-right \{\n  display: none;/);
  assert.match(bridge, /\.bi-display:not\(\[data-mode="macro"\]\)\) #interface > #hotbar \{ pointer-events: none; \}/, "a hand reaches the lamps and SET's choices through the empty bar");
  assert.doesNotMatch(bridge, /data-mode="char"\]\) #hotbar/, "no rule for CHAR alone");
  assert.match(bridge, /#hotbar #hotbar-controls-left \{ pointer-events: auto; \}/, "the menu and mute keys still take a hand");
  assert.match(rule(bridge, 'body.bi-theme:has(#bi-command-bar .bi-display[data-mode="macro"]) #hotbar #action-bar'), /grid-template-columns: repeat\(5, var\(--bi-display-slot\)\);/);
});

test("the display stands over the left of the deck, no higher than the orb's crown, its text at 14px or more", () => {
  const box = rule(css, ".bi-display");
  assert.equal(px(box, "left"), 30);
  assert.ok(px(box, "top") >= -120, `top ${px(box, "top")}: the orb's crown rises to -120`);
  assert.ok(px(box, "top") + px(box, "height") <= 0, "and it ends above the deck's top edge");
  for (const sel of [".bi-display__legend", ".bi-display__keytext", ".bi-gauge__lbl"]) {
    assert.ok(Number(rule(css, sel).match(/font: \d+ (\d+)px/)?.[1]) >= 14, `${sel} at 14px or more`);
  }
});

test("the dossier's Spells and Gear pills went to the display's keys", () => {
  assert.doesNotMatch(ident, /data-action="openConsoleTab" data-tab="(spells|gear)"/);
  assert.match(ident, /Spells and Gear went to the display's keys/);
});

test("sf2e has what the display relies on: the sheet's openTab and its tabs, Bulk's limits, the ConditionManager", (t) => {
  const bundle = path.join(sf2eDir, "sf2e.mjs");
  if (!existsSync(bundle)) {
    t.skip("gamesystems/sf2e is not present locally (gitignored): skipping loudly rather than failing or silently passing.");
    return;
  }
  const sf2e = readFileSync(bundle, "utf8");
  assert.match(sf2e, /\n\topenTab\(e\) \{\n\t\tthis\._tabs\[0\]\.activate\(e\);/, "the actor sheet's openTab");
  assert.match(sf2e, /get encumberedAfter\(\) \{/);
  assert.match(sf2e, /class InventoryBulk \{[\s\S]{0,2000}get max\(\) \{/);
  assert.match(sf2e, /ConditionManager: /, "game.pf2e.ConditionManager");
  const sheetDir = path.join(sf2eDir, "templates", "actors", "character");
  const sheets = existsSync(sheetDir) ? readFileSync(path.join(sheetDir, "sheet.hbs"), "utf8") : "";
  for (const tab of ["actions", "inventory", "spellcasting", "feats", "effects"]) {
    assert.ok(sheets.includes(`data-tab="${tab}"`), `the character sheet has a "${tab}" tab`);
  }
});

test("the dossier names two conditions and a count, so the count is never wrapped out of its one line (2026-11-30)", () => {
  // Measured live at 14px with six conditions: Frightened 2, Off-Guard and Quickened filled the line (4px to spare),
  // and Clumsy 1 and "+1" wrapped onto a second line the row hides. The lamps above show every condition.
  const css = read("styles", "bi-components.css");
  assert.match(css, /\.bi-deck-ident__conditions \{[^}]*flex-wrap: wrap;[^}]*overflow: hidden;/, "the row is one line that hides what wraps");
  assert.match(read("scripts", "core", "display.mjs"), /export const DOSSIER_TAGS = 2;/);
  const deck = read("scripts", "foundry", "deck.mjs");
  assert.match(deck, /conditions: conditions\.slice\(0, DOSSIER_TAGS\),/);
  assert.match(deck, /moreConditions: Math\.max\(0, conditions\.length - DOSSIER_TAGS\),/);
});

test("the display's lamps have a class of their own, not the Console's jewel lamp (regression, 2026-11-30)", () => {
  // As .bi-lamp they took the jewel's 13px box and flex: none, so every lamp was a 13px tile and its LCD name had no
  // height: the live checks read the names from the DOM and never saw that they were not drawn.
  const hbs = read("templates", "console", "deck", "deck-display.hbs");
  assert.doesNotMatch(hbs, /bi-lamp/);
  const css = read("styles", "bi-components.css");
  const jewel = css.match(/\n\.bi-lamp \{[^}]*\}/)?.[0] ?? "";
  assert.match(jewel, /width: 13px;/, "the jewel is still the 13px lamp");
  const lamp = css.match(/\n\.bi-cond \{[^}]*\}/)?.[0] ?? "";
  assert.ok(lamp && !/width:|height:|flex: none/.test(lamp), "a lamp fills its grid cell");
  assert.match(css, /\.bi-display__lamps \{[^}]*grid-template-columns: repeat\(7, 36px\); grid-auto-rows: 28px;/);
  assert.match(css, /\n\.bi-cond__name \{ display: block; height: 9px;/);
  // a six-letter name in a 36px lamp: (6 x 12 + 1) units at 9/19 a unit is 34.6px, so it is held to 30
  assert.match(css, /\n\.bi-cond__name \.bi-seg \{ max-width: 30px; \}/);
});

test("F1 to F3 and SET (phase 2b): the hotbar's own slots, Foundry's own drop, sf2e's own strike macros, the deck's own actions", () => {
  // the template: SET beside MODE, the F keys after the sheet keys, SET's window with its pages and choices
  assert.match(hbs, /<button type="button" class="bi-display__pusher bi-display__pusher--set\{\{#if display\.isSet\}\} is-on\{\{\/if\}\}" data-action="displaySet"/);
  assert.match(hbs, /class="bi-display__legend bi-display__legend--set"/);
  assert.match(hbs, /\{\{#each display\.fKeys\}\}\s*<button type="button" class="bi-display__key bi-display__fkey[^"]*" data-action="fKey" data-slot="\{\{this\.slot\}\}"/);
  assert.match(hbs, /<span class="bi-display__ftag">\{\{biSeg this\.tag "fourteen"\}\}<\/span>/);
  assert.match(hbs, /data-action="setChoose" data-choice="\{\{this\.key\}\}" data-tooltip="\{\{this\.full\}\}"/);
  assert.match(css, /\n\.bi-display__choice \{\n  appearance: none;\n  display: block;/, "a block, so a long name ends in an ellipsis (Foundry's buttons are centred flex boxes)");
  assert.match(hbs, /data-action="setPage" data-dir="-1"[^>]*\{\{#if display\.set\.first\}\} disabled/);
  assert.match(hbs, /data-action="setPage" data-dir="1"[^>]*\{\{#if display\.set\.last\}\} disabled/);
  // the command bar
  for (const action of ["displaySet", "fKey", "setPage", "setChoose"]) assert.match(bar, new RegExp(`${action}: CommandBar\\.#on`));
  assert.match(bar, /wireFKeyDrops\(this\.element\);/, "each render's new keys take drops");
  // the display's Foundry half: Foundry's and sf2e's own machinery, nothing of ours in between
  assert.match(display, /getHotbarMacros\?\.\(5\)/, "page 5: slots 41 to 50");
  assert.match(display, /if \(Hooks\.call\("hotbarDrop", ui\.hotbar, data, at\) === false\) return;\n\s*if \(ui\.hotbar\?\.locked\) return;/, "a drop: sf2e's hook first, then the lock, as Foundry's hotbar does");
  assert.match(display, /ui\.hotbar\._createDocumentSheetToggle\(doc\)/);
  assert.match(display, /assignHotbarMacro\(macro, at, \{ fromSlot: data\.slot \}\)/, "from a hotbar slot, the two swap");
  assert.match(display, /Hooks\.call\("hotbarDrop", ui\.hotbar, \{ type: "Action", index: choice\.index, actorUUID: actor\.uuid \}, slot\)/, "a strike goes on as if dragged from the sheet");
  assert.match(display, /Hooks\.on\("renderHotbar"/, "assignHotbarMacro updates without hooks; Foundry redraws its hotbar on every change to it");
  assert.match(display, /Hooks\.on\("updateMacro", onMacro\);\n\s*Hooks\.on\("deleteMacro", onMacro\);/);
  assert.match(display, /api\?\.useDeckAction\?\./, "a deck action's macro runs it as the deck's Use key does");
  assert.match(rolls, /export function useDeckAction\(slug, variant = null\) \{\n\s*const seat = game\.user\?\.isGM \? SEATS\.DIRECTOR : SEATS\.PLAYER;/);
  assert.match(rolls, /img: action\.img \?\? null/);
  assert.match(main, /useDeckAction,/);
  // the look: five sheet keys of 55px and three F keys of the rest, under the glass
  assert.match(css, /\n\.bi-display__keys \{ position: absolute;[^}]*grid-template-columns: repeat\(5, 55px\) repeat\(3, minmax\(0, 1fr\)\);/);
  const row = 574 - 2 * 5 - 2 * 1.5 - 22 - 22; // the face, less the row's insets
  const fKey = (row - 5 * 55 - 7 * 4) / 3;
  assert.ok(fKey >= 70, `an F key is ${fKey.toFixed(1)}px: room for its tag and a name`);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n  \.bi-display__fkey\.is-setting \.bi-display__ftag,\n  \.bi-display__sethead \{ animation: none; \}/);
  assert.match(rule(css, ".bi-display__pusher--set"), /top: 67px;/);
  assert.match(rule(css, ".bi-display__choices"), /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/, "two across at 14px, so the names stay whole");
});

test("PHOSPHOR (phase 4): one pusher on the case's right side with no legend, each person's own, re-pointing the liquid crystal's tokens", () => {
  assert.match(hbs, /<button type="button" class="bi-display__pusher bi-display__pusher--phos\{\{#if display\.phosphor\}\} is-on\{\{\/if\}\}" data-action="displayPhosphor"/);
  assert.doesNotMatch(hbs, /bi-display__legend--phos|<span[^>]*>\{\{localize "BLANKINHERITANCE\.Display\.Phosphor/, "Phosphor doesn't need a label (Ingram, 2026-11-30)");
  assert.match(bar, /displayPhosphor: CommandBar\.#onDisplayPhosphor/);
  assert.match(display, /register\(MODULE_ID, PHOSPHOR_SETTING, \{\n\s*scope: "client",\n\s*config: false,\n\s*type: Boolean,\n\s*default: false,/, "each person's own, on their own screen, off until pressed");
  assert.match(display, /document\.body\?\.classList\.toggle\("bi-phosphor", Boolean\(on\)\)/);
  const tokens = read("styles", "bi-tokens.css");
  assert.match(tokens, /body\.bi-phosphor,\nbody\.bi-phosphor \.bi-scope \{[^}]*--bi-lcd-ink: #c8ffd9;[^}]*--bi-lcd-glow: drop-shadow/, "the switch re-points the crystal's tokens, so whatever is drawn in them follows");
  assert.match(tokens, /--bi-lcd-glow: drop-shadow\(0\.45px 0\.6px 0 rgb\(0 0 0 \/ 16%\)\);/, "off, a lit segment keeps the crystal's faint shadow");
  assert.match(css, /\.bi-seg__s\.is-on \{ fill: var\(--bi-lcd-ink\); filter: var\(--bi-lcd-glow\); \}/);
  // the orange glass keeps its own colours
  assert.match(css, /\.bi-display \.bi-seg__s\.is-on \{ fill: #ffcf8a;/);
  assert.match(css, /\.bi-deck-key__mod \.bi-seg__s\.is-on \{ fill: #ffcf8a;/);
  assert.match(rule(css, ".bi-display__pusher--phos"), /right: -8px;/);
});
