// Tier 1 — the personal comm device's pure logic (core/phone.mjs): dice, the staggered alert delays, and the session
// log's formatting and filters. The games' logic went with the games on 30 Nov 2026 ("Remove the games"), and a test
// below holds it gone.

import { test } from "node:test";
import assert from "node:assert/strict";

import * as phone from "../module/blank-inheritance/scripts/core/phone.mjs";
import {
  rollDice,
  staggeredAlertDelays,
  formatLogEntriesForDisplay,
  logFilterOptions,
  filterLogEntries
} from "../module/blank-inheritance/scripts/core/phone.mjs";

test("the Resonance band lookup is gone: Resonance was cut on 2026-09-20, so the phone may not compute it", () => {
  for (const gone of ["RESONANCE_BANDS", "resonanceBand"]) {
    assert.equal(gone in phone, false, `core/phone.mjs still exports ${gone}`);
  }
});

test("rollDice produces the right count of rolls in range, and sums them plus the bonus", () => {
  let call = 0;
  const scripted = [0, 0.999999, 0.5];
  const random = () => scripted[call++];
  const r = rollDice(6, 3, 2, random);
  assert.deepEqual(r.rolls, [1, 6, 4]);
  assert.equal(r.total, 1 + 6 + 4 + 2);
  assert.equal(r.sides, 6);
  assert.equal(r.count, 3);
});

test("rollDice rejects nonsense die sizes and counts", () => {
  assert.throws(() => rollDice(1, 1), /bad die size/);
  assert.throws(() => rollDice(20, 0), /bad die count/);
});

test("staggeredAlertDelays returns one delay per recipient, sorted, never identical", () => {
  const delays = staggeredAlertDelays(6, { minMs: 0, maxMs: 100, random: () => 0.5 });
  assert.equal(delays.length, 6);
  for (let i = 1; i < delays.length; i++) {
    assert.ok(delays[i] > delays[i - 1], "two recipients must not appear to learn at the same instant");
  }
  // Every value should still be within (or, after de-dup nudging, only
  // slightly past) the requested window.
  assert.ok(delays[0] >= 0);
  assert.ok(delays.at(-1) <= 100 + delays.length, "de-dup nudging should only push values a few ms past the ceiling");
});

test("formatLogEntriesForDisplay: newest first, HH:MM pulled out of the ISO timestamp", () => {
  const entries = [
    { at: "2026-09-16T18:05:00.000Z", tag: null, text: "first", context: {} },
    { at: "2026-09-16T18:42:07.000Z", tag: "npc", text: "second", context: {} }
  ];
  const rows = formatLogEntriesForDisplay(entries);
  assert.deepEqual(rows.map((r) => r.text), ["second", "first"], "must reverse to newest-first");
  assert.equal(rows[0].time, "18:42");
  assert.equal(rows[1].time, "18:05");
  assert.equal(rows[0].tag, "npc", "original fields must survive alongside the new `time` field");
});

test("formatLogEntriesForDisplay: does not mutate the input array, empty input is safe", () => {
  const entries = [{ at: "2026-09-16T09:00:00.000Z", tag: null, text: "x", context: {} }];
  const copy = JSON.parse(JSON.stringify(entries));
  formatLogEntriesForDisplay(entries);
  assert.deepEqual(entries, copy);
  assert.deepEqual(formatLogEntriesForDisplay([]), []);
});

test("formatLogEntriesForDisplay: a missing/malformed `at` yields an empty time rather than throwing", () => {
  const rows = formatLogEntriesForDisplay([{ at: null, tag: null, text: "x", context: {} }]);
  assert.equal(rows[0].time, "");
});

/* ------------------------------------------------------------------ *
 * logFilterOptions / filterLogEntries — the Log drawer's own filtering
 * (design/ux-doctrine.md §10.7: "the review surface," found genuinely
 * unbuilt 2026-09-19). Options are DERIVED from what the log actually
 * contains, never a fixed list, so a session recorded entirely in untagged
 * sentences still offers real scene filters.
 * ------------------------------------------------------------------ */

const LOG_ENTRIES = [
  { at: "2026-09-16T09:00:00.000Z", tag: null, text: "arrived", context: { scene: "01. The Road In" } },
  { at: "2026-09-16T09:10:00.000Z", tag: "npc", text: "met the clerk", context: { scene: "02. Intake Medicals" } },
  { at: "2026-09-16T09:20:00.000Z", tag: "decision", text: "chose the truth", context: { scene: "02. Intake Medicals" } },
  { at: "2026-09-16T09:30:00.000Z", tag: "npc", text: "no scene at all", context: {} }
];

test("logFilterOptions: distinct tags and scenes only, sorted, blanks dropped", () => {
  const { types, scenes } = logFilterOptions(LOG_ENTRIES);
  assert.deepEqual(types, ["decision", "npc"], "must be de-duplicated and sorted, and never include a null tag as a fake type");
  assert.deepEqual(scenes, ["01. The Road In", "02. Intake Medicals"], "must be de-duplicated and sorted, and never include a missing scene as a fake option");
});

test("logFilterOptions: an empty log offers no filters at all rather than throwing", () => {
  assert.deepEqual(logFilterOptions([]), { types: [], scenes: [] });
});

test("filterLogEntries: no filter on either axis returns everything, untouched", () => {
  assert.equal(filterLogEntries(LOG_ENTRIES, {}).length, 4);
  assert.equal(filterLogEntries(LOG_ENTRIES).length, 4, "the options argument itself must be optional");
});

test("filterLogEntries: filters by type alone", () => {
  const rows = filterLogEntries(LOG_ENTRIES, { type: "npc" });
  assert.deepEqual(rows.map((r) => r.text), ["met the clerk", "no scene at all"]);
});

test("filterLogEntries: filters by scene alone", () => {
  const rows = filterLogEntries(LOG_ENTRIES, { scene: "02. Intake Medicals" });
  assert.deepEqual(rows.map((r) => r.text), ["met the clerk", "chose the truth"]);
});

test("filterLogEntries: both filters combine (AND, not OR)", () => {
  const rows = filterLogEntries(LOG_ENTRIES, { type: "npc", scene: "02. Intake Medicals" });
  assert.deepEqual(rows.map((r) => r.text), ["met the clerk"]);
});

test("filterLogEntries: a scene filter never matches an entry with no scene context at all", () => {
  assert.equal(filterLogEntries(LOG_ENTRIES, { scene: "" }).length, 4);
  assert.equal(filterLogEntries([{ tag: null, text: "x", context: {} }], { scene: "01. The Road In" }).length, 0);
});

test("the games are gone, logic and all (Ingram, 2026-11-30: \"Remove the games\")", () => {
  for (const name of ["drawFortune", "petMood", "feedPet", "playWithPet", "decayPet", "decayForElapsed", "createSnake", "spawnFood", "turnSnake", "stepSnake"]) {
    assert.equal(phone[name], undefined, `core/phone.mjs still exports ${name}`);
  }
});

test("the pager's ticker: who wrote last and their first words in capitals, cut to fit; idle, the device's name and no messages", () => {
  // round three (her word, 30 Nov): the count stands alone in a small square, no word beside it, so the ticker is wider
  assert.deepEqual(phone.pagerLines(), { line1: "COMMS", line2: "NO MESSAGES", count: "00", lit: false });
  const p = phone.pagerLines({ latest: { from: "Nobu", text: "  your   order is ready, come by the stores before the bell  " }, count: 3 });
  assert.equal(p.line1, "NOBU");
  assert.equal(p.line2, "YOUR ORDER IS READY, COME", "fourteen segments draw capitals; the line is cut to its 26 cells, with no space left hanging");
  assert.deepEqual([p.count, p.lit], ["03", true]);
  assert.equal("label" in phone.pagerLines({ gm: true }), false, "no word beside the count, never \"queue\"");
  assert.equal(phone.pagerLines({ count: 250 }).count, "99", "two digits, held at 99");
  assert.equal(phone.pagerLines({ count: -2 }).count, "00");
  assert.deepEqual([phone.pagerLines({ idle: ["Comms", "No messages"] }).line1, phone.pagerLines({ idle: ["Comms", "No messages"] }).line2], ["COMMS", "NO MESSAGES"], "the idle words come from the language file");
});
