// tools/audio-pipeline/core/sources.mjs: the library pipeline leaves other tools' in-tray folders alone (bi-1sv).

import { test } from "node:test";
import assert from "node:assert/strict";

import { licenceHold, librarySources, ownedElsewhere } from "../../tools/audio-pipeline/core/sources.mjs";

test("licence hold (bi-9t6): a NEW file in sfx/ or unorganised/ is held, saying why; one already in the library stays", () => {
  assert.match(licenceHold("audio/in-tray/unorganised/Burp_BW.61629.wav", false), /new in unorganised\/, whose source and licence are not yet known \(bi-9t6\)/);
  assert.match(licenceHold("sfx/CrowdGasp_BW.61631.wav", false), /new in sfx\//, "either path form");
  assert.match(licenceHold("audio\\in-tray\\SFX\\x.wav", false), /new in sfx\//, "either slash, any case");
  assert.equal(licenceHold("audio/in-tray/unorganised/PoliceDispatch_S08ER.1.wav", true), null, "already recorded: holding it would pull it from her playlists");
  assert.equal(licenceHold("audio/in-tray/music/battle/a.mp3", false), null, "the music's terms are recorded in CREDITS.md");
  assert.equal(licenceHold("audio/in-tray/made/bells-many-towers.wav", false), null, "made sounds have their own hold");
  assert.equal(licenceHold("audio/in-tray/music/sfx/a.wav", false), null, "only the top-level folders");
});

test("the pipeline applies the licence hold against the real library, even in a sandbox", async () => {
  const { readFileSync } = await import("node:fs");
  const cli = readFileSync(new URL("../../tools/audio-pipeline/audio-pipeline.mjs", import.meta.url), "utf8");
  assert.match(cli, /licenceHold\(e\.source\?\.path, recorded\.has\(e\.id\)\)/);
  assert.match(cli, /P\.previousLibraryJson \? readJson\(P\.previousLibraryJson, null\) : previous/);
});

test("the modular-music stems belong to the dynamic-music tools, never to the library", () => {
  assert.equal(ownedElsewhere("music/modular_music/DBM_TC_87_Guitar_Loop_The_Dragon_Gmin.wav")?.dir, "music/modular_music");
  assert.ok(ownedElsewhere("music/modular_music/deeper/stem.wav"), "however deep");
  assert.ok(ownedElsewhere("Music/Modular_Music/stem.wav"), "whatever the case Windows hands back");
  assert.ok(ownedElsewhere("music\\modular_music\\stem.wav"), "whichever slash");
  assert.equal(ownedElsewhere("music/battle/track.mp3"), null);
  assert.equal(ownedElsewhere("music/modular_music_notes.mp3"), null, "a name that only starts the same is the library's");
  assert.equal(ownedElsewhere("made/kamo-ya-quack-song.wav"), null);
});

test("a listing is split into the library's sources and a count of what each other tool's folder held back", () => {
  const files = [
    { relPath: "music/battle/a.mp3" },
    { relPath: "music/modular_music/s1.wav" },
    { relPath: "music/modular_music/s2.wav" },
    { relPath: "unorganised/b.wav" }
  ];
  const { kept, left } = librarySources(files);
  assert.deepEqual(kept.map((f) => f.relPath), ["music/battle/a.mp3", "unorganised/b.wav"]);
  assert.deepEqual(left, [{ dir: "music/modular_music", count: 2 }]);
  assert.deepEqual(librarySources([]).left, []);
});
