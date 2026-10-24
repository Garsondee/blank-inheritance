/**
 * A case study's own script — named keyframes (mood, step, who is present/held) at specific times — compiled into
 * exact per-stem gain segments an offline mixer (or, eventually, a live one) can act on directly. Pure: no ffmpeg, no
 * files, no Web Audio. Built on the same targetMix()/MUSIC_STEPS the real engine uses (core/music-score.mjs), so a
 * case study proves the real logic, not a demo-only stand-in for it.
 */

import { targetMix } from "../../../module/blank-inheritance/scripts/core/music-score.mjs";

/**
 * @param {object} setDef   a set definition: { stems: [{ fileName, ... }], moods: { [name]: ladder } }
 * @param {Array} keyframes [{ at, mood, step, present?, held? }], `at` in seconds, sorted, first one at 0
 * @param {number} durationSec   the whole timeline's length — the last keyframe holds until here
 * @param {object} [opts]
 * @param {object} [opts.ownership]   fileName -> cardId, for present/held to actually matter
 * @returns {{ durationSec, gainTimeline: Object<string, Array<{fromSec,toSec,level}>> }} one stem's segments cover
 *   [0, durationSec) completely — a silent stretch is a segment at level 0, never a gap.
 */
export function compileGainTimeline(setDef, keyframes, durationSec, { ownership = {} } = {}) {
  const frames = [...(keyframes ?? [])].sort((a, b) => a.at - b.at);
  if (!frames.length || frames[0].at !== 0) throw new Error("a timeline's first keyframe must be at 0");
  const mixes = frames.map((kf) =>
    targetMix(setDef, { mood: kf.mood, step: kf.step }, { present: new Set(kf.present ?? []), held: kf.held ?? null, ownership })
  );
  const gainTimeline = {};
  for (const stem of setDef.stems ?? []) gainTimeline[stem.fileName] = [];
  for (let i = 0; i < frames.length; i++) {
    const fromSec = frames[i].at;
    const toSec = i + 1 < frames.length ? frames[i + 1].at : durationSec;
    if (toSec <= fromSec) continue;
    for (const stem of setDef.stems ?? []) gainTimeline[stem.fileName].push({ fromSec, toSec, level: mixes[i][stem.fileName] ?? 0 });
  }
  return { durationSec, gainTimeline };
}

/** The level a stem's own segments say at time `t` (0 before the first segment or after the last). */
export function levelAt(segments, t) {
  for (const s of segments ?? []) if (t >= s.fromSec && t < s.toSec) return s.level;
  return 0;
}
