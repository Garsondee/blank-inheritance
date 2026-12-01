// Tier 3 — the deck's display, wired (Ingram, 2026-11-30, round two of the LCD design; phase 2a of the build): a glass
// panel over the left of the deck in the hotbar's place, CHAR showing the conditions as lamps and three gauges, MODE
// turning the glass to Foundry's own hotbar, keys opening sf2e's sheet at a tab; the dossier's Spells and Gear pills
// gone to those keys.
//
// What this holds: the deck renders the display as a constant part and fills it from the same subject as the banks; the
// template's MODE pusher, lamps, gauges and sheet keys, and no PHOSPHOR or SET until their phases (no button that does
// nothing); the per-person mode is a client setting; the sheet keys use sf2e's own openTab, the unlit lamps sf2e's own
// ConditionManager through rolls.mjs; Foundry's #hotbar is laid into the glass from the display's measures, put away
// whole outside MACRO (letting a hand through to the lamps) and, in MACRO since round three, ten square keys in one row
// numbered in segments under them, with the hotbar's own keys inside the glass; the display stands no higher than the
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

test("the template: MODE on the case's right side, the lamps with sf2e's name and rule on hover, the gauges, the sheet keys; no inert button", () => {
  assert.match(hbs, /<div class="bi-display" data-mode="\{\{display\.mode\}\}"/);
  assert.match(hbs, /<button type="button" class="bi-display__pusher bi-display__pusher--mode" data-action="displayMode"/);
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

test("Foundry's hotbar is laid into the glass from the display's measures, and put away whole outside MACRO", () => {
  assert.match(deck, /placeDisplayHotbar\(\);\n\s*\/\/ The admin key stands at the right-hand end/, "measured at the end of every fit");
  for (const v of ["--bi-display-x", "--bi-display-y", "--bi-display-w", "--bi-display-h"]) assert.ok(display.includes(`style.setProperty("${v}"`), `${v} is measured`);
  // the deck's scale on screen, for the hotbar (outside the deck's transform) to size its keys in the glass's own pixels
  assert.match(display, /style\.setProperty\("--bi-display-scale", String\(win\.offsetWidth \? r\.width \/ win\.offsetWidth : 1\)\);/);
  assert.match(read("styles", "bi-tokens.css"), /\n  --bi-display-scale: 1;\n/);
  const placed = rule(bridge, "body.bi-theme:has(#bi-command-bar .bi-display) #interface > #hotbar");
  assert.match(placed, /left: var\(--bi-display-x\);/);
  assert.match(placed, /top: var\(--bi-display-y\);/);
  assert.match(placed, /transform: none;/);
  // Foundry fades its hotbar to 40% while no hand is on it (faded-ui): in the glass that was dimmed ink (round three)
  assert.match(placed, /opacity: 1;/);
  // the hotbar shows in MACRO only, its own keys with it (regression, 2026-11-30: keyed on CHAR alone, SET's choices lay
  // under the hotbar's slots; round three: the sound and menu keys went inside the glass, so they are put away too)
  assert.match(bridge, /\.bi-display:not\(\[data-mode="macro"\]\)\) #hotbar #hotbar-controls-left,\nbody\.bi-theme:has\(#bi-command-bar \.bi-display:not\(\[data-mode="macro"\]\)\) #hotbar #action-bar,\nbody\.bi-theme:has\(#bi-command-bar \.bi-display:not\(\[data-mode="macro"\]\)\) #hotbar #hotbar-controls-right \{\n  display: none;/);
  assert.match(bridge, /\.bi-display:not\(\[data-mode="macro"\]\)\) #interface > #hotbar \{ pointer-events: none; \}/, "a hand reaches the lamps and SET's choices through the empty bar");
  assert.doesNotMatch(bridge, /data-mode="char"\]\) #hotbar/, "no rule for CHAR alone");
});

// Round three, her notes of 30 Nov: "We have two elements outside the display which should be inside"; "You could use
// square buttons, ten across in a row with the numbers either above or below. Ideally restyle them from Foundry default
// to something suitable."
test("MACRO: ten square keys in one row, numbered under them in segments, and every key of the hotbar inside the glass", () => {
  const M = 'body.bi-theme:has(#bi-command-bar .bi-display[data-mode="macro"]) #hotbar';
  const u = (block, prop) => Number(block.match(new RegExp(`[\\s;{]${prop}: calc\\((-?[\\d.]+)px \\* var\\(--bi-display-scale\\)\\);`))?.[1]);
  // nothing of the hotbar stands outside the display any more: no case measures, nothing fixed beside it
  const own = bridge.slice(bridge.indexOf("/* The display (Ingram, 2026-11-30;"));
  assert.ok(own.length > 1000, "the display's hotbar block is found");
  assert.doesNotMatch(own, /position: fixed;/, "no part of the hotbar is set beside the display");
  for (const [name, text] of [["display.mjs", display], ["the bridge", bridge], ["the tokens", read("styles", "bi-tokens.css")]]) {
    assert.doesNotMatch(text, /--bi-display-case|--bi-display-slot/, `${name} still speaks of the case's measures or the old half-size slot`);
  }
  // the ten keys: one row, square, a cell of the glass built as CHAR's lamps are
  const bar = rule(bridge, `${M} #action-bar`);
  assert.match(bar, /display: flex;/);
  assert.match(bar, /flex-wrap: nowrap;/);
  const slot = rule(bridge, `${M} #action-bar .slot`);
  const key = u(slot, "width");
  assert.equal(key, u(slot, "height"), "square");
  assert.match(slot, /margin: 0;/, "the rampart's orb-wide gap after the fifth slot is never kept in the glass");
  assert.match(rule(bridge, `${M} #action-bar .slot::before`), /clip-path: polygon\(4px 0,/, "its edge whole round its cut corners");
  assert.match(rule(bridge, `${M} #action-bar .slot.full::before`), /background: rgb\(255 138 31 \/ 62%\);/, "lit while a macro is on it");
  // its number under it, centred, in segments drawn into every render of the bar
  const num = rule(bridge, `${M} #action-bar .slot .key`);
  assert.match(num, /top: calc\(100% \+ 3px \* var\(--bi-display-scale\)\);/);
  assert.match(num, /justify-content: center;/);
  assert.match(num, /font-size: 0;/, "Foundry's text gives way to the segments");
  assert.match(display, /import \{ segmentSvg \} from "\.\.\/core\/segments\.mjs";/);
  assert.match(display, /export function dressHotbar\(element\) \{[\s\S]*?querySelectorAll\("#action-bar \.slot \.key, \.hotbar-page-number"\)[\s\S]*?insertAdjacentHTML\("beforeend", `<span class="bi-hotkey" aria-hidden="true">\$\{segmentSvg\(text\)\}<\/span>`\)/);
  assert.match(display, /Hooks\.on\("renderHotbar", \(app, element\) => \{\n\s*dressHotbar\(element \?\? app\?\.element\);/, "after every render of the bar");
  assert.match(display, /Hooks\.once\("ready", \(\) => \{\n\s*dressHotbar\(ui\.hotbar\?\.element\);/, "and the bar already drawn");
  // anywhere else, Foundry's own numbers: hidden by the components (whatever the theme), shown by the gated bridge
  assert.match(css, /\n\.bi-hotkey \{ display: none; \}/);
  assert.match(bridge, /\nbody\.bi-theme:has\(#bi-command-bar \.bi-display\) #hotbar \.bi-hotkey \{ display: block; height: 100%; \}/);
  // the hotbar's own keys inside the glass, their tooltips rising as the keys' do, a hand inverting them as on SET's choices
  const left = rule(bridge, `${M} #hotbar-controls-left`);
  assert.match(left, /flex-direction: column;/);
  assert.match(rule(bridge, `${M} #hotbar-controls-left,\n${M} #hotbar-controls-right`), /position: absolute;/);
  assert.match(display, /for \(const side of element\.querySelectorAll\("\.hotbar-controls"\)\) side\.dataset\.tooltipDirection = "UP";/);
  const hand = rule(bridge, `${M} .hotbar-controls button.ui-control:hover,\n${M} .hotbar-controls button.ui-control:focus-visible`);
  assert.match(hand, /color: #160b02;/);
  assert.match(hand, /background: #ffcf8a;/);
  assert.match(rule(css, ".bi-display__choice:hover,\n.bi-display__choice:focus-visible"), /color: #160b02; background: #ffcf8a;/, "as SET's choices invert");
  // they all fit across the glass with room for a rule either side of the keys: 9 | 20 | rule | ten keys | rule | page | lock
  const glass = px(rule(css, ".bi-display__window"), "width");
  const keysLeft = u(bar, "left"), gap = u(bar, "gap");
  const keysRight = keysLeft + 10 * key + 9 * gap;
  const ctl = u(rule(bridge, `${M} .hotbar-controls button.ui-control`), "width");
  const pageW = u(rule(bridge, `${M} #hotbar-page-controls`), "width");
  const inner = u(rule(bridge, `${M} #hotbar-controls-left,\n${M} #hotbar-controls-right`), "gap");
  // the right-hand keys' own rule (the shared rule's second line names them too, so the last one of that name)
  const rightRule = bridge.slice(bridge.lastIndexOf(`\n${M} #hotbar-controls-right {`), bridge.indexOf("}", bridge.lastIndexOf(`\n${M} #hotbar-controls-right {`)) + 1);
  const rightStart = glass - u(rightRule, "right") - ctl - inner - pageW;
  const leftEnd = u(left, "left") + ctl;
  assert.ok(keysLeft - leftEnd >= 10, `the sound and menu keys end at ${leftEnd}, the keys start at ${keysLeft}: room for the rule`);
  assert.ok(rightStart - keysRight >= 10, `the keys end at ${keysRight}, the page control starts at ${rightStart}: room for the rule`);
  assert.ok(key >= 30, `keys of ${key}px, never smaller than the half-size slots they replace`);
  // the glass's one glare lies over the keys too
  assert.match(bridge, /\.bi-display\[data-mode="macro"\] \.bi-display__window::after \{ display: none; \}/);
  assert.match(rule(bridge, 'body.bi-theme:has(#bi-command-bar .bi-display[data-mode="macro"]) #interface > #hotbar::after'), /pointer-events: none;/);
});

test("the display stands over the key bank (round four: the orb went left), no higher than the orb's crown, its text at 14px or more", () => {
  const box = rule(css, ".bi-display");
  // the bank spans cheek 24 + two outers 570 + spine 510 = 1104 to 1104 + 2 x 304 (the LOG went left); the display is
  // centred on it
  assert.equal(px(box, "left"), 1121);
  assert.ok(px(box, "left") >= 1104 && px(box, "left") + px(box, "width") <= 1104 + 608, "over the bank, not the orb's crown");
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

test("PHOSPHOR (round four): the silver pusher at the top of the case's left side, a bulb and no word, each person's own, lighting the liquid crystal; MODE beside its modes", () => {
  assert.match(hbs, /<button type="button" class="bi-display__pusher bi-display__pusher--phos\{\{#if display\.phosphor\}\} is-on\{\{\/if\}\}" data-action="displayPhosphor"/);
  assert.doesNotMatch(hbs, /bi-display__legend--phos|<span[^>]*>\{\{localize "BLANKINHERITANCE\.Display\.Phosphor/, "Phosphor doesn't need a label (Ingram, 2026-11-30)");
  assert.match(bar, /displayPhosphor: CommandBar\.#onDisplayPhosphor/);
  assert.match(display, /register\(MODULE_ID, PHOSPHOR_SETTING, \{\n\s*scope: "client",\n\s*config: false,\n\s*type: Boolean,\n\s*default: false,/, "each person's own, on their own screen, off until pressed");
  assert.match(display, /document\.body\?\.classList\.toggle\("bi-phosphor", Boolean\(on\)\)/);
  const tokens = read("styles", "bi-tokens.css");
  assert.match(tokens, /body\.bi-phosphor,\nbody\.bi-phosphor \.bi-scope \{[^}]*--bi-lcd-hi: #c8fff2;[^}]*--bi-lcd-ink: #06241e;/, "the switch re-points the crystal's tokens to the critical's lit green, dark segments on it, so whatever is drawn in them follows");
  assert.match(tokens, /--bi-lcd-glow: drop-shadow\(0\.45px 0\.6px 0 rgb\(0 0 0 \/ 16%\)\);/, "off, a lit segment keeps the crystal's faint shadow");
  assert.match(css, /\.bi-seg__s\.is-on \{ fill: var\(--bi-lcd-ink\); filter: var\(--bi-lcd-glow\); \}/);
  // the orange glass keeps its own colours
  assert.match(css, /\.bi-display \.bi-seg__s\.is-on \{ fill: #ffcf8a;/);
  assert.match(css, /\.bi-deck-key__mod \.bi-seg__s\.is-on \{ fill: #ffcf8a;/);
  // silver like the others (no colour of its own), on the left at MODE's old height, with the bulb in line with it
  assert.doesNotMatch(rule(css, ".bi-display__pusher--phos"), /background|right:/, "PHOSPHOR is the same silver as the other pushers");
  assert.match(rule(css, ".bi-display__pusher--phos"), /top: 25px;/);
  assert.match(hbs, /<svg class="bi-display__bulb"/);
  assert.match(rule(css, ".bi-display__bulb"), /left: 6px;\n  top: 19\.5px;/, "the face sits 6.5px inside the case: centred on the pusher at 25px");
  // MODE on the right, level with the modes it turns, with its legend beside them
  assert.match(hbs, /class="bi-display__pusher bi-display__pusher--mode" data-action="displayMode"/);
  assert.match(rule(css, ".bi-display__pusher--mode"), /right: -8px;/);
  assert.match(hbs, /class="bi-display__legend bi-display__legend--mode"/);
  assert.match(rule(css, ".bi-display__legend--mode"), /right: 7px;/);
});

test("round four: Bulk compact, its room given to the lamps, long, each its icon at the left (Ingram, 1 Dec 2026)", () => {
  // "If we make the bulk area a lot smaller (it doesn't need to be this big after all) then we could give the space
  // left to the buttons, make them long, put the icon at the left side of them"
  const css = read("styles", "bi-components.css");
  assert.match(css, /\n\.bi-display__lamps \{ flex: 1 1 auto; width: auto; min-width: 0; grid-template-columns: repeat\(7, minmax\(0, 1fr\)\); container-type: inline-size; \}/);
  assert.match(css, /\n\.bi-display__gauges \{ flex: none; \}/, "the gauges take only their own width");
  assert.match(css, /\n\.bi-display__lamps > \.bi-cond \{ flex-direction: row; justify-content: flex-start; align-items: center;/, "icon at the left, the name beside it");
  assert.match(css, /@container \(max-width: 330px\) \{\n  \.bi-display__lamps > \.bi-cond \{ flex-direction: column;/, "narrow (Focus and Shield beside Bulk), they stack as before");
  assert.match(css, /\n\.bi-gauge--bulk \.bi-gauge__row \{ flex-direction: column;/, "Bulk's wedge over its count");
  assert.match(css, /\n\.bi-gauge--bulk \.bi-wedge \{ width: 40px; height: 26px; \}/, "a lot smaller than the 56 x 36 wedge, in its own proportion");
});
