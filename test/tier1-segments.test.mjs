// Tier 1 — the deck's segment displays (core/segments.mjs, 2026-11-30; Ingram: "Casio 1980s coloured segmented polygon
// display"): seven segments for numbers, fourteen for letters, every segment drawn with the lit ones marked, a plus
// always in a fourteen-segment cell so its vertical bar shows, and the minus a modifier arrives with drawn as the
// middle bar.

import { test } from "node:test";
import assert from "node:assert/strict";

import { fixedNumber, litSegments, segmentCells, segmentSvg, SEGMENT_POINTS } from "../module/blank-inheritance/scripts/core/segments.mjs";

test("a number display is built for its sign and two digits, the cells it does not need unlit (Ingram, 2026-11-30)", () => {
  // "PF2E and SF2E quickly get to things like +10 ... let's create displays that store two digits and the + / -"
  assert.equal(fixedNumber("+5"), "+ 5");
  assert.equal(fixedNumber("+12"), "+12");
  assert.equal(fixedNumber(String.fromCharCode(0x2212) + "2"), "- 2");
  assert.equal(fixedNumber("-10"), "-10");
  assert.equal(fixedNumber("22"), " 22", "a total has an unlit sign cell");
  assert.equal(fixedNumber("4"), "  4");
  for (const word of ["ASK", "--", ""]) assert.equal(fixedNumber(word), word, "anything else is left as it is");
  assert.equal(segmentCells(fixedNumber("+5")).length, 3, "always three cells: the key's number never changes width");
});

const lit = (ch) => [...litSegments(ch)].sort();

test("digits light the segments a calculator lights", () => {
  assert.deepEqual(lit("8"), ["a", "b", "c", "d", "e", "f", "g1", "g2"]);
  assert.deepEqual(lit("1"), ["b", "c"]);
  assert.deepEqual(lit("7"), ["a", "b", "c"]);
  assert.deepEqual(lit("0"), ["a", "b", "c", "d", "e", "f"]);
});

test("a seven-segment cell draws eight polygons (the middle bar in two halves); a fourteen-segment cell, fourteen", () => {
  assert.equal(segmentCells("5")[0].segments.length, 8);
  assert.equal(segmentCells("K", { kind: "fourteen" })[0].segments.length, 14);
  assert.equal(Object.keys(SEGMENT_POINTS).length, 14);
});

test("a plus takes a fourteen-segment cell even among sevens, so its vertical bar shows (round one drew it as a minus)", () => {
  const [plus, seven] = segmentCells("+7");
  assert.equal(plus.segments.length, 14);
  assert.deepEqual(plus.segments.filter((s) => s.on).map((s) => s.key).sort(), ["g1", "g2", "i", "l"]);
  assert.equal(seven.segments.length, 8);
});

test("the minus sign a modifier arrives with, and the dashes, draw as the middle bar", () => {
  for (const sign of [String.fromCharCode(0x2212), String.fromCharCode(0x2013), "-"]) {
    const [cell] = segmentCells(`${sign}3`);
    assert.deepEqual(cell.segments.filter((s) => s.on).map((s) => s.key).sort(), ["g1", "g2"], `sign U+${sign.charCodeAt(0).toString(16)}`);
  }
});

test("a dot rides on the cell before it; a character with no segments draws an empty cell", () => {
  const cells = segmentCells("DC1.7", { kind: "fourteen" });
  assert.deepEqual(cells.map((c) => c.char), ["D", "C", "1", "7"]);
  assert.equal(cells[2].dot, true);
  assert.equal(segmentCells("@")[0].segments.every((s) => !s.on), true);
});

test("the SVG: one group per cell twelve units apart, every segment drawn, is-on on the lit ones, its text as its label", () => {
  const svg = segmentSvg("+12");
  assert.match(svg, /^<svg class="bi-seg" viewBox="-1 -0\.5 37 19" role="img" aria-label="\+12">/);
  assert.equal((svg.match(/<g /g) ?? []).length, 3);
  // + lights g1 g2 i l, 1 lights b c, 2 lights a b d e g1 g2
  assert.equal((svg.match(/class="bi-seg__s is-on"/g) ?? []).length, 12);
  assert.equal((svg.match(/class="bi-seg__s"/g) ?? []).length, 14 + 8 + 8 + 3 - 12);
  assert.match(segmentSvg('a"<b>', { kind: "fourteen" }), /aria-label="a&quot;&lt;b&gt;"/);
});
