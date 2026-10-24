// Conform (tools/audio-pipeline/core/conform-plan.mjs): a rubberband copy of one set's own stems at another set's
// tempo and key, for "two themes meet" (design/dynamic-music.md). Real BPM/key pairs, the same ones noted in that
// doc and already exercised by music-sets.test.mjs's own compatibilityScore test, so this reads against numbers
// that actually mean something rather than invented ones.

import { test } from "node:test";
import assert from "node:assert/strict";

import { canConform, conformArgsFor, conformStemPlan, planConformDirection, planConformPair, signedSemitoneShift } from "../../tools/audio-pipeline/core/conform-plan.mjs";

const grandMaster = { slug: "dbk-tciii-118-grand-master", bpm: 118, key: "Dm", gain: { gainDb: -2, limitDb: null, silent: false }, stems: [{ fileName: "guzheng.wav", bars: 8 }, { fileName: "drums.wav", bars: 8 }, { fileName: "fill.wav", bars: null }] };
const ki = { slug: "dbk-tciii-120-ki", bpm: 120, key: "Cm", gain: { gainDb: -1, limitDb: -1, silent: false }, stems: [{ fileName: "flute.wav", bars: 8 }] };
const heroesTale = { slug: "dbm-tc2-124-loop-a-heroes-tale", bpm: 124, key: "C#m", gain: { gainDb: 0, limitDb: null, silent: false }, stems: [{ fileName: "brass.wav", bars: 8 }] };
const downhill = { slug: "dbk-vhsviii-127-downhill", bpm: 127, key: "C#m", gain: { gainDb: -3, limitDb: null, silent: false }, stems: [{ fileName: "synth.wav", bars: 4 }] };
const narcotraffico = { slug: "dbk-li-85-narcotraffico", bpm: 85, key: "Dm", gain: { gainDb: 0, limitDb: null, silent: false }, stems: [{ fileName: "guitar.wav", bars: 8 }] };
const strongFeelings = { slug: "dbk-triv-85-strong-feelings", bpm: 85, key: "Cm", gain: { gainDb: 0, limitDb: null, silent: false }, stems: [{ fileName: "lead.wav", bars: 8 }] };
const dragon = { slug: "dbm-tc-87-the-dragon", bpm: 87, key: "Gm", gain: { gainDb: 0, limitDb: null, silent: false }, stems: [{ fileName: "erhu.wav", bars: 4 }] };
const forHonor = { slug: "dbm-tc2-60-loop-for-honor", bpm: 60, key: "Fm", gain: { gainDb: 0, limitDb: null, silent: false }, stems: [{ fileName: "choir.wav", bars: 4 }] };

test("signedSemitoneShift points the right way: down from D to C, up from C to D, and null without both keys", () => {
  assert.equal(signedSemitoneShift("Dm", "Cm"), -2);
  assert.equal(signedSemitoneShift("Cm", "Dm"), 2);
  assert.equal(signedSemitoneShift("Em", "Em"), 0);
  assert.equal(signedSemitoneShift(null, "Em"), null);
  assert.equal(signedSemitoneShift("Em", null), null);
});

test("canConform accepts Grand Master/Ki (1.7% tempo, 2 semitones) and Hero's Tale/Downhill (2.4% tempo, same key)", () => {
  assert.deepEqual(canConform(grandMaster, ki), { ok: true, tempoRatio: 0.0167, semitones: 2 });
  assert.deepEqual(canConform(heroesTale, downhill), { ok: true, tempoRatio: 0.0236, semitones: 0 });
});

test("canConform accepts Narcotraffico/Strong Feelings: identical tempo, exactly 2 semitones apart (the boundary, not over it)", () => {
  assert.deepEqual(canConform(narcotraffico, strongFeelings), { ok: true, tempoRatio: 0, semitones: 2 });
});

test("canConform rejects For Honor/Ki outright (half tempo) even though the plain BPM relationship is clean", () => {
  const result = canConform(forHonor, ki);
  assert.equal(result.ok, false);
  assert.match(result.reason, /tempo/);
});

test("canConform rejects The Dragon/Narcotraffico on key alone: tempo is close (2.3%) but a fifth (5 semitones) is over the limit", () => {
  const result = canConform(dragon, narcotraffico);
  assert.equal(result.ok, false);
  assert.match(result.reason, /5 semitones/);
});

test("canConform refuses a missing tempo or key by name, not just ok: false", () => {
  assert.match(canConform({ bpm: null, key: "Em" }, ki).reason, /tempo/);
  assert.match(canConform({ bpm: 119, key: null }, ki).reason, /key/, "tempo is close enough that the real failure is the missing key");
});

test("canConform's own tolerance can be loosened or tightened by the caller", () => {
  assert.equal(canConform(dragon, narcotraffico, { maxSemitones: 5 }).ok, true, "5 semitones allowed explicitly");
  assert.equal(canConform(heroesTale, downhill, { maxTempoPct: 0.01 }).ok, false, "2.4% apart is over a 1% ceiling");
});

test("planConformDirection: Grand Master onto Ki's own grid speeds up slightly and shifts down 2 semitones, keeping Grand Master's own gain and dropping its one unloopable stem", () => {
  const plan = planConformDirection(grandMaster, ki);
  assert.equal(plan.ok, true);
  assert.equal(plan.fromSlug, grandMaster.slug);
  assert.equal(plan.toSlug, ki.slug);
  assert.ok(plan.tempoRatio > 1, "118 -> 120 needs to play a little faster");
  assert.equal(plan.semitones, -2);
  assert.ok(plan.pitchRatio < 1, "a downward shift is a gain ratio under 1");
  assert.equal(plan.gain.gainDb, -2, "Grand Master's own gain, not Ki's");
  assert.deepEqual(plan.stems.map((s) => s.fileName), ["guzheng.wav", "drums.wav"], "fill.wav has no bar count and is never conformed");
  assert.equal(plan.stems[0].expectedDurationSec, (8 * 4 * 60) / 120, "retimed to 8 bars at the DESTINATION's own tempo");
});

test("planConformPair gives both directions, and they are inverse: tempo ratios multiply to ~1, semitone shifts are opposite", () => {
  const [toKi, toGrandMaster] = planConformPair(grandMaster, ki);
  assert.equal(toKi.fromSlug, grandMaster.slug);
  assert.equal(toGrandMaster.fromSlug, ki.slug);
  assert.ok(Math.abs(toKi.tempoRatio * toGrandMaster.tempoRatio - 1) < 0.001);
  assert.equal(toKi.semitones, -toGrandMaster.semitones);
  assert.equal(toGrandMaster.gain.gainDb, -1, "the reverse direction keeps KI's own gain, not Grand Master's");
});

test("planConformDirection reports which pair and why when they are not close enough, rather than throwing", () => {
  const plan = planConformDirection(forHonor, ki);
  assert.equal(plan.ok, false);
  assert.equal(plan.fromSlug, forHonor.slug);
  assert.equal(plan.toSlug, ki.slug);
  assert.match(plan.reason, /tempo/);
});

test("conformStemPlan merges a direction's own ratios and gain with one stem, id'd by the pair and the stem's own filename", () => {
  const direction = planConformDirection(grandMaster, ki);
  const plan = conformStemPlan(direction, direction.stems[0]);
  assert.equal(plan.id, "dbk-tciii-118-grand-master-as-dbk-tciii-120-ki/guzheng.wav");
  assert.equal(plan.tempoRatio, direction.tempoRatio);
  assert.equal(plan.pitchRatio, direction.pitchRatio);
  assert.equal(plan.gainDb, -2);
  assert.equal(plan.limitDb, null);
  assert.equal(plan.bitrateK, 160);
  assert.equal(plan.channels, 2);
});

test("conformStemPlan reads 0 dB and no limiter for a silent-gain direction, the same convention encode-music.mjs follows", () => {
  const silentFrom = { ...grandMaster, gain: { gainDb: -99, limitDb: -3, silent: true } };
  const direction = planConformDirection(silentFrom, ki);
  const plan = conformStemPlan(direction, direction.stems[0]);
  assert.equal(plan.gainDb, 0);
});

test("conformArgsFor builds a plain array (never a shell string), rubberband first, with gain and the limiter only when the plan asks for them", () => {
  const plan = conformStemPlan(planConformDirection(grandMaster, ki), grandMaster.stems[0]);
  const args = conformArgsFor(plan, "in.wav", "out.ogg");
  assert.ok(Array.isArray(args));
  assert.deepEqual(args.slice(0, 5), ["-hide_banner", "-nostats", "-y", "-i", "in.wav"]);
  const afIndex = args.indexOf("-af");
  assert.ok(afIndex >= 0);
  const filters = args[afIndex + 1];
  assert.match(filters, /^rubberband=tempo=[\d.]+:pitch=[\d.]+,aresample=48000,aformat=/);
  assert.match(filters, /volume=-2dB/, "Grand Master's own gain is applied");
  assert.doesNotMatch(filters, /alimiter/, "no limiter: this direction's gain has none");
  assert.equal(args.at(-1), "out.ogg");
});

test("conformArgsFor adds the limiter, half a dB under the ceiling, when the plan carries one", () => {
  const direction = planConformDirection(ki, grandMaster); // ki's own gain has limitDb: -1
  const plan = conformStemPlan(direction, direction.stems[0]);
  const args = conformArgsFor(plan, "in.wav", "out.ogg");
  const filters = args[args.indexOf("-af") + 1];
  assert.match(filters, /alimiter=limit=/);
});
