// Retiring, not deleting (core/retire.mjs; D154, card bi-a67.1, 2026-11-23): what the world sync does with a synced document or
// scene the build no longer has.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { MODULE_ID, RETIRED_FOLDER_NAME, isRetired, releasedCopy, retiredFolderSeed, retirementPlan } from "../module/blank-inheritance/scripts/core/retire.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "..", "module", "blank-inheritance", "scripts");
const read = (p) => readFileSync(path.join(scripts, p), "utf8");

test("retiring moves it to the folder, hides it from every player, clears every module flag and keeps a record of them", () => {
  const { update, unsetKeys, record } = retirementPlan(
    { documentName: "Actor", moduleFlags: { sourceId: "nobu", sourceHash: "abc", social: { attitude: "friendly" } }, ownership: { default: 2, userA: 3, gmB: 3 } },
    { folderId: "F1", at: "2026-11-23T10:00:00.000Z", reason: "its source left the build" }
  );
  assert.equal(update.folder, "F1");
  assert.deepEqual(update.ownership, { default: 0, userA: 0, gmB: 0 }, "every level set to NONE, none removed (Foundry refuses -= on ownership)");
  assert.deepEqual(unsetKeys.sort(), ["social", "sourceHash", "sourceId"], "no flag is left for a sync, sweep or check to find it by");
  assert.deepEqual(record, { at: "2026-11-23T10:00:00.000Z", reason: "its source left the build", sourceId: "nobu", flags: { sourceId: "nobu", sourceHash: "abc", social: { attitude: "friendly" } } });
  assert.deepEqual(update[`flags.${MODULE_ID}.retired`], record);
  assert.equal("navigation" in update, false);
  const scene = retirementPlan({ documentName: "Scene", moduleFlags: { sourceId: "s" }, ownership: {} }, { folderId: "F2", at: "t", reason: "r" });
  assert.equal(scene.update.navigation, false, "a retired scene leaves the navigation bar");
});

test("isRetired, the folder, and a released copy that keeps everything under a new id", () => {
  assert.equal(isRetired({ [MODULE_ID]: { retired: { at: "t" } } }), true);
  assert.equal(isRetired({ [MODULE_ID]: { sourceId: "x" } }), false);
  assert.equal(isRetired(null), false);
  assert.equal(RETIRED_FOLDER_NAME, "Old plot (retired)");
  assert.equal(retiredFolderSeed("JournalEntry"), "retired-folder-journalentry");
  const copy = releasedCopy({ _id: "OLD", name: "Nobu", folder: "F1", system: { a: 1 }, items: [{ _id: "i1" }], flags: { [MODULE_ID]: { retired: { at: "t", sourceId: "nobu" } } } }, { at: "t2" });
  assert.equal("_id" in copy, false, "a new id, so the build can have the old one back");
  assert.equal(copy.folder, "F1");
  assert.deepEqual(copy.items, [{ _id: "i1" }]);
  assert.deepEqual(copy.flags[MODULE_ID].retired, { at: "t", sourceId: "nobu", released: { at: "t2", fromId: "OLD" } });
});

test("the sync retires instead of deleting, and every sweep leaves a retired thing alone", () => {
  const ws = read("foundry/world-sync.mjs");
  const docs = ws.slice(ws.indexOf("async function retireOrphanedDocuments"), ws.indexOf("export async function ensureWorldSyncMacro"));
  assert.match(docs, /await retireDocument\(entry\.doc, \{ reason:/);
  assert.doesNotMatch(docs, /\.delete\(\)/, "an orphaned Actor or JournalEntry is never deleted (D154)");
  const sb = read("foundry/scene-build.mjs");
  const orphans = sb.match(/export async function retireOrphanedScenes\([\s\S]*?\n\}/)[0];
  assert.match(orphans, /await retireDocument\(scene, \{ reason:/);
  assert.doesNotMatch(orphans, /\.delete\(\)/);
  assert.match(sb, /export function isTemporaryScene\(scene\) \{\s*\n\s*if \(isRetired\(scene\?\.flags\)\) return null;/, "a retired scene is never swept as temporary");
  const stray = sb.slice(sb.indexOf("export function isSuspectedStrayScene("));
  assert.match(stray.slice(0, 300), /\{\s*\n\s*if \(isRetired\(scene\?\.flags\)\) return false;/, "nor moved as a stray");
  assert.match(sb, /if \(isRetired\(scene\.flags\)\) continue; \/\/ retired old plot is kept, never deleted/, "nor deleted as a duplicate");
  assert.match(sb, /await releaseRetired\(game\.scenes, plan\.data\._id\);\s*\n\s*const byId = game\.scenes\.get\(plan\.data\._id\);/, "a returning scene's id is freed by a copy, never by a delete");
  const sy = read("foundry/sync.mjs");
  assert.match(sy, /async function teardown\(collection, id\) \{[^}]*if \(await releaseRetired\(collection, id\)\) return;/);
  assert.match(sy, /await releaseRetired\(game\.journal, data\._id\);\s*\n\s*const existing = game\.journal\.get\(data\._id\);/);
  const rt = read("foundry/retire.mjs");
  const release = rt.match(/export async function releaseRetired\([\s\S]*?\n\}/)[0];
  assert.ok(release.indexOf("constructor.create(copy)") < release.indexOf("doc.delete()"), "the copy is made before the original goes");
  assert.match(release, /if \(!made\) throw/, "no copy, no removal");
});
