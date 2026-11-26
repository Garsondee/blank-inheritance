/**
 * The bells on the GM Book's Stage cues (bi-a67.77): every authored cue fired by a page's Stage cue names a cue that
 * a page really has (a renamed or mistyped id would ring nothing, silently), and plays real library sounds. Her word
 * (C119): the Banker is the cash register, wherever it rings.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildLibraryIndex } from "../module/blank-inheritance/scripts/core/audio-library.mjs";
import { validateCue } from "../module/blank-inheritance/scripts/core/audio-director.mjs";
import { BOOK_HOME } from "../module/blank-inheritance/scripts/core/book/edits.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(path.join(root, p), "utf8"));
const cueDir = "data/audio/cues";
const cues = readdirSync(path.join(root, cueDir)).filter((f) => f.endsWith(".json")).map((f) => read(`${cueDir}/${f}`));
const stageCues = cues.filter((c) => (c.triggers ?? []).some((t) => t.on === "stage-cue"));

// every `- <id> [@lever]: text` line under a page's `## Stage`, in every Book folder
function pageStageCues() {
  const ids = new Set();
  const bookRoot = path.join(root, BOOK_HOME);
  for (const dir of readdirSync(bookRoot, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const f of readdirSync(path.join(bookRoot, dir.name)).filter((n) => n.endsWith(".md"))) {
      const lines = readFileSync(path.join(bookRoot, dir.name, f), "utf8").split(/\r?\n/);
      let inStage = false;
      for (const line of lines) {
        if (/^## /.test(line)) inStage = /^## Stage\s*$/.test(line);
        else if (inStage) { const m = /^- ([a-z0-9][a-z0-9-]*)(?:\s+@[a-z0-9-]+)?:/.exec(line); if (m) ids.add(m[1]); }
      }
    }
  }
  return ids;
}

test("every stage-cue audio cue names a Stage cue some Book page has", () => {
  const onPages = pageStageCues();
  assert.ok(stageCues.length > 0, "there are bell cues to check");
  for (const c of stageCues) for (const t of c.triggers.filter((t) => t.on === "stage-cue")) {
    assert.ok(onPages.has(t.cue), `${c.id}: no Book page has a Stage cue "${t.cue}"`);
  }
});

test("every audio cue validates against the real library", () => {
  const index = buildLibraryIndex({ library: read("data/audio/library.json"), review: read("data/audio/review.json"), registry: read("data/campaign/asset-registry.json") });
  const soundscapeIds = new Set(readdirSync(path.join(root, "data/audio/soundscapes")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")));
  for (const c of cues) assert.deepEqual(validateCue(c, index, soundscapeIds), [], c.id);
});

test("the Banker rings as the cash register (C119)", () => {
  const banker = stageCues.filter((c) => c.triggers.some((t) => t.cue === "banker-bell"));
  assert.ok(banker.length > 0, "the lorry's banker-bell has a cue");
  for (const c of banker) assert.ok(c.steps.some((s) => s.do === "sting" && s.track === "cash-register-bell"), c.id);
});
