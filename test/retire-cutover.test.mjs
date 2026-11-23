// The cut-over (D154 step 3; the Boss Agent and the QA Agent, 2026-11-23): journals the module writes in play (the Party
// Notebook, The Story So Far, Objectives), the Codex it rebuilds from a generated file, and the Papers handouts given from Book
// pages are not synced documents, so the orphan sweep never retired them. Once, at the first world sync after it ships, every page
// of each play journal moves whole into a retired copy in "Old plot (retired)" and every handout retires whole, page by page taken
// back from the players. Pure rules here; the order of the Foundry calls by contract; the live proof is
// tools/module-sync/old-plot-check.mjs in the playtest rig.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CUTOVER_SETTING,
  HANDOUT_FLAG,
  MODULE_ID,
  PLAY_JOURNALS,
  cutoverDue,
  inheritedOwnership,
  retiredPagesEntryData,
  retiredPagesSeed
} from "../module/blank-inheritance/scripts/core/retire.mjs";
import { KEPT_SETTINGS, RESET_SETTINGS, START_EPISODE_ID, episodeStart, resetValues } from "../module/blank-inheritance/scripts/core/admin.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "..", "module", "blank-inheritance", "scripts");
const read = (p) => readFileSync(path.join(scripts, p), "utf8");
const fnBody = (src, name) => {
  const i = src.indexOf(`export async function ${name}(`);
  assert.ok(i >= 0, `${name} exists`);
  const j = src.indexOf("\n}\n", i);
  return src.slice(i, j + 2);
};

test("the cut-over runs once: due until its record is written, never after", () => {
  assert.equal(cutoverDue(undefined), true);
  assert.equal(cutoverDue({}), true, "the registered default, an empty object, is due");
  assert.equal(cutoverDue({ at: "" }), true);
  assert.equal(cutoverDue({ at: "2026-11-23T12:00:00.000Z", pages: [], journals: [] }), false);
  assert.equal(CUTOVER_SETTING, "oldPlotCutover");
  assert.ok(CUTOVER_SETTING in KEPT_SETTINGS && !RESET_SETTINGS.includes(CUTOVER_SETTING), "a reset keeps the record, or the cut-over would run again on 2.0's own pages");
  assert.match(read("foundry/retire.mjs"), /game\.settings\.register\(MODULE_ID, "oldPlotCutover", \{ scope: "world"/, "registered under the same key");
});

test("the play journals that carry on, and the Papers flag, are the ones the module writes", () => {
  assert.deepEqual(PLAY_JOURNALS.map((j) => j.flag), ["notebook", "storySoFar", "objectives", "codex"]);
  assert.match(read("core/notebook.mjs"), /export const NOTE_FLAG = "notebook";/);
  assert.match(read("foundry/story-so-far.mjs"), /const FLAG = "storySoFar";/);
  assert.match(read("foundry/codex.mjs"), /setFlag\(MODULE_ID, "codex", true\)/);
  assert.match(read("foundry/handouts.mjs"), /handout: \{ id: plan\.handoutId \}/);
  assert.equal(HANDOUT_FLAG, "handout");
  assert.equal(retiredPagesSeed("notebook"), "retired-pages-notebook");
});

test("a page's own ownership is set to inherit, so a retired journal's NONE holds for every page (the acceptance letters)", () => {
  assert.deepEqual(inheritedOwnership({ default: -1, userA: 3 }), { default: -1, userA: -1 }, "a personal page stops granting its player");
  assert.deepEqual(inheritedOwnership({ default: 2 }), { default: -1 });
  assert.equal(inheritedOwnership({ default: -1 }), null, "nothing to change");
  assert.equal(inheritedOwnership({}), null);
  assert.equal(inheritedOwnership(undefined), null);
});

test("the retired copy keeps every page whole under its own id, GM-only, with where they came from", () => {
  const pages = [
    { _id: "p1", name: "Section Officer Vetch", type: "text", ownership: { default: -1, userA: 3 }, flags: { [MODULE_ID]: { notebook: { kind: "person", subject: "summon-section-officer" } } } },
    { _id: "p2", name: "Old Lin", type: "text", text: { content: "<p>words</p>" } }
  ];
  const data = retiredPagesEntryData({ kind: "notebook", name: "The Party Notebook", id: "NB" }, pages, { id: "R1", folderId: "F", at: "t", reason: "r" });
  assert.equal(data._id, "R1");
  assert.equal(data.name, "The Party Notebook (old plot)");
  assert.equal(data.folder, "F");
  assert.deepEqual(data.ownership, { default: 0 }, "hidden from players");
  assert.deepEqual(data.pages.map((p) => p._id), ["p1", "p2"], "every page, under its own id");
  assert.ok(data.pages.every((p) => JSON.stringify(p.ownership) === JSON.stringify({ default: -1 })), "every page inherits the copy's NONE");
  assert.deepEqual(data.pages[0].flags, pages[0].flags, "a page's own flags travel with it");
  assert.equal(data.pages[1].text.content, "<p>words</p>");
  assert.deepEqual(data.flags[MODULE_ID].retired.pagesFrom, { kind: "notebook", entryId: "NB", entryName: "The Party Notebook" });
  assert.equal(data.flags[MODULE_ID].notebook, undefined, "the copy is not a notebook: nothing finds it as a live one");
});

test("contract: once only, copied and checked before anything is removed, the Papers retired whole", () => {
  const body = fnBody(read("foundry/retire.mjs"), "retireOldPlayJournals");
  assert.match(body, /if \(!cutoverDue\(before\)\) return \{ skipped: true/, "does nothing once its record exists");
  const created = body.indexOf("JournalEntry.create(retiredPagesEntryData(");
  const checked = body.indexOf("if (kept.length !== data.length) throw");
  const removed = body.indexOf('entry.deleteEmbeddedDocuments("JournalEntryPage", kept)');
  assert.ok(created > 0 && checked > created && removed > checked, "pages are removed from the live journal only after every one reached the copy");
  assert.match(body, /\{ keepId: true, keepEmbeddedIds: true \}/, "the copy keeps the pages' own ids");
  assert.match(body, /game\.journal\.filter\(\(j\) => j\.getFlag\(MODULE_ID, HANDOUT_FLAG\) && !isRetired\(j\.flags\)\)/);
  assert.match(body, /await retireDocument\(entry, \{ reason \}\)/);
  const recorded = body.indexOf("await game.settings.set(MODULE_ID, CUTOVER_SETTING, record)");
  assert.ok(recorded > removed, "the record is written last, so a cut-over that failed half way runs again");
  assert.ok(!/\.delete\(\)/.test(body), "no journal is deleted");
});

test("contract: retiring any journal takes its pages' own levels back too", () => {
  const body = fnBody(read("foundry/retire.mjs"), "retireDocument");
  const inherit = body.indexOf('if (doc.documentName === "JournalEntry") await pagesInherit(doc);');
  assert.ok(inherit > 0 && inherit < body.indexOf("await doc.update(update);"));
});

test("contract: the sync runs the cut-over before writing the Codex, whose rebuild replaces the whole journal", () => {
  const sync = read("foundry/world-sync.mjs");
  const cut = sync.indexOf('step("retiring the old plot\'s play journals", () => retireOldPlayJournals())');
  const codex = sync.indexOf('step("writing the Codex", () => syncCodex())');
  assert.ok(cut > 0 && codex > cut, "the Codex's old pages are copied out before syncCodex deletes and rebuilds it");
  assert.match(sync, /registerRetireSettings\(\);/);
  assert.match(sync, /cutover\.pages\.map\(\(p\) => `\$\{p\} \(old plot's pages\)`\)/, "the sync's card says what it retired");
});

test("contract: a 2.0 handout never reuses a retired old one's entry", () => {
  const src = read("foundry/handouts.mjs");
  const release = src.indexOf("await releaseRetired(game.journal, id);");
  assert.ok(release > 0 && release < src.indexOf("const existing = game.journal.get(id);", release));
});

test("the admin reset no longer starts on the old Episode One, and a missing episode file never stops it", () => {
  assert.equal(START_EPISODE_ID, null, "the old Episode One left the build (D154)");
  assert.deepEqual(episodeStart(null).episodeId, null);
  assert.equal(resetValues(episodeStart(null)).bookState.episode, null, "the GM Book on no episode, not the old c1e1");
  assert.equal(resetValues({ ...episodeStart(null), bookEpisode: "b1e1" }).bookState.episode, "b1e1");
  const actions = read("foundry/admin-actions.mjs");
  assert.match(actions, /const EPISODE_IDS = Object\.freeze\(\[\]\);/);
  assert.match(fnBody(actions, "resetToStart"), /const episode = await loadStartEpisode\(\);/);
  assert.match(actions, /async function loadStartEpisode\(\) \{\n  if \(!START_EPISODE_ID\) return null;\n  try \{/, "never throws, so the snapshot and the reset still run");
});
