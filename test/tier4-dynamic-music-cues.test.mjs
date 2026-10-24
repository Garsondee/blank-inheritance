// Tier 4 — foundry/audio-director.mjs's own wiring for the dynamic-music engine and Stagecraft's lighting desk
// (design/dynamic-music.md, design/stagecraft/lighting.md): a soundscape's `music: { score }` hands the music
// channel to the engine, `combat: { step }` raises an already-playing score rather than switching tracks, and the
// score/score-stop/mood/intensity/light cue steps reach the director and the lighting API. Against
// test/support/mock-audio-foundry.mjs, with synthetic soundscapes/cues — this functionality has no real authored
// content yet, unlike test/tier4-scene-runner-audio.test.mjs's errand/canteen fixtures.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";

import { installAudioMock } from "./support/mock-audio-foundry.mjs";
// audio-director.mjs's own (unbusted) static import of this file's cache: every test must refresh it against its
// OWN moduleFiles, or a later test silently sees whichever soundscape/cue content an earlier one last loaded.
import { refreshAudio } from "../module/blank-inheritance/scripts/foundry/audio-store.mjs";

const SLUG = "the-dragon";
const ANALYSIS = { sets: [{ slug: SLUG, bpm: 87, gain: { gainDb: 0, silent: true, limitDb: null }, stems: [] }] };

const AUDIO_DIR = "data/campaign/audio";

function moduleFiles(extra = {}) {
  return {
    [`${AUDIO_DIR}/library.json`]: { assets: [] },
    [`${AUDIO_DIR}/review.json`]: { decisions: {} },
    "data/campaign/campaign/asset-registry.json": { assets: [] },
    "data/campaign/audio/music/analysis.json": ANALYSIS,
    ...extra
  };
}

async function freshModules() {
  const bust = `?t=${Math.random()}`;
  const director = await import(`../module/blank-inheritance/scripts/foundry/audio-director.mjs${bust}`);
  const musicDirector = await import(`../module/blank-inheritance/scripts/foundry/music-director.mjs${bust}`);
  const engine = await import(`../module/blank-inheritance/scripts/foundry/audio-engine.mjs${bust}`);
  return { director, musicDirector, engine };
}

test("a soundscape's music: { score } stops the playlist channel and starts the dynamic score at its own analysed tempo", async () => {
  const mock = installAudioMock({
    moduleFiles: moduleFiles({
      [`${AUDIO_DIR}/soundscapes/the-hangar.json`]: {
        id: "the-hangar",
        type: "audio-soundscape",
        music: { score: SLUG, mood: "menace", step: "drive" }
      }
    })
  });
  try {
    await refreshAudio();
    const { director, musicDirector, engine } = await freshModules();
    engine.registerAudioSettings();
    musicDirector.registerMusicDirectorSettings();

    await director.applySoundscape("the-hangar");

    const state = musicDirector.currentMusicState();
    assert.equal(state.score, SLUG);
    assert.equal(state.bpm, 87, "the engine looked the set's own tempo up rather than guessing it");
    assert.equal(state.mood, "menace");
    assert.equal(state.step, "drive");
  } finally {
    mock.restore();
  }
});

test("switching a scene AWAY from a dynamic score stops it, and switching to one leaves a prior score's state behind", async () => {
  const mock = installAudioMock({
    moduleFiles: moduleFiles({
      [`${AUDIO_DIR}/soundscapes/the-hangar.json`]: { id: "the-hangar", type: "audio-soundscape", music: { score: SLUG } },
      [`${AUDIO_DIR}/soundscapes/the-canteen.json`]: { id: "the-canteen", type: "audio-soundscape", music: { silence: true } }
    })
  });
  try {
    await refreshAudio();
    const { director, musicDirector, engine } = await freshModules();
    engine.registerAudioSettings();
    musicDirector.registerMusicDirectorSettings();

    await director.applySoundscape("the-hangar");
    assert.equal(musicDirector.currentMusicState().score, SLUG);

    await director.applySoundscape("the-canteen");
    assert.equal(musicDirector.currentMusicState().score, null, "a soundscape that wants silence must not leave the old score still \"playing\"");
  } finally {
    mock.restore();
  }
});

test("a fight raises an already-playing score's step via combat: { step }, and lowers it back when the fight ends", async () => {
  const mock = installAudioMock({
    moduleFiles: moduleFiles({
      [`${AUDIO_DIR}/soundscapes/the-hangar.json`]: {
        id: "the-hangar",
        type: "audio-soundscape",
        music: { score: SLUG, step: "hush" },
        combat: { step: "drive" }
      }
    })
  });
  globalThis.canvas = { scene: { id: "scene-1", name: "The Hangar", getFlag: () => undefined } };
  try {
    await refreshAudio();
    const { director, musicDirector, engine } = await freshModules();
    engine.registerAudioSettings();
    director.registerAudioDirectorSettings();
    musicDirector.registerMusicDirectorSettings();

    await director.applySoundscape("the-hangar");
    assert.equal(musicDirector.currentMusicState().step, "hush");

    // Called directly, not through Hooks.callAll: a hook's own listener runs fire-and-forget (real Foundry
    // included — Hooks.callAll never awaits what it calls), so a test driving it through the hook layer would race
    // its own assertions against this function's still-pending async body.
    await director.onCombatStart({});
    assert.equal(musicDirector.currentMusicState().step, "drive", "combat raised the same score rather than switching tracks");

    await director.onCombatEnd({});
    assert.equal(musicDirector.currentMusicState().step, "hush", "ending the fight lowered it back down");
    assert.equal(musicDirector.currentMusicState().score, SLUG, "still the same score throughout — never switched away and back");
  } finally {
    delete globalThis.canvas;
    mock.restore();
  }
});

test("the score, score-stop, mood, intensity, voice and voice-stop cue steps each reach the director", async () => {
  const mock = installAudioMock({ moduleFiles: moduleFiles() });
  try {
    await refreshAudio();
    const { director, musicDirector, engine } = await freshModules();
    engine.registerAudioSettings();
    musicDirector.registerMusicDirectorSettings();

    await director.runCue({ id: "raise-the-dragon", type: "audio-cue", steps: [{ do: "score", score: SLUG, mood: "menace", step: "hint" }] });
    assert.deepEqual(
      { score: musicDirector.currentMusicState().score, mood: musicDirector.currentMusicState().mood, step: musicDirector.currentMusicState().step },
      { score: SLUG, mood: "menace", step: "hint" }
    );

    await director.runCue({ id: "change-mood", type: "audio-cue", steps: [{ do: "mood", mood: "ritual" }] });
    assert.equal(musicDirector.currentMusicState().mood, "ritual");

    await director.runCue({ id: "raise-intensity", type: "audio-cue", steps: [{ do: "intensity", step: "full" }] });
    assert.equal(musicDirector.currentMusicState().step, "full");

    await director.runCue({ id: "remember-the-watcher", type: "audio-cue", steps: [{ do: "voice", owner: "the-watcher" }] });
    assert.equal(musicDirector.currentMusicState().remembering, "the-watcher");

    await director.runCue({ id: "forget", type: "audio-cue", steps: [{ do: "voice-stop" }] });
    assert.equal(musicDirector.currentMusicState().remembering, null);

    await director.runCue({ id: "stop-the-dragon", type: "audio-cue", steps: [{ do: "score-stop" }] });
    assert.equal(musicDirector.currentMusicState().score, null);
  } finally {
    mock.restore();
  }
});

test("the light cue step reaches Stagecraft's own api.lights.play on the viewed scene, and does nothing if Stagecraft is not installed", async () => {
  const mock = installAudioMock({ moduleFiles: moduleFiles() });
  const played = [];
  const scene = { id: "scene-1", name: "The Hangar" };
  globalThis.canvas = { scene };
  try {
    await refreshAudio();
    const { director, engine } = await freshModules();
    engine.registerAudioSettings();

    // Stagecraft not installed: a silent no-op, never a thrown error.
    await assert.doesNotReject(() => director.runCue({ id: "light-no-stagecraft", type: "audio-cue", steps: [{ do: "light", look: "storm" }] }));

    globalThis.game.modules.set("stagecraft", { api: { lights: { play: (s, id, opts) => played.push({ scene: s, id, opts }) } } });
    await director.runCue({ id: "light-storm", type: "audio-cue", steps: [{ do: "light", look: "storm", fade: 4 }] });
    assert.deepEqual(played, [{ scene, id: "storm", opts: { fade: 4 } }]);
  } finally {
    delete globalThis.canvas;
    mock.restore();
  }
});
