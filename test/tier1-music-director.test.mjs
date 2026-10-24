// Tier 1 — the dynamic-music world state's own transitions (scripts/core/music-director.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { activeMoodStep, emptyMusicState, isPlayable, meetingState, rememberingCard, requestChange } from "../module/blank-inheritance/scripts/core/music-director.mjs";
import { nextChangeBoundary } from "../module/blank-inheritance/scripts/core/music-transport.mjs";

test("emptyMusicState plays nothing", () => {
  assert.deepEqual(emptyMusicState(), { score: null, epoch: null, bpm: null, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: null, rev: 0, voices: {}, memory: {}, remembering: null, meeting: null });
  assert.equal(isPlayable(emptyMusicState()), false);
  assert.equal(isPlayable(null), false);
});

test("requesting a score starts it immediately, bar 0 at now, no quantising: there is no old grid to land on", () => {
  const next = requestChange(emptyMusicState(), { score: "the-dragon", bpm: 87, mood: "default", step: "tension" }, 1000);
  assert.equal(next.score, "the-dragon");
  assert.equal(next.epoch, 1000);
  assert.equal(next.bpm, 87);
  assert.equal(next.mood, "default");
  assert.equal(next.step, "tension");
  assert.equal(next.fromMood, "default", "a fresh score has nothing to transition from: it is already showing");
  assert.equal(next.fromStep, "tension");
  assert.equal(next.changeAt, 1000);
  assert.equal(next.rev, 1);
  assert.equal(isPlayable(next), true);
});

test("requesting the same score again, with a different mood/step, is NOT a score change: it quantises instead", () => {
  const playing = { score: "the-dragon", epoch: 1000, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 1000, rev: 3 };
  const next = requestChange(playing, { score: "the-dragon", mood: "default", step: "full" }, 1010);
  assert.equal(next.epoch, 1000, "the epoch is untouched: this is still the same song, same bar 0");
  assert.equal(next.step, "full");
  assert.equal(next.fromStep, "hush", "what was playing a moment ago is kept, so an early reader still plays it");
  assert.equal(next.rev, 4);
  assert.equal(next.changeAt, nextChangeBoundary(1000, 120, 4, 1010, 0.5));
});

test("clearing the score (null) stops everything, immediately, no quantising", () => {
  const playing = { score: "the-dragon", epoch: 1000, bpm: 120, mood: "default", step: "full", fromMood: "default", fromStep: "full", changeAt: 1000, rev: 1 };
  const next = requestChange(playing, { score: null }, 1050);
  assert.equal(next.score, null);
  assert.equal(next.epoch, null);
  assert.equal(next.bpm, null);
  assert.equal(next.changeAt, null);
  assert.equal(isPlayable(next), false);
  assert.equal(next.rev, 2);
});

test("a mood or step change on a playing score is quantised to the next phrase boundary of ITS OWN grid", () => {
  const playing = { score: "x", epoch: 0, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1 };
  const next = requestChange(playing, { step: "drive" }, 5, { phraseBars: 4 });
  // bar = 2s at 120 BPM; a 4-bar phrase = 8s grid: 0, 8, 16...; earliest allowed from t=5 with a 0.5s lead is 5.5 -> next grid line is 8
  assert.equal(next.changeAt, 8);
  assert.equal(next.step, "drive");
  assert.equal(next.mood, "default", "untouched when the request names only step");
});

test("a request naming only mood leaves step untouched, and vice versa", () => {
  const playing = { score: "x", epoch: 0, bpm: 120, mood: "default", step: "tension", fromMood: "default", fromStep: "tension", changeAt: 0, rev: 1 };
  const moodOnly = requestChange(playing, { mood: "chase" }, 1);
  assert.equal(moodOnly.mood, "chase");
  assert.equal(moodOnly.step, "tension");
  const stepOnly = requestChange(playing, { step: "full" }, 1);
  assert.equal(stepOnly.mood, "default");
  assert.equal(stepOnly.step, "full");
});

test("a mood/step change before any score has ever played lands immediately: there is nothing to quantise against", () => {
  const next = requestChange(emptyMusicState(), { step: "drive" }, 42);
  assert.equal(next.changeAt, 42);
});

test("leitmotifs (voices/memory) travel with a score change and survive a mood/step-only change", () => {
  const next = requestChange(emptyMusicState(), {
    score: "the-dragon", bpm: 87,
    voices: { "guzheng.wav": "manako" },
    memory: { "the-watcher": "theme-hint.wav" }
  }, 0);
  assert.deepEqual(next.voices, { "guzheng.wav": "manako" });
  assert.deepEqual(next.memory, { "the-watcher": "theme-hint.wav" });

  const after = requestChange(next, { step: "drive" }, 1);
  assert.deepEqual(after.voices, { "guzheng.wav": "manako" }, "untouched by a step-only change — there is no new score to reset them for");
  assert.deepEqual(after.memory, { "the-watcher": "theme-hint.wav" });
});

test("a score change with no voices/memory given resets both to empty — the PREVIOUS score's leitmotifs never leak into a new one", () => {
  const withVoices = requestChange(emptyMusicState(), { score: "the-dragon", bpm: 87, voices: { "guzheng.wav": "manako" } }, 0);
  const next = requestChange(withVoices, { score: "grand-master", bpm: 118 }, 1);
  assert.deepEqual(next.voices, {});
  assert.deepEqual(next.memory, {});
});

test("clearing the score (null) also clears voices/memory", () => {
  const withVoices = requestChange(emptyMusicState(), { score: "the-dragon", bpm: 87, voices: { "guzheng.wav": "manako" } }, 0);
  const cleared = requestChange(withVoices, { score: null }, 1);
  assert.deepEqual(cleared.voices, {});
  assert.deepEqual(cleared.memory, {});
});

test("rev counts up by exactly one on every request, score change or not", () => {
  let state = emptyMusicState();
  state = requestChange(state, { score: "a", bpm: 100 }, 0);
  assert.equal(state.rev, 1);
  state = requestChange(state, { step: "full" }, 1);
  assert.equal(state.rev, 2);
  state = requestChange(state, { score: "b", bpm: 90 }, 2);
  assert.equal(state.rev, 3);
});

test("requestChange never mutates the state it was given", () => {
  const playing = Object.freeze({ score: "x", epoch: 0, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1 });
  assert.doesNotThrow(() => requestChange(playing, { step: "full" }, 1));
});

test("activeMoodStep plays the TARGET once changeAt has passed", () => {
  const state = requestChange({ score: "x", epoch: 0, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1 }, { step: "full" }, 5);
  assert.deepEqual(activeMoodStep(state, state.changeAt - 0.01), { mood: "default", step: "hush" }, "a hair before changeAt: still the old step");
  assert.deepEqual(activeMoodStep(state, state.changeAt), { mood: "default", step: "full" }, "at changeAt: the new one");
  assert.deepEqual(activeMoodStep(state, state.changeAt + 10), { mood: "default", step: "full" });
});

test("activeMoodStep is sensible with no state at all", () => {
  assert.deepEqual(activeMoodStep(null, 0), { mood: "default", step: "hush" });
  assert.deepEqual(activeMoodStep(emptyMusicState(), 0), { mood: "default", step: "hush" });
});

test("rememberingCard sets or clears who is remembered, unquantised, bumping rev — nothing else moves", () => {
  const playing = { score: "x", epoch: 0, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1, voices: {}, memory: { "the-watcher": "theme-hint.wav" }, remembering: null };
  const remembered = rememberingCard(playing, "the-watcher");
  assert.equal(remembered.remembering, "the-watcher");
  assert.equal(remembered.rev, 2);
  assert.equal(remembered.mood, "default", "a memory voice touches nothing about the score itself");
  const forgotten = rememberingCard(remembered, null);
  assert.equal(forgotten.remembering, null);
  assert.equal(forgotten.rev, 3);
});

test("rememberingCard is sensible with no state at all, and ignores a non-string owner", () => {
  const next = rememberingCard(null, "the-watcher");
  assert.equal(next.remembering, "the-watcher");
  assert.equal(next.rev, 1);
  assert.equal(rememberingCard(next, "").remembering, null, "an empty string is the same as none");
  assert.equal(rememberingCard(next, 42).remembering, null);
});

test("a mood/step-only change carries `remembering` over untouched; a score change resets it (the new score's own memory map may not even name the same card)", () => {
  const remembered = rememberingCard({ score: "x", epoch: 0, bpm: 120, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1 }, "the-watcher");
  const afterStep = requestChange(remembered, { step: "full" }, 1);
  assert.equal(afterStep.remembering, "the-watcher");
  const afterScore = requestChange(remembered, { score: "the-dragon", bpm: 87 }, 1);
  assert.equal(afterScore.remembering, null);
});

test("meetingState sets or clears a layered second score, and is null for a non-string or empty one", () => {
  assert.deepEqual(meetingState("dbk-tciii-120-ki"), { score: "dbk-tciii-120-ki", mood: "default", step: "hush" });
  assert.deepEqual(meetingState("dbk-tciii-120-ki", "menace", "drive"), { score: "dbk-tciii-120-ki", mood: "menace", step: "drive" });
  assert.equal(meetingState(null), null);
  assert.equal(meetingState(""), null);
  assert.equal(meetingState(42), null);
});

test("a mood/step-only change carries `meeting` over untouched; a score change resets it (a conformed pair means nothing against a new host)", () => {
  const playing = { score: "dbk-tciii-118-grand-master", epoch: 0, bpm: 118, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: 0, rev: 1, meeting: meetingState("dbk-tciii-120-ki") };
  const afterStep = requestChange(playing, { step: "full" }, 1);
  assert.deepEqual(afterStep.meeting, meetingState("dbk-tciii-120-ki"));
  const afterScore = requestChange(playing, { score: "the-dragon", bpm: 87 }, 1);
  assert.equal(afterScore.meeting, null);
});
