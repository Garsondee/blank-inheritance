/**
 * The GM Book's run state: what the table has done, as plain data, changed only by the functions here.
 *
 * design/gm-book.md §6. One world setting holds it (foundry/book.mjs); every change is a new object, never an edit in
 * place, so the Foundry half can write it back whole and a test can compare before and after. Pure: no Foundry.
 *
 * - `flags`     what has become true: { flag: { by, at, who: [names] } }. `who` is filled when a choice was made by each
 *               player, so a later page can say who did it.
 * - `picks`     each player's answer to a question: { "<scene>/<lever>": { userId: optionId } }
 * - `attitudes` where each person stands with the group now, as a step name; a person never touched is at their start.
 * - `landings`  how each scene landed: { scene: { id, title, custom, at, closed } }. Provisional until the scene closes.
 * - `results`   the rolls the GM has recorded on a lever: { "<scene>/<lever>": [{ who, degree, at }] }
 * - `read`      the read-aloud blocks already read: { scene: [readId] }
 * - `threads`   { thread: { touched: [scene], answered, answer } }
 * - `events`    the episode's record in plain words, newest last.
 */

import { ATTITUDES } from "./parse.mjs";

export const STATE_VERSION = 1;
export const DEGREE_ORDER = Object.freeze(["crit", "success", "fail", "critfail", "mark"]);
const MAX_EVENTS = 400;

export function emptyBookState() {
  return {
    version: STATE_VERSION,
    episode: null,
    reading: null,
    live: null,
    liveSince: null,
    flags: {},
    picks: {},
    attitudes: {},
    landings: {},
    results: {},
    read: {},
    threads: {},
    events: []
  };
}

/** A stored value made safe to read: missing keys filled, an older or broken record replaced rather than trusted. */
export function normalizeBookState(raw) {
  const base = emptyBookState();
  if (!raw || typeof raw !== "object" || raw.version !== STATE_VERSION) return base;
  const out = { ...base };
  for (const key of Object.keys(base)) {
    if (key === "version") continue;
    const v = raw[key];
    if (Array.isArray(base[key])) out[key] = Array.isArray(v) ? v : base[key];
    else if (base[key] && typeof base[key] === "object") out[key] = v && typeof v === "object" && !Array.isArray(v) ? v : base[key];
    else out[key] = v ?? base[key];
  }
  return out;
}

const leverKey = (sceneId, leverId) => `${sceneId}/${leverId}`;
const withEvent = (state, at, scene, text) =>
  text ? { ...state, events: [...state.events, { at, scene, text }].slice(-MAX_EVENTS) } : state;

/* ------------------------------------------------------------------ where the GM and the table are */

export function setEpisode(state, episodeId) {
  return { ...state, episode: episodeId };
}

/** What the GM is reading. Never moves the table. */
export function setReading(state, sceneId) {
  return { ...state, reading: sceneId };
}

/** The table is now on this scene (the GM pressed Go live, or the active Foundry scene is this scene's backdrop). */
export function goLive(state, sceneId, at) {
  if (state.live === sceneId) return state;
  return { ...state, live: sceneId, liveSince: at };
}

/* ------------------------------------------------------------------ the read-aloud */

export function markRead(state, sceneId, readId, isRead = true) {
  const now = new Set(state.read[sceneId] ?? []);
  if (isRead) now.add(readId);
  else now.delete(readId);
  return { ...state, read: { ...state.read, [sceneId]: [...now] } };
}

export const isRead = (state, sceneId, readId) => (state.read[sceneId] ?? []).includes(readId);

/* ------------------------------------------------------------------ flags, attitudes, threads */

export const flagIsSet = (state, flag) => Object.prototype.hasOwnProperty.call(state.flags, flag);
export const whoSet = (state, flag) => state.flags[flag]?.who ?? [];

/** The step a person is on now: what the state holds, else their start in the cast (indifferent if none). */
export function attitudeOf(state, personId, cast = {}) {
  const now = state.attitudes[personId];
  if (ATTITUDES.includes(now)) return now;
  const start = cast[personId]?.start;
  return ATTITUDES.includes(start) ? start : "indifferent";
}

export function setAttitude(state, personId, step, { at = null, scene = null, name = personId, why = null } = {}) {
  if (!ATTITUDES.includes(step)) return state;
  const before = state.attitudes[personId];
  if (before === step) return state;
  const next = { ...state, attitudes: { ...state.attitudes, [personId]: step } };
  return withEvent(next, at, scene, `${name} is now ${step}${why ? ` (${why})` : ""}.`);
}

/** Move a person `steps` along hostile…helpful, stopping at either end. */
export function shiftAttitude(state, personId, steps, cast = {}, opts = {}) {
  const from = ATTITUDES.indexOf(attitudeOf(state, personId, cast));
  const to = Math.max(0, Math.min(ATTITUDES.length - 1, from + steps));
  return setAttitude(state, personId, ATTITUDES[to], { name: cast[personId]?.name ?? personId, ...opts });
}

/**
 * Apply an outcome's effects. `who` names the players it belongs to (a choice each made, a roll one made), so a flag
 * set twice by different players carries both names.
 */
export function applyEffects(state, effects = [], { source = null, who = [], at = null, cast = {}, scene = null, why = null } = {}) {
  let next = state;
  for (const effect of effects) {
    if (effect.type === "set") {
      const had = next.flags[effect.flag];
      const names = [...new Set([...(had?.who ?? []), ...who])];
      next = { ...next, flags: { ...next.flags, [effect.flag]: { by: had?.by ?? source, at: had?.at ?? at, who: names } } };
    } else if (effect.type === "clear") {
      if (!flagIsSet(next, effect.flag)) continue;
      const flags = { ...next.flags };
      delete flags[effect.flag];
      next = { ...next, flags };
    } else if (effect.type === "attitude") {
      next = shiftAttitude(next, effect.person, effect.steps, cast, { at, scene, why });
    } else if (effect.type === "thread") {
      const had = next.threads[effect.thread] ?? { touched: [], answered: false, answer: null };
      next = {
        ...next,
        threads: {
          ...next.threads,
          [effect.thread]: { ...had, touched: [...new Set([...had.touched, scene].filter(Boolean))], answered: had.answered || effect.answered }
        }
      };
    }
  }
  return next;
}

/** Set or clear one flag by hand (the Record drawer), the GM's own call. */
export function toggleFlag(state, flag, { at = null, scene = null } = {}) {
  return flagIsSet(state, flag) ? applyEffects(state, [{ type: "clear", flag }]) : applyEffects(state, [{ type: "set", flag }], { source: "gm", at, scene });
}

export function answerThread(state, threadId, answer, { at = null, scene = null, title = threadId } = {}) {
  const had = state.threads[threadId] ?? { touched: [], answered: false, answer: null };
  const next = { ...state, threads: { ...state.threads, [threadId]: { ...had, answered: Boolean(answer), answer: answer || null } } };
  return answer ? withEvent(next, at, scene, `${title}: ${answer}`) : next;
}

/* ------------------------------------------------------------------ conditions */

/** Does a parsed condition (core/book/parse.mjs#parseCondition) hold now? Every clause must. */
export function conditionHolds(state, clauses = [], cast = {}) {
  return clauses.every((c) => {
    if ("flag" in c) return flagIsSet(state, c.flag) === c.is;
    const now = ATTITUDES.indexOf(attitudeOf(state, c.person, cast));
    const want = ATTITUDES.indexOf(c.attitude);
    if (c.op === ">=") return now >= want;
    if (c.op === "<=") return now <= want;
    return now === want;
  });
}

/* ------------------------------------------------------------------ levers: rolls and questions */

export const resultsFor = (state, sceneId, leverId) => state.results[leverKey(sceneId, leverId)] ?? [];

/**
 * One roll's result on a lever, and what it makes true. `lever` is the parsed lever; its outcome for this degree (or
 * its `any:` line) carries the effects.
 */
export function recordResult(state, scene, lever, { who = null, degree, at = null, cast = {} } = {}) {
  if (!DEGREE_ORDER.includes(degree)) return state;
  const key = leverKey(scene.id, lever.id);
  let next = { ...state, results: { ...state.results, [key]: [...(state.results[key] ?? []), { who, degree, at }] } };
  const outcome = lever.outcomes?.[degree] ?? lever.outcomes?.any ?? null;
  if (outcome?.effects?.length) next = applyEffects(next, outcome.effects, { source: key, who: who ? [who] : [], at, cast, scene: scene.id, why: lever.title });
  if (degree === "mark") return withEvent(next, at, scene.id, `“${lever.title}”: ${outcome?.text ?? "it happened"}`);
  const label = { crit: "a critical success", success: "a success", fail: "a failure", critfail: "a critical failure" }[degree];
  return withEvent(next, at, scene.id, `${who ?? "Someone"} rolled ${label} on “${lever.title}”.`);
}

/** Take back the last result recorded on a lever (its effects stay: a flag, once true, is cleared by hand). */
export function undoResult(state, sceneId, leverId) {
  const key = leverKey(sceneId, leverId);
  const list = state.results[key] ?? [];
  if (!list.length) return state;
  return { ...state, results: { ...state.results, [key]: list.slice(0, -1) } };
}

/**
 * The table's answers to a question, once the GM closes it. `picks` is { userId: optionId }; `names` maps a user to the
 * character name a later page should say. Each chosen option's effects are applied for the players who chose it. A
 * group question (`each: false`) applies only the most-picked option, ties going to the earliest in the list.
 */
export function recordPicks(state, scene, lever, picks = {}, { names = {}, at = null, cast = {}, elseText = null } = {}) {
  const key = leverKey(scene.id, lever.id);
  let next = { ...state, picks: { ...state.picks, [key]: { ...picks } } };
  const options = lever.options ?? [];
  const byOption = new Map();
  for (const [userId, optionId] of Object.entries(picks)) {
    if (!byOption.has(optionId)) byOption.set(optionId, []);
    byOption.get(optionId).push(names[userId] ?? userId);
  }
  let chosen = options.filter((o) => byOption.has(o.id));
  if (lever.each === false && chosen.length > 1) {
    const top = Math.max(...chosen.map((o) => byOption.get(o.id).length));
    chosen = [chosen.find((o) => byOption.get(o.id).length === top)];
  }
  const parts = [];
  for (const option of chosen) {
    const who = byOption.get(option.id);
    next = applyEffects(next, option.effects, { source: key, who, at, cast, scene: scene.id, why: lever.title });
    parts.push(`${listNames(who)}: ${option.label}`);
  }
  if (byOption.has("something-else")) parts.push(`${listNames(byOption.get("something-else"))}: something else${elseText ? ` (${elseText})` : ""}`);
  return withEvent(next, at, scene.id, parts.length ? `${lever.ask ?? lever.title} — ${parts.join("; ")}.` : null);
}

export const picksFor = (state, sceneId, leverId) => state.picks[leverKey(sceneId, leverId)] ?? {};

/* ------------------------------------------------------------------ landings */

/** How the scene is landing, provisionally. `landing` is a parsed landing, or { custom: "what happened" }. */
export function stampLanding(state, scene, landing, { at = null } = {}) {
  const had = state.landings[scene.id];
  if (had?.closed) return state;
  const entry = landing?.custom
    ? { id: "something-else", title: String(landing.custom).trim(), custom: true, at, closed: false }
    : { id: landing.id, title: landing.title, custom: false, at, closed: false };
  return { ...state, landings: { ...state.landings, [scene.id]: entry } };
}

export function clearLanding(state, sceneId) {
  if (!state.landings[sceneId] || state.landings[sceneId].closed) return state;
  const landings = { ...state.landings };
  delete landings[sceneId];
  return { ...state, landings };
}

/**
 * Close the scene: its stamped landing becomes final and its effects apply (FATE: decide once, at the end). A scene
 * closed with no stamp is recorded as closed with nothing decided.
 */
export function closeScene(state, scene, { at = null, cast = {} } = {}) {
  const stamp = state.landings[scene.id];
  if (stamp?.closed) return state;
  let next = state;
  if (stamp && !stamp.custom) {
    const landing = (scene.landings ?? []).find((l) => l.id === stamp.id);
    if (landing) next = applyEffects(next, landing.effects, { source: `${scene.id}#${landing.id}`, at, cast, scene: scene.id, why: scene.title });
  }
  const entry = stamp ? { ...stamp, closed: true, closedAt: at } : { id: null, title: null, custom: false, at, closed: true, closedAt: at };
  next = { ...next, landings: { ...next.landings, [scene.id]: entry } };
  return withEvent(next, at, scene.id, `${scene.title} closed${stamp?.title ? `: ${stamp.title}` : ""}.`);
}

export const isClosed = (state, sceneId) => Boolean(state.landings[sceneId]?.closed);

/* ------------------------------------------------------------------ words */

/** "Aiko", "Aiko and Ren", "Aiko, Ren and Mei". */
export function listNames(names = []) {
  const list = names.filter(Boolean);
  if (list.length <= 1) return list[0] ?? "";
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}
