/**
 * Retiring, not deleting: what the world sync does with a document or scene it built whose source has left the build.
 *
 * D154 (2026-11-22, card bi-a67.1): the old plot is "kept recoverable, never deleted". Until then the world sync deleted every
 * synced Actor, JournalEntry and Scene the build no longer named (foundry/world-sync.mjs#retireOrphanedDocuments,
 * foundry/scene-build.mjs#retireOrphanedScenes). Now each is RETIRED: moved into a world folder "Old plot (retired)" of its own
 * document type, its module flags cleared (so no sync, sweep or check ever finds it as ours again), a `retired` record kept in their
 * place (when, why, and the flags it had, so it can be put back), hidden from players, still openable by the GM.
 *
 * Three kinds of thing are still deleted, on purpose: scratch scenes (a stage demo its tool rebuilds, Foundry's own blank
 * new-world scene, a self-labelled test scene: foundry/scene-build.mjs#isTemporaryScene), empty duplicate copies of a scene that
 * still exists (nothing placed on them), and the map pins the sync generated (markers derived from data, replaced by departures).
 * None of them is plot, nothing in them was written by anyone, and filing them would bury the real old plot in noise.
 *
 * One edge: the sync makes each document at an id derived from its source, so a retired document holds the id its source would
 * get if it ever came back into the build. Then the sync RELEASES it first (foundry/retire.mjs#releaseRetired): a whole copy goes
 * into the folder under a new id, and only then is the original removed, so nothing is lost and the build has its id.
 *
 * Pure: no Foundry.
 */

export const MODULE_ID = "blank-inheritance";
export const RETIRED_FOLDER_NAME = "Old plot (retired)";
export const RETIRED_FOLDER_COLOR = "#6b5a3e";

/** The seed of the retired folder's deterministic id, one per document type ("Actor", "JournalEntry", "Scene"). */
export const retiredFolderSeed = (documentName) => `retired-folder-${String(documentName).toLowerCase()}`;

/** Has this document been retired? (its module flags, or the whole flags object) */
export function isRetired(flags) {
  const own = flags?.[MODULE_ID] ?? flags;
  return Boolean(own && typeof own === "object" && own.retired);
}

/**
 * What retiring one document changes.
 *
 * @param doc  { documentName, moduleFlags, ownership }  its type, its `flags["blank-inheritance"]`, its ownership
 * @param opts { folderId, at, reason }
 * @returns { update, unsetKeys, record }  `update` for Document#update (folder, ownership, a scene's navigation, the record),
 *          then `unsetKeys`, each module flag to remove with Document#unsetFlag
 */
export function retirementPlan(doc, { folderId, at, reason }) {
  const flags = { ...(doc?.moduleFlags ?? {}) };
  delete flags.retired;
  const record = { at, reason, sourceId: flags.sourceId ?? null, flags };
  // hidden from players: every user's own level and the default drop to NONE (a GM sees everything regardless). Each key is set,
  // never removed: Foundry refuses the "-=" form on the ownership field (design/foundry-technical-reference.md).
  const ownership = { default: 0 };
  for (const key of Object.keys(doc?.ownership ?? {})) ownership[key] = 0;
  const update = {
    folder: folderId,
    ownership,
    [`flags.${MODULE_ID}.retired`]: record,
    ...(doc?.documentName === "Scene" ? { navigation: false } : {})
  };
  return { update, unsetKeys: Object.keys(flags), record };
}

/**
 * The data for a whole copy of a retired document, so its id can be given back to the build (see the header). Everything is
 * kept, under a new id, in the same folder; the record says it was released and from which id.
 */
export function releasedCopy(data, { at }) {
  const { _id, ...rest } = data ?? {};
  const own = rest.flags?.[MODULE_ID] ?? {};
  return {
    ...rest,
    flags: { ...(rest.flags ?? {}), [MODULE_ID]: { ...own, retired: { ...(own.retired ?? {}), released: { at, fromId: _id ?? null } } } }
  };
}
