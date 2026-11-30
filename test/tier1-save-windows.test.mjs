// Tier 1 — what each of the deck's save windows says (core/save-windows.mjs; Ingram, 2026-11-30, round two of the LCD
// design: "the windows replace the round keys"): its short name, its modifier large, sf2e's DC beneath, ASK on the GM's
// deck, and for a few seconds after a roll its total and degree.

import { test } from "node:test";
import assert from "node:assert/strict";

import { DEFENCE_SHORT, OUTCOME_SHORT, SAVE_ROLL_HOLD_MS, saveRollReadout, saveWindow } from "../module/blank-inheritance/scripts/core/save-windows.mjs";

test("a defence's window: its short name, its modifier large, sf2e's DC beneath", () => {
  const w = saveWindow({ slug: "reflex", label: "Reflex", mod: 8, modLabel: "+8", dc: 18, rankLabel: "Trained" });
  assert.equal(w.short, "REF");
  assert.equal(w.big, "+ 8", "a sign and two digits, the tens unlit (Ingram, 2026-11-30)");
  assert.equal(w.bigKind, "seven");
  assert.equal(w.low, "DC18");
  assert.equal(w.lowKind, "fourteen");
  assert.equal(w.rankLabel, "Trained", "the entry's own fields stay for the preview and the roll");
  assert.deepEqual(Object.values(DEFENCE_SHORT), ["PER", "FORT", "REF", "WILL"]);
});

// Round three (Ingram, 2026-11-30): "Watch the alignment of elements in the LCD displays around the round one." Every
// window's DC is a four-cell field, so all four end on one column.
test("the DC is a fixed four-cell field: a one-digit DC keeps an unlit cell", () => {
  assert.equal(saveWindow({ slug: "will", label: "Will", modLabel: "-1", dc: 9 }).low, "DC 9");
  assert.equal(saveWindow({ slug: "will", label: "Will", modLabel: "+12", dc: 22 }).low, "DC22");
});

test("the four windows' places and outlines: shaped to the orb on the 510 spine, mirrored, the lower ones wider", async () => {
  const { saveWindowShapes, SAVE_WINDOW_LAYOUT } = await import("../module/blank-inheritance/scripts/core/save-windows.mjs");
  const shapes = saveWindowShapes();
  assert.equal(shapes.left.length, 2);
  assert.equal(shapes.right.length, 2);
  for (const i of [0, 1]) {
    const l = shapes.left[i], r = shapes.right[i];
    assert.equal(l.left, SAVE_WINDOW_LAYOUT.margin, "the left windows stand the margin in");
    assert.equal(Math.round((r.left + r.width) * 100) / 100, SAVE_WINDOW_LAYOUT.spine - SAVE_WINDOW_LAYOUT.margin, "the right windows mirror them");
    assert.equal(l.width, r.width);
    assert.equal(l.top, SAVE_WINDOW_LAYOUT.rows[i][0]);
    assert.equal(l.height, SAVE_WINDOW_LAYOUT.rows[i][1] - SAVE_WINDOW_LAYOUT.rows[i][0]);
    for (const s of ["s0", "s1", "s2", "s4"]) assert.match(l.clip[s], /^polygon\(\d/, `${s} is a clip-path polygon`);
  }
  assert.ok(shapes.left[1].width > shapes.left[0].width, "the lower window reaches in under the orb's curve");
  assert.ok(Object.isFrozen(shapes) && Object.isFrozen(shapes.left[0]), "fixed geometry, worked out once");
});

test("with no DC from sf2e the lower line stays empty: never 10 + the modifier worked out here (Law 1)", () => {
  assert.equal(saveWindow({ slug: "will", label: "Will", modLabel: "+4", dc: null }).low, "");
  assert.equal(saveWindow({ slug: "will", label: "Will", modLabel: "+4" }).low, "");
});

test("the GM's deck asks the table: ASK in fourteen segments, and no DC", () => {
  const w = saveWindow({ slug: "perception", label: "Perception", ask: true, modLabel: "" });
  assert.equal(w.short, "PER");
  assert.equal(w.big, "ASK");
  assert.equal(w.bigKind, "fourteen");
  assert.equal(w.low, "");
});

test("a missing defence keeps its place, blank; an unknown one is named from its label", () => {
  assert.equal(saveWindow(null), null);
  assert.equal(saveWindow({ slug: "resolve", label: "Resolve", modLabel: "+2", dc: 12 }).short, "RESO");
});

test("a roll made with the window: its total, its degree in five segments or fewer, the criticals marked", () => {
  assert.deepEqual(saveRollReadout({ total: 22, outcome: "success" }), { big: " 22", low: "SUCC", tone: "rolled" });
  assert.deepEqual(saveRollReadout({ total: 31, outcome: "criticalSuccess" }), { big: " 31", low: "CRIT+", tone: "crit" });
  assert.deepEqual(saveRollReadout({ total: 4, outcome: "criticalFailure" }), { big: "  4", low: "CRIT-", tone: "fumble" });
  assert.deepEqual(saveRollReadout({ total: 9, outcome: "failure" }), { big: "  9", low: "FAIL", tone: "rolled" });
  // a hidden DC gives no degree: the total alone
  assert.deepEqual(saveRollReadout({ total: 15, outcome: null }), { big: " 15", low: "", tone: "rolled" });
  assert.deepEqual(saveRollReadout({ total: 15, outcome: "toString" }), { big: " 15", low: "", tone: "rolled" });
  assert.equal(saveRollReadout({ total: Number.NaN }), null);
  assert.equal(saveRollReadout(null), null);
  for (const word of Object.values(OUTCOME_SHORT)) assert.ok(word.length <= 5, `${word} fits the window's lower line`);
  assert.ok(SAVE_ROLL_HOLD_MS >= 4000 && SAVE_ROLL_HOLD_MS <= 15000, "a few seconds, then back to the modifier");
});
