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

test("the flank columns end above the spine's bottom screws, and fit their keys with room between", () => {
  const flank = rule(".bi-deck-flank");
  const top = px(flank, "top");
  const bottom = px(flank, "bottom");
  assert.ok(PLATE - bottom < SCREW_TOP, `the column ends at ${PLATE - bottom}, above the screws at ${SCREW_TOP}`);
  const key = px(rule(".bi-deck-round"), "height");
  const gap = px(rule(".bi-deck-defence"), "gap");
  const name = px(rule(".bi-deck-round__label"), "font-size");
  const cap = px(rule(".bi-deck-flank__key .bi-deck-pill__cap"), "height");
  const spare = PLATE - top - bottom - (2 * (key + gap + name) + cap);
  assert.ok(spare >= 12, `at least 12px left to space the column (${spare}px)`);
  assert.match(rule(".bi-deck-flank__key .bi-deck-pill__label"), /position:\s*absolute;\s*inset:\s*0;/, "the key's name is on its cap");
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
  assert.ok(px(rule(".bi-deck-selector > .bi-deck__legend"), "font-size") <= 13, "LORE, ACTION and DOWNTIME fit an 81px cell");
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
