/**
 * The dynamic-music engine, EVERY CLIENT (design/dynamic-music.md). Reads the world's shared `musicState`
 * (core/music-director.mjs's own shape) and schedules real stems on Foundry's own music AudioContext, bar-locked to
 * the shared clock (core/music-transport.mjs), through the SAME duck/bus/limiter chain playlist beds already use
 * (audio-engine.mjs#musicDestination) — so the GM's music fader, a sting's duck and the limiter already apply to it.
 *
 * Off by default (the `dynamicMusic` world setting): auto-sync deploys every change in this repo straight to the
 * live server, so nothing here should make a sound until a GM has actually turned it on.
 *
 * Leitmotifs (design/dynamic-music.md): `ownership` comes straight off the shared musicState (voices, set once per
 * score by whoever started it — core/audio-director.mjs#resolveSoundscape); `present` and `held` are both pushed in
 * by whoever is actually watching the stage (stagecraft-bridge.mjs, the one file allowed to know Stagecraft exists)
 * through setPresence() below, since this file must not gain any Foundry/Stagecraft awareness of its own — `held`
 * rides Stagecraft's own stagecraft.grab/drop hooks there, matched back to a card's voice key by the bridge's own
 * musicVoiceKeys flag. Deliberately NOT built here: memory's own filtered/reverbed playback (the `voice` cue step
 * that would trigger it) and cross-score meetings.
 */

import { AUDIO_ROOT } from "../core/audio-library.mjs";
import { dbToGain } from "../core/audio-mix.mjs";
import { activeMoodStep, isPlayable } from "../core/music-director.mjs";
import { targetMix } from "../core/music-score.mjs";
import { audioTimeFor, clockOrigin as makeClockOrigin, iterationsInWindow, needsResync } from "../core/music-transport.mjs";
import { fetchModuleJson } from "./io.mjs";
import { musicDestination } from "./audio-engine.mjs";
import { currentMusicState, registerMusicDirectorSettings } from "./music-director.mjs";

const MODULE_ID = "blank-inheritance";
const SETTING_ENABLED = "dynamicMusic";
const MUSIC_DIR = "data/campaign/audio/music";
const TICK_MS = 25;              // how often the scheduler looks ahead (the classic "two clocks" cadence)
const LOOKAHEAD_SEC = 0.2;       // how far ahead it schedules a loop's own next start
const RAMP_SEC = 0.08;           // how quickly a stem's own gain rides to its target level

const sharedNow = () => (globalThis.game?.time?.serverTime ?? Date.now()) / 1000;

async function fetchOptional(path, fallback) {
  try {
    return await fetchModuleJson(path);
  } catch (err) {
    console.log(`Blank Inheritance | dynamic music: ${path} not present (${err?.message ?? err})`);
    return fallback;
  }
}

/* -------------------------------------------- */
/*  Settings                                    */
/* -------------------------------------------- */

export function registerMusicEngineSettings() {
  game.settings.register(MODULE_ID, SETTING_ENABLED, {
    name: "BLANKINHERITANCE.Settings.DynamicMusic.Name",
    hint: "BLANKINHERITANCE.Settings.DynamicMusic.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: (on) => { if (on) installMusicEngine(); else uninstallMusicEngine(); }
  });
  registerMusicDirectorSettings(() => { if (engine.enabled) tick(); });
}

export const dynamicMusicEnabled = () => game.settings.get(MODULE_ID, SETTING_ENABLED) === true;

/* -------------------------------------------- */
/*  Engine state                                */
/* -------------------------------------------- */

const engine = {
  enabled: false,
  origin: null,       // the audio-clock <-> shared-clock mapping (music-transport.mjs#clockOrigin)
  tickHandle: null,
  loadedSlug: null,
  loadingSlug: null,
  setDef: null,        // { bpm, stems: [...], moods } for the currently loaded score
  gains: new Map(),    // fileName -> persistent GainNode
  buffers: new Map(),  // fileName -> decoded AudioBuffer
  nextIteration: new Map(), // fileName -> next loop iteration index not yet scheduled
  present: new Set(),  // cardKeys actually on the stage right now (setPresence(), pushed in from outside)
  held: null           // the cardKey currently grabbed, or null (setPresence())
};

/**
 * Leitmotifs: which cards are actually on the stage, and which one (if any) is being held, so targetMix() can
 * silence an owned stem whose card has left and boost whichever one is in hand. Called from stagecraft-bridge.mjs
 * whenever the published cast or the grip changes — this file has no way to find either out for itself. The two
 * fields are set independently: a bare `{ held }` leaves `present` exactly as it was, and a bare `{ present }`
 * leaves `held` exactly as it was, since the cast and the grip change on their own separate schedules and neither
 * call may stomp on what the other most recently set. A stale cardKey (one belonging to a stem nobody owns, or
 * that doesn't match anything in the current score at all) is harmless: targetMix() only ever looks a card up by
 * the key an owned stem actually names.
 */
export function setPresence({ present, held } = {}) {
  if (present !== undefined) engine.present = present instanceof Set ? present : new Set(present ?? []);
  if (held !== undefined) engine.held = typeof held === "string" && held ? held : null;
}

/** For tests and diagnostics: what the engine is doing right now. */
export function engineDiagnostics() {
  return {
    enabled: engine.enabled,
    loadedSlug: engine.loadedSlug,
    stems: [...engine.gains.keys()],
    gains: Object.fromEntries([...engine.gains.entries()].map(([f, g]) => [f, g.gain.value])),
    present: [...engine.present],
    held: engine.held
  };
}

/** The mood names the currently-loaded score's own ladder offers, for a desk strip's dropdown. Empty if nothing is loaded yet (the director's own musicState.score may already name one whose stems have not finished loading). */
export function currentScoreMoods() {
  return Object.keys(engine.setDef?.moods ?? {});
}

function silenceAll() {
  for (const g of engine.gains.values()) { try { g.disconnect(); } catch { /* already gone */ } }
  engine.gains.clear();
  engine.buffers.clear();
  engine.nextIteration.clear();
  engine.setDef = null;
  engine.loadedSlug = null;
}

async function loadBuffer(ctx, src) {
  const cached = game.audio.buffers?.getBuffer?.(src);
  if (cached) return cached;
  const res = await fetch(foundry.utils.getRoute(src));
  if (!res.ok) throw new Error(`could not fetch ${src} (HTTP ${res.status})`);
  const bytes = await res.arrayBuffer();
  const buffer = await ctx.decodeAudioData(bytes);
  game.audio.buffers?.setBuffer?.(src, buffer);
  game.audio.buffers?.lock?.(src, true);
  return buffer;
}

/** A score's own mood ladder: Ingram's real decision if she has made one, else the pipeline's own proposal. */
async function fetchMoods(slug) {
  const real = await fetchOptional(`${MUSIC_DIR}/sets/${slug}.json`, null);
  if (real?.moods) return real.moods;
  const proposed = await fetchOptional(`${MUSIC_DIR}/proposed/${slug}.json`, null);
  return proposed?.moods ?? { default: {} };
}

/** Load a score's own stems (if not already loaded) — every bar-having stem the encoder actually produced a file for. */
async function ensureScore(slug) {
  if (!slug || engine.loadedSlug === slug || engine.loadingSlug === slug) return;
  engine.loadingSlug = slug;
  silenceAll();
  try {
    const [analysis, encoded, moods] = await Promise.all([
      fetchModuleJson(`${MUSIC_DIR}/analysis.json`),
      fetchModuleJson(`${MUSIC_DIR}/encoded.json`),
      fetchMoods(slug)
    ]);
    const setAnalysis = analysis.sets?.find((s) => s.slug === slug);
    const encodedSet = encoded.sets?.[slug];
    if (!setAnalysis || !encodedSet) { console.warn(`Blank Inheritance | dynamic music: no data for "${slug}"`); return; }
    const stems = setAnalysis.stems.filter((s) => Number.isFinite(s.bars) && encodedSet.stems[s.fileName]);
    const ctx = game.audio.music;
    const dest = musicDestination();
    await Promise.all(stems.map(async (s) => {
      const src = `${AUDIO_ROOT}/${encodedSet.stems[s.fileName].path}`;
      const buffer = await loadBuffer(ctx, src);
      engine.buffers.set(s.fileName, buffer);
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(dest);
      engine.gains.set(s.fileName, g);
      engine.nextIteration.set(s.fileName, 0);
    }));
    // One gain per SET, never per stem (design/dynamic-music.md), so the composer's own relative balance survives.
    const gainDb = setAnalysis.gain?.silent ? 0 : (setAnalysis.gain?.gainDb ?? 0);
    engine.setDef = { bpm: setAnalysis.bpm, stems, moods, setGain: dbToGain(gainDb) };
    engine.loadedSlug = slug;
  } catch (err) {
    console.error(`Blank Inheritance | dynamic music: could not load "${slug}"`, err);
  } finally {
    engine.loadingSlug = null;
  }
}

/* -------------------------------------------- */
/*  The scheduler                                */
/* -------------------------------------------- */

/**
 * One tick: resync the clock mapping if it has drifted, bring the right score's stems into memory, ride every gain
 * towards targetMix()'s current level, and schedule any loop iteration due within the look-ahead window. `ownership`
 * is whatever the score's own cue authored as `voices` (empty until one does); `present` and `held` are read from
 * this engine's own state, kept current by setPresence() — a stem nobody owns plays for everyone regardless of
 * either, exactly as targetMix() itself says.
 */
function tick() {
  if (!engine.enabled) return;
  const state = currentMusicState();
  if (!isPlayable(state)) {
    if (engine.loadedSlug) silenceAll();
    return;
  }
  if (state.score !== engine.loadedSlug) { ensureScore(state.score); return; }
  if (!engine.setDef) return;

  const ctx = game.audio.music;
  const sNow = sharedNow();
  const aNow = ctx.currentTime;
  if (engine.origin === null || needsResync(engine.origin, sNow, aNow)) engine.origin = makeClockOrigin(sNow, aNow);

  const { mood, step } = activeMoodStep(state, sNow);
  const mix = targetMix(engine.setDef, { mood, step }, { present: engine.present, held: engine.held, ownership: state.voices ?? {} });

  for (const stem of engine.setDef.stems) {
    const level = (mix[stem.fileName] ?? 0) * engine.setDef.setGain;
    const g = engine.gains.get(stem.fileName);
    if (!g) continue;
    g.gain.setTargetAtTime(level, aNow, RAMP_SEC);
    if (level <= 0) continue;
    const buffer = engine.buffers.get(stem.fileName);
    if (!buffer) continue;
    // A stem never yet heard starts at once, fresh from its own top (offset 0) — the design's "layers join on the
    // next bar" rule, not a sample-accurate catch-up (music-transport.mjs#catchUpStart is for a LATE JOINER, a
    // different case this step doesn't build yet). Otherwise iterationsInWindow keeps it bar-locked to the shared
    // epoch for every iteration after this one.
    if (engine.nextIteration.get(stem.fileName) === 0) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(g);
      src.start(aNow, 0);
      engine.nextIteration.set(stem.fileName, 1);
    }
    for (const it of iterationsInWindow(state.epoch, state.bpm, stem.bars, sNow, LOOKAHEAD_SEC)) {
      if (it.iteration < engine.nextIteration.get(stem.fileName)) continue;
      const when = audioTimeFor(engine.origin, it.when);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(g);
      src.start(Math.max(aNow, when), 0);
      engine.nextIteration.set(stem.fileName, it.iteration + 1);
    }
  }
}

/* -------------------------------------------- */
/*  Lifecycle                                    */
/* -------------------------------------------- */

export async function installMusicEngine() {
  if (engine.enabled) return;
  if (!dynamicMusicEnabled()) return;
  await game.audio.unlock;
  const ctx = game.audio.music;
  if (!ctx) return;
  engine.origin = makeClockOrigin(sharedNow(), ctx.currentTime);
  engine.enabled = true;
  tick();
  engine.tickHandle = setInterval(tick, TICK_MS);
}

export function uninstallMusicEngine() {
  engine.enabled = false;
  if (engine.tickHandle) clearInterval(engine.tickHandle);
  engine.tickHandle = null;
  silenceAll();
}

export const isMusicEngineInstalled = () => engine.enabled;

/** For tests only: force a tick without waiting for the real interval. */
export const forceTick = () => tick();
