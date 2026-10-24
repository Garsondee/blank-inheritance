/**
 * The modular music packs (`audio/in-tray/music/modular_music/`) are not single
 * tracks: every file of one song is a STEM, meant to be layered with its
 * siblings rather than normalised and played alone (design/dynamic-music.md).
 * This module is pure — filenames and already-measured facts (a file's own
 * decoded duration, its own loudness) in, grouped sets and a gain proposal
 * out. Nothing here touches ffmpeg or the filesystem; tools/audio-pipeline/
 * analyse-music.mjs is the adapter that does the measuring and writes the
 * generated analysis.
 *
 * Naming, as the vendors actually wrote it (checked against all 243 files):
 *
 *   <PACK>_<BPM>_<role words...>_[No Drums|No Bass]?_<SET NAME words...>_<KEY>?
 *
 *   DBK_LI_109_strings_bass_primary_loop_la_tentazione_Emin.wav
 *   DBM_TC_87_Music_One_Shot_The_Dragon_No_Drums_Gmin.wav
 *   DBM_TC_106_Percussion_Loop_Samurai.wav                      (no key: unpitched)
 *
 * The set name is never guessed from a word list — it is whatever trailing
 * run of words every file sharing a (pack, BPM) has IN COMMON, which works
 * because the set's own title is repeated verbatim across every one of its
 * files while the role words in front of it genuinely differ per file. A
 * "No Drums"/"No Bass" full-mix variant marker sits between the title and
 * the key and is stripped first, as its own small enumerable exception —
 * the same shape as classify.mjs's VENDOR_PREFIXES list.
 */

const KEY_RE = /^([a-g])(#|b)?(min|maj)$/;
const NO_VARIANT_RE = /^no[-_]?(drums|bass)$/;
/** The songstarter's own section names, as the packs spell them (one pack abbreviates "verse" to "vers"). */
export const SECTION_WORDS = Object.freeze(["intro", "verse", "vers", "prechorus", "chorus", "bridge", "outro", "interlude"]);

/** Lowercase words, splitting on underscores/spaces and camelCase boundaries. */
function wordsOf(stem) {
  return String(stem)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

/**
 * The pack code and BPM off the front of a filename stem (no extension). The
 * pack is every leading underscore-token up to, but not including, the first
 * token that is itself a bare 2-3 digit number — that number is the BPM,
 * shared by every stem of one song. `rest` is everything after it.
 */
export function parseStemHead(stem) {
  const m = String(stem).match(/^((?:[A-Za-z0-9]+_)+?)(\d{2,3})_(.+)$/);
  if (!m) return null;
  const bpm = Number(m[2]);
  if (!(bpm >= 40 && bpm <= 220)) return null;
  return { pack: m[1].replace(/_+$/, ""), bpm, rest: m[3] };
}

/** The key, read off the LAST word ("Emin", "C#min", "Dmaj"), and the words with it removed. Percussion often has none. */
function stripKey(words) {
  if (!words.length) return { key: null, words };
  const m = words[words.length - 1].match(KEY_RE);
  if (!m) return { key: null, words };
  const mode = m[3];
  return { key: `${m[1].toUpperCase()}${m[2] ?? ""}${mode === "maj" ? "" : "m"}`, words: words.slice(0, -1) };
}

/** A "No Drums" / "No Bass" marker on a DBM pack's full-mix file, read off the last two words. */
function stripVariant(words) {
  if (words.length < 2) return { variant: null, words };
  const last2 = words.slice(-2).join("-");
  if (!NO_VARIANT_RE.test(last2)) return { variant: null, words };
  return { variant: last2, words: words.slice(0, -2) };
}

/**
 * One file, understood on its own: its pack, BPM, key and variant, and what
 * role it plays (the `words` that are left once the key and variant are
 * stripped — this still includes the set's own title; `groupStems` is what
 * separates the two, once every file of the set is known).
 */
export function parseStemFile(fileName) {
  const stem = String(fileName).replace(/\.[^.]+$/, "");
  const head = parseStemHead(stem);
  if (!head) return null;
  const { key, words: afterKey } = stripKey(wordsOf(head.rest));
  const { variant, words } = stripVariant(afterKey);
  const isSongstarter = words.includes("songstarter");
  const isOneShot = words.includes("oneshot") || words.some((w, i) => w === "one" && words[i + 1] === "shot");
  const isFullMix = isOneShot && words.includes("music");
  const section = words.find((w) => SECTION_WORDS.includes(w)) ?? null;
  return { fileName, pack: head.pack, bpm: head.bpm, key, variant, words, isSongstarter, isOneShot, isFullMix, section };
}

/**
 * The longest run of words every one of these lists shares at its END — the
 * set's own title, since nothing else in these names repeats identically
 * across every stem of a song.
 */
function commonTrailingWordsOf(wordLists) {
  const shortest = Math.min(...wordLists.map((w) => w.length));
  let len = 0;
  for (; len < shortest; len++) {
    const word = wordLists[0][wordLists[0].length - 1 - len];
    if (wordLists.some((w) => w[w.length - 1 - len] !== word)) break;
  }
  return wordLists[0].slice(wordLists[0].length - len);
}

/**
 * Group filenames into sets (one per song): same pack and BPM, title found by
 * `commonTrailingWordsOf`. One pack (DBM_TC2) puts a songstarter's section
 * word AFTER the title instead of before it, where every other pack puts it
 * ("..._A_Heroes_Tale_Chorus_..." against DBK's own "..._loop_chorus_la_
 * tentazione_..."), which would otherwise break the title search for that
 * one file outright (its last word becomes "chorus", not the title) — so a
 * trailing section word is stripped per file before the title is searched
 * for, and each stem's `role` is reassembled from wherever the title run
 * actually sits in ITS OWN word list, trailing section word included if it
 * had one.
 */
export function groupStems(fileNames) {
  const parsed = fileNames.map(parseStemFile).filter(Boolean);
  const groups = new Map();
  for (const f of parsed) {
    const key = `${f.pack}\u0000${f.bpm}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  const sets = [];
  for (const groupFiles of groups.values()) {
    const forTitle = groupFiles.map((f) => {
      const last = f.words[f.words.length - 1];
      return SECTION_WORDS.includes(last) ? f.words.slice(0, -1) : f.words;
    });
    const nameWords = commonTrailingWordsOf(forTitle);
    const name = nameWords.join("-") || "untitled";
    const titleLen = nameWords.length;
    const key = groupFiles.find((f) => f.key)?.key ?? null;
    const slug = `${groupFiles[0].pack.toLowerCase().replace(/_/g, "-")}-${groupFiles[0].bpm}-${name}`;
    const stems = groupFiles.map((f, i) => {
      const titleStart = forTitle[i].length - titleLen;
      const role = [...f.words.slice(0, titleStart), ...f.words.slice(titleStart + titleLen)].join("-") || f.fileName;
      return { fileName: f.fileName, role, section: f.section, isSongstarter: f.isSongstarter, isOneShot: f.isOneShot, isFullMix: f.isFullMix, variant: f.variant, key: f.key };
    });
    sets.push({ slug, name, title: nameWords.map((w) => w[0].toUpperCase() + w.slice(1)).join(" "), pack: groupFiles[0].pack, bpm: groupFiles[0].bpm, key, stems });
  }
  sets.sort((a, b) => a.slug.localeCompare(b.slug));
  return sets;
}

/**
 * Does a duration (seconds) match an authored bar count at this BPM, within a
 * sample or two of slop at 48kHz (a touch over a tenth of a percent — looser
 * than that and a 16-bar stem could be mistaken for 15)? `null` means no
 * round bar count fits: worth a human's eye.
 */
export function barsFromDuration(durationSec, bpm, candidates = [1, 2, 4, 8, 16, 32], toleranceFraction = 0.0015) {
  if (!(durationSec > 0) || !(bpm > 0)) return null;
  const secPerBar = (4 * 60) / bpm;
  let best = null;
  for (const bars of candidates) {
    const expectedSec = bars * secPerBar;
    const err = Math.abs(durationSec - expectedSec) / expectedSec;
    if (err <= toleranceFraction && (best === null || err < best.err)) best = { bars, expectedSec, err };
  }
  if (!best) return null;
  return { bars: best.bars, expectedSec: Math.round(best.expectedSec * 1000) / 1000, deltaSec: Math.round((durationSec - best.expectedSec) * 1000) / 1000 };
}

/**
 * Which one stem speaks for a whole set's level. A composer balances stems
 * against each other once, at the mix — normalising each stem to its OWN
 * loudness would throw that balance away, so exactly one stem's measured
 * loudness decides the gain applied to every stem in the set.
 *
 * Preference order: the DBM packs' own full, mixed-down arrangement (their
 * "Music One Shot" file, unvaried) > a songstarter's chorus section (the
 * fullest a songstarter names) > any songstarter section > the single
 * loudest stem measured, so every set — even a DBK pack with no full mix —
 * still gets a real reference.
 */
export function referenceStemFor(stems, loudnessOf) {
  const fullMix = stems.find((s) => s.isFullMix && !s.variant);
  if (fullMix) return fullMix;
  const chorus = stems.find((s) => s.isSongstarter && s.section === "chorus");
  if (chorus) return chorus;
  const anySongstarter = stems.find((s) => s.isSongstarter);
  if (anySongstarter) return anySongstarter;
  let loudest = null;
  let loudestVal = -Infinity;
  for (const s of stems) {
    const v = loudnessOf(s);
    if (Number.isFinite(v) && v > loudestVal) {
      loudestVal = v;
      loudest = s;
    }
  }
  return loudest ?? stems[0] ?? null;
}

/**
 * How well two sets could be layered together when their themes meet on
 * stage (design/dynamic-music.md's "two themes meet"): close in tempo (within
 * `maxTempoPct`) and close in key (within `maxSemitones` on the circle of
 * fifths' nearer neighbour, not just a bare chromatic distance, since a fifth
 * apart reads as compatible to the ear and a plain semitone count would call
 * it nearly as foreign as a tritone). 1 is identical, 0 is not close enough to
 * try conforming; nearer sets just need a smaller rubberband stretch/shift.
 *
 * This is a tempo-and-key proximity score, not a harmonic or rhythmic
 * analysis — real chroma-based compatibility (does the FEEL of two themes
 * actually sit together, not just their numbers) is deliberately deferred;
 * see design/dynamic-music.md's "deliberately not built" section.
 */
export function compatibilityScore(a, b, { maxTempoPct = 0.08, maxSemitones = 4 } = {}) {
  if (!Number.isFinite(a?.bpm) || !Number.isFinite(b?.bpm)) return 0;
  const tempoRatio = Math.abs(a.bpm - b.bpm) / Math.max(a.bpm, b.bpm);
  if (tempoRatio > maxTempoPct) return 0;
  const semis = keyDistanceSemitones(a.key, b.key);
  if (semis === null || semis > maxSemitones) return semis === null ? 0 : 0;
  const tempoScore = 1 - tempoRatio / maxTempoPct;
  const keyScore = 1 - semis / Math.max(1, maxSemitones);
  return Math.round(((tempoScore + keyScore) / 2) * 100) / 100;
}

const NOTE_INDEX = Object.freeze({ c: 0, "c#": 1, db: 1, d: 2, "d#": 3, eb: 3, e: 4, f: 5, "f#": 6, gb: 6, g: 7, "g#": 8, ab: 8, a: 9, "a#": 10, bb: 10, b: 11 });

/** A key's root as a pitch class 0 (C) to 11 (B); enharmonic spellings agree, mode (min/maj) is ignored. `null` if `key` is missing or not one of the parsed forms. */
export function keyRoot(key) {
  if (!key) return null;
  const idx = NOTE_INDEX[String(key).toLowerCase().replace(/m(in|aj)?$/, "")];
  return Number.isFinite(idx) ? idx : null;
}

/** Semitone distance between two keys' roots, shortest way round the chromatic circle; mode (min/maj) is ignored. `null` if either key is missing. */
export function keyDistanceSemitones(a, b) {
  const ra = keyRoot(a);
  const rb = keyRoot(b);
  if (ra === null || rb === null) return null;
  const d = Math.abs(ra - rb) % 12;
  return Math.min(d, 12 - d);
}
