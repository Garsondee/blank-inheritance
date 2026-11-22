/**
 * The attitude ledger: where each person stands with the group, in one place, changed from both sides.
 *
 * Ingram, 2026-11-22: "How will we track if an NPC's attitude to the player group changes? ... It needs to be a system which we
 * can use as part of the Blank Inheritance module that allows two way communication, ie that you could change the attitudes from
 * your place and that during a session I can use the [GM Book] to update an attitude as I'm running the scene." She chose this
 * design the same day ("Yes, build it"; design/npc-agent.md, "Attitudes").
 *
 * The ledger is the GM Book's run state (core/book/state.mjs): `attitudes` (each person's step now), `attitudeLog` (every change,
 * who made it and why) and `attitudeRequests` (the repo's requests already applied). Before it, three stores disagreed: the Book's
 * state, the haunt engine's per-place attitudes (`hauntAttitudes`) and the Character Card's Actor flag. All three now go through it.
 *
 *   in a session   the Book's attitude buttons, a page's outcomes, a haunt regular's shift, the Character Card
 *   from the repo  data/campaign/attitude-requests.json (`npm run attitudes -- set|shift`), applied once by the world sync
 *   home again     the Book state's storage copy (storage/book-state-*.json), read by `npm run attitudes`
 *
 * A person is keyed by their Book cast id ("vetch"); their data file id ("section-officer") is accepted anywhere and resolved
 * through the cast's `npc:` line. Pure: no Foundry, no file reads.
 */

import { ATTITUDES } from "./book/parse.mjs";
import { setAttitude } from "./book/state.mjs";

export { ATTITUDES };

/**
 * Every person the Book knows, from its built data (data/book/<episode>.json `cast`, and each haunt page's `regulars`):
 * { byId: { castId: { id, name, npc, start } }, byNpc: { npcId: castId } }.
 */
export function buildCastIndex(books = []) {
  const byId = {};
  const byNpc = {};
  const add = (p) => {
    if (!p || typeof p.id !== "string") return;
    byId[p.id] ??= { id: p.id, name: p.name ?? p.id, npc: p.npc ?? null, start: ATTITUDES.includes(p.start) ? p.start : null };
    if (p.npc && !byNpc[p.npc]) byNpc[p.npc] = p.id;
  };
  for (const book of books) {
    for (const p of book?.cast ?? []) add(p);
    for (const scene of book?.scenes ?? []) for (const p of scene?.regulars ?? []) add(p);
  }
  return { byId, byNpc };
}

/** A cast id or a data-file id -> the ledger's key (the cast id when the Book knows them, else the id as given). */
export function resolvePerson(index, id) {
  if (!id) return null;
  if (index?.byId?.[id]) return id;
  return index?.byNpc?.[id] ?? id;
}

/** Where a person stands now: the ledger, else their start in the cast, else indifferent. */
export function stepOf(state, index, id) {
  const key = resolvePerson(index, id);
  const now = state?.attitudes?.[key];
  if (ATTITUDES.includes(now)) return now;
  return index?.byId?.[key]?.start ?? "indifferent";
}

/** Set a person's step, kept in the log with who did it and why. `to` is a step; `shift` (instead) is whole steps up or down. */
export function recordAttitude(state, index, id, { to = null, shift = null, why = null, by = "gm", where = null, at = null } = {}) {
  const key = resolvePerson(index, id);
  const from = stepOf(state, index, key);
  let step = to;
  if (step === null && Number.isInteger(shift)) step = ATTITUDES[Math.max(0, Math.min(ATTITUDES.length - 1, ATTITUDES.indexOf(from) + shift))];
  if (!ATTITUDES.includes(step)) throw new Error(`an attitude is one of ${ATTITUDES.join(", ")}, not "${to ?? shift}"`);
  return setAttitude(state, key, step, { at, name: index?.byId?.[key]?.name ?? key, why, by, where, from });
}

/**
 * The repo's requests (data/campaign/attitude-requests.json: { requests: [{ id, person, to | shift, why }] }), each applied once.
 * Returns the new state and what happened to each request not applied before: `applied` (with from and to) and `refused` (why).
 * A refused request is remembered too, so a typo is reported once, not at every sync; fix it under a new id.
 */
export function applyAttitudeRequests(state, requests, index, { at = null } = {}) {
  const done = new Set(state?.attitudeRequests ?? []);
  const applied = [];
  const refused = [];
  let next = state;
  for (const r of Array.isArray(requests) ? requests : []) {
    if (!r || typeof r.id !== "string" || done.has(r.id)) continue;
    done.add(r.id);
    try {
      if (!r.person) throw new Error("no person");
      if (r.to === undefined && r.shift === undefined) throw new Error("neither to nor shift");
      const from = stepOf(next, index, r.person);
      next = recordAttitude(next, index, r.person, { to: r.to ?? null, shift: r.shift ?? null, why: r.why ?? null, by: "claude", where: r.where ?? null, at });
      applied.push({ id: r.id, person: resolvePerson(index, r.person), name: index?.byId?.[resolvePerson(index, r.person)]?.name ?? r.person, from, to: stepOf(next, index, r.person), why: r.why ?? null });
    } catch (err) {
      refused.push({ id: r.id, person: r.person ?? null, why: err.message });
    }
  }
  if (done.size !== (state?.attitudeRequests ?? []).length) next = { ...next, attitudeRequests: [...done] };
  return { state: next, applied, refused };
}

/**
 * The older copies, folded in once (at a GM's login): the haunt engine's per-place attitudes and the Character Card's Actor flags.
 * Only a person the ledger has never recorded takes a value from them; for a regular kept at several places, the latest change
 * wins. Returns the new state and the people it took in.
 */
export function foldLegacyAttitudes(state, index, { places = {}, actorFlags = {} } = {}, { at = null } = {}) {
  const found = new Map();
  for (const [where, place] of Object.entries(places ?? {})) {
    const latest = {};
    for (const h of place?.history ?? []) if (h?.regular && ATTITUDES.includes(h.to)) latest[h.regular] = h.at ?? "";
    for (const [person, step] of Object.entries(place?.attitudes ?? {})) {
      if (!ATTITUDES.includes(step)) continue;
      const when = latest[person] ?? "";
      const key = resolvePerson(index, person);
      if (!found.has(key) || String(when) > String(found.get(key).when)) found.set(key, { step, when, where });
    }
  }
  for (const [npcId, step] of Object.entries(actorFlags ?? {})) {
    const key = resolvePerson(index, npcId);
    if (ATTITUDES.includes(step) && !found.has(key)) found.set(key, { step, when: "", where: "the Character Card" });
  }
  let next = state;
  const taken = [];
  for (const [key, { step, where }] of found) {
    if (Object.prototype.hasOwnProperty.call(next?.attitudes ?? {}, key)) continue;
    if (step === stepOf(next, index, key)) continue;
    next = recordAttitude(next, index, key, { to: step, why: "carried over from the older store", by: "migration", where, at });
    taken.push({ person: key, step, where });
  }
  return { state: next, taken };
}

/** Everyone the ledger or the cast knows, with where they stand and their last change: for `npm run attitudes`. */
export function standings(state, index) {
  const ids = new Set([...Object.keys(index?.byId ?? {}), ...Object.keys(state?.attitudes ?? {})]);
  const last = {};
  for (const e of state?.attitudeLog ?? []) last[e.person] = e;
  return [...ids].sort().map((id) => ({
    id,
    name: index?.byId?.[id]?.name ?? id,
    npc: index?.byId?.[id]?.npc ?? null,
    start: index?.byId?.[id]?.start ?? "indifferent",
    step: stepOf(state, index, id),
    moved: Object.prototype.hasOwnProperty.call(state?.attitudes ?? {}, id),
    last: last[id] ?? null
  }));
}

/** A new request for the repo's file: an id that sorts by time and never repeats. */
export function newRequest(existing, { person, to = null, shift = null, why = null, at = new Date().toISOString() }) {
  if (!person) throw new Error("a request names a person");
  if (to === null && shift === null) throw new Error("a request says where to (to) or how far (shift)");
  if (to !== null && !ATTITUDES.includes(to)) throw new Error(`an attitude is one of ${ATTITUDES.join(", ")}, not "${to}"`);
  if (shift !== null && !Number.isInteger(shift)) throw new Error(`a shift is a whole number of steps, not "${shift}"`);
  const stamp = at.replace(/[-:]/g, "").replace(/\..*$/, "");
  const taken = new Set((existing ?? []).map((r) => r.id));
  let n = 1;
  while (taken.has(`${stamp}-${n}`)) n++;
  return { id: `${stamp}-${n}`, person, ...(to !== null ? { to } : { shift }), why: why ?? null, at };
}
