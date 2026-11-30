// The player's deck (Ingram, 2026-11-30: "the player version is actually very badly messed up"). Shot at her window
// and measured in authored px (a plate is 285 by 196; its bottom screws are 12px, 6px in from each corner, at y 179-191):
// the shoulder's door labels and the flank keys' names sat on those screws, DOWNTIME was cut off in its 81px cell, the
// selector cells ended in 38px of dead black, and a player with no character saw nine blank keys in each bank. Each fault
// is held here by its arithmetic.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance");
const css = readFileSync(path.join(root, "styles", "bi-components.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (selector) => {
  const m = css.match(new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule for ${selector}`);
  return m[1];
};
const px = (body, prop) => Number(body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)px`))?.[1]);
const PLATE = 196;
const SCREW_TOP = PLATE - 5 - 12; // the bottom screws' top edge: y 179

// Round three (Ingram, 2026-11-30): the old keys were "the ugliest and least 'integrated' and least 'object' looking
// buttons"; of ten designs she chose "membrane keypad".
test("the spine's keys are the membrane keypad: one strip a side under the windows, clear of the edges, the screws and the collar", () => {
  assert.match(rule(".bi-deck-flank"), /inset:\s*0;[\s\S]*pointer-events:\s*none;/, "the flank spans the plate and takes no hand itself");
  const strip = rule(".bi-membrane");
  const top = px(strip, "top"), height = px(strip, "height"), pad = px(strip, "padding"), gap = px(strip, "gap");
  assert.ok(SCREW_TOP - (top + height) >= 7, `the strip ends at ${top + height}, ${SCREW_TOP - (top + height)}px above the screws at ${SCREW_TOP}`);
  assert.equal(px(rule(".bi-deck-flank--left .bi-membrane"), "left"), 9, "9 in from the plate's left edge");
  assert.equal(px(rule(".bi-deck-flank--right .bi-membrane"), "right"), 9, "and 9 in from its right");
  // a player's strip holds two keys; its top corner nearest the collar (310 across, centred at x 255, y 35) 7 or more from it
  const key = rule(".bi-membrane__key");
  const right = 9 + pad + 2 * px(key, "width") + gap + pad;
  const fromCollar = Math.hypot(255 - right, 35 - top) - 155;
  assert.ok(fromCollar >= 7, `the strip's top corner stands ${fromCollar.toFixed(1)}px from the collar`);
  assert.ok(px(key, "height") + 2 * pad <= height, "the keys sit inside their strip");
  // the names are printed, so fixed: INIT's short name, the turn key the seat's own; what either would do now, and Init's
  // modifier, are for the orb's window under a hand
  const orb = readFileSync(path.join(root, "templates", "console", "deck", "deck-orb.hbs"), "utf8");
  const deckCode = readFileSync(path.join(root, "scripts", "foundry", "deck.mjs"), "utf8");
  assert.match(orb, /data-preview-sub="\{\{orb\.keys\.initiative\.previewSub\}\}">\{\{orb\.keys\.initiative\.label\}\}<\/button>/);
  assert.match(orb, /data-preview-sub="\{\{orb\.keys\.turn\.previewSub\}\}">\{\{orb\.keys\.turn\.name\}\}<\/button>/);
  assert.doesNotMatch(orb, /<b>\{\{orb\.keys\.initiative\.modLabel\}\}<\/b>/, "no modifier printed on the key");
  assert.match(deckCode, /name: game\.i18n\.localize\(seat === "director" \? "BLANKINHERITANCE\.Deck\.Turn\.Fight" : "BLANKINHERITANCE\.Deck\.Turn\.End"\),/);
  assert.match(deckCode, /const PRESSABLE = "[^"]*\.bi-membrane__key[^"]*";/, "a key dimples when pressed");
});

test("a shoulder's row of doors ends above the plate's bottom screws, spaced evenly", () => {
  // `padding: 0 14px 7px`: the third value is the bottom.
  const shoulderBottom = Number.parseFloat(rule(".bi-deck-shoulder").match(/padding:\s*\S+\s+\S+\s+([\d.]+)px/)?.[1]);
  const lift = px(css.match(/\.bi-deck-shoulder > \.bi-deck__pills \{\s*margin-bottom:\s*(\d+)px;\s*\}/)?.[0] ?? "", "margin-bottom");
  assert.ok(PLATE - (shoulderBottom + lift) < SCREW_TOP, `the labels end at ${PLATE - (shoulderBottom + lift)}, above ${SCREW_TOP}`);
  assert.match(rule(".bi-deck__pills--tight"), /justify-content:\s*space-evenly/);
});

test("the selector cells fill their 159px height, with names, screens and keys readable", () => {
  const sel = rule(".bi-deck-selector");
  const rows = sel.match(/grid-template-rows:\s*([^;]+);/)[1].split(/\s+/).map((r) => Number.parseFloat(r));
  const used = rows.reduce((s, r) => s + r, 0) + (rows.length - 1) * px(sel, "gap");
  assert.ok(used <= 159 && used >= 150, `rows use ${used} of the cell's 159px`);
  assert.ok(px(rule(".bi-deck-selector__name"), "font-size") >= 12, "the selector names are readable");
  assert.ok(px(rule(".bi-deck-map"), "font-size") >= 12, "the selector keys' numbers are readable");
  // The deck's one type (Ingram, 2026-11-30, "more consistency to font choice / size"): the legends are 14px, and a
  // selector's keeps a tighter letter-spacing to fit. Measured live that day: DOWNTIME is 68.5px of the cell's 71.
  const legend = rule(".bi-deck-selector > .bi-deck__legend");
  assert.ok(px(legend, "font-size") <= 14, "LORE, ACTION and DOWNTIME fit an 81px cell");
  assert.ok(Number(legend.match(/letter-spacing:\s*([\d.]+)em/)?.[1]) <= 0.06, "at no more than the spacing measured");
});

test("a player with no character sees what will be there, not nine blank keys, and an orb line that fits", () => {
  const bank = readFileSync(path.join(root, "templates", "console", "deck", "deck-checks.hbs"), "utf8");
  assert.match(bank, /\{\{#if bank\.empty\}\}[\s\S]*BLANKINHERITANCE\.Deck\.BankEmptyTitle[\s\S]*\{\{else\}\}/);
  const lang = JSON.parse(readFileSync(path.join(root, "lang", "en.json"), "utf8")).BLANKINHERITANCE.Deck;
  for (const key of ["BankEmptyTitle", "BankEmptyLeft", "BankEmptyRight", "NoCharacterShort", "NoCharacterSub"]) assert.ok(lang[key], key);
  assert.ok(lang.NoCharacterShort.length <= 18, "the orb's first line fits its window");
  const deck = readFileSync(path.join(root, "scripts", "foundry", "deck.mjs"), "utf8");
  assert.match(deck, /"BLANKINHERITANCE\.Deck\.NoCharacterShort"/);
});

// Ingram, 2026-11-30, after the fixes went live: "under the roll, use +0 and Take buttons you can include a downwards
// pointing arrow that opens a dropdown list with the options on it", and "a differently coloured and obvious button for
// players to open their character sheet or party sheet".
const { selectorOptions } = await import("../module/blank-inheritance/scripts/core/deck-layout.mjs");
const read = (rel) => readFileSync(path.join(root, rel), "utf8");

test("a selector's dropdown lists every option by name, the knob's own marked", () => {
  const options = selectorOptions([{ label: "Warfare Lore" }, { label: "Kurose Lore" }], 1);
  assert.deepEqual(options, [{ index: 0, label: "Warfare Lore", active: false }, { index: 1, label: "Kurose Lore", active: true }]);
  assert.deepEqual(selectorOptions([{ name: "Frame Modification" }], 0, (o) => o.name), [{ index: 0, label: "Frame Modification", active: true }]);
  assert.deepEqual(selectorOptions([], 0), []);
});

test("every selector has its dropdown under its keys, and choosing turns the knob", () => {
  const tpl = read("templates/console/deck/deck-selectors.hbs");
  const picks = [...tpl.matchAll(/data-bi-pick="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(picks, ["lore", "{{selectors.action.selector}}", "strike", "downtime"]);
  assert.match(tpl, /BLANKINHERITANCE\.Deck\.Crit"\}\}<\/span>\s*<\/button>\s*<span class="bi-deck-selector__pick">/, "in a fight the ▼ joins Damage and Critical");
  assert.match(read("scripts/foundry/deck.mjs"), /root\.addEventListener\("change", \(event\) => \{\s*const list = event\.target\?\.closest\?\.\("\[data-bi-pick\]"\);/);
  assert.match(read("scripts/foundry/command-bar.mjs"), /onPick: \(selector, index\) => this\._pickSelector\(selector, index\)/);
  assert.match(read("scripts/foundry/player-bar.mjs"), /_pickSelector\(selector, index\) \{[\s\S]*?this\.#selectorIndices\[selector\] = index;/);
  const carried = read("scripts/foundry/deck.mjs").split("options: selectorOptions(").length - 1;
  assert.equal(carried, 4, "lore, action, strike and downtime each carry their options");
});

test("SHEET and PARTY: orange keys in the keypad beside the instrument, on a player's deck only, never dead", () => {
  const orb = read("templates/console/deck/deck-orb.hbs");
  // SHEET in the left strip beside INIT, PARTY in the right beside the turn key, each a player's only
  assert.match(orb, /\{\{#if sheetKeys\}\}\s*<button type="button" class="bi-membrane__key bi-membrane__key--nav\{\{#unless sheetKeys\.sheet\}\} is-unavailable\{\{\/unless\}\}" data-action="openCharacterSheet"/);
  assert.match(orb, /\{\{#if sheetKeys\}\}\s*<button type="button" class="bi-membrane__key bi-membrane__key--nav\{\{#unless sheetKeys\.party\}\} is-unavailable\{\{\/unless\}\}" data-action="openPartySheet"/);
  assert.ok(orb.indexOf('data-action="openCharacterSheet"') < orb.indexOf("bi-orb__glass"), "SHEET is in the left strip");
  assert.ok(orb.indexOf('data-action="openPartySheet"') > orb.indexOf("bi-deck-flank--right"), "PARTY is in the right strip");
  assert.match(read("scripts/foundry/player-bar.mjs"), /zone\.sheetKeys = \{/);
  assert.doesNotMatch(read("scripts/foundry/director-bar.mjs"), /sheetKeys/, "the GM's strips hold one key each");
  assert.match(rule(".bi-membrane__key--nav"), /background:[^;]*--bi-vu-orange/, "the signal orange: no other key on the deck wears it");
  assert.match(css, /\.bi-deck--player \.bi-orb-deck::before \{ content: none; \}/, "the maker's stamp gives the player's corner up");
  // Never a dead key (the Boss, 2026-11-30: "make it say so rather than do nothing"): no disabled attribute; a key that
  // cannot open its sheet looks unavailable and says why when pressed.
  for (const action of ["openCharacterSheet", "openPartySheet"]) {
    const at = orb.indexOf(`data-action="${action}"`);
    const tag = orb.slice(orb.lastIndexOf("<button", at), orb.indexOf(">", orb.indexOf("title=", at)) + 1);
    assert.doesNotMatch(tag, /disabled/, `${action} is never disabled`);
  }
  assert.match(rule(".bi-membrane__key.is-unavailable"), /filter: grayscale\(1\); opacity: 0\.55;/);
  const bar = read("scripts/foundry/player-bar.mjs");
  for (const say of ["NoCharacterSheet", "NoPartySheet", "PartyHidden"]) assert.match(bar, new RegExp(`ui\\.notifications\\?\\.info\\(game\\.i18n\\.localize\\("BLANKINHERITANCE\\.Deck\\.${say}"\\)\\)`));
});

test("the ▼ list keeps the keyboard: after a choice re-renders the deck, the focus goes back to the same list", () => {
  const deck = read("scripts/foundry/deck.mjs");
  assert.match(deck, /if \(document\.activeElement === list\) refocusPick = list\.dataset\.biPick;/);
  assert.match(deck, /if \(refocusPick\) \{[\s\S]*?list\.focus\(\{ preventScroll: true \}\);/);
  assert.match(css, /\.bi-deck-selector__pick select:focus-visible \{ outline: 2px solid var\(--bi-vu-orange\);/, "it shows where the focus is");
});
