// Tier 3 — the deck's skill keys: grouped by attribute, as Casio watch keys (Ingram, 2026-11-30), keeping her October
// rules for what a bank must never have (D063, 2026-10-05).
//
// Ingram, 2026-10-05: "Skill roll buttons could do with having a wider ratio, a plate to show the text on (lots of text
// is cut off currently) and we should recolour them in a subtle way that indicates which main stat they are effected
// by", then: "No need to physically group them, no need to have a colour legend, avoid gaps or empty spaces since
// that's wasteful ... there is no point physically grouping buttons thus causing some buttons to be blank".
// Ingram, 2026-11-30, with those words in front of her (round two of the LCD design): "Organise by associated attribute
// and make them more like casino buttons", and asked, Casio watch keys. Her newer word groups the keys; the October
// rules it did not change still hold: no blank key, no gap, no colour legend.
//
// What this holds: each bank is its skills grouped by attribute in two columns (Strength and Dexterity, then
// Intelligence; Wisdom, then Charisma), under the one legend "Skills", with no column headings, no blank key, and each
// column's keys spread to fill it; every key carries its attribute, its name, the number in segments and its rank
// marks, and the player's check window uses the same keys; the key is a steel ring round black glass whose hairline is
// the attribute's colour, unclipped so hover can glow; and, worked out from the stylesheet's own numbers, a key is over
// four times as wide as it is tall and the longest name fits beside the widest number with room to spare.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BANK_COLUMNS, DECK_REFERENCE, splitChecks } from "../module/blank-inheritance/scripts/core/deck-layout.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.join(here, "..", "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const bankHbs = read("templates", "console", "deck", "deck-checks.hbs");
const playerHbs = read("templates", "check-console", "player.hbs");
const components = read("styles", "bi-components.css");
const tokens = read("styles", "bi-tokens.css");
const checkCss = read("styles", "bi-check.css");
const deckSrc = read("scripts", "foundry", "deck.mjs");
const commandBar = read("scripts", "foundry", "command-bar.mjs");
const consoleSrc = read("scripts", "foundry", "check-console.mjs");

/** A rule's own text, selector to its closing brace, whether it is written on one line or many. */
const rule = (css, selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `no "${selector}" rule`);
  return css.slice(at, css.indexOf("}", css.indexOf("{", at)) + 1);
};
const px = (block, property) => {
  const m = block.match(new RegExp(`[\\s;{]${property}: ([^;]+);`));
  assert.ok(m, `no ${property} in ${block.trim().split("\n")[0]}`);
  return m[1].split(/\s+/).map((v) => parseFloat(v));
};
const ATTRIBUTES = ["str", "dex", "con", "int", "wis", "cha"];
const SF2E_SKILLS = [
  "Acrobatics", "Arcana", "Athletics", "Computers", "Crafting", "Deception", "Diplomacy", "Intimidation", "Medicine",
  "Nature", "Occultism", "Performance", "Piloting", "Religion", "Society", "Stealth", "Survival", "Thievery"
];
const sf2eGroups = () => [{ id: "skills", entries: SF2E_SKILLS.map((label) => ({ slug: label.toLowerCase(), label, lore: false })) }];

test("a bank is its skills grouped by attribute in two columns, under one legend: no headings, no blank key, no gap", () => {
  assert.deepEqual(BANK_COLUMNS, { left: [["str", "dex"], ["int"]], right: [["wis"], ["cha"]] });
  const { left, right } = splitChecks(sf2eGroups());
  assert.deepEqual(left.columns.map((c) => c.keys.length), [5, 5]);
  assert.deepEqual(right.columns.map((c) => c.keys.length), [4, 4]);
  assert.ok([...left.skills, ...right.skills].every(Boolean), "no blank key");
  // the template: the one legend, then columns of keys; no heading, no swatch, no blank cap
  assert.match(bankHbs, /<span class="bi-deck__engraved bi-deck-bank__engraved">\{\{localize "BLANKINHERITANCE\.Deck\.Skills"\}\}<\/span>\s*\n\s*<div class="bi-deck__cell bi-deck-bank__cell">\s*\n\s*\{\{#if bank\.empty\}\}[\s\S]*?\{\{else\}\}\s*\n\s*<div class="bi-deck-bank__keys">\s*\n\s*\{\{#each bank\.columns\}\}\s*\n\s*<div class="bi-deck-bank__col">\s*\n\s*\{\{#each this\.keys\}\}/);
  assert.doesNotMatch(bankHbs, /bi-deck-bank__head|bi-deck-bank__swatch|bank\.sections|\{\{this\.attributes\}\}/, "no column heading or colour legend");
  assert.doesNotMatch(bankHbs, /bi-deck-key--blank/, "no blank key");
  // the stylesheet: columns side by side on one grid of half-rows (round four, one bank of four columns): every key one
  // size, the five-key columns row for row, a four-key column centred between them, so no empty row and no blank key
  assert.match(rule(components, ".bi-deck-bank__keys"), /grid-auto-flow: column;/);
  assert.match(rule(components, ".bi-deck-bank__col"), /display: grid; grid-template-rows: repeat\(10, minmax\(0, 1fr\)\);/);
  assert.match(components, /\n\.bi-deck-bank__col > \.bi-deck-key \{ grid-row: span 2; align-self: center; height: 25px; \}/);
  assert.match(components, /\n\.bi-deck-bank__col:not\(:has\(> \.bi-deck-key:nth-child\(5\)\)\) > \.bi-deck-key:first-child \{ grid-row: 2 \/ span 2; \}/);
  // the deck hands both halves' columns to the one bank, and says so when there is nothing to read
  assert.match(commandBar, /zone\.bank = deckBankFor\(checks, "both"\);/);
  const bankFor = deckSrc.match(/export function deckBankFor\(checks, side\) \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(bankFor, /const halves = side === "both" \? \["left", "right"\] : \[side\];/);
  assert.match(bankFor, /empty: keys\.length === 0/, "a bank with nothing to read says so (2026-11-30)");
  assert.match(bankFor, /previewSub: \[key\.rankLabel, attributeName\(key\.attribute\)\]\.filter\(Boolean\)\.join\(" · "\)/, "a key says on hover which attribute it adds");
});

test("every key carries its attribute, its name, its number in segments and its rank marks; the check window's keys are the same", () => {
  for (const [name, hbs] of [["deck", bankHbs], ["player window", playerHbs]]) {
    assert.match(hbs, /class="bi-deck-key[^"]*" data-attribute="\{\{this\.attribute\}\}"/, `${name}: a key without its attribute`);
    assert.match(hbs, /<span class="bi-deck-key__cap" aria-hidden="true"><\/span>/, `${name}: a key without its glass`);
    assert.match(hbs, /<span class="bi-deck-key__ranks" aria-hidden="true">\{\{#each this\.(dots|pips)\}\}<i\{\{#if this\}\} class="is-lit"\{\{\/if\}\}><\/i>\{\{\/each\}\}<\/span>/, `${name}: no rank marks`);
    assert.match(hbs, /<span class="bi-deck-key__label">\{\{this\.label\}\}<\/span>/, `${name}: the name is missing`);
    assert.match(hbs, /<span class="bi-deck-key__mod" aria-hidden="true">\{\{biNum this\.(modLabel|mod)\}\}<\/span>/, `${name}: the number is not on its sign-and-two-digit display`);
  }
  assert.match(bankHbs, /<span class="bi-deck-key__mod" aria-hidden="true">\{\{biSeg "ASK" "fourteen"\}\}<\/span>/, "an asking key says ASK in segments");
  assert.match(consoleSrc, /attribute: attributeOf\(slug\),/, "the player window's keys are tinted by the attribute they add");
});

test("the key is a steel ring round black glass whose hairline is the attribute's colour, and the button is unclipped so hover glows", () => {
  const key = rule(components, ".bi-deck-key");
  assert.match(key, /grid-template-columns: auto minmax\(0, 1fr\) auto;/, "rank marks, the name, the number");
  // Regression, found live 2026-10-05: Foundry's own button style centres a grid's tracks, which shrank every
  // nameplate to its text. The name's track stretches.
  assert.match(key, /justify-content: stretch;/);
  assert.doesNotMatch(key, /clip-path/, "a clipped button would cut off its own hover glow and focus outline");
  assert.match(rule(components, ".bi-deck-key::before"), /clip-path: polygon\(/, "the ring is cut at the corners, like the watch's case");
  assert.match(rule(components, ".bi-deck-key::before"), /linear-gradient\(90deg, #a9b0b6 0%, #e4e8ea 22%, #f6f7f8 50%/, "polished steel, light across");
  assert.match(rule(components, ".bi-deck-key__cap"), /background: linear-gradient\(180deg, #33373d 0%, #17191c 46%, #070809 100%\);/, "black glass");
  // the hairline is the attribute's colour, a coloured octagon under an inset one of glass, whole round the cut corners
  assert.match(rule(components, ".bi-deck-key__cap::before"), /background: var\(--attr, #5b7fd6\);/, "the hairline is the attribute's colour");
  assert.match(rule(components, ".bi-deck-key__cap::after"), /inset: 3px;/, "the glass sits one pixel inside the line");
  assert.doesNotMatch(rule(components, ".bi-deck-key__cap::before"), /border:/, "no border under a clip-path: it breaks at the cut corners");
  assert.match(components, /\n\.bi-deck-key:hover \{ filter: drop-shadow\(/, "hover lifts a glow round the ring");
  // the check window's keys are the deck's own, the same size and shape (Ingram, 2026-11-30); a way's own DC is a
  // caption under its key, not squeezed into it
  assert.match(checkCss, /\.bi-check__keybank \.bi-deck-key \{ flex: none; width: 136px; height: 25px; min-height: 0; \}/);
  assert.match(playerHbs, /<\/button>\n\s*\{\{#if this\.dc\}\}<span class="bi-check__key-dc">/, "the way's DC under its key");
});

test("six attribute colours, each its own, reach the keys", () => {
  const values = ATTRIBUTES.map((a) => tokens.match(new RegExp(`--bi-attr-${a}: (#[0-9a-f]{6});`))?.[1]);
  assert.ok(values.every(Boolean), "an attribute colour is missing from bi-tokens.css");
  assert.equal(new Set(values).size, 6, "two attributes share a colour");
  for (const a of ATTRIBUTES) {
    assert.ok(components.includes(`.bi-deck-key[data-attribute="${a}"] { --attr: var(--bi-attr-${a}); }`), `the ${a} keys are not given their colour`);
  }
});

test("at the deck's authored size a key is over four times as wide as it is tall, and the longest name fits beside '+12' with room to spare", () => {
  // Rajdhani bold at 14px, measured in the local Foundry (2026-11-30) in the deck's authored px: "Performance" is the
  // widest of the eighteen at 74.6px ("Intimidation" 71.6px). The first note said 61.8px: that was the same width
  // divided by the deck's scale twice, and it let the sign-and-two-digit number squeeze "Performance" to 2.4px to
  // spare live. Was Signika at 11px, 60.1px (2026-10-05).
  const LONGEST = 74.6;
  const SPARE = 5;
  const inner = parseFloat(tokens.match(/--bi-deck-inner: ([\d.]+)px;/)[1]);
  const [bankTop, bankX, bankBottom] = px(rule(components, ".bi-deck-bank"), "padding");
  const [cellTop, cellX, cellBottom] = px(rule(components, ".bi-deck-bank__cell"), "padding");
  const [gap] = px(rule(components, ".bi-deck-bank__keys"), "gap");
  const border = parseFloat(rule(components, ".bi-deck__cell").match(/border: ([\d.]+)px solid/)[1]);
  const key = rule(components, ".bi-deck-key");
  const [, padRight, , padLeft] = px(key, "padding");
  const [columnGap] = px(key, "column-gap");
  const [ranks] = px(rule(components, ".bi-deck-key__ranks i"), "width");
  const [modHeight] = px(rule(components, ".bi-deck-key__mod"), "height");
  // one bank of four columns across both inner widths since round four
  const width = (2 * inner - 2 * bankX - 2 * border - 2 * cellX - 3 * gap) / 4;
  const height = px(components.match(/\n\.bi-deck-bank__col > \.bi-deck-key \{[^}]*\}/)[0], "height")[0];
  const rows = 5; // the longer columns: five keys in the column's ten half-rows
  const column = DECK_REFERENCE.faceplate - bankTop - bankBottom - 2 * border - cellTop - cellBottom;
  assert.ok(rows * height <= column, `five keys of ${height}px fit a column of ${column}px`);
  const widestNumber = ((3 * 12 + 1) * modHeight) / 19; // "+12": three cells of twelve units and the margin, drawn nineteen tall
  const room = width - padLeft - padRight - ranks - 2 * columnGap - widestNumber;
  assert.ok(width / height > 4, `a key ${width.toFixed(1)} x ${height.toFixed(1)} is a watch key, wide and low (${(width / height).toFixed(2)}:1)`);
  assert.ok(room >= LONGEST + SPARE, `the name has ${room.toFixed(1)}px, short of ${LONGEST}px plus ${SPARE}px to spare`);
});
