/**
 * Retiring, not deleting: the Foundry half (core/retire.mjs says what and why; D154, card bi-a67.1).
 *
 * Thin on purpose: find or make the folder, apply the core's plan through Foundry's own Document API, and the one rescue the
 * deleting code already had (the table is never left on a scene that leaves its place). GM only.
 */

import { deriveFoundryId } from "../core/ids.mjs";
import { MODULE_ID, RETIRED_FOLDER_COLOR, RETIRED_FOLDER_NAME, isRetired, releasedCopy, retiredFolderSeed, retirementPlan } from "../core/retire.mjs";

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
