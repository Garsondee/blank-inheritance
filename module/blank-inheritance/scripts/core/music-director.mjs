/**
 * The dynamic-music world state (design/dynamic-music.md): one shared score/mood/step, written by a GM and read by
 * every client from the same world setting (`musicState`), so every screen schedules from the same numbers. Pure:
 * the shape, and what a GM's request turns it into. foundry/music-director.mjs is the settings read/write.
 *
 *   score      which set is playing (a slug into data/audio/music/analysis.json), or null (nothing playing)
 *   epoch      the shared clock's own time (seconds) of this score's bar 0 — core/music-transport.mjs's own convention
 *   bpm        the score's own tempo, carried here so a client never has to look it up before it can schedule
 *   mood/step  the TARGET mood and step — what is playing once `changeAt` has passed
 *   fromMood/fromStep   what was playing just before this request, kept so a client reading the state BEFORE
 *                       changeAt arrives knows to keep playing that, not the target early (activeMoodStep() below
 *                       is the one place this is worked out, so nobody else has to re-derive it)
 *   changeAt   the shared-clock time mood/step actually takes effect — before it, a client is still finishing
 *              fromMood/fromStep; at or after it, mood/step
 *   rev        a plain counter, bumped on every write, so a client can tell "a newer state arrived" from "the same
 *              one sent again" without comparing every field
 *   voices     leitmotifs (design/dynamic-music.md): fileName -> cardKey, fixed for the life of this score (set
 *              only when `score` itself changes) — a stem silences itself when its own card leaves the stage.
 *              Travels with the shared state, unlike presence/held, which every client already sees for itself
 *              from the scene Stagecraft is drawing and so are never written here.
 *   memory     cardKey -> fileName (the other way round from voices: a `voice` cue step names the CARD it wants
 *              to evoke, not the stem), the one stem that stands for an absent card or faction's own memory. Also
 *              fixed for the life of the score.
 *   remembering   the one cardKey, if any, the `voice`/`voice-stop` cue steps most recently asked every client to
 *              remember right now — rememberingCard() below, read back through `memory` above to find the actual
 *              stem. Not tied to a score's own life the way voices/memory are: it survives a mood/step change but
 *              resets to null the moment the score itself changes (there is no guarantee the new score's own
 *              `memory` map still has an entry for the same card).
 *   meeting    { score, mood, step } | null — "two themes meet" (design/dynamic-music.md): a SECOND set, layered
 *              over this one, its own stems retimed onto this score's grid by conform-music.mjs (the `meet` cue
 *              step's own write, meetingState() below). Only means anything alongside the SAME score it was set
 *              for — a conformed pair is conformed FOR a particular host, so this resets to null the moment the
 *              host score itself changes, the same as `remembering`.
 */

import { nextChangeBoundary } from "./music-transport.mjs";

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** How many bars a mood or step change is quantised to (design's own "the next 4-bar phrase" rule). A score change is never quantised: there is no old grid to stay in phase with. */
export const MOOD_PHRASE_BARS = 4;

export function emptyMusicState() {
  return { score: null, epoch: null, bpm: null, mood: "default", step: "hush", fromMood: "default", fromStep: "hush", changeAt: null, rev: 0, voices: {}, memory: {}, remembering: null, meeting: null };
}

/**
 * The next state after a GM's request. Changing `score` restarts everything from `now` (bar 0 of the new score is
 * now, immediately — there is no old grid left to land a change on, and nothing to transition FROM: the new mood/step
 * is already showing from the first instant). Changing only `mood` and/or `step` on the SAME score is quantised to
 * the next phrase boundary of the score's own bar grid (music-transport.mjs#nextChangeBoundary), and the state's
 * PREVIOUS mood/step is kept as `fromMood`/`fromStep` so a client reading the state before `changeAt` arrives still
 * knows what to actually play. `minLeadSec` is the same half-second rule every dynamic-music change already follows.
 */
export function requestChange(state, request, now, { phraseBars = MOOD_PHRASE_BARS, minLeadSec = 0.5 } = {}) {
  const s = state && typeof state === "object" ? state : emptyMusicState();
  const rev = (Number(s.rev) || 0) + 1;

  if ("score" in request && request.score !== s.score) {
    const mood = request.mood ?? "default";
    const step = request.step ?? "hush";
    return {
      score: request.score ?? null,
      epoch: request.score ? now : null,
      bpm: request.score ? (Number(request.bpm) || null) : null,
      mood,
      step,
      fromMood: mood,
      fromStep: step,
      changeAt: request.score ? now : null,
      rev,
      voices: request.score && isPlainObject(request.voices) ? request.voices : {},
      memory: request.score && isPlainObject(request.memory) ? request.memory : {},
      remembering: null,  // the new score's own memory map may not even have an entry for whoever this was
      meeting: null        // any conformed pair was conformed for the OLD host; it means nothing against a new one
    };
  }

  const next = { ...s, rev, fromMood: s.mood, fromStep: s.step };
  if ("mood" in request && request.mood !== undefined) next.mood = request.mood;
  if ("step" in request && request.step !== undefined) next.step = request.step;
  next.changeAt = Number.isFinite(s.epoch) && Number.isFinite(s.bpm) ? nextChangeBoundary(s.epoch, s.bpm, phraseBars, now, minLeadSec) : now;
  return next;
}

/**
 * The `voice`/`voice-stop` cue steps' own write: remember this card's own theme gently from now on, or null to let
 * it go. Starting a fresh memory voice needs no phrase boundary the way a mood/step change does — there is no
 * existing loop of that stem for every client to stay in phase with (the same reasoning foundry/music-engine.mjs's
 * own "a stem never yet heard starts at once" rule already follows) — so this is a plain, unquantised write, the
 * same shape as a score change rather than a mood/step one.
 */
export function rememberingCard(state, owner) {
  const s = state && typeof state === "object" ? state : emptyMusicState();
  return { ...s, rev: (Number(s.rev) || 0) + 1, remembering: typeof owner === "string" && owner ? owner : null };
}

/**
 * The `meet`/`meet-stop` cue steps' own write: layer this other set over the current score from now on (or clear
 * it, meet-stop). Unlike the main score's own mood/step, no quantised transition — a second, occasional layer
 * does not carry the same cost a misstep in the constantly-running main score would, so changing it is immediate.
 */
export function meetingState(score, mood = "default", step = "hush") {
  return typeof score === "string" && score ? { score, mood, step } : null;
}

/** Is `state` actually a score with something to schedule (an epoch and a tempo to count bars from)? */
export const isPlayable = (state) => !!state?.score && Number.isFinite(state.epoch) && Number.isFinite(state.bpm);

/** Which mood/step a client should actually be playing right now: the target once `changeAt` has passed, the previous one before it. */
export function activeMoodStep(state, now) {
  if (!state) return { mood: "default", step: "hush" };
  if (Number.isFinite(state.changeAt) && now < state.changeAt) return { mood: state.fromMood ?? state.mood, step: state.fromStep ?? state.step };
  return { mood: state.mood, step: state.step };
}
