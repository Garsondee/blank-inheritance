// bi-c4h's two regressions (25 November 2026): stale cached lengths under a second short were never re-measured,
// and three files came out over the -1 dBTP ceiling (a surround fold-down, a loop, Opus overshoot on a clipped
// voice) because the planner judges peaks on the source. Each test is one of the real cases.

import { test } from "node:test";
import assert from "node:assert/strict";

import { peakCorrection, planEncode, secondPassCorrection } from "../../tools/audio-pipeline/core/encode-plan.mjs";
import { PARSER_VERSION, isStale, lengthToleranceSec } from "../../tools/audio-pipeline/core/stale.mjs";

const reading = (decoded, declared, extra = {}) => ({ probe: { durationSec: declared, codec: "pcm_s24le" }, analysis: { decodedDurationSec: decoded }, ...extra });

test("a cached reading 0.6 s short, by the old parser, is measured again; a sound one is not", () => {
  assert.equal(isStale(reading(30.072, 30.672)), true, "hospital-life-support-48's shape");
  assert.equal(isStale(reading(30.672 + 0.6, 30.672)), true, "long counts too");
  assert.equal(isStale(reading(30.6, 30.672)), false, "within 0.1 s");
  assert.equal(isStale({ ...reading(30, 30.672), probe: { durationSec: 30.672, codec: "mp3" } }), true);
  assert.equal(isStale({ ...reading(144.7, 145.124), probe: { durationSec: 145.124, codec: "mp3" } }), true, "eva-3-20: an MP3 0.42 s off, inside verify's 0.45 s, is re-taken");
  assert.equal(isStale({ probe: { durationSec: 30 }, analysis: {} }), true, "no decoded length at all");
  assert.equal(isStale(null), false);
});

test("a reading by the current parser is never re-taken for its length, so a lying header is measured once", () => {
  assert.equal(isStale(reading(89, 358, { parser: PARSER_VERSION })), false);
  assert.equal(isStale(reading(89, 358)), true);
  assert.equal(lengthToleranceSec("flac"), 0.25);
  assert.equal(lengthToleranceSec("mp3"), 0.45);
});

const asset = { id: "dark-lair-80", kind: "ambience", loop: true };
const probe = { lossless: true, channels: 6, durationSec: 150.043, bitRate: 13824000 };
const analysis = { integratedLufs: -22.7, truePeakDbtp: -3.5, maxShortTermLufs: -18, maxMomentaryLufs: -15, decodedDurationSec: 150.1 };

test("an encode over the ceiling is caught, and the correction brings it under the encode ceiling", () => {
  assert.equal(peakCorrection({ truePeakDbtp: 0.2 }), -2.5, "dark-lair-80 came out at +0.2 dBTP");
  assert.equal(peakCorrection({ truePeakDbtp: -1.4 }), 0, "between the encode ceiling and the library's: left alone");
  assert.equal(peakCorrection({ truePeakDbtp: -0.6 }, { previous: -2.5 }), -4.2, "a second overshoot adds to the first");
  assert.equal(peakCorrection({ truePeakDbtp: -3 }, { previous: -2.5 }), -2.5, "a correction that worked is kept");
  assert.equal(peakCorrection({}), 0);
});

test("the corrected plan turns the gain down, and the limiter's ceiling with it, as a planned shortfall", () => {
  const plain = planEncode({ asset, probe, analysis });
  const fixed = planEncode({ asset, probe, analysis, peakCorrectionDb: -2.5 });
  assert.equal(fixed.gainDb, Math.round((plain.gainDb - 2.5) * 10) / 10);
  assert.equal(fixed.peakCorrectionDb, -2.5);
  assert.equal(fixed.shortfallDb, Math.round(((plain.shortfallDb || 0) + 2.5) * 10) / 10);
  assert.notEqual(fixed.hash, plain.hash, "a new plan, so the file is built again");
  assert.equal(fixed.baseHash, plain.baseHash, "the same base plan, so the correction is carried to later runs");
  assert.equal("peakCorrectionDb" in plain, false, "plans without it keep their old hashes");
  // Its loudness, 2.5 dB under target, is what was planned: no second pass tries to win it back.
  assert.equal(secondPassCorrection(fixed, { integratedLufs: -24 - 2.5 }), 0);

  const limited = { ...analysis, integratedLufs: -26, truePeakDbtp: 0.9 }; // brs-casino-amb-wide-3: limited already
  const a = planEncode({ asset, probe, analysis: limited });
  const b = planEncode({ asset, probe, analysis: limited, peakCorrectionDb: -2.3 });
  assert.equal(a.limitDb, -2);
  assert.equal(b.limitDb, -4.3, "the limiter's ceiling falls with the gain");
});
