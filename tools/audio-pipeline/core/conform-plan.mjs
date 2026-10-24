/**
 * Conform: a rubberband copy of one set's own stems at another set's tempo and key, for "two themes meet"
 * (design/dynamic-music.md) — the case music-score.mjs's targetMix() does not cover on its own, since two scores
 * never share a clock unless one is literally retimed onto the other's grid. Pure: every number here, ffmpeg args
 * included, is built from already-measured facts; tools/audio-pipeline/conform-music.mjs is the adapter that runs
 * them and writes real files.
 *
 * Only attempted for pairs close enough that stretching one onto the other stays convincing — tighter than
 * music-sets.mjs#compatibilityScore's own "worth noticing" thresholds (8% tempo, 4 semitones), since compatibility
 * is a hint for discovery and conform actually processes the audio. "About 4% in tempo, 2 semitones in key" is the
 * design's own figure for "near pairs," defaulted here as canConform's own tolerance.
 *
 * Made only for the pairs an authored file names (data/audio/music/conform-pairs.json, Ingram's own call, the same
 * doctrine as data/audio/music/sets/) — never every pair the matrix allows, since conforming is real work for a
 * real file, worth doing only where the story actually wants two themes able to meet.
 */

import { keyDistanceSemitones, keyRoot } from "./music-sets.mjs";

/** Round to a sane number of decimal places without the usual floating-point tail (1.0199999999 -> 1.02). */
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;

/**
 * Signed semitone shift (positive = pitch UP) from `from`'s key root to `to`'s own, the shorter way round the
 * chromatic circle — the direction keyDistanceSemitones' own plain magnitude leaves out, needed to point
 * rubberband's `pitch` ratio the right way. `null` if either key is missing.
 */
export function signedSemitoneShift(from, to) {
  const ra = keyRoot(from);
  const rb = keyRoot(to);
  if (ra === null || rb === null) return null;
  let d = (rb - ra) % 12;
  if (d > 6) d -= 12;
  if (d < -6) d += 12;
  return d;
}

/**
 * Is `a` close enough to `b` to conform convincingly? Both directions share one answer: the same tempo ratio and
 * semitone distance either way round, only the sign of the pitch shift flips (signedSemitoneShift above).
 * `{ ok: false, reason }` names the real mistake rather than just failing; `{ ok: true, tempoRatio, semitones }` on
 * success, both always non-negative (the shared, direction-free magnitude — planConformDirection below is where a
 * direction's own signed pitch ratio and sped-up-or-slowed-down tempo ratio are worked out).
 */
export function canConform(a, b, { maxTempoPct = 0.04, maxSemitones = 2 } = {}) {
  if (!Number.isFinite(a?.bpm) || !Number.isFinite(b?.bpm)) return { ok: false, reason: "a tempo is missing" };
  const tempoRatio = Math.abs(a.bpm - b.bpm) / Math.max(a.bpm, b.bpm);
  if (tempoRatio > maxTempoPct) return { ok: false, reason: `${round(tempoRatio * 100, 1)}% apart in tempo, over ${round(maxTempoPct * 100, 1)}%` };
  const semitones = keyDistanceSemitones(a?.key, b?.key);
  if (semitones === null) return { ok: false, reason: "a key is missing" };
  if (semitones > maxSemitones) return { ok: false, reason: `${semitones} semitones apart, over ${maxSemitones}` };
  return { ok: true, tempoRatio: round(tempoRatio, 4), semitones };
}

/**
 * The plan for retiming every one of `from`'s own loop stems (bars confirmed, the same filter analyse-music.mjs
 * itself applies) onto `to`'s own tempo and key — rubberband's own ratios, plus `from`'s own gain carried straight
 * across unchanged (a conformed stem is still that composer's own balance, just played on another grid, never
 * retuned to the host's). `{ ok: false, reason, fromSlug, toSlug }` when the pair is not close enough; see
 * canConform.
 */
export function planConformDirection(from, to, opts) {
  const check = canConform(from, to, opts);
  if (!check.ok) return { ok: false, reason: check.reason, fromSlug: from?.slug ?? null, toSlug: to?.slug ?? null };
  const tempoRatio = to.bpm / from.bpm;
  const semitones = signedSemitoneShift(from.key, to.key) ?? 0;
  const pitchRatio = 2 ** (semitones / 12);
  const stems = (from.stems ?? [])
    .filter((s) => Number.isFinite(s.bars))
    .map((s) => ({ fileName: s.fileName, bars: s.bars, expectedDurationSec: round((s.bars * 4 * 60) / to.bpm, 4) }));
  return {
    ok: true,
    fromSlug: from.slug,
    toSlug: to.slug,
    fromBpm: from.bpm,
    toBpm: to.bpm,
    tempoRatio: round(tempoRatio, 4),
    semitones,
    pitchRatio: round(pitchRatio, 5),
    gain: from.gain ?? { gainDb: 0, limitDb: null, silent: true },
    stems
  };
}

/** Both directions of an authored pair (data/audio/music/conform-pairs.json's own shape, `{ a, b }`): `a` retimed onto `b`'s grid, and `b` onto `a`'s — cheap to generate once the pair is already being processed, and either set could be the one already playing when the other's theme needs to visit. */
export function planConformPair(a, b, opts) {
  return [planConformDirection(a, b, opts), planConformDirection(b, a, opts)];
}

const dbToLinear = (db) => 10 ** (db / 20);

/**
 * ffmpeg args (array, never a shell string — see adapters/ffmpeg.mjs's own note) for one conform pass: rubberband's
 * own tempo+pitch stretch, then a small, self-contained copy of the resample/format/gain/encode tail every stem
 * already gets (encode-plan.mjs#ffmpegArgsFor) — copied rather than shared, so a change to the general asset
 * pipeline's own filters can never silently reshape conform's output underneath it.
 */
export function conformArgsFor(plan, inputPath, outputPath) {
  const layout = plan.channels === 1 ? "mono" : "stereo";
  const chain = [`rubberband=tempo=${plan.tempoRatio}:pitch=${plan.pitchRatio}`, "aresample=48000", `aformat=sample_fmts=flt:channel_layouts=${layout}`];
  if (plan.gainDb) chain.push(`volume=${plan.gainDb}dB`);
  if (plan.limitDb !== null && plan.limitDb !== undefined) {
    // Half a dB of margin under the ceiling, the same as the general pipeline: the limiter catches sample peaks,
    // and Opus decoding can add a little inter-sample overshoot on top.
    const limit = Math.max(0.0625, Math.min(1, dbToLinear(plan.limitDb - 0.5)));
    chain.push(`alimiter=limit=${limit.toFixed(4)}:attack=5:release=60:level=false:latency=true`);
  }
  return [
    "-hide_banner",
    "-nostats",
    "-y",
    "-i",
    inputPath,
    "-af",
    chain.join(","),
    "-map_metadata",
    "-1",
    "-c:a",
    "libopus",
    "-b:a",
    `${plan.bitrateK}k`,
    "-vbr",
    "on",
    "-compression_level",
    "10",
    "-application",
    "audio",
    "-f",
    "ogg",
    outputPath
  ];
}

/** The flat, per-stem shape conformArgsFor wants, merging one direction's own ratios/gain with one of its stems — encode-music.mjs#planFor's own pattern, a stem merged with its set. */
export function conformStemPlan(direction, stem, { bitrateK = 160, channels = 2 } = {}) {
  return {
    id: `${direction.fromSlug}-as-${direction.toSlug}/${stem.fileName}`,
    tempoRatio: direction.tempoRatio,
    pitchRatio: direction.pitchRatio,
    gainDb: direction.gain?.silent ? 0 : direction.gain?.gainDb ?? 0,
    limitDb: direction.gain?.limitDb ?? null,
    bitrateK,
    channels
  };
}
