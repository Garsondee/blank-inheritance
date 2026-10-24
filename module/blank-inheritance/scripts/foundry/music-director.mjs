/**
 * The dynamic-music world setting, the GM's own writes (design/dynamic-music.md; core/music-director.mjs owns the
 * shape and the transition rules). One world setting, `musicState`, read by every client (foundry/music-engine.mjs)
 * and written by a GM — any GM, the same relaxed-table doctrine the check console already settled on
 * (foundry/check-console.mjs §"WHERE THINGS LIVE": "a relaxed game with friends", not an "active GM" lock.
 */

import { emptyMusicState, meetingState, rememberingCard, requestChange } from "../core/music-director.mjs";

const MODULE_ID = "blank-inheritance";
const SETTING = "musicState";

/** HOOK is fired on every client (writer included — Foundry's own onChange does too) whenever musicState changes, so a desk strip or any other UI can redraw without needing a settings registration slot of its own (only one onChange may be registered per setting). */
export const HOOK = "blank-inheritance.music";

export function registerMusicDirectorSettings(onChange = () => {}) {
  game.settings.register(MODULE_ID, SETTING, {
    scope: "world",
    config: false,
    type: Object,
    default: emptyMusicState(),
    onChange: (value) => {
      onChange(value);
      Hooks.callAll(HOOK, value);
    }
  });
}

/** The world's own dynamic-music state right now. */
export function currentMusicState() {
  try {
    const stored = game.settings.get(MODULE_ID, SETTING);
    return stored && typeof stored === "object" ? stored : emptyMusicState();
  } catch {
    return emptyMusicState();
  }
}

const sharedNow = () => (globalThis.game?.time?.serverTime ?? Date.now()) / 1000;

/** GM only. Start a score (a slug into data/audio/music/analysis.json) at its own `bpm`: bar 0 is now, immediately. `mood`/`step` default to "default"/"hush". `voices`/`memory` are the leitmotif maps the soundscape authored (core/audio-director.mjs#resolveSoundscape) — omit them for a score with none. Resolves to the state written, or null if refused. */
export async function playScore(slug, bpm, { mood = "default", step = "hush", voices, memory } = {}) {
  if (!game.user?.isGM) return null;
  const next = requestChange(currentMusicState(), { score: slug, bpm, mood, step, voices, memory }, sharedNow());
  await game.settings.set(MODULE_ID, SETTING, next);
  return next;
}

/** GM only. Stop the music outright: score null, nothing scheduled by any client from the next read on. */
export async function stopScore() {
  if (!game.user?.isGM) return null;
  const next = requestChange(currentMusicState(), { score: null }, sharedNow());
  await game.settings.set(MODULE_ID, SETTING, next);
  return next;
}

/** GM only. Change the mood and/or the step of whatever is already playing; quantised to the next phrase boundary of the score's own bar grid, so every client switches on the same bar. Does nothing if nothing is playing. */
export async function setMoodStep({ mood, step } = {}) {
  if (!game.user?.isGM) return null;
  const state = currentMusicState();
  if (!state.score) return null;
  const request = {};
  if (mood !== undefined) request.mood = mood;
  if (step !== undefined) request.step = step;
  const next = requestChange(state, request, sharedNow());
  await game.settings.set(MODULE_ID, SETTING, next);
  return next;
}

/**
 * GM only. The `voice`/`voice-stop` cue steps' own write (core/music-director.mjs#rememberingCard): remember this
 * card's own theme gently from now on, or null (voice-stop) to let it go. Every client reads `remembering` back
 * off this same state (foundry/music-engine.mjs), the same way every client already reads mood/step/voices.
 */
export async function setRemembering(owner) {
  if (!game.user?.isGM) return null;
  const next = rememberingCard(currentMusicState(), owner);
  await game.settings.set(MODULE_ID, SETTING, next);
  return next;
}

/**
 * GM only. "Two themes meet" (design/dynamic-music.md), the layering half of it: layer `score` over whatever is
 * already playing, or null (meet-stop) to stop. music-meetings.mjs#meet is what decides whether this is the right
 * call to make at all (a conformed pair must actually exist) — this file only ever writes what it is told.
 */
export async function setMeeting(score, { mood, step } = {}) {
  if (!game.user?.isGM) return null;
  const next = { ...currentMusicState(), rev: (Number(currentMusicState().rev) || 0) + 1, meeting: meetingState(score, mood, step) };
  await game.settings.set(MODULE_ID, SETTING, next);
  return next;
}
