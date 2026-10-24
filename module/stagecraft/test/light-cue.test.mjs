// Reading a live lighting cue against the shared clock (core/light-cue.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { cueProgress, cueSettled, cueToPlay, liveLook, liveLookWithEffect } from "../scripts/core/light-cue.mjs";
import { BUILT_IN_LOOKS, identityLook, mixLooks } from "../scripts/core/looks.mjs";

test("cueProgress: no cue, or no t0, is fully settled (the identity look, nothing to fade)", () => {
  assert.equal(cueProgress(null, 10), 1);
  assert.equal(cueProgress({}, 10), 1);
});

test("cueProgress: a snap (fade 0) is instantly at 1 once t0 has passed, and 0 before it", () => {
  assert.equal(cueProgress({ t0: 10, fade: 0 }, 9.99), 0);
  assert.equal(cueProgress({ t0: 10, fade: 0 }, 10), 1);
  assert.equal(cueProgress({ t0: 10, fade: 0 }, 50), 1);
});

test("cueProgress: a timed fade moves linearly from 0 to 1 and clamps outside it", () => {
  const cue = { t0: 100, fade: 30 };
  assert.equal(cueProgress(cue, 90), 0);
  assert.equal(cueProgress(cue, 100), 0);
  assert.equal(cueProgress(cue, 115), 0.5);
  assert.equal(cueProgress(cue, 130), 1);
  assert.equal(cueProgress(cue, 999), 1);
});

test("liveLook with no cue at all is the identity look", () => {
  assert.deepEqual(liveLook(null, [], 0), identityLook());
});

test("liveLook resolves from/to by id against the built-in library and crossfades between them", () => {
  const cue = { from: "as-painted", to: "night", t0: 10, fade: 10 };
  assert.deepEqual(liveLook(cue, [], 0), identityLook());
  assert.deepEqual(liveLook(cue, [], 10), identityLook());
  assert.deepEqual(liveLook(cue, [], 15), mixLooks(identityLook(), BUILT_IN_LOOKS.night.look, 0.5));
  assert.deepEqual(liveLook(cue, [], 25), BUILT_IN_LOOKS.night.look);
});

test("liveLook resolves an inline look object as-is, not as an id", () => {
  const snapshot = BUILT_IN_LOOKS.storm.look;
  const cue = { from: snapshot, to: "as-painted", t0: 0, fade: 10 };
  assert.deepEqual(liveLook(cue, [], 0), snapshot);
});

test("liveLook falls back to an unknown id as the identity look, never throwing", () => {
  const cue = { from: "not-a-real-id", to: "not-a-real-id-either", t0: 0, fade: 0 };
  assert.deepEqual(liveLook(cue, [], 1), identityLook());
});

test("cueSettled agrees with cueProgress reaching 1", () => {
  const cue = { t0: 0, fade: 10 };
  assert.equal(cueSettled(cue, 5), false);
  assert.equal(cueSettled(cue, 10), true);
  assert.equal(cueSettled(null, 5), true);
});

test("liveLookWithEffect reports 0 when the look names no effect, and a live value when it does", () => {
  const noEffect = { from: "as-painted", to: "as-painted", t0: 0, fade: 0 };
  assert.equal(liveLookWithEffect(noEffect, [], 1).effectStrength, 0);

  const fireCue = { from: "dusk", to: "storm", t0: 0, fade: 0 }; // storm carries "lightning"
  const { look, effectStrength } = liveLookWithEffect(fireCue, [], 1);
  assert.equal(look.effect, "lightning");
  assert.ok(effectStrength >= 0 && effectStrength <= 1);
});

test("liveLookWithEffect reports 0 for a player with Stagecraft's calm setting on, whatever is playing", () => {
  const stormCue = { from: "storm", to: "storm", t0: 0, fade: 0 };
  assert.equal(liveLookWithEffect(stormCue, [], 1, { calm: true }).effectStrength, 0);
  assert.equal(liveLookWithEffect(stormCue, [], 1, { calm: false }).look.effect, "lightning");
});

test("cueToPlay bakes the exact current blend as an inline `from`, so GO mid-fade never jumps backward", () => {
  const firstCue = { from: "as-painted", to: "night", t0: 0, fade: 20 };
  const halfway = liveLook(firstCue, [], 10); // exactly between as-painted and night
  const secondCue = cueToPlay(firstCue, [], "storm", 10, { fade: 5, rev: 2 });
  assert.deepEqual(secondCue.from, halfway, "the new cue starts from exactly what was showing, not from the interrupted cue's own 'from'");
  assert.equal(secondCue.to, "storm");
  assert.equal(secondCue.t0, 10);
  assert.equal(secondCue.fade, 5);
  assert.equal(secondCue.rev, 2);
  // and the moment the second cue starts, nothing visibly jumped
  assert.deepEqual(liveLook(secondCue, [], 10), halfway);
});

test("cueToPlay with no previous cue starts from the identity look", () => {
  const cue = cueToPlay(null, [], "night", 0, { fade: 10 });
  assert.deepEqual(cue.from, identityLook());
});
