// When a cached measurement of a source must be taken again (25 November 2026, bi-c4h).
//
// Until 2026-11-24 the loudness parser stopped counting at a window of exact digital silence
// (core/ffmpeg-parse.mjs), so some cached readings decoded shorter than the file really is. The first rule only
// caught readings more than a second short; eleven tracks were 0.5 to 0.9 s short and kept their stale lengths,
// which verify then failed. Now any reading made by the old parser whose decoded length is off from the header by
// more than the tolerance, in either direction, is measured again.
//
// The tolerance is the one verify allows a built file: 0.25 s for a lossless source, 0.45 s for a lossy one, whose
// header rounds and whose decoder pads to whole frames. A reading made by the current parser is never re-taken for
// its length alone, so a source whose header really lies (one MP3 here declares 358 s and holds 89) is measured once,
// not on every run.

/** The parser that cached readings are made with. 2: counts windows of digital silence ("nan"). */
export const PARSER_VERSION = 2;

/** How far a decoded length may differ from the header before a reading by the old parser is re-taken. */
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
  return Math.abs(Number(decoded) - declared) > lengthToleranceSec(cached.probe?.codec);
}
