/**
 * The shared bar grid a dynamic-music set runs on (design/dynamic-music.md). Pure: numbers in, numbers out, no Web
 * Audio, no Foundry — foundry/music-engine.mjs is what actually calls `AudioBufferSourceNode#start`.
 *
 * Every stem of a set restarts counted from the very same `epoch` — the shared clock's own reading (seconds; the same
 * `game.time.serverTime / 1000` convention core/audio-director.mjs and Stagecraft's own routines already share) at
 * which the set's bar 0 fell. A stem whose own loop is `bars` bars long restarts every `bars` bars from that epoch, so
 * a 4-bar bass under an 8-bar melody restarts twice for every once the melody does, and the two never drift apart
 * because both are counted from the one shared number rather than from whenever each happened to start playing.
 *
 * `MUSIC_STEPS` (design's own "Hush, Hint, Undercurrent, Tension, Drive, Full" ladder) lives here, the single source
 * every other dynamic-music file — the pipeline's analyser included — reads rather than restating.
 */

export const BEATS_PER_BAR = 4;
export const MUSIC_STEPS = Object.freeze(["hush", "hint", "undercurrent", "tension", "drive", "full"]);

/** Seconds in one bar at this tempo. */
export const barDurationSec = (bpm) => (BEATS_PER_BAR * 60) / bpm;

/** Seconds in one full loop of a stem `bars` bars long. */
export const loopDurationSec = (bpm, bars) => barDurationSec(bpm) * bars;

/** How many whole loops of a `bars`-bar stem have played since `epoch`, as of time `t` — fractional: 1.5 is halfway through the second loop. Negative before the epoch. */
export function loopPositionAt(epoch, bpm, bars, t) {
  return (t - epoch) / loopDurationSec(bpm, bars);
}

/** The absolute (shared-clock) start time of loop iteration `k` (0, 1, 2, ...) of a `bars`-bar stem. */
export function loopStartTime(epoch, bpm, bars, k) {
  return epoch + k * loopDurationSec(bpm, bars);
}

/** Which iteration is current at time `t`, and how far into it (0..1) — the fraction of the buffer a late joiner must start partway through to land exactly where everyone else already is. */
export function loopPhaseAt(epoch, bpm, bars, t) {
  const pos = loopPositionAt(epoch, bpm, bars, t);
  const k = Math.floor(pos);
  return { iteration: k, u: pos - k, startTime: loopStartTime(epoch, bpm, bars, k) };
}

/**
 * Every iteration of a `bars`-bar stem's loop that starts within `[from, from + lookAheadSec)` — a look-ahead
 * scheduler's own question on each tick ("A Tale of Two Clocks": schedule a little ahead of actually needing it, on
 * the audio clock, never on a JS timer alone). Each entry is `{ iteration, when }`.
 */
export function iterationsInWindow(epoch, bpm, bars, from, lookAheadSec) {
  const dur = loopDurationSec(bpm, bars);
  const firstK = Math.ceil((from - epoch) / dur);
  const out = [];
  for (let k = firstK; ; k++) {
    const when = loopStartTime(epoch, bpm, bars, k);
    if (when >= from + lookAheadSec) break;
    out.push({ iteration: k, when });
  }
  return out;
}

/**
 * The next grid boundary, every `phraseBars` bars from `epoch`, at or after `from + minLeadSec` — where a mood, step
 * or score change is actually allowed to land, so every client switches on the same bar rather than each applying it
 * at its own "now" (design/dynamic-music.md's own half-second rule). A layer joining or leaving is `phraseBars: 1`
 * (the next bar); a mood, section or score change is a larger `phraseBars` (the next 4-bar phrase, say).
 */
export function nextChangeBoundary(epoch, bpm, phraseBars, from, minLeadSec = 0.5) {
  const dur = loopDurationSec(bpm, phraseBars);
  const earliest = from + minLeadSec;
  const k = Math.ceil((earliest - epoch) / dur);
  return epoch + k * dur;
}

/* -------------------------------------------- */
/*  The two clocks                               */
/* -------------------------------------------- */

/**
 * The mapping between this client's own audio clock (`ctx.currentTime`) and the shared clock, established once from
 * a single simultaneous reading of both: `origin` is the audio-clock time that corresponds to shared-clock time 0.
 */
export const clockOrigin = (sharedNow, audioNow) => audioNow - sharedNow;

/** A shared-clock time, translated to this client's own audio-clock time. */
export const audioTimeFor = (origin, sharedTime) => sharedTime + origin;

/** How far (seconds, signed) this client's mapping has drifted from a fresh simultaneous reading of both clocks. */
export const driftSec = (origin, sharedNow, audioNow) => audioNow - audioTimeFor(origin, sharedNow);

/** Is the drift past the resync threshold (40ms, design/dynamic-music.md's own number)? */
export const needsResync = (origin, sharedNow, audioNow, thresholdSec = 0.04) => Math.abs(driftSec(origin, sharedNow, audioNow)) > thresholdSec;

/**
 * A newly-joined (or just-resynced) client's own schedule for a `bars`-bar stem: the audio-clock time to call
 * `.start()` at (right now, on this client) and the offset into the buffer to start from, so it begins already
 * `offset` seconds into the iteration everyone else is already hearing, rather than restarting the loop from its top.
 */
export function catchUpStart(epoch, bpm, bars, sharedNow, audioNow) {
  const { u } = loopPhaseAt(epoch, bpm, bars, sharedNow);
  return { when: audioNow, offset: u * loopDurationSec(bpm, bars) };
}
