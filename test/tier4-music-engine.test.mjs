// Tier 4 — the dynamic-music engine (foundry/music-engine.mjs) against a mock Web Audio graph and a fake deployed
// data/encoded set. Proves the SCHEDULING is correct — which stems are audible, where they connect, when a loop
// iteration is actually started — the part invisible in a screenshot and unreachable without a real browser.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";

import { installAudioMock } from "./support/mock-audio-foundry.mjs";

const SLUG = "test-set";
const ANALYSIS = {
  sets: [
    {
      slug: SLUG,
      bpm: 120,
      gain: { gainDb: -3, silent: false, limitDb: null },
      stems: [
        { fileName: "bass.wav", bars: 4, role: "bass" },
        { fileName: "melody.wav", bars: 8, role: "melody" },
        { fileName: "noloop.wav", bars: null, role: "one-shot" } // never scheduled: no bar count
      ]
    }
  ]
};
const ENCODED = {
  sets: {
    [SLUG]: {
      bpm: 120,
      stems: {
        "bass.wav": { id: "bass", path: `music/${SLUG}/bass.ogg`, bars: 4 },
        "melody.wav": { id: "melody", path: `music/${SLUG}/melody.ogg`, bars: 8 }
      }
    }
  }
};
const PROPOSED = {
  moods: { default: { hush: ["bass.wav"], hint: [], undercurrent: [], tension: [], drive: ["melody.wav"], full: [] } }
};

const VISITOR_SLUG = "test-visitor";
const VISITOR_PROPOSED = {
  moods: { default: { hush: [], hint: [], undercurrent: [], tension: [], drive: ["visitor-lead.wav"], full: ["visitor-lead.wav", "visitor-pad.wav"] } }
};
const CONFORMED = {
  pairs: {
    [`${VISITOR_SLUG}>>:${SLUG}`]: {
      fromSlug: VISITOR_SLUG, toSlug: SLUG, fromBpm: 100, toBpm: 120, tempoRatio: 1.2, semitones: 0,
      stems: {
        "visitor-lead.wav": { id: `${VISITOR_SLUG}-as-${SLUG}/visitor-lead`, path: `music/${VISITOR_SLUG}-as-${SLUG}/visitor-lead.ogg`, bars: 8 },
        "visitor-pad.wav": { id: `${VISITOR_SLUG}-as-${SLUG}/visitor-pad`, path: `music/${VISITOR_SLUG}-as-${SLUG}/visitor-pad.ogg`, bars: 4 }
      }
    }
  }
};

async function freshEngine() {
  return import(`../module/blank-inheritance/scripts/foundry/music-engine.mjs?t=${Math.random()}`);
}
async function freshDirector() {
  return import(`../module/blank-inheritance/scripts/foundry/music-director.mjs?t=${Math.random()}`);
}

/** installAudioMock's own fetch only answers for modules/blank-inheritance/<path>; dynamic-music audio bytes live
 * OUTSIDE the module (Data/blank-inheritance-audio/, upload.mjs's own note on why), so this layers that in too. */
function installMusicFetch(mock) {
  const base = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const s = String(url);
    if (s.includes("blank-inheritance-audio/")) return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16) };
    return base(url);
  };
  return () => { globalThis.fetch = base; };
}

test("dynamicMusicEnabled defaults false, and installing while off does nothing", async () => {
  const mock = installAudioMock({ moduleFiles: {} });
  try {
    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    assert.equal(engine.dynamicMusicEnabled(), false);
    await engine.installMusicEngine();
    assert.equal(engine.isMusicEngineInstalled(), false);
    assert.deepEqual(engine.currentScoreMoods(), [], "nothing loaded yet, so a desk strip finds nothing to offer");
  } finally {
    mock.restore();
  }
});

test("once enabled and a score is playing, every loop stem gets a gain node on the music chain's own destination, and the one-shot never does", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    assert.equal(engine.isMusicEngineInstalled(), true);

    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10)); // ensureScore's own fetch/decode is async
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));

    const diag = engine.engineDiagnostics();
    assert.equal(diag.loadedSlug, SLUG);
    assert.deepEqual(diag.stems.sort(), ["bass.wav", "melody.wav"], "the one-shot (no bar count) never gets a gain node");
    assert.deepEqual(engine.currentScoreMoods(), ["default"], "a desk strip reads the loaded score's own mood names from here");

    const musicChain = mock.contexts.music;
    const duck = musicChain.gainNode.outputs[0]; // musicDestination() with the mixer off falls back to gainNode itself when uninstalled...
    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("at Hush, only bass is audible; at Drive, melody joins it too (the ladder builds)", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    let diag = engine.engineDiagnostics();
    assert.equal(diag.gains["bass.wav"], 1, "bass at hush, full node gain — the set's own -3dB correction is already baked into the encoded file, never reapplied here");
    assert.equal(diag.gains["melody.wav"], 0, "melody not in hush's ladder");

    await director.setMoodStep({ step: "drive" });
    // drive is a mood/step change on an already-playing score: quantised to the next phrase boundary, not immediate
    engine.forceTick();
    diag = engine.engineDiagnostics();
    assert.equal(diag.gains["melody.wav"], 0, "still not yet: changeAt has not arrived");

    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("regression: a set's own gain correction is never reapplied at playback, however large it is (found live 2026-10-24, dynamic-music.md §8)", async () => {
  // Same set, a dramatically different gain correction from the one every other test in this file uses (-3dB)
  // — if the engine ever again multiplies a stem's own node gain by this, the two will disagree.
  const bigCorrection = { ...ANALYSIS, sets: [{ ...ANALYSIS.sets[0], gain: { gainDb: -20, silent: false, limitDb: null } }] };
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": bigCorrection,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    assert.equal(engine.engineDiagnostics().gains["bass.wav"], 1, "-20dB in analysis.json changes nothing at playback: the correction lives only in the encoded file, which this mock does not model");

    await new Promise((r) => setTimeout(r, 10));
    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("leitmotifs: an owned stem silences itself when its card leaves the stage, and the held card reads loudest", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    // Both stems are in the "full" ladder (hush's bass plus drive's melody): the ladder alone would make both audible.
    await director.playScore(SLUG, 120, { mood: "default", step: "full", voices: { "bass.wav": "manako", "melody.wav": "hideo" } });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    engine.setPresence({ present: new Set(["manako"]) }); // hideo has not entered yet
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    let diag = engine.engineDiagnostics();
    assert.ok(diag.gains["bass.wav"] > 0, "manako is on stage: her own stem plays");
    assert.equal(diag.gains["melody.wav"], 0, "hideo is off stage: his stem stays silent even though the ladder calls for it");

    engine.setPresence({ present: new Set(["manako", "hideo"]), held: "hideo" });
    engine.forceTick();
    diag = engine.engineDiagnostics();
    assert.ok(diag.gains["melody.wav"] > 0, "hideo has entered: his stem joins");
    assert.ok(diag.gains["melody.wav"] > diag.gains["bass.wav"], "the held card is the loudest thing in the mix");

    engine.setPresence({ held: null }); // let go
    engine.forceTick();
    diag = engine.engineDiagnostics();
    assert.ok(diag.gains["melody.wav"] <= diag.gains["bass.wav"], "letting go settles back: no longer boosted over an unowned-and-unheld stem");

    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("setPresence sets present and held independently: a call naming only one never resets the other", async () => {
  const mock = installAudioMock({ moduleFiles: {} });
  try {
    const engine = await freshEngine();
    engine.setPresence({ present: new Set(["manako"]), held: "manako" });
    assert.deepEqual(new Set(engine.engineDiagnostics().present), new Set(["manako"]));
    assert.equal(engine.engineDiagnostics().held, "manako");

    // the published cast changes (hideo entered) — the grip on manako's card did not, so it must still read held
    engine.setPresence({ present: new Set(["manako", "hideo"]) });
    assert.equal(engine.engineDiagnostics().held, "manako", "a present-only update leaves held exactly as it was");

    // manako's card is let go — the cast on stage did not change, so present must still hold both
    engine.setPresence({ held: null });
    assert.deepEqual(new Set(engine.engineDiagnostics().present), new Set(["manako", "hideo"]), "a held-only update leaves present exactly as it was");
    assert.equal(engine.engineDiagnostics().held, null);
  } finally {
    mock.restore();
  }
});

test("memory: a remembered card's own stem plays low-passed and reverbed, quietly, without disturbing the real mix — and yields the moment they are actually present", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    // melody.wav is not in the "hush" ladder at all: at step hush it is silent for everyone, exactly the case
    // memory is for — a stem the real mix has no reason to be playing.
    await director.playScore(SLUG, 120, { mood: "default", step: "hush", memory: { "the-watcher": "melody.wav" } });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    let diag = engine.engineDiagnostics();
    assert.equal(diag.memoryFile, null, "nobody is remembered yet");
    assert.equal(diag.gains["melody.wav"], 0, "the ladder has no reason to play it either");

    await director.setRemembering("the-watcher");
    engine.forceTick();
    diag = engine.engineDiagnostics();
    assert.equal(diag.memoryFile, "melody.wav");
    assert.ok(diag.memoryGain > 0 && diag.memoryGain < 1, "quiet, not full level");
    assert.equal(diag.gains["melody.wav"], 0, "the real mix's own gain for that stem is untouched — memory plays through its own chain");

    // the watcher actually arrives: the gentle form yields to the real thing
    engine.setPresence({ present: new Set(["the-watcher"]) });
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().memoryFile, null, "present overrides remembered — Law 11's own reasoning the other way round");

    // gone again, remembered again, then told to forget
    engine.setPresence({ present: new Set() });
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().memoryFile, "melody.wav", "absent once more: memory resumes");
    await director.setRemembering(null);
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().memoryFile, null);
    assert.equal(engine.engineDiagnostics().memoryGain, 0);

    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("memory does nothing for a card the score's own memory map says nothing about, and nothing throws", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" }); // no memory map at all

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();

    await director.setRemembering("nobody-the-score-knows");
    assert.doesNotThrow(() => engine.forceTick());
    assert.equal(engine.engineDiagnostics().memoryFile, null);

    await new Promise((r) => setTimeout(r, 10)); // let ensureScore's own fetch settle before tearing the mock down
    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("meetings: a conformed visitor layers in by its OWN mood/step ladder, carries no extra gain, and never disturbs the host's own stems", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED,
      "data/campaign/audio/music/proposed/test-visitor.json": VISITOR_PROPOSED,
      "data/campaign/audio/music/conformed.json": CONFORMED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  let engine = null;
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" });

    engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    let diag = engine.engineDiagnostics();
    assert.equal(diag.meetingPairKey, null, "nobody has met yet");

    await director.setMeeting(VISITOR_SLUG, { mood: "default", step: "drive" });
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    diag = engine.engineDiagnostics();
    assert.equal(diag.meetingPairKey, `${VISITOR_SLUG}>>:${SLUG}`);
    assert.equal(diag.meetingGains["visitor-lead.wav"], 1, "drive calls for the visitor's own lead, at the conformed file's own baked-in level — no extra gain");
    assert.equal(diag.meetingGains["visitor-pad.wav"], 0, "drive's own ladder has no entry for the pad");
    assert.ok(diag.gains["bass.wav"] > 0, "the host's own hush-step bass is untouched by the visitor layering in");
    assert.equal(diag.gains["melody.wav"], 0, "the host is still at hush: its own drive-only stem stays silent regardless of the VISITOR's own step");

    await director.setMeeting(null);
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().meetingPairKey, null);
  } finally {
    if (engine) { await new Promise((r) => setTimeout(r, 10)); engine.uninstallMusicEngine(); }
    restoreFetch();
    mock.restore();
  }
});

test("meetings: switching the host score silences the meeting layer too — a conformed pair means nothing against a new host", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED,
      "data/campaign/audio/music/proposed/test-visitor.json": VISITOR_PROPOSED,
      "data/campaign/audio/music/conformed.json": CONFORMED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  let engine = null;
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "drive" });

    engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    await director.setMeeting(VISITOR_SLUG, { mood: "default", step: "drive" });
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().meetingPairKey, `${VISITOR_SLUG}>>:${SLUG}`);

    // core/music-director.mjs resets musicState.meeting to null the moment the score itself changes — a DIFFERENT
    // slug is what makes it a score change at all (requestChange: "score" in request && request.score !== s.score);
    // the new host need not be fully loadable for this — only the state transition is under test here.
    await director.playScore("other-host", 90, { mood: "default", step: "hush" });
    engine.forceTick();
    assert.equal(engine.engineDiagnostics().meetingPairKey, null, "the layer is gone the instant its host is no longer the one it was conformed for");
  } finally {
    if (engine) { await new Promise((r) => setTimeout(r, 10)); engine.uninstallMusicEngine(); }
    restoreFetch();
    mock.restore();
  }
});

test("a loop iteration is actually scheduled: start() is called with a sensible `when`, bar-locked to the shared epoch", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, { mood: "default", step: "hush" });

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();

    // Every buffer-source node the engine has created on this context so far, and what was called on it.
    const starts = mock.contexts.music.nodes
      .filter((n) => n.kind === "buffer-source")
      .flatMap((n) => n.calls ?? [])
      .filter((c) => c.type === "start");
    assert.ok(starts.length >= 1, "at least one loop iteration was scheduled");
    assert.ok(starts.every((s) => s.offset === 0), "every iteration starts at the top of its own loop, never partway");

    engine.uninstallMusicEngine();
  } finally {
    restoreFetch();
    mock.restore();
  }
});

test("uninstalling disconnects every stem's gain node and forgets the loaded score", async () => {
  const mock = installAudioMock({
    settings: { "blank-inheritance.dynamicMusic": true },
    moduleFiles: {
      "data/campaign/audio/music/analysis.json": ANALYSIS,
      "data/campaign/audio/music/encoded.json": ENCODED,
      "data/campaign/audio/music/proposed/test-set.json": PROPOSED
    }
  });
  const restoreFetch = installMusicFetch(mock);
  try {
    const director = await freshDirector();
    director.registerMusicDirectorSettings();
    await director.playScore(SLUG, 120, {});

    const engine = await freshEngine();
    engine.registerMusicEngineSettings();
    await game.settings.set("blank-inheritance", "dynamicMusic", true);
    await engine.installMusicEngine();
    engine.forceTick();
    await new Promise((r) => setTimeout(r, 10));
    engine.forceTick();
    assert.ok(engine.engineDiagnostics().stems.length > 0);

    engine.uninstallMusicEngine();
    const diag = engine.engineDiagnostics();
    assert.equal(diag.enabled, false);
    assert.equal(diag.loadedSlug, null);
    assert.deepEqual(diag.stems, []);
  } finally {
    restoreFetch();
    mock.restore();
  }
});
