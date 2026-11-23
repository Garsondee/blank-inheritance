/**
 * Retiring, not deleting: the Foundry half (core/retire.mjs says what and why; D154, card bi-a67.1).
 *
 * Thin on purpose: find or make the folder, apply the core's plan through Foundry's own Document API, and the one rescue the
 * deleting code already had (the table is never left on a scene that leaves its place). GM only.
 */

import { deriveFoundryId } from "../core/ids.mjs";
import {
  CUTOVER_SETTING,
  HANDOUT_FLAG,
  MODULE_ID,
  PLAY_JOURNALS,
  RETIRED_FOLDER_COLOR,
  RETIRED_FOLDER_NAME,
  cutoverDue,
  inheritedOwnership,
  isRetired,
  releasedCopy,
  retiredFolderSeed,
  retiredPagesEntryData,
  retiredPagesSeed,
  retirementPlan
} from "../core/retire.mjs";

/** The cut-over's record (core/retire.mjs#CUTOVER_SETTING): kept by a reset, it is a fact about the world, not play. */
export function registerRetireSettings() {
  // the literal is CUTOVER_SETTING (a test holds the two equal; the settings contract reads a key from its own file)
  game.settings.register(MODULE_ID, "oldPlotCutover", { scope: "world", config: false, type: Object, default: {} });
}

/** Every page of a journal set to inherit the entry's level (a page's own level would otherwise outlive the entry's NONE). */
async function pagesInherit(entry) {
  const updates = [];
  for (const page of entry.pages ?? []) {
    const ownership = inheritedOwnership(page.toObject().ownership);
    if (ownership) updates.push({ _id: page.id, ownership });
  }
  if (updates.length) await entry.updateEmbeddedDocuments("JournalEntryPage", updates);
}

/** The "Old plot (retired)" folder for one document type, made once at a deterministic id. */
export async function ensureRetiredFolder(documentName) {
  const id = await deriveFoundryId(retiredFolderSeed(documentName));
  const existing = game.folders.get(id);
  if (existing) return existing;
  return Folder.create(
    { _id: id, name: RETIRED_FOLDER_NAME, type: documentName, color: RETIRED_FOLDER_COLOR, sorting: "a", flags: { [MODULE_ID]: { kind: "retired-folder" } } },
    { keepId: true }
  );
}

/** Retire one Actor, JournalEntry or Scene the build no longer has. Returns its name, for the report. */
export async function retireDocument(doc, { reason }) {
  if (!game.user?.isGM || !doc || isRetired(doc.flags)) return null;
  // the table is never left on a scene that leaves its place (the same rescue the deleting code had)
  if (doc.documentName === "Scene" && doc.active) {
    const landing = game.scenes.find((s) => s.getFlag(MODULE_ID, "kind") === "landing" && s.id !== doc.id);
    if (landing) await landing.activate();
  }
  const folder = await ensureRetiredFolder(doc.documentName);
  const { update, unsetKeys } = retirementPlan(
    { documentName: doc.documentName, moduleFlags: doc.flags?.[MODULE_ID] ?? {}, ownership: doc.ownership ?? {} },
    { folderId: folder.id, at: new Date().toISOString(), reason }
  );
  if (doc.documentName === "JournalEntry") await pagesInherit(doc);
  await doc.update(update);
  for (const key of unsetKeys) await doc.unsetFlag(MODULE_ID, key);
  return doc.name;
}

/**
 * If a retired document holds this id, give the id back to the build: copy it whole into the retired folder under a new id, then
 * remove the original. True when it did. Called before the sync makes anything at a deterministic id.
 */
export async function releaseRetired(collection, id) {
  const doc = collection?.get?.(id);
  if (!doc || !isRetired(doc.flags)) return false;
  const copy = releasedCopy(doc.toObject(), { at: new Date().toISOString() });
  const made = await doc.constructor.create(copy);
  if (!made) throw new Error(`could not keep a copy of the retired "${doc.name}"; it was left where it is`);
  await doc.delete();
  return true;
}

/**
 * The one-shot cut-over (core/retire.mjs#CUTOVER_SETTING): every page of each play journal into its retired copy (copied whole and
 * checked, then removed from the live journal, whose document stays), and every Papers handout retired whole. Run by the world
 * sync before the Codex is written, so the Codex's pages are kept, not deleted by its rebuild. Does nothing once its record exists.
 */
export async function retireOldPlayJournals({ reason = "the old plot left the build (D154): made in its play" } = {}) {
  if (!game.user?.isGM) return null;
  const before = game.settings.get(MODULE_ID, CUTOVER_SETTING);
  if (!cutoverDue(before)) return { skipped: true, at: before.at, pages: [], journals: [] };
  const at = new Date().toISOString();
  const folder = await ensureRetiredFolder("JournalEntry");
  const pages = [];
  const journals = [];
  for (const kind of PLAY_JOURNALS) {
    for (const entry of game.journal.filter((j) => j.getFlag(MODULE_ID, kind.flag) === true && !isRetired(j.flags))) {
      if (!entry.pages.size) continue;
      const id = await deriveFoundryId(retiredPagesSeed(kind.kind));
      const data = entry.pages.contents.map((page) => page.toObject());
      let copy = game.journal.get(id);
      if (!copy) {
        copy = await JournalEntry.create(retiredPagesEntryData({ kind: kind.kind, name: entry.name, id: entry.id }, data, { id, folderId: folder.id, at, reason }), { keepId: true, keepEmbeddedIds: true });
      } else {
        const missing = data.filter((p) => !copy.pages.has(p._id)).map((p) => ({ ...p, ownership: { default: -1 } }));
        if (missing.length) await copy.createEmbeddedDocuments("JournalEntryPage", missing, { keepId: true });
      }
      // removed from the live journal only once every one of them is safe in the copy
      const kept = data.filter((p) => copy?.pages.has(p._id)).map((p) => p._id);
      if (kept.length !== data.length) throw new Error(`only ${kept.length} of ${data.length} pages of "${entry.name}" reached their retired copy; none were removed`);
      await entry.deleteEmbeddedDocuments("JournalEntryPage", kept);
      pages.push(`${entry.name}: ${kept.length} page(s)`);
    }
  }
  for (const entry of game.journal.filter((j) => j.getFlag(MODULE_ID, HANDOUT_FLAG) && !isRetired(j.flags))) {
    const name = await retireDocument(entry, { reason });
    if (name) journals.push(name);
  }
  const record = { at, reason, pages, journals };
  await game.settings.set(MODULE_ID, CUTOVER_SETTING, record);
  return { skipped: false, ...record };
}
