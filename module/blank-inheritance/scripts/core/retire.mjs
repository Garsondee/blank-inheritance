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
 * The seed of the first landing code's own lobby, "Directorate HQ — Lobby" (foundry/landing-scene.mjs builds it, unflagged,
 * when a world has no authored landing scene).
 */
export const FALLBACK_LOBBY_SEED = "landing-scene";

/**
 * Is this scene the first landing code's stray fallback lobby, now that the scene set has an authored landing? (Boss Agent,
 * 2026-11-23: retire it, never delete.) Recognised only by its deterministic id AND having no module flags at all, so a scene
 * a person made, or one this pipeline built and flagged, can never match. Never while no authored landing exists, because
 * then the fallback is the only landing there is.
 *
 * @param scene { id, moduleFlags }  its id and its `flags["blank-inheritance"]`
 * @param opts  { fallbackId, authoredLandingExists }  deriveFoundryId(FALLBACK_LOBBY_SEED), and whether a scene flagged
 *              kind "landing" exists
 */
export function isStrayFallbackLobby(scene, { fallbackId, authoredLandingExists }) {
  if (!authoredLandingExists || !fallbackId || scene?.id !== fallbackId) return false;
  const own = scene.moduleFlags;
  return !own || (typeof own === "object" && Object.keys(own).length === 0);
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

/* ------------------------------------------------------------------------------------------------------------------------- */
/*  The cut-over: the old plot's play journals (D154 step 3, the Boss Agent and the QA Agent, 2026-11-23)                     */
/* ------------------------------------------------------------------------------------------------------------------------- */

/**
 * Journals the module writes DURING PLAY (or rebuilds from a generated file) are not synced documents, so the orphan sweep never
 * sees them: the Party Notebook, The Story So Far, Objectives and the Codex keep their documents (each carries on in 2.0), while
 * Papers handouts are given from Book pages. When the old plot left the build, every page in them was the old plot's, because
 * nothing in 2.0 had been played. So the cut-over is ONE-SHOT, recorded in the world setting CUTOVER_SETTING: the first world
 * sync after it ships moves every page of each play journal into a retired copy in "Old plot (retired)" (copied whole, then
 * removed from the live journal), and retires every handout entry whole (taken back from the players, page by page). Once the
 * record is written it never runs again, so no 2.0 page can ever be retired by it. Recoverable throughout, never deleted.
 */
export const CUTOVER_SETTING = "oldPlotCutover";

/** The play journals that carry on in 2.0: each keeps its document, its old pages retire. Found by their own module flag. */
export const PLAY_JOURNALS = Object.freeze([
  Object.freeze({ kind: "notebook", flag: "notebook" }),
  Object.freeze({ kind: "story-so-far", flag: "storySoFar" }),
  Object.freeze({ kind: "objectives", flag: "objectives" }),
  Object.freeze({ kind: "codex", flag: "codex" })
]);

/** A journal given as Papers (foundry/handouts.mjs): its entry carries the `handout` flag. */
export const HANDOUT_FLAG = "handout";

/** The seed of the retired copy that holds one play journal's old pages. */
export const retiredPagesSeed = (kind) => `retired-pages-${kind}`;

/** Has the cut-over still to run in this world? (its record, as stored) */
export function cutoverDue(record) {
  return !(record && typeof record === "object" && typeof record.at === "string" && record.at);
}

/**
 * A page's ownership with every level set to INHERIT (-1), so the page follows its entry. A page's own level wins over the
 * entry's (common/abstract/document.mjs getUserLevel), so an entry retired at NONE still shows a page that grants a player its
 * own level: the acceptance letter's six personal pages. Each key is set, never removed (Foundry refuses "-=" on ownership).
 * Null when there is nothing to change.
 */
export function inheritedOwnership(ownership) {
  const keys = Object.keys(ownership ?? {});
  if (!keys.some((k) => ownership[k] !== -1)) return null;
  return Object.fromEntries(keys.map((k) => [k, -1]));
}

/**
 * The retired copy of one play journal's old pages: a GM-only journal in "Old plot (retired)", named for the journal, every page
 * whole under its own id, every page inheriting the copy's NONE, and a retired record saying where they came from.
 *
 * @param from  { kind, name, id }  the live journal the pages leave
 * @param pages  each page's toObject()
 */
export function retiredPagesEntryData(from, pages, { id, folderId, at, reason }) {
  return {
    _id: id,
    name: `${from.name} (old plot)`,
    folder: folderId,
    ownership: { default: 0 },
    pages: (pages ?? []).map((p) => ({ ...p, ownership: { default: -1 } })),
    flags: { [MODULE_ID]: { retired: { at, reason, sourceId: null, flags: {}, pagesFrom: { kind: from.kind, entryId: from.id ?? null, entryName: from.name } } } }
  };
}
