// Tier 1 — the dynamic-music target mix (scripts/core/music-score.mjs): which
// stems are audible at a mood/step, who owns one, and what changed between
// two mixes.

import { test } from "node:test";
import assert from "node:assert/strict";

import { dbToGain } from "../module/blank-inheritance/scripts/core/audio-mix.mjs";
import { diffMix, HELD_BOOST_DB, OTHERS_DUCK_DB, stemsForStep, targetMix } from "../module/blank-inheritance/scripts/core/music-score.mjs";

const SET = {
  slug: "test-set",
  bpm: 100,
  stems: [
    { fileName: "bass.ogg" },
    { fileName: "pad.ogg" },
    { fileName: "melody.ogg" },
    { fileName: "drums.ogg" },
    { fileName: "choir.ogg" }
  ],
  moods: {
    default: {
      hush: ["bass.ogg", "pad.ogg"],
      hint: [],
      undercurrent: ["melody.ogg"],
      tension: [],
      drive: ["drums.ogg"],
      full: ["choir.ogg"]
    }
  }
};

test("stemsForStep builds on quieter steps rather than replacing them", () => {
  const ladder = SET.moods.default;
  assert.deepEqual([...stemsForStep(ladder, "hush")], ["bass.ogg", "pad.ogg"]);
  assert.deepEqual([...stemsForStep(ladder, "undercurrent")].sort(), ["bass.ogg", "melody.ogg", "pad.ogg"]);
  assert.deepEqual([...stemsForStep(ladder, "full")].sort(), ["bass.ogg", "choir.ogg", "drums.ogg", "melody.ogg", "pad.ogg"]);
});

test("stemsForStep is empty for an unknown step name", () => {
  assert.equal(stemsForStep(SET.moods.default, "deafening").size, 0);
});

test("targetMix silences everything above the current step", () => {
  const mix = targetMix(SET, { mood: "default", step: "undercurrent" });
  assert.equal(mix["bass.ogg"], 1);
  assert.equal(mix["pad.ogg"], 1);
  assert.equal(mix["melody.ogg"], 1);
  assert.equal(mix["drums.ogg"], 0);
  assert.equal(mix["choir.ogg"], 0);
});

test("targetMix falls back to moods.default when the named mood doesn't exist", () => {
  const mix = targetMix(SET, { mood: "not-a-real-mood", step: "hush" });
  assert.equal(mix["bass.ogg"], 1);
});

test("a stem owned by a card is silent unless that card is present, Law 11 applied to music", () => {
  const ownership = { "melody.ogg": "card-a" };
  const absent = targetMix(SET, { mood: "default", step: "full" }, { present: new Set(), ownership });
  assert.equal(absent["melody.ogg"], 0, "the owner isn't on stage, so their voice isn't heard either");
  assert.equal(absent["bass.ogg"], 1, "an unowned stem is unaffected");

  const present = targetMix(SET, { mood: "default", step: "full" }, { present: new Set(["card-a"]), ownership });
  assert.equal(present["melody.ogg"], 1);
});

test("holding a card boosts its own stem and ducks everyone else's owned, audible stem", () => {
  const ownership = { "melody.ogg": "card-a", "drums.ogg": "card-b", "bass.ogg": null };
  const present = new Set(["card-a", "card-b"]);
  const mix = targetMix(SET, { mood: "default", step: "full" }, { present, held: "card-a", ownership });
  assert.ok(Math.abs(mix["melody.ogg"] - dbToGain(HELD_BOOST_DB)) < 1e-9);
  assert.ok(Math.abs(mix["drums.ogg"] - dbToGain(OTHERS_DUCK_DB)) < 1e-9);
  assert.equal(mix["bass.ogg"], 1, "an unowned stem is untouched by who is held");
});

test("holding nobody leaves every present owner's stem at its plain step level", () => {
  const ownership = { "melody.ogg": "card-a" };
  const mix = targetMix(SET, { mood: "default", step: "full" }, { present: new Set(["card-a"]), held: null, ownership });
  assert.equal(mix["melody.ogg"], 1);
});

test("diffMix reports enter/leave only for a stem crossing zero, and level for one that stayed audible", () => {
  const before = { a: 0, b: 1, c: 1 };
  const after = { a: 1, b: 0, c: 0.5 };
  const actions = diffMix(before, after).sort((x, y) => x.stem.localeCompare(y.stem));
  assert.deepEqual(actions, [
    { stem: "a", kind: "enter", level: 1 },
    { stem: "b", kind: "leave" },
    { stem: "c", kind: "level", level: 0.5 }
  ]);
});

test("diffMix reports nothing for a stem that didn't change, including one absent from both sides", () => {
  assert.deepEqual(diffMix({ a: 1 }, { a: 1 }), []);
  assert.deepEqual(diffMix({}, {}), []);
});

test("diffMix treats a missing key as 0 on either side", () => {
  assert.deepEqual(diffMix({ a: 1 }, {}), [{ stem: "a", kind: "leave" }]);
  assert.deepEqual(diffMix({}, { a: 1 }), [{ stem: "a", kind: "enter", level: 1 }]);
});
