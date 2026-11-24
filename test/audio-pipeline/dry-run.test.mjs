// tools/audio-pipeline/core/dry-run.mjs: a real run said before it happens (bi-1sv).

import { test } from "node:test";
import assert from "node:assert/strict";

import { describeDiff, diffLibraries } from "../../tools/audio-pipeline/core/dry-run.mjs";

const asset = (id, { sha = id, path = `audio/in-tray/x/${id}.wav`, kind = "music", decoded = 60 } = {}) => ({
  id,
  source: { path, sha256: sha },
  analysis: { decodedDurationSec: decoded, integratedLufs: -18 },
  proposal: { kind }
});

test("the diff names what a run would add, remove and correct, and leaves the untouched out", () => {
  const before = { assets: [asset("same"), asset("gone"), asset("short", { decoded: 55.5 }), asset("moved")] };
  const after = { assets: [asset("same"), asset("short", { decoded: 59.7 }), asset("moved", { path: "audio/in-tray/y/moved.wav" }), asset("new", { kind: "ambience" })] };
  const d = diffLibraries(before, after);
  assert.deepEqual(d.added, [{ id: "new", kind: "ambience", path: "audio/in-tray/x/new.wav" }]);
  assert.deepEqual(d.removed, [{ id: "gone", kind: "music", path: "audio/in-tray/x/gone.wav" }]);
  assert.deepEqual(d.changed, [
    { id: "moved", fields: { path: ["audio/in-tray/x/moved.wav", "audio/in-tray/y/moved.wav"] } },
    { id: "short", fields: { decodedDurationSec: [55.5, 59.7] } }
  ]);
  assert.deepEqual(diffLibraries(before, before), { added: [], removed: [], changed: [] });
  assert.deepEqual(diffLibraries(null, { assets: [asset("a")] }).added.map((x) => x.id), ["a"], "a first run adds everything");
});

test("the report says plainly that nothing was written, and what would be encoded and why", () => {
  const d = diffLibraries({ assets: [] }, { assets: [asset("new", { kind: "sfx" })] });
  const text = describeDiff(d, [{ id: "new", reason: "never processed" }]);
  assert.match(text, /^DRY RUN: nothing written, nothing encoded\./);
  assert.match(text, /would add 1 asset\(s\) \(1 sfx\)/);
  assert.match(text, /\+ new \[sfx\]/);
  assert.match(text, /would encode 1 file\(s\)/);
  assert.match(text, /1 never processed/);
  assert.match(describeDiff(diffLibraries({ assets: [] }, { assets: [] })), /would encode 0 file/);
});
