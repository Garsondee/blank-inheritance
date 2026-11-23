// REGRESSION (QA Agent R1, 2026-11-23): after the old plot left the build (D154), the Admin panel's jump to a scene still fetched
// the retired data/campaign/episodes/episode-c1e1-mothers-maiden-name.json (HTTP 404) and threw, so the GM walker could not open
// E0's page, and a GM pressing Jump would have met the same. The walker fell back to that id when a Book episode has no episode
// file (E0 has none), and other paths defaulted to the old Book episode "c1e1". This holds that no code path names an old episode
// any more, and that the jump works with no episode file at all.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const walk = (dir) => readdirSync(dir).flatMap((n) => { const p = path.join(dir, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".mjs") ? [p] : []; });
// the code alone: comments may (and do) tell the history of the old ids
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const OLD = [/episode-c1e1-mothers-maiden-name/, /episode-c1e2-scheduled-exercise/, /\?\?\s*"c1e1"/, /=\s*"c1e1"/, /episode:\s*"c1e1"/];

test("no module code, nor the rig's walker and hub, names an old episode or falls back to the old Book episode", () => {
  const files = [
    ...walk(path.join(repo, "module", "blank-inheritance", "scripts")),
    ...["bots", "core", "hub"].flatMap((d) => walk(path.join(repo, "tools", "playtest", d)))
  ];
  assert.ok(files.length > 100, `expected the module's scripts and the rig's code, found ${files.length}`);
  const hits = [];
  for (const f of files) {
    const src = code(readFileSync(f, "utf8"));
    for (const re of OLD) if (re.test(src)) hits.push(`${path.relative(repo, f)}: ${re}`);
  }
  assert.deepEqual(hits, [], "an old episode id is back in a code path; it 404s since the old plot left the build");
});

test("the jump works with no episode file: it needs only the page, and a missing file never throws", () => {
  const src = readFileSync(path.join(repo, "module", "blank-inheritance", "scripts", "foundry", "admin-actions.mjs"), "utf8");
  const i = src.indexOf("export async function jumpToScene(");
  const body = src.slice(i, src.indexOf("\n}\n", i));
  assert.match(body, /if \(!isGM\(\) \|\| !briefId\) return false;/, "an episode id is no longer required");
  assert.match(body, /const episode = episodeId \? await loadEpisode\(episodeId\)\.catch\(\(\) => null\) : null;/, "a missing episode file is no episode, not a throw");
  assert.ok(body.indexOf("await openBookOnBrief(briefId);") < body.indexOf("loadEpisode("), "the Book opens on the page before any episode file is read");
  // QA's S2: E0's backdrop "lobby" is a scene-set id, not a brief; the jump finds that scene by its sourceId, as the Book does
  assert.match(body, /sceneForBrief\(briefId\) \?\? game\.scenes\.find\(\(s\) => s\.getFlag\(MODULE_ID, "sourceId"\) === briefId && !s\.getFlag\(MODULE_ID, "retired"\)\)/);
  const walker = readFileSync(path.join(repo, "tools", "playtest", "bots", "gm-walker.mjs"), "utf8");
  assert.match(walker, /ref: plan\.ref \?\? null \}\)/, "the walker passes no episode when the Book episode has none (E0)");
});
