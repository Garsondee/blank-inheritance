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
 * musicVoiceKeys flag. Memory (the `voice`/`voice-stop` cue steps, core/music-director.mjs#rememberingCard) plays
 * an absent card's own stem low-passed and reverbed (buildMemoryChain() below), but only for the case the design
 * calls "compatible": the stem belongs to the score already loaded, so nothing new to decode and the same clock to
 * schedule it against. The OTHER case it describes — a short memory phrase from a score that is not the one
 * playing — is deliberately NOT built here.
 *
 * Meetings (musicState.meeting, music-meetings.mjs#meet): a SECOND set, already retimed onto this score's own
 * grid by tools/audio-pipeline/conform-music.mjs, layered in from its own conformed stems rather than its native
 * ones — ensureMeeting() below. Because conforming already put them on the same clock and already baked in that
 * set's own gain (the same one encode-music.mjs bakes into every native stem — see scheduleLoop()'s own callers),
 * no further retiming or gain is applied here; the only question left is which of the visitor's own stems the
 * CURRENT mood/step calls for, which is exactly what targetMix() already answers for the main score.
 */

import { AUDIO_ROOT } from "../core/audio-library.mjs";
import { dbToGain, reverbImpulseSamples } from "../core/audio-mix.mjs";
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

// Memory's own chain (design/dynamic-music.md): "quiet, low-passed and given reverb" — a muffled, distant quality
// rather than the clarity of the real mix, well under it in level.
const MEMORY_FILTER_HZ = 800;
const MEMORY_REVERB_SEC = 1.8;
const MEMORY_REVERB_DECAY = 3;
const MEMORY_LEVEL_DB = -12;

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
  held: null,          // the cardKey currently grabbed, or null (setPresence())
  memory: { fileName: null, nextIteration: 0 }, // the one stem memory is currently playing, derived from musicState.remembering each tick
  memoryChain: null,   // lazily built: { filter, convolver, gain } -> musicDestination(), reused across scores
  meetingPairKey: null,     // "<visitorSlug>>>:<hostSlug>", the conformed pair currently layered in, or null
  meetingLoadingKey: null,
  meetingStems: [],          // [{ fileName, bars }] for the loaded pair's own conformed stems
  meetingMoods: null,        // the VISITOR's own mood ladder (fetchMoods(visitorSlug)), read against meeting.mood/step
  meetingBuffers: new Map(), // fileName -> decoded AudioBuffer (the CONFORMED file, not the native one)
  meetingGains: new Map(),
  meetingNextIteration: new Map()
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
    held: engine.held,
    memoryFile: engine.memory.fileName,
    memoryGain: engine.memoryChain?.gain.gain.value ?? 0,
    meetingPairKey: engine.meetingPairKey,
    meetingGains: Object.fromEntries([...engine.meetingGains.entries()].map(([f, g]) => [f, g.gain.value]))
  };
}

/** The mood names the currently-loaded score's own ladder offers, for a desk strip's dropdown. Empty if nothing is loaded yet (the director's own musicState.score may already name one whose stems have not finished loading). */
export function currentScoreMoods() {
  return Object.keys(engine.setDef?.moods ?? {});
}

/** A meeting is conformed FOR a particular host (core/music-director.mjs resets musicState.meeting to null the moment the host score changes); whenever the host's own buffers go, the meeting layer's own are no longer valid either. */
function silenceMeeting() {
  for (const g of engine.meetingGains.values()) { try { g.disconnect(); } catch { /* already gone */ } }
  engine.meetingGains.clear();
  engine.meetingBuffers.clear();
  engine.meetingNextIteration.clear();
  engine.meetingStems = [];
  engine.meetingMoods = null;
  engine.meetingPairKey = null;
}

function silenceAll() {
  for (const g of engine.gains.values()) { try { g.disconnect(); } catch { /* already gone */ } }
  engine.gains.clear();
  engine.buffers.clear();
  engine.nextIteration.clear();
  engine.setDef = null;
  engine.loadedSlug = null;
  // A score's own memory map is fixed for that score's life (core/music-director.mjs); the buffer behind whatever
  // memory was playing is gone with it. The chain nodes themselves (generic DSP, nothing score-specific) are kept.
  engine.memory = { fileName: null, nextIteration: 0 };
  if (engine.memoryChain) engine.memoryChain.gain.gain.value = 0;
  silenceMeeting();
}

/** The low-pass + reverb chain memory plays through, built once and reused across scores (musicDestination() carries the GM's own fader, duck and limiter, same as every other stem). */
function buildMemoryChain() {
  if (engine.memoryChain) return engine.memoryChain;
  const ctx = game.audio.music;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = MEMORY_FILTER_HZ;
  const convolver = ctx.createConvolver();
  const { left, right } = reverbImpulseSamples({ durationSec: MEMORY_REVERB_SEC, decay: MEMORY_REVERB_DECAY, sampleRate: ctx.sampleRate });
  const ir = ctx.createBuffer(2, left.length, ctx.sampleRate);
  ir.copyToChannel(left, 0);
  ir.copyToChannel(right, 1);
  convolver.buffer = ir;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  filter.connect(convolver);
  convolver.connect(gain);
  gain.connect(musicDestination());
  engine.memoryChain = { filter, convolver, gain };
  return engine.memoryChain;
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
    // One gain per SET, never per stem (design/dynamic-music.md), so the composer's own relative balance
    // survives — already baked into every stem's own encoded file at encode time (encode-music.mjs's own
    // planFor()), from this exact setAnalysis.gain, so it is never reapplied here (found live 2026-10-24: it
    // was, which meant every corrected set played back quieter than intended by roughly double its own
    // correction — dynamic-music.md §8).
    engine.setDef = { bpm: setAnalysis.bpm, stems, moods };
    engine.loadedSlug = slug;
  } catch (err) {
    console.error(`Blank Inheritance | dynamic music: could not load "${slug}"`, err);
  } finally {
    engine.loadingSlug = null;
  }
}

/**
 * Loads one conformed pair's own stems (data/audio/music/conformed.json), if not already loaded: the visitor's
 * CONFORMED files (already retimed onto the host's own grid by conform-music.mjs, already carrying that
 * stretch's own gain — see conform-plan.mjs#conformStemPlan), and the visitor's own mood ladder (fetchMoods,
 * the same lookup a main score's own uses), so the mix below can ask "what does Hush/Hint/.../Full call for" of
 * the visitor exactly as it already does of the host.
 */
async function ensureMeeting(visitorSlug, hostSlug) {
  const key = `${visitorSlug}>>:${hostSlug}`;
  if (!visitorSlug || engine.meetingPairKey === key || engine.meetingLoadingKey === key) return;
  engine.meetingLoadingKey = key;
  silenceMeeting();
  try {
    const [conformed, moods] = await Promise.all([fetchOptional(`${MUSIC_DIR}/conformed.json`, { pairs: {} }), fetchMoods(visitorSlug)]);
    const pair = conformed.pairs?.[key];
    if (!pair) { console.warn(`Blank Inheritance | dynamic music: no conformed pair "${key}"`); return; }
    const ctx = game.audio.music;
    const dest = musicDestination();
    const stems = Object.entries(pair.stems ?? {}).map(([fileName, s]) => ({ fileName, bars: s.bars, path: s.path }));
    await Promise.all(stems.map(async (s) => {
      const buffer = await loadBuffer(ctx, `${AUDIO_ROOT}/${s.path}`);
      engine.meetingBuffers.set(s.fileName, buffer);
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(dest);
      engine.meetingGains.set(s.fileName, g);
      engine.meetingNextIteration.set(s.fileName, 0);
    }));
    engine.meetingStems = stems;
    engine.meetingMoods = moods;
    engine.meetingPairKey = key;
  } catch (err) {
    console.error(`Blank Inheritance | dynamic music: could not load meeting "${key}"`, err);
  } finally {
    engine.meetingLoadingKey = null;
  }
}

/* -------------------------------------------- */
/*  The scheduler                                */
/* -------------------------------------------- */

/**
 * Schedules any loop iteration of `buffer` (a `bars`-bar stem, counted from `epoch` at `bpm`) due within the
 * look-ahead window, through `gain` — the one rule the main stems, memory and a meeting's own layer all follow
 * alike: a stem never yet heard starts at once, fresh from its own top (the design's "layers join on the next
 * bar" rule, not a sample-accurate catch-up — music-transport.mjs#catchUpStart is for a LATE JOINER, a different
 * case none of these build); otherwise iterationsInWindow keeps it bar-locked to the shared epoch for every
 * iteration after this one. `getIteration`/`setIteration` let each caller keep its own count however suits it —
 * a Map keyed by fileName for many stems at once, a single mutable field for the one memory ever plays.
 */
function scheduleLoop(ctx, buffer, gain, { epoch, bpm, bars }, sNow, aNow, getIteration, setIteration) {
  if (getIteration() === 0) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(gain);
    src.start(aNow, 0);
    setIteration(1);
  }
  for (const it of iterationsInWindow(epoch, bpm, bars, sNow, LOOKAHEAD_SEC)) {
    if (it.iteration < getIteration()) continue;
    const when = audioTimeFor(engine.origin, it.when);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(gain);
    src.start(Math.max(aNow, when), 0);
    setIteration(it.iteration + 1);
  }
}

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
    // No set-level gain multiplier here — the encoded file already carries it (ensureScore's own note above).
    const level = mix[stem.fileName] ?? 0;
    const g = engine.gains.get(stem.fileName);
    if (!g) continue;
    g.gain.setTargetAtTime(level, aNow, RAMP_SEC);
    if (level <= 0) continue;
    const buffer = engine.buffers.get(stem.fileName);
    if (!buffer) continue;
    scheduleLoop(ctx, buffer, g, { epoch: state.epoch, bpm: state.bpm, bars: stem.bars }, sNow, aNow,
      () => engine.nextIteration.get(stem.fileName), (n) => engine.nextIteration.set(stem.fileName, n));
  }

  // Memory: musicState.remembering says who, musicState.memory says which of THIS score's own stems — and only
  // while they are actually absent (once they are really here, the mix above already speaks for them, so the
  // gentle form yields). A stem that is not part of the score already loaded is the "otherwise" case the design
  // describes, not built here; this simply plays nothing for it rather than guessing at a substitute.
  const rememberedOwner = state.remembering && !engine.present.has(state.remembering) ? state.remembering : null;
  const rememberedFile = rememberedOwner && engine.buffers.has(state.memory?.[rememberedOwner]) ? state.memory[rememberedOwner] : null;
  // Built lazily, and only once there is ever anything to play or ramp down — a session that never uses memory
  // never calls createBiquadFilter/createConvolver at all.
  if (rememberedFile || engine.memoryChain) {
    const memChain = buildMemoryChain();
    if (rememberedFile !== engine.memory.fileName) engine.memory = { fileName: rememberedFile, nextIteration: 0 };
    memChain.gain.gain.setTargetAtTime(rememberedFile ? dbToGain(MEMORY_LEVEL_DB) : 0, aNow, RAMP_SEC);
    if (rememberedFile) {
      const stem = engine.setDef.stems.find((s) => s.fileName === rememberedFile);
      const buffer = engine.buffers.get(rememberedFile);
      if (stem && buffer) {
        scheduleLoop(ctx, buffer, memChain.filter, { epoch: state.epoch, bpm: state.bpm, bars: stem.bars }, sNow, aNow,
          () => engine.memory.nextIteration, (n) => { engine.memory.nextIteration = n; });
      }
    }
  }

  // Meetings: musicState.meeting says which other set, if any, is layered over this one right now — only valid
  // for THIS score as its own host (core/music-director.mjs resets it the moment score itself changes), so
  // engine.meetingPairKey always already names state.score once it has finished loading.
  const wantedMeetingKey = state.meeting ? `${state.meeting.score}>>:${state.score}` : null;
  if (wantedMeetingKey) {
    if (wantedMeetingKey !== engine.meetingPairKey && wantedMeetingKey !== engine.meetingLoadingKey) ensureMeeting(state.meeting.score, state.score);
  } else if (engine.meetingPairKey || engine.meetingLoadingKey) {
    silenceMeeting();
  }
  if (wantedMeetingKey && engine.meetingPairKey === wantedMeetingKey) {
    const meetingMix = targetMix({ stems: engine.meetingStems, moods: engine.meetingMoods }, { mood: state.meeting.mood, step: state.meeting.step }, { present: new Set(), held: null, ownership: {} });
    for (const stem of engine.meetingStems) {
      // No further gain here — the conformed file already carries its own set's own gain (conform-plan.mjs's own
      // note on why, same reasoning as the main stems' baked-in level).
      const level = meetingMix[stem.fileName] ?? 0;
      const g = engine.meetingGains.get(stem.fileName);
      if (!g) continue;
      g.gain.setTargetAtTime(level, aNow, RAMP_SEC);
      if (level <= 0) continue;
      const buffer = engine.meetingBuffers.get(stem.fileName);
      if (!buffer) continue;
      scheduleLoop(ctx, buffer, g, { epoch: state.epoch, bpm: state.bpm, bars: stem.bars }, sNow, aNow,
        () => engine.meetingNextIteration.get(stem.fileName), (n) => engine.meetingNextIteration.set(stem.fileName, n));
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
  if (engine.memoryChain) { try { engine.memoryChain.gain.disconnect(); } catch { /* already gone */ } }
  engine.memoryChain = null;
}

export const isMusicEngineInstalled = () => engine.enabled;

/** For tests only: force a tick without waiting for the real interval. */
export const forceTick = () => tick();
