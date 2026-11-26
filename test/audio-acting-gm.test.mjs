// Two GMs in one world (card bi-lfb.15; C129, D190): Ingram, a full GM, and the Watcher, the Boss's Assistant GM.
// What reaches every screen must sound once. A scene going live, the clock turning a quarter, a splash and a fight
// ending are answered only by the acting GM (Foundry's game.users.activeGM, which prefers a full GM over an Assistant),
// never by a second GM's screen as well. A fight's end is answered by the screen that began it, which holds the music
// to come back to. Against test/support/mock-audio-foundry.mjs, with synthetic cues whose one step is a light, so each
// cue that runs leaves its id behind.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";

import { installAudioMock } from "./support/mock-audio-foundry.mjs";
import { refreshAudio } from "../module/blank-inheritance/scripts/foundry/audio-store.mjs";

const AUDIO_DIR = "data/campaign/audio";
const SLUG = "the-dragon";
// A scene's cue names its scene, as content does: one that names none fires once per name the scene goes by
// (sceneKeys), a separate matter (see the card filed with this test).
const cue = (id, trigger) => ({ id, type: "audio-cue", triggers: [trigger], steps: [{ do: "light", look: id }] });

function moduleFiles(extra = {}) {
  return {
    [`${AUDIO_DIR}/library.json`]: { assets: [] },
    [`${AUDIO_DIR}/review.json`]: { decisions: {} },
    "data/campaign/campaign/asset-registry.json": { assets: [] },
    "data/campaign/audio/music/analysis.json": {
      sets: [{ slug: SLUG, bpm: 87, gain: { gainDb: 0, silent: true, limitDb: null }, stems: [] }]
    },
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

test("with two GMs in the world, only the acting GM answers what reaches every screen (bi-lfb.15)", async () => {
  const mock = installAudioMock({
    moduleFiles: moduleFiles({
      [`${AUDIO_DIR}/cues/on-scene.json`]: cue("on-scene", { on: "scene-activate", scene: "scene-1" }),
      [`${AUDIO_DIR}/cues/on-quarter.json`]: cue("on-quarter", { on: "segment-advance" }),
      [`${AUDIO_DIR}/cues/on-splash.json`]: cue("on-splash", { on: "splash" }),
      [`${AUDIO_DIR}/cues/on-fight-end.json`]: cue("on-fight-end", { on: "combat-end", scene: "scene-1" })
    })
  });
  const scene = { id: "scene-1", name: "The Hangar", getFlag: () => undefined };
  globalThis.canvas = { scene };
  const lit = [];
  try {
    await refreshAudio();
    const { director, engine } = await freshModules();
    engine.registerAudioSettings();
    director.registerAudioDirectorSettings();
    globalThis.game.modules.set("stagecraft", { api: { lights: { play: (_scene, id) => lit.push(id) } } });

    // What every screen hears, called directly: a hook's listener runs fire-and-forget (Hooks.callAll never awaits).
    const everyScreenHears = async () => {
      await director.onSceneActivated(scene);
      await director.onSegmentChanged({ day: 1, quarter: "evening" });
      await director.onCastRevealed({ actorId: "actor-1", sting: "splash" });
      await director.onCombatEnd({ scene });
    };
    const all = ["on-fight-end", "on-quarter", "on-scene", "on-splash"];

    // The Watcher's screen, while Ingram is the acting GM: it answers none of them.
    globalThis.game.users = { activeGM: { id: "ingram" } };
    await everyScreenHears();
    assert.deepEqual(lit, [], "a second GM's screen stays silent");

    // The acting GM's own screen answers each one once.
    globalThis.game.users = { activeGM: { id: globalThis.game.user.id } };
    await everyScreenHears();
    assert.deepEqual([...lit].sort(), all, "the acting GM answers each once");

    // A GM alone, before Foundry has reported an active GM, still answers, as before.
    lit.length = 0;
    globalThis.game.users = { activeGM: null };
    await everyScreenHears();
    assert.deepEqual([...lit].sort(), all, "a GM alone answers");

    // A player never answers.
    lit.length = 0;
    globalThis.game.user.isGM = false;
    globalThis.game.users = { activeGM: { id: "ingram" } };
    await everyScreenHears();
    assert.deepEqual(lit, [], "a player's screen stays silent");
  } finally {
    delete globalThis.canvas;
    mock.restore();
  }
});

test("the screen that began a fight ends it and lowers the score back, even when another GM is acting (bi-lfb.15)", async () => {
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
    await director.onCombatStart({});
    assert.equal(musicDirector.currentMusicState().step, "drive", "the fight raised the score on the screen that began it");

    // Another GM became the acting GM during the fight: this screen began it, so it still brings the music back.
    globalThis.game.users = { activeGM: { id: "someone-else" } };
    await director.onCombatEnd({});
    assert.equal(musicDirector.currentMusicState().step, "hush", "lowered back by the screen that began the fight");
  } finally {
    delete globalThis.canvas;
    mock.restore();
  }
});
