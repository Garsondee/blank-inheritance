// Her scene edits and canon/ (design/scene-edits.md). Until 26 November 2026 a scene rebuilt in canon/
// (attic/design/story-data-refactor.md) had two copies: canon/scenes|challenges/<id>.json and the data/ file built from
// it. Her edit went into the canon copy, and the same pull rebuilt canon into data/ with the story build (edits.mjs's old
// canonFilePath and repoDocs), so that a later `story build` could not put the old canon words back over hers.
//
// The canon cut (D189) ended both: canon/ is the old plot's store, nothing rebuilds data/ from it any more, so data/ is
// the one repo copy of what she edits, and the merge neither writes canon/ nor runs the old story model. These tests hold
// that, with an old canon copy of the scene still lying about. Offline, scratch repo, same pattern as
// test/scene-edits/tools.test.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { makeRecord, recordFilename } from "../../module/blank-inheritance/scripts/core/scene-edits.mjs";
import { formatJson, readJsonFile } from "../../tools/scene-edits/store.mjs";
import { folderInbox } from "../../tools/scene-edits/inbox.mjs";
import * as edits from "../../tools/scene-edits/edits.mjs";

const { checkReversions, pathsFor, runPull } = edits;
const BRIEF_ID = "episode-t9--canon-speech";
const FILE = `scene-briefs/${BRIEF_ID}`;

function sceneBrief(readAloud) {
  return {
    $schema: "../schema/scene-brief.schema.json",
    id: BRIEF_ID,
    type: "scene-brief",
    episodeRef: "episode-t9",
    sceneRef: "canon-speech",
    title: "The Canon Speech",
    runsAbout: "6 minutes",
    beats: [{ id: "open", kind: "action", text: "Open", readAloud }]
  };
}

/** A scratch repo where this scene was once rebuilt in canon: canon/scenes/ and data/scene-briefs/ agree. */
function scratch() {
  const root = mkdtempSync(path.join(os.tmpdir(), "bi-scene-edits-canon-"));
  const storage = path.join(root, "server-storage");
  mkdirSync(path.join(root, "canon", "scenes"), { recursive: true });
  mkdirSync(path.join(root, "data", "scene-briefs"), { recursive: true });
  mkdirSync(path.join(root, "data", "episodes"), { recursive: true });
  mkdirSync(path.join(root, "data", "campaign"), { recursive: true });
  mkdirSync(storage, { recursive: true });
  const brief = sceneBrief("Start high.");
  const text = formatJson(brief, "\n");
  writeFileSync(path.join(root, "canon", "scenes", `${BRIEF_ID}.json`), text);
  writeFileSync(path.join(root, "data", "scene-briefs", `${BRIEF_ID}.json`), text);
  writeFileSync(
    path.join(root, "data", "episodes", "episode-t9.json"),
    formatJson({ id: "episode-t9", scenes: [{ order: 0, id: "canon-speech", title: "The Canon Speech", briefRef: BRIEF_ID }] })
  );
  let tick = 0;
  const edit = (spec) => {
    tick += 1;
    const record = makeRecord({
      file: FILE,
      briefId: BRIEF_ID,
      by: "Ingram",
      at: new Date(Date.UTC(2026, 8, 27, 21, 0, tick)).toISOString(),
      rand: `c${String(tick).padStart(4, "0")}`,
      ...spec
    });
    writeFileSync(path.join(storage, recordFilename(record)), JSON.stringify(record, null, 2));
    return record;
  };
  const canonPath = path.join(root, "canon", "scenes", `${BRIEF_ID}.json`);
  const dataPath = path.join(root, "data", "scene-briefs", `${BRIEF_ID}.json`);
  return { root, storage, paths: pathsFor(root), edit, canonPath, dataPath, oldCanon: text, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test("her edit lands in data/, even where an old canon copy of the scene lies about: canon/ is never written (D189)", async () => {
  const s = scratch();
  try {
    s.edit({ op: "set", path: ["beats", { id: "open" }, "readAloud"], before: "Start high.", after: "Start high, high enough to see the world curve." });
    const result = await runPull({ paths: s.paths, inbox: folderInbox(s.storage) });
    assert.equal(result.results[0]?.result, "merged", JSON.stringify(result.results));
    assert.equal(readJsonFile(s.dataPath).doc.beats[0].readAloud, "Start high, high enough to see the world curve.", "her words are in data/");
    assert.equal(readFileSync(s.canonPath, "utf8"), s.oldCanon, "the old canon copy is left exactly as it was");
    assert.deepEqual(readdirSync(path.join(s.root, "canon", "scenes")), [`${BRIEF_ID}.json`], "nothing new is written in canon/");
    assert.deepEqual(checkReversions(s.paths), [], "nothing old crept back in");
  } finally {
    s.cleanup();
  }
});

test("a second edit after the first pull finds no clash: the merge compares against data/, where her first edit went", async () => {
  const s = scratch();
  try {
    s.edit({ op: "set", path: ["title"], before: "The Canon Speech", after: "The Speech, Rewritten" });
    await runPull({ paths: s.paths, inbox: folderInbox(s.storage) });
    s.edit({ op: "set", path: ["runsAbout"], before: "6 minutes", after: "9 minutes" });
    const second = await runPull({ paths: s.paths, inbox: folderInbox(s.storage) });
    assert.ok(second.results.every((r) => r.result === "merged"), JSON.stringify(second.results));
    const doc = readJsonFile(s.dataPath).doc;
    assert.equal(doc.title, "The Speech, Rewritten");
    assert.equal(doc.runsAbout, "9 minutes");
    assert.equal(readFileSync(s.canonPath, "utf8"), s.oldCanon, "canon/ is still untouched");
  } finally {
    s.cleanup();
  }
});

test("the scene edits need nothing of the old story tools: no import of tools/story, and no canon routing left", () => {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "tools", "scene-edits");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mjs"));
  assert.ok(files.includes("edits.mjs"), "found the scene-edits tools");
  for (const f of files) {
    const src = readFileSync(path.join(dir, f), "utf8");
    assert.doesNotMatch(src, /from "\.\.\/story\//, `tools/scene-edits/${f} imports nothing from tools/story`);
  }
  assert.equal(edits.canonFilePath, undefined, "edits.mjs no longer sends an edit into canon/");
});
