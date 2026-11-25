// When a cached measurement of a source must be taken again (25 November 2026, bi-c4h).
//
// Until 2026-11-24 the loudness parser stopped counting at a window of exact digital silence
// (core/ffmpeg-parse.mjs), so some cached readings decoded shorter than the file really is. The first rule only
// caught readings more than a second short; eleven tracks were 0.5 to 0.9 s short and kept their stale lengths,
// which verify then failed. Now any reading made by the old parser whose decoded length is off from the header by
// more than the tolerance, in either direction, is measured again.
//
// The line is 0.1 s (OLD_READING_TOLERANCE_SEC), tighter than the 0.25 s or 0.45 s verify allows a built file. A reading made by the current parser is never re-taken for
// its length alone, so a source whose header really lies (one MP3 here declares 358 s and holds 89) is measured once,
// not on every run.

/** The parser that cached readings are made with. 2: counts windows of digital silence ("nan"). */
export const PARSER_VERSION = 2;

/**
 * How far an old parser's decoded length may differ from the header before it is re-taken: 0.1 s, tighter than
 * verify's allowance, because a reading 0.42 s short (eva-3-20, an MP3) sat inside the lossy 0.45 s and kept its
 * stale length. Each old reading is re-taken at most once, so the tight line costs one re-measure, not one per run.
 */
export const OLD_READING_TOLERANCE_SEC = 0.1;

/** Verify's allowance for a built file's length: lossy headers round and decoders pad to whole frames. */
export function lengthToleranceSec(codec) {
  return codec && !/^(pcm_|flac|alac)/.test(codec) ? 0.45 : 0.25;
}

/** Whether a cached { probe, analysis, parser } reading must be measured again. */
export function isStale(cached) {
  if (!cached) return false;
  const decoded = cached.analysis?.decodedDurationSec;
  // decodedDurationSec was added after the first full run.
  if (decoded === undefined) return true;
  if ((cached.parser ?? 1) >= PARSER_VERSION) return false;
  const declared = Number(cached.probe?.durationSec);
  if (!Number.isFinite(declared) || !Number.isFinite(Number(decoded))) return false;
  return Math.abs(Number(decoded) - declared) > OLD_READING_TOLERANCE_SEC;
}
