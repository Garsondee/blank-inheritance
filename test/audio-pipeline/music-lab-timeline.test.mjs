// The Music Lab's case-study timeline compiler (tools/music-lab/core/timeline.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { compileGainTimeline, levelAt } from "../../tools/music-lab/core/timeline.mjs";

const SET = {
  bpm: 100,
  stems: [{ fileName: "bass.wav" }, { fileName: "melody.wav" }, { fileName: "drums.wav" }],
  moods: {
    default: { hush: ["bass.wav"], hint: [], undercurrent: ["melody.wav"], tension: [], drive: ["drums.wav"], full: [] }
  }
};

test("compileGainTimeline covers [0, durationSec) completely for every stem, with no gaps", () => {
  const { gainTimeline, durationSec } = compileGainTimeline(
    SET,
    [{ at: 0, mood: "default", step: "hush" }, { at: 10, mood: "default", step: "undercurrent" }, { at: 20, mood: "default", step: "drive" }],
    30
  );
  assert.equal(durationSec, 30);
  for (const fileName of Object.keys(gainTimeline)) {
    const segs = gainTimeline[fileName];
    assert.equal(segs[0].fromSec, 0);
    assert.equal(segs.at(-1).toSec, 30);
    for (let i = 1; i < segs.length; i++) assert.equal(segs[i].fromSec, segs[i - 1].toSec, `${fileName}: a gap before segment ${i}`);
  }
});

test("compileGainTimeline reflects the real step ladder: a stem builds on quieter steps, never replaced", () => {
  const { gainTimeline } = compileGainTimeline(
    SET,
    [{ at: 0, mood: "default", step: "hush" }, { at: 10, mood: "default", step: "drive" }],
    20
  );
  assert.equal(levelAt(gainTimeline["bass.wav"], 5), 1, "hush: bass only");
  assert.equal(levelAt(gainTimeline["melody.wav"], 5), 0);
  assert.equal(levelAt(gainTimeline["bass.wav"], 15), 1, "drive: bass still there");
  assert.equal(levelAt(gainTimeline["melody.wav"], 15), 1, "and undercurrent's melody, which drive builds on");
  assert.equal(levelAt(gainTimeline["drums.wav"], 15), 1);
});

test("compileGainTimeline respects presence and the held boost, exactly as targetMix does", () => {
  const ownership = { "melody.wav": "card-a" };
  const { gainTimeline } = compileGainTimeline(
    SET,
    [{ at: 0, mood: "default", step: "full", present: ["card-a"], held: "card-a" }],
    5,
    { ownership }
  );
  assert.ok(levelAt(gainTimeline["melody.wav"], 1) > 1, "held: boosted above its plain level");
});

test("compileGainTimeline refuses a timeline that doesn't start at 0", () => {
  assert.throws(() => compileGainTimeline(SET, [{ at: 5, mood: "default", step: "hush" }], 10));
});

test("levelAt is 0 outside every segment, including an empty list", () => {
  assert.equal(levelAt([], 5), 0);
  assert.equal(levelAt([{ fromSec: 0, toSec: 1, level: 1 }], 2), 0);
});
