/**
 * The attitude ledger, the Foundry half (core/attitudes.mjs is the pure half; design/npc-agent.md, "Attitudes").
 *
 * The ledger is the GM Book's run state, so every write goes through foundry/book.mjs#updateBook, the one queue that writes it:
 * two quick presses, a haunt shift and a request from the repo can never lose one another. Reads work for anyone (a world setting
 * reaches every client, which is also why nothing secret is kept in it); writes are the GM's.
 */

import { bookState, updateBook } from "./book.mjs";
import { fetchModuleJson } from "./io.mjs";
import { applyAttitudeRequests, buildCastIndex, foldLegacyAttitudes, recordAttitude, resolvePerson, stepOf } from "../core/attitudes.mjs";

const MODULE_ID = "blank-inheritance";
/** The repo's requests, shipped with the campaign data (data/campaign/attitude-requests.json lands under the doubled path). */
export const REQUESTS_PATH = "data/campaign/campaign/attitude-requests.json";

let indexPromise = null;
/** Every person the Book knows, from the same built files the Book reads (data/campaign/book/). Cached; `fresh` rereads. */
export function castIndex({ fresh = false } = {}) {
  if (fresh || !indexPromise) {
    indexPromise = (async () => {
      const list = await fetchModuleJson("data/campaign/book/index.json").catch(() => null);
      const ids = [...new Set([...(list?.episodes ?? []).map((e) => e.id), "haunts"])];
      const books = await Promise.all(ids.map((id) => fetchModuleJson(`data/campaign/book/${id}.json`).catch(() => null)));
      return buildCastIndex(books.filter(Boolean));
    })();
  }
  return indexPromise;
}

/** Where a person stands now (cast id or data-file id). */
export async function attitudeNow(id) {
  return stepOf(bookState(), await castIndex(), id);
}

/** The ledger's steps for these people, only those it has recorded (the rest stand at their cast start). */
export async function attitudesFor(ids) {
  const index = await castIndex();
  const state = bookState();
  const out = {};
  for (const id of ids) {
    const key = resolvePerson(index, id);
    if (Object.prototype.hasOwnProperty.call(state.attitudes, key)) out[id] = state.attitudes[key];
  }
  return out;
}

/** Set or shift a person's attitude (GM only), kept in the log with who did it and why. */
export async function recordAttitudeChange(id, change, { why = null, by = "gm", where = null } = {}) {
  if (!game.user?.isGM) return null;
  const index = await castIndex();
  const opts = typeof change === "number" ? { shift: change } : { to: change };
  return updateBook((s) => recordAttitude(s, index, id, { ...opts, why, by, where, at: new Date().toISOString() }));
}

/**
 * Apply the repo's attitude requests not applied before (the world sync calls this; design/npc-agent.md). Returns what moved and
 * what was refused, for the update card. A missing file is no requests.
 */
export async function applyRepoAttitudeRequests({ path = REQUESTS_PATH } = {}) {
  if (!game.user?.isGM) return { applied: [], refused: [] };
  const file = await fetchModuleJson(path, { fresh: true }).catch(() => null);
  const requests = Array.isArray(file?.requests) ? file.requests : [];
  if (!requests.length) return { applied: [], refused: [] };
  const index = await castIndex({ fresh: true });
  let outcome = { applied: [], refused: [] };
  await updateBook((s) => {
    const r = applyAttitudeRequests(s, requests, index, { at: new Date().toISOString() });
    outcome = { applied: r.applied, refused: r.refused };
    return r.state;
  });
  return outcome;
}

/**
 * Fold the older copies in once: the haunt engine's per-place attitudes and the Character Card's Actor flags. Safe to run at
 * every GM login: a person the ledger has recorded is never overwritten, so a second run takes nothing.
 */
export async function foldLegacyAttitudeStores() {
  if (!game.user?.isGM) return [];
  let places = {};
  try {
    places = game.settings.get(MODULE_ID, "hauntAttitudes") ?? {};
  } catch {
    places = {};
  }
  const actorFlags = {};
  for (const actor of game.actors ?? []) {
    const step = actor.getFlag?.(MODULE_ID, "social")?.attitude;
    const source = actor.getFlag?.(MODULE_ID, "sourceId");
    if (step && source) actorFlags[source] = step;
  }
  const index = await castIndex();
  let taken = [];
  await updateBook((s) => {
    const r = foldLegacyAttitudes(s, index, { places, actorFlags }, { at: new Date().toISOString() });
    taken = r.taken;
    return r.state;
  });
  return taken;
}
