// The modular-music grouping and set-gain logic (tools/audio-pipeline/core/
// music-sets.mjs). Fixture filenames below are the REAL names in
// audio/in-tray/music/modular_music/, copied by hand rather than read off
// disk, so this test runs without the (gitignored) audio library present.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  barsFromDuration,
  compatibilityScore,
  groupStems,
  keyDistanceSemitones,
  keyRoot,
  parseStemFile,
  parseStemHead,
  referenceStemFor
} from "../../tools/audio-pipeline/core/music-sets.mjs";

const LA_TENTAZIONE = [
  "DBK_LI_109_acoustic_piano_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_acoustic_piano_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_songstarter_loop_bridge_la_tentazione_Emin.wav",
  "DBK_LI_109_songstarter_loop_chorus_la_tentazione_Emin.wav",
  "DBK_LI_109_songstarter_loop_prechorus_la_tentazione_Emin.wav",
  "DBK_LI_109_songstarter_loop_vers_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_bass_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_bass_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_counter_melody_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_counter_melody_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_pizzi_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_pizzi_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_staccato_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_ensemble_staccato_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_violin_melody_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_violin_melody_primary_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_violin_solo_obligato_loop_la_tentazione_Emin.wav",
  "DBK_LI_109_strings_violin_solo_primary_loop_la_tentazione_Emin.wav"
];

// The Dragon: a DBM pack with its own full mix, WITH and WITHOUT drums — the
// case that breaks a naive "common suffix of every file" grouping unless the
// "No Drums"/"No Bass" marker is stripped first.
const THE_DRAGON = [
  "DBM_TC_87_Bass_Loop_The_Dragon_Gmin.wav",
  "DBM_TC_87_Brass_Loop_Chords_The_Dragon_Gmin.wav",
  "DBM_TC_87_Brass_Loop_Melody_The_Dragon_Gmin.wav",
  "DBM_TC_87_Brass_One_Shot_The_Dragon_Gmin.wav",
  "DBM_TC_87_Drum_Loop_The_Dragon.wav", // no key at all: percussion is unpitched
  "DBM_TC_87_Flute_Loop_The_Dragon_Gmin.wav",
  "DBM_TC_87_Flute_Solo_One_Shot_The_Dragon_Gmin.wav",
  "DBM_TC_87_Guitar_Loop_The_Dragon_Gmin.wav",
  "DBM_TC_87_Guitar_Loop_Tremolo_The_Dragon_Gmin.wav",
  "DBM_TC_87_Guzheng_Loop_The_Dragon_Gmin.wav",
  "DBM_TC_87_Guzheng_One_Shot_The_Dragon_Gmin.wav",
  "DBM_TC_87_Music_One_Shot_The_Dragon_Gmin.wav",
  "DBM_TC_87_Music_One_Shot_The_Dragon_No_Drums_Gmin.wav",
  "DBM_TC_87_Piano_Loop_Main_The_Dragon_Gmin.wav",
  "DBM_TC_87_Piano_Loop_Melody_The_Dragon_Gmin.wav",
  "DBM_TC_87_Piano_Loop_Riff_The_Dragon_Gmin.wav",
  "DBM_TC_87_Piano_One_Shot_The_Dragon_Gmin.wav"
];

const STILL_OF_THE_NIGHT = [
  "DBK_VHSVIII_82_electric_guitar_low_still_of_the_night_A#min.wav",
  "DBK_VHSVIII_82_electric_guitar_melody_double_still_of_the_night_A#min.wav",
  "DBK_VHSVIII_82_synth_bass_shallow_still_of_the_night_A#min.wav"
];

// DBM_TC2's own pack puts a songstarter's section word AFTER the title
// instead of before it ("..._A_Heroes_Tale_Chorus_..."), unlike every other
// pack here — the real bug this fixture caught: a naive common-suffix would
// find NO common title at all, since the three songstarter files' very last
// word is "chorus"/"outro"/"verse" while the rest end in "tale". The complete
// 14-file pack is used (not a trimmed selection) because every file in it
// happens to carry "Loop" right before the title, which is a second, genuine
// limit of pure lexical matching worth keeping honest in the fixture: with
// nothing BUT "loop" ever differing in that position, "Loop" reads as part
// of the title too. The stems still land correctly in one set either way —
// this only affects the title's own display text, which a human can rename.
const A_HEROES_TALE = [
  "DBM_TC2_124_Bass_Synth_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Electric_Bass_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Electric_Guitar_Fx_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Electric_Guitar_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Erhu_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Flute_High_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Flute_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Low_Piano_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Piano_High_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Piano_Loop_A_Heroes_Tale_C#min.wav",
  "DBM_TC2_124_Songstarter_Loop_A_Heroes_Tale_Chorus_C#min.wav",
  "DBM_TC2_124_Songstarter_Loop_A_Heroes_Tale_Outro_C#min.wav",
  "DBM_TC2_124_Songstarter_Loop_A_Heroes_Tale_Verse_C#min.wav",
  "DBM_TC2_124_Yangqin_Loop_A_Heroes_Tale_C#min.wav"
];

const DOWNHILL = [
  "DBK_VHSVIII_127_songstarter_bridge_downhill_C#min.wav",
  "DBK_VHSVIII_127_synth_arp_downhill_C#min.wav",
  "DBK_VHSVIII_127_synth_bass_fat_downhill_C#min.wav"
];

test("parseStemHead finds the pack and BPM whatever shape the pack code is", () => {
  assert.deepEqual(parseStemHead("DBK_LI_109_acoustic_piano"), { pack: "DBK_LI", bpm: 109, rest: "acoustic_piano" });
  assert.deepEqual(parseStemHead("DBM_TC2_124_Electric_Bass_Loop"), { pack: "DBM_TC2", bpm: 124, rest: "Electric_Bass_Loop" });
  assert.deepEqual(parseStemHead("DBK_VHSVIII_82_electric_guitar"), { pack: "DBK_VHSVIII", bpm: 82, rest: "electric_guitar" });
  assert.equal(parseStemHead("not_a_stem_file_at_all"), null);
});

test("parseStemFile reads the key off the end and strips a No Drums/No Bass variant before it", () => {
  const withKey = parseStemFile("DBK_LI_109_strings_bass_primary_loop_la_tentazione_Emin.wav");
  assert.equal(withKey.key, "Em");
  assert.equal(withKey.bpm, 109);

  const sharp = parseStemFile("DBK_VHSVIII_82_electric_guitar_low_still_of_the_night_A#min.wav");
  assert.equal(sharp.key, "A#m");

  const noKey = parseStemFile("DBM_TC_87_Drum_Loop_The_Dragon.wav");
  assert.equal(noKey.key, null);

  const variant = parseStemFile("DBM_TC_87_Music_One_Shot_The_Dragon_No_Drums_Gmin.wav");
  assert.equal(variant.key, "Gm");
  assert.equal(variant.variant, "no-drums");
  assert.ok(variant.isFullMix, "still read as the full mix, just the no-drums edit of it");
});

test("groupStems finds La Tentazione as one 18-stem set from its common trailing words", () => {
  const sets = groupStems(LA_TENTAZIONE);
  assert.equal(sets.length, 1);
  assert.equal(sets[0].name, "la-tentazione");
  assert.equal(sets[0].title, "La Tentazione");
  assert.equal(sets[0].bpm, 109);
  assert.equal(sets[0].key, "Em");
  assert.equal(sets[0].stems.length, LA_TENTAZIONE.length);
  // role keeps every file distinct even though the set name is identical on all of them
  const roles = new Set(sets[0].stems.map((s) => s.role));
  assert.equal(roles.size, LA_TENTAZIONE.length, "every stem's role is unique within its set");
});

test("groupStems is not fooled by The Dragon's No Drums full-mix variant or its keyless drum loop", () => {
  const sets = groupStems(THE_DRAGON);
  assert.equal(sets.length, 1, "every file is still one set, not two");
  const set = sets[0];
  assert.equal(set.title, "The Dragon");
  assert.equal(set.key, "Gm", "the key comes from whichever stems carry one, skipping the keyless drum loop");
  assert.equal(set.stems.length, THE_DRAGON.length);
  const fullMixes = set.stems.filter((s) => s.isFullMix);
  assert.equal(fullMixes.length, 2, "the full mix and its No Drums edit both count as the full mix");
  assert.ok(fullMixes.some((s) => s.variant === "no-drums"));
  assert.ok(fullMixes.some((s) => !s.variant));
});

test("groupStems finds A Heroes Tale as one set even though its own songstarter puts the section word after the title, not before", () => {
  const sets = groupStems(A_HEROES_TALE);
  assert.equal(sets.length, 1, "one set, not split by the misplaced section word");
  const set = sets[0];
  assert.equal(set.stems.length, A_HEROES_TALE.length, "all 14 stems grouped, including every songstarter section");
  // "Loop" genuinely precedes the title on every single file of this pack, so
  // it reads as part of the title too — a known limit of lexical matching,
  // not a grouping error (see the fixture's own comment above).
  assert.equal(set.title, "Loop A Heroes Tale");
  const chorus = set.stems.find((s) => s.fileName.includes("Chorus"));
  assert.equal(chorus.section, "chorus");
  assert.equal(chorus.role, "songstarter-chorus", "the section word is still reassembled into its role from after the title");
  const erhu = set.stems.find((s) => s.fileName.startsWith("DBM_TC2_124_Erhu"));
  assert.equal(erhu.role, "erhu");
});

test("groupStems keeps Downhill and Still of the Night apart (same pack, different BPM)", () => {
  const sets = groupStems([...STILL_OF_THE_NIGHT, ...DOWNHILL]);
  assert.equal(sets.length, 2);
  const byTitle = Object.fromEntries(sets.map((s) => [s.title, s]));
  assert.equal(byTitle["Downhill"].bpm, 127);
  assert.equal(byTitle["Still Of The Night"].bpm, 82);
});

test("barsFromDuration confirms the spike gate's own numbers (109 BPM, 8 bars = 17.6147s)", () => {
  const bars = barsFromDuration(17.614679, 109);
  assert.equal(bars.bars, 8);
  assert.ok(Math.abs(bars.deltaSec) < 0.001);
});

test("barsFromDuration also confirms The Dragon's 4-bar loops at 87 BPM", () => {
  // measured directly off the real file with ffprobe: 11.034490s
  const bars = barsFromDuration(11.03449, 87);
  assert.equal(bars.bars, 4);
});

test("barsFromDuration refuses a length that is not a round bar count", () => {
  assert.equal(barsFromDuration(12.3, 109), null);
});

test("referenceStemFor prefers The Dragon's own full mix over everything else", () => {
  const stems = groupStems(THE_DRAGON)[0].stems;
  const ref = referenceStemFor(stems, () => -14);
  assert.equal(ref.isFullMix, true);
  assert.equal(ref.variant, null, "the plain full mix, not its No Drums edit");
});

test("referenceStemFor falls back to a songstarter's chorus, then any songstarter, then the loudest stem", () => {
  const chorusOnly = groupStems(["DBK_VHSVIII_127_songstarter_bridge_downhill_C#min.wav"])[0].stems;
  // no chorus in this tiny fixture, so it falls through to "any songstarter"
  assert.equal(referenceStemFor(chorusOnly, () => 0).section, "bridge");

  const noSongstarter = groupStems(STILL_OF_THE_NIGHT)[0].stems;
  const loudness = { "DBK_VHSVIII_82_electric_guitar_low_still_of_the_night_A#min.wav": -20, "DBK_VHSVIII_82_electric_guitar_melody_double_still_of_the_night_A#min.wav": -8, "DBK_VHSVIII_82_synth_bass_shallow_still_of_the_night_A#min.wav": -22 };
  const ref = referenceStemFor(noSongstarter, (s) => loudness[s.fileName]);
  assert.equal(ref.fileName, "DBK_VHSVIII_82_electric_guitar_melody_double_still_of_the_night_A#min.wav");
});

test("keyRoot reads sharps, flats and major/minor to the same pitch class, and is null without a key", () => {
  assert.equal(keyRoot("Em"), 4);
  assert.equal(keyRoot("C#m"), 1);
  assert.equal(keyRoot("Dbm"), 1, "C# and Db are the same key");
  assert.equal(keyRoot("Gmaj"), 7);
  assert.equal(keyRoot(null), null);
  assert.equal(keyRoot(""), null);
});

test("keyDistanceSemitones reads sharps, flats and major/minor the same way", () => {
  assert.equal(keyDistanceSemitones("Em", "Em"), 0);
  assert.equal(keyDistanceSemitones("C#m", "Dbm"), 0, "enharmonic spellings of the same note");
  assert.equal(keyDistanceSemitones("Em", "Gm"), 3);
  assert.equal(keyDistanceSemitones("Em", "Fm"), 1);
  assert.equal(keyDistanceSemitones(null, "Em"), null);
});

test("compatibilityScore finds the near pairs noted in design/dynamic-music.md and rejects a distant one", () => {
  const taiChi = { bpm: 80, key: "Em" };
  const redGates = { bpm: 82, key: "Em" };
  const dragon = { bpm: 87, key: "Gm" };
  const forHonor = { bpm: 60, key: "Fm" }; // exactly half Ki's 120 — a real tempo relationship, but not a close one
  assert.ok(compatibilityScore(taiChi, redGates) > 0.5, "2 BPM and the same key: a strong pair");
  assert.equal(compatibilityScore(dragon, forHonor), 0, "87 vs 60 BPM is far outside the tolerance");
  assert.equal(compatibilityScore(taiChi, forHonor), 0, "80 vs 60 BPM likewise");
});
