// Round four, as Ingram chose it from the galleries (1 Dec 2026): the GM's LOG as a teleprinter ("Teleprint version is
// awesome. Bonus points for slightly wobbly edges. Bonus points for printing a character at a time slow and
// mechanically. Make the font smaller and consistent with a real teleprinter"; the paper is the one exception to the
// deck's 14px type, her answer the same day), and the save windows' hover lit by "two point lights on the left and
// right sides" under the glass instead of an orange glow outside.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DRUMS, drumsFor, printDelays, seedOf } from "../module/blank-inheritance/scripts/core/teleprinter.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance");
const read = (...p) => readFileSync(join(root, ...p), "utf8");
const css = read("styles", "bi-components.css");
const hbs = read("templates", "console", "deck", "deck-director.hbs");
const bar = read("scripts", "foundry", "director-bar.mjs");
const deck = read("scripts", "foundry", "deck.mjs");
const printer = read("scripts", "foundry", "teleprinter.mjs");
const rule = (sel) => css.match(new RegExp(`\\n${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{[^}]*\\}`))?.[0] ?? "";

test("the counter's drums: four, zero-padded, stopping at 9999", () => {
  assert.equal(DRUMS, 4);
  assert.deepEqual(drumsFor(42), ["0", "0", "4", "2"]);
  assert.deepEqual(drumsFor(0), ["0", "0", "0", "0"]);
  assert.deepEqual(drumsFor(12345), ["9", "9", "9", "9"]);
  assert.deepEqual(drumsFor(undefined), ["0", "0", "0", "0"]);
});

test("a line prints a character at a time, slowly and unevenly, and alike wherever it prints", () => {
  const line = "21:09 RULE Cover is +2 here";
  const d = printDelays(line, { seed: seedOf("2026-12-01T21:09:00Z") });
  assert.equal(d.length, [...line].length, "one stroke per character");
  assert.ok(d.every((x) => x > 0), "every character takes time");
  const total = d.reduce((a, b) => a + b, 0);
  assert.ok(total / d.length > 40 && total / d.length < 120, `about ten characters a second (${Math.round(total / d.length)} ms each)`);
  assert.ok(new Set(d).size > d.length / 3, "not a metronome: the strokes vary");
  assert.deepEqual(printDelays(line, { seed: 7 }), printDelays(line, { seed: 7 }), "the same seed, the same rhythm");
  const space = [...line].indexOf(" ");
  assert.ok(d[space] < Math.max(...d), "a space is a quicker carriage step");
});

test("the template: paper in a slot, the tear bar, the glass with PRINT, the drums, the five doors as a membrane strip", () => {
  assert.match(hbs, /<ol class="bi-deck-log__recent">/);
  assert.match(hbs, /<li class="bi-deck-log__entry" data-tag="\{\{this\.tag\}\}" data-at="\{\{this\.at\}\}"/, "each line carries its time of writing, for the printer");
  assert.match(hbs, /<i class="bi-deck-log__tear" aria-hidden="true"><\/i>/);
  assert.match(hbs, /<input type="text" name="bi-log-entry" class="bi-deck-log__input" data-bi-log-input/, "the field keeps its name (focus survives a re-render)");
  assert.match(hbs, /class="bi-membrane__key bi-deck-log__print" data-action="printLog"/);
  assert.match(hbs, /\{\{#each director\.drums\}\}<b>\{\{this\}\}<\/b>\{\{\/each\}\}/);
  assert.match(hbs, /director\.audio\.nowPlaying/);
  assert.match(hbs, /director\.staged/);
  assert.match(deck, /drums: drumsFor\(all\.length\),/);
});

test("the paper: a teleprinter's dot capitals at 12px, newest at the tear bar, torn edges", () => {
  const entry = rule(".bi-deck-log__entry");
  assert.match(entry, /font-family: "DotGothic16", var\(--bi-font-pixel\);/);
  assert.match(entry, /font-size: 12px;/, "the paper is the one exception to the deck's 14px (her answer, 1 Dec)");
  assert.match(entry, /text-transform: uppercase;/, "a teleprinter prints capitals");
  assert.match(css, /\.bi-deck-log__entry:nth-child\(1\) \{ grid-row: 6; \}/, "the newest line at the bottom, by the tear bar");
  assert.match(css, /\.bi-deck-log__entry:nth-child\(6\) \{ grid-row: 1; \}/);
  const paper = rule(".bi-deck-log__recent");
  assert.match(paper, /clip-path: polygon\(0\.6px 0, calc\(100% - 0\.4px\) 0, calc\(100% - 1\.3px\) 9%/, "the paper's edges are torn, not ruled");
  assert.match(rule(".bi-deck-director"), /padding-bottom: 19px;/, "every row ends above the plate's bottom screws");
});

test("a new line strikes in a character at a time; the first render shows the paper as it is; reduced motion prints nothing", () => {
  assert.match(bar, /import \{ printNewest \} from "\.\/teleprinter\.mjs";/);
  assert.match(bar, /super\._onRender\(context, options\);\n\s*\/\/ the teleprinter[^\n]*\n\s*printNewest\(this\.element\);/, "before the field guard, so every render is seen");
  assert.match(bar, /printLog: DirectorBar\.#onPrintLog,/);
  assert.match(printer, /if \(printedAt === null \|\| at === printedAt\) \{\n\s*printedAt = at;\n\s*return;\n\s*\}/);
  assert.match(printer, /prefers-reduced-motion: reduce/);
  assert.match(printer, /if \(!line\.isConnected\) return;/, "a re-render mid-print leaves the whole line on the new paper");
});

test("a save window under a hand: two lamps under the glass at its ends, nothing outside it", () => {
  assert.doesNotMatch(css, /\.bi-deck-defence:has\(> \.bi-deck-save:hover\) \{ filter:/, "the orange glow outside is gone");
  const lit = css.match(/\n\.bi-deck-save:hover \.bi-deck-save__lcd,\n\.bi-deck-save:focus-visible \.bi-deck-save__lcd \{[^}]*\}/)?.[0] ?? "";
  assert.match(lit, /radial-gradient\(30% 85% at 0% 52%,/, "the left lamp");
  assert.match(lit, /radial-gradient\(30% 85% at 100% 52%,/, "the right lamp");
  assert.match(lit, /var\(--bi-lcd-hi\), var\(--bi-lcd\) 55%, var\(--bi-lcd-lo\)\);/, "over the crystal's own gradient (phosphor too)");
});
