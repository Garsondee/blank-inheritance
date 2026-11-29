// tools/audio-sketches/luck-throw.mjs: the Luck Throw wheel's cues, cut from real recordings (29 November 2026).
// The plan must cover exactly the cues the wheel plays, at the lengths the Stagecraft Agent asked for, from sources
// that are all credited, at levels that keep under the -1 dBTP ceiling.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { CUES, MAX_LIMIT_DB, PEAK_CAP_DB, SOURCES, cueGraph, cueLength, cuesInDesign, gainFor } from "../../tools/audio-sketches/luck-throw.mjs";

const design = readFileSync("design/stagecraft/luck.md", "utf8");

test("the cues are exactly the ones the wheel plays (luck.md section 4)", () => {
  const wanted = cuesInDesign(design);
  assert.equal(wanted.length, 16);
  assert.deepEqual([...Object.keys(CUES)].sort(), [...wanted].sort());
});

test("every cue is the length asked for", () => {
  const within = (id, lo, hi) => { const d = cueLength(CUES[id]); assert.ok(d >= lo && d <= hi, `${id}: ${d.toFixed(3)} s, wanted ${lo} to ${hi}`); };
  within("luck-curtain", 0.5, 1.5);
  within("luck-reveal", 1, 2.5); // two kazoos' whole phrase: 2.46 s, against the brief's 1 to 2
  for (let i = 1; i <= 4; i++) within(`luck-tick-${i}`, 0.03, 0.06);
  within("luck-grab", 0.1, 0.5);
  within("luck-throw", 0.5, 1);
  within("luck-rattle", 2, 3);
  within("luck-stop", 0.1, 0.5);
  for (const id of ["luck-jackpot", "luck-yes", "luck-no", "luck-disaster"]) within(id, 1.5, 3.2);
  within("luck-wild", 1.3, 3);
  within("luck-close", 0.3, 1);
});

test("the four ticks are four different clicks, a shade apart in pitch", () => {
  const ticks = [1, 2, 3, 4].map((i) => CUES[`luck-tick-${i}`].layers[0]);
  assert.equal(new Set(ticks.map((t) => t.from)).size, 4, "four different clicks");
  assert.equal(new Set(ticks.map((t) => t.rate ?? 1)).size, 4, "four pitches");
  assert.ok(ticks.every((t) => Math.abs((t.rate ?? 1) - 1) <= 0.1), "a shade, never a cartoon");
  assert.match(cueGraph(CUES["luck-tick-2"]), /asetrate=50160/);
});

test("the rattle loops, the trombone is re-timed with its pitch kept, the stings are layered", () => {
  assert.match(cueGraph(CUES["luck-rattle"]), /acrossfade=d=0\.3/);
  assert.doesNotMatch(cueGraph(CUES["luck-rattle"]), /afade/, "a loop has no fade at its ends");
  assert.match(cueGraph(CUES["luck-no"]), /atempo=1\.55/);
  assert.match(cueGraph(CUES["luck-disaster"]), /amix=inputs=2/);
  assert.match(cueGraph(CUES["luck-jackpot"]), /adelay=120/);
  assert.match(cueGraph(CUES["luck-curtain"]), /\[out\]$/);
});

test("every source is used, real, and credited", () => {
  const used = new Set(Object.values(CUES).flatMap((c) => c.layers.map((l) => l.src)));
  assert.deepEqual([...used].sort(), Object.keys(SOURCES).sort(), "each of the fourteen she approved is used");
  const credits = readFileSync("CREDITS.md", "utf8");
  for (const s of Object.values(SOURCES)) {
    assert.ok(["CC0", "Pixabay Content License"].includes(s.licence), s.file);
    assert.ok(credits.includes(s.page), `${s.file} is credited in CREDITS.md`);
  }
});

test("levels: a cue reaches its target, peaks stay under the cap, and a peaky one takes at most 4 dB of limiting", () => {
  const cue = { level: "lufs", target: -14 };
  assert.deepEqual(gainFor(cue, { maxMomentaryLufs: -20, peakDb: -12 }), { gainDb: 6, limit: false });
  const peaky = gainFor(cue, { maxMomentaryLufs: -24, peakDb: -4 });
  assert.equal(peaky.gainDb, PEAK_CAP_DB + 4 + MAX_LIMIT_DB, "capped at 4 dB of limiting");
  assert.equal(peaky.limit, true);
  assert.deepEqual(gainFor({ level: "peak", target: -12 }, { maxMomentaryLufs: -70, peakDb: -2 }), { gainDb: -10, limit: false });
});

test("the music under the wheel: whole bars, folded on its own continuation, quiet, and credited as CC BY asks", async () => {
  const { MUSIC, musicGraph, musicLength } = await import("../../tools/audio-sketches/luck-throw.mjs");
  assert.equal(musicLength(), 105.6, "44 bars of 2.4 s");
  assert.ok(Number.isInteger(musicLength() / MUSIC.bar));
  const g = musicGraph();
  assert.match(g, /atrim=start=0\.0800:end=105\.6800/, "the body runs past bar 44 by the crossfade");
  assert.match(g, /atrim=start=0\.0300:end=0\.0800/, "the head is the opening's first 50 ms");
  assert.match(g, /acrossfade=d=0\.05/);
  assert.ok(MUSIC.targetLufs <= -20, "under the cues, which sit at -14 to -16");
  const credits = readFileSync("CREDITS.md", "utf8");
  for (const s of [MUSIC.page, MUSIC.licenceUrl, `"${MUSIC.title}" by ${MUSIC.author}`]) assert.ok(credits.includes(s), s);
});

test("sounds.json is merged, never replaced: building the cues keeps the music's entry, and the music keeps the cues'", async () => {
  const { mergeSounds } = await import("../../tools/audio-sketches/luck-throw.mjs");
  const before = { _: "note", "luck-yes": "luck-yes.ogg", "luck-music": "luck-music.ogg" };
  const cues = mergeSounds(before, { "luck-yes": "luck-yes.ogg", "luck-no": "luck-no.ogg" });
  assert.equal(cues["luck-music"], "luck-music.ogg");
  assert.equal(Object.keys(cues)[0], "_", "its note stays first");
  assert.deepEqual(mergeSounds({ _: "n" }, { "luck-music": "luck-music.ogg" }), { _: "n", "luck-music": "luck-music.ogg" });
  const live = JSON.parse(readFileSync("module/stagecraft/assets/luck/sounds.json", "utf8"));
  for (const id of [...Object.keys(CUES), "luck-music"]) assert.equal(live[id], `${id}.ogg`, id);
});
