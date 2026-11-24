// tools/audio-pipeline/core/made.mjs: the road into the library for sounds we make (bi-uqd, 24 November 2026).
// A made sound says how it was made, and stays out of everything the auto-sync ships until Ingram's ear confirms it.

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { heldReason, isMade, madeProblems, pipelineAsset, runPaths } from "../../tools/audio-pipeline/core/made.mjs";

const record = { tool: "tools/audio-sketches/quack-song.mjs", args: ["--sample", "third-party/audio/x/duck.wav"], sources: ["third-party/audio/x/duck.wav"] };

test("a made sound is one under made/, and only there", () => {
  assert.equal(isMade("made/kamo-ya-quack-song.wav"), true);
  assert.equal(isMade("sfx/made/thing.wav"), false, "a folder called made deeper down is an ordinary source");
  assert.equal(isMade("unorganised/made.wav"), false);
  assert.equal(isMade(undefined), false);
});

test("a made sound is recognised by the path library.json records, which is the one the pipeline passes", () => {
  // The first version knew only "made/...", while every entry's source.path reads "audio/in-tray/made/...",
  // so nothing was ever held. These are the real shapes, from libraryEntry().
  assert.equal(isMade("audio/in-tray/made/kamo-ya-quack-song.wav"), true);
  assert.equal(isMade("audio\\in-tray\\made\\kamo-ya-quack-song.wav"), true);
  assert.equal(isMade("audio/in-tray/music/made/x.wav"), false);
  assert.match(heldReason("audio/in-tray/made/kamo-ya-quack-song.wav", { made: record, status: "proposed" }), /waiting for Ingram's ear/);
  assert.equal(heldReason("audio/in-tray/music/battle/a.mp3", undefined), null);
});

test("the pipeline holds made sounds by the entries it builds, and lists sources only through librarySources", async () => {
  const { libraryEntry } = await import("../../tools/audio-pipeline/core/library-build.mjs");
  const entry = libraryEntry({ id: "kamo-ya-quack-song", relPath: "made/kamo-ya-quack-song.wav", sha256: "x", bytes: 1, probe: {}, analysis: {}, proposal: {} });
  assert.ok(heldReason(entry.source.path, { made: record }), `held by its own source.path (${entry.source.path})`);
  const { readFileSync } = await import("node:fs");
  const cli = readFileSync(new URL("../../tools/audio-pipeline/audio-pipeline.mjs", import.meta.url), "utf8");
  assert.match(cli, /librarySources\(listAudioFiles\(P\.inTray\)\)/, "the in-tray is never listed without the modular-music guard (bi-1sv)");
  assert.match(cli, /heldReason\(e\.source\?\.path/, "held by the entry's recorded source path");
});

test("how it was made: the tool, its exact arguments and its sources are all required", () => {
  assert.deepEqual(madeProblems({ made: record }), []);
  assert.deepEqual(madeProblems({ made: { ...record, sources: [] } }), [], "a sound made from nothing has an empty list");
  assert.match(madeProblems({})[0], /no record of how it was made/);
  assert.match(madeProblems({ made: { ...record, tool: " " } }).join(), /made\.tool/);
  assert.match(madeProblems({ made: { ...record, args: "--sample x" } }).join(), /made\.args/, "arguments as a list, never one string");
  assert.match(madeProblems({ made: { tool: "t", args: [] } }).join(), /made\.sources/);
});

test("held: a made sound stays out of the shipped library until its record is whole and Ingram has confirmed it", () => {
  assert.match(heldReason("made/song.wav", undefined), /no record of how it was made/);
  assert.match(heldReason("made/song.wav", { made: record }), /waiting for Ingram's ear/);
  assert.match(heldReason("made/song.wav", { made: record, status: "proposed" }), /waiting for Ingram's ear/);
  assert.match(heldReason("made/song.wav", { status: "confirmed" }), /no record/, "confirmed without a record is still held");
  assert.equal(heldReason("made/song.wav", { made: record, status: "confirmed" }), null);
  assert.equal(heldReason("music/battle/track.mp3", undefined), null, "found sounds are never held: the library behaves as it always has");
});

test("pipelineAsset adds loopAsIs from the decision and nothing else", () => {
  const asset = { id: "song", kind: "ambience", loop: true };
  assert.deepEqual(pipelineAsset(asset, { loopAsIs: true }), { ...asset, loopAsIs: true });
  assert.equal(pipelineAsset(asset, { loopAsIs: false }), asset);
  assert.equal(pipelineAsset(asset, undefined), asset);
});

test("a sandbox moves every write out of what the auto-sync ships, and may not sit inside it", () => {
  const repo = path.resolve("/repo");
  const paths = {
    inTray: path.join(repo, "audio", "in-tray"),
    library: path.join(repo, "audio", "library"),
    cache: path.join(repo, "audio", ".pipeline-cache"),
    libraryJson: path.join(repo, "data", "audio", "library.json"),
    reviewJson: path.join(repo, "data", "audio", "review.json"),
    verifyReport: path.join(repo, "audio", ".pipeline-cache", "verify-report.json")
  };
  assert.deepEqual(runPaths(paths, null, repo), { ...paths, sandbox: null });
  const box = path.resolve("/scratch/box");
  const p = runPaths(paths, box, repo);
  assert.equal(p.library, path.join(box, "library"));
  assert.equal(p.libraryJson, path.join(box, "library.json"));
  assert.equal(p.verifyReport, path.join(box, "verify-report.json"));
  assert.equal(p.inTray, paths.inTray, "sources and decisions are still read from the repo");
  assert.equal(p.reviewJson, paths.reviewJson);
  assert.equal(p.previousLibraryJson, paths.libraryJson, "ids still come from the real library");
  for (const inside of [path.join(repo, "audio", "library", "box"), path.join(repo, "data", "x"), path.join(repo, "module"), paths.library]) {
    assert.throws(() => runPaths(paths, inside, repo), /would reach the live server/, inside);
  }
  assert.doesNotThrow(() => runPaths(paths, path.join(repo, "audio", "library-sandbox"), repo), "a sibling with a similar name is outside");
});
