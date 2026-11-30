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
 *               THE attitude ledger (design/npc-agent.md, "Attitudes"; Ingram 2026-11-22): the one place a person's attitude
 *               lives. The Book's buttons and outcomes, the haunts' regulars and the Character Card all read and write it here.
 * - `attitudeLog` every change to `attitudes`: { at, person, name, from, to, why, by, where }, newest last, capped. `by` says
 *               who moved it: "gm" (a button), "outcome" (a page's result), "haunt", "card", "claude" (a request from the repo).
 * - `attitudeRequests` the ids of the repo's requests (data/campaign/attitude-requests.json) already applied, so each is
 *               applied exactly once (core/attitudes.mjs#applyAttitudeRequests).
 * - `landings`  how each scene landed: { scene: { id, title, custom, at, closed } }. Provisional until the scene closes.
 * - `results`   the rolls the GM has recorded on a lever: { "<scene>/<lever>": [{ who, degree, at }] }
 * - `read`      the read-aloud blocks already read: { scene: [readId] }
 * - `ticks`     the sections the GM has ticked off as presented: { scene: { sectionKey: at } } (core/book/sections.mjs
 *               for the keys). The GM's own: it files nothing for the players, unlike `read`.
 * - `endings`   "Something else" noted when a ticked section that can end several ways asked what the players did:
 *               { scene: { sectionKey: { note, at } } } (core/book/endings.mjs). A named ending is a result or picks.
 * - `threads`   { thread: { touched: [scene], answered, answer } }
 * - `events`    the episode's record in plain words, newest last.
 * - `story`     the Book episode the table was last live in (not the haunts): which rumour sets and events apply.
 * - `haunts`    tonight's visit to each haunt: { haunt: { results: { event: { degree, shifts } }, moved: { event: shifts },
 *               rest: { at, results }, deals: [{ who, degree, statements }] } }. A night closed clears it; what lasts
 *               (the deck, the place's attitudes, a faction's grudge) is kept by the haunt engine's own settings.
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
    // the live page's own words for when it is, where it stands outside the story's clock (the Induction, the cold open):
    // the day ring shows them, dimmed, instead of claiming a time of day (C159)
    liveAside: null,
    // Who is in the live scene, by user id, when only some of the party went there (core/book/party.mjs); null when
    // everyone did, or nobody has said.
    here: null,
    flags: {},
    picks: {},
    attitudes: {},
    landings: {},
    results: {},
    read: {},
    ticks: {},
    endings: {},
    threads: {},
    events: [],
    story: null,
    haunts: {},
    clocks: {},
    // the Book's tracks (core/book/tracks.mjs): counts that run across pages and sessions and fill by themselves
    tracks: {},
    met: {},
    attitudeLog: [],
    attitudeRequests: []
  };
}

/**
 * Who has been brought on the stage before, so their first time gets their own entrance and every later one comes on
 * quietly (the Runner's per-scene arrivals, kept as one rule).
 */
export const arrivalFor = (state, person) => (state.met?.[person?.id] ? "quiet" : person?.arrival ?? "announced");

export function markMet(state, personId, at = null) {
  if (state.met?.[personId]) return state;
  return { ...state, met: { ...(state.met ?? {}), [personId]: at ?? true } };
}

/* ------------------------------------------------------------------ a fight's clock */

/**
 * A card's clock (a lever with `clock:`): how far it has been moved by hand or by the rounds of its fight, per pool,
 * and whether it rises by itself. Keyed "<scene>/<lever>". The clock's value is worked out from this and the scene's
 * results by core/scene-brief.mjs#clockState.
 */
export const clockOf = (state, sceneId, leverId) => state.clocks?.[leverKey(sceneId, leverId)] ?? { adjust: {}, auto: true };

export function nudgeClock(state, sceneId, leverId, poolId, delta) {
  const key = leverKey(sceneId, leverId);
  const was = clockOf(state, sceneId, leverId);
  const adjust = { ...was.adjust, [poolId]: (Number(was.adjust?.[poolId]) || 0) + delta };
  return { ...state, clocks: { ...(state.clocks ?? {}), [key]: { ...was, adjust } } };
}

export function setClockAuto(state, sceneId, leverId, auto) {
  const key = leverKey(sceneId, leverId);
  return { ...state, clocks: { ...(state.clocks ?? {}), [key]: { ...clockOf(state, sceneId, leverId), auto: Boolean(auto) } } };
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

/** A line of the record that happened outside the Book's own keys (a rooms round, foundry/rooms/round.mjs), into its events. */
export const recordEvent = (state, { at = null, scene = null, text = null } = {}) => withEvent(state, at, scene, text);

/* ------------------------------------------------------------------ where the GM and the table are */

export function setEpisode(state, episodeId) {
  return { ...state, episode: episodeId };
}

/** What the GM is reading. Never moves the table. */
export function setReading(state, sceneId) {
  return { ...state, reading: sceneId };
}

/**
 * The table is now on this scene (the GM pressed Go live, or the active Foundry scene is this scene's backdrop). A
 * story scene also says which episode the table is in, which the haunts read their rumour sets and events by.
 */
export function goLive(state, sceneId, at, { episodeId = null, isHaunt = false, here = undefined, aside = undefined } = {}) {
  const story = !isHaunt && episodeId && episodeId !== state.story ? episodeId : state.story;
  // `here` unsaid keeps who is here on the same scene (the table-follow hook says nothing about it) and clears it on a
  // new one; said, it is the players in the scene, and an empty or missing list means everyone.
  const said = here !== undefined;
  const who = said ? (Array.isArray(here) && here.length ? [...here] : null) : state.live === sceneId ? state.here ?? null : null;
  const sameWho = JSON.stringify(who) === JSON.stringify(state.here ?? null);
  // `aside` said is the live page's own words for when it is, or null for a page on the story's clock; unsaid, it is kept
  const liveAside = aside !== undefined ? aside ?? null : state.live === sceneId ? state.liveAside ?? null : null;
  if (state.live === sceneId && story === state.story && sameWho && liveAside === (state.liveAside ?? null)) return state;
  return { ...state, live: sceneId, liveSince: state.live === sceneId ? state.liveSince : at, story, here: who, liveAside };
}

/* ------------------------------------------------------------------ a night at a haunt */

const visitOf = (state, hauntId) => state.haunts?.[hauntId] ?? { results: {}, moved: {}, rest: null, deals: [] };
const withVisit = (state, hauntId, visit) => ({ ...state, haunts: { ...(state.haunts ?? {}), [hauntId]: visit } });

export const hauntVisit = (state, hauntId) => visitOf(state, hauntId);

/** An event's result tonight, with the attitude changes it made (so it can be taken back exactly); null clears it. */
export function setEventResult(state, hauntId, eventId, result) {
  const visit = visitOf(state, hauntId);
  const results = { ...visit.results };
  if (result) results[eventId] = { degree: result.degree, shifts: result.shifts ?? [] };
  else delete results[eventId];
  return withVisit(state, hauntId, { ...visit, results });
}

/** An event's "whatever happens" change, applied tonight (or taken back with null). */
export function setEventMoved(state, hauntId, eventId, shifts) {
  const visit = visitOf(state, hauntId);
  const moved = { ...visit.moved };
  if (shifts) moved[eventId] = shifts;
  else delete moved[eventId];
  return withVisit(state, hauntId, { ...visit, moved });
}

/** Tonight's rest was applied: who it healed and by how much. One rest a night. */
export function recordRest(state, hauntId, results, at, title = hauntId) {
  const visit = visitOf(state, hauntId);
  if (visit.rest) return state;
  const gained = (results ?? []).filter((r) => r.gained > 0).map((r) => `${r.name} +${r.gained}`);
  return withEvent(withVisit(state, hauntId, { ...visit, rest: { at, results } }), at, hauntId, `${title}: the night's rest. ${gained.length ? gained.join(", ") : "Nobody needed healing"}.`);
}

/** One player's rumours, dealt at the rumour mill tonight. */
export function recordDeal(state, hauntId, deal) {
  const visit = visitOf(state, hauntId);
  return withVisit(state, hauntId, { ...visit, deals: [...visit.deals, deal] });
}

/**
 * The night is over: tonight's visit is cleared, and so is what the page showed as read, chosen or rolled, so the next
 * visit opens fresh. What the place remembers is not here: the haunt engine's settings keep it.
 */
export function closeVisit(state, hauntId, { at = null, title = hauntId } = {}) {
  const haunts = { ...(state.haunts ?? {}) };
  delete haunts[hauntId];
  const prefix = `${hauntId}/`;
  const drop = (map) => Object.fromEntries(Object.entries(map).filter(([k]) => !k.startsWith(prefix)));
  const read = { ...state.read };
  delete read[hauntId];
  const ticks = { ...state.ticks };
  delete ticks[hauntId];
  const endings = { ...(state.endings ?? {}) };
  delete endings[hauntId];
  return withEvent({ ...state, haunts, read, ticks, endings, picks: drop(state.picks), results: drop(state.results) }, at, hauntId, `${title}: the night is over.`);
}

/* ------------------------------------------------------------------ the read-aloud */

export function markRead(state, sceneId, readId, isRead = true) {
  const now = new Set(state.read[sceneId] ?? []);
  if (isRead) now.add(readId);
  else now.delete(readId);
  return { ...state, read: { ...state.read, [sceneId]: [...now] } };
}

export const isRead = (state, sceneId, readId) => (state.read[sceneId] ?? []).includes(readId);

/* ------------------------------------------------------------------ the GM's ticks */

/**
 * Tick a section off as presented, or untick it. The time is kept on the tick itself, so the debrief can read what was
 * presented and in what order. Nothing goes into the episode's record: Ingram, 28 November 2026 (C158), of "Ticked: Then
 * say" and "Unticked: Then say" filling Lately: "Notice this log of very unhelpful information". Fires nothing
 * (design/book-follows-the-table.md).
 */
export function tickSection(state, sceneId, key, on = true, { at = null, title = key } = {}) {
  const page = { ...(state.ticks?.[sceneId] ?? {}) };
  if (on === Object.prototype.hasOwnProperty.call(page, key)) return state;
  if (on) page[key] = at;
  else delete page[key];
  const ticks = { ...(state.ticks ?? {}), [sceneId]: page };
  if (!Object.keys(page).length) delete ticks[sceneId];
  let endings = state.endings ?? {};
  // Unticking clears a "Something else" note on it (a named ending is a result, taken back by the card's own Undo).
  if (!on && endings[sceneId]?.[key]) {
    const notes = { ...endings[sceneId] };
    delete notes[key];
    endings = { ...endings, [sceneId]: notes };
    if (!Object.keys(notes).length) delete endings[sceneId];
  }
  return { ...state, ticks, endings };
}

export const isTicked = (state, sceneId, key) => Object.prototype.hasOwnProperty.call(state.ticks?.[sceneId] ?? {}, key);
export const tickedAt = (state, sceneId, key) => state.ticks?.[sceneId]?.[key] ?? null;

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

export const MAX_ATTITUDE_LOG = 600;

export function setAttitude(state, personId, step, { at = null, scene = null, name = personId, why = null, by = "gm", where = null, from: start = null } = {}) {
  if (!ATTITUDES.includes(step)) return state;
  const before = state.attitudes[personId];
  if (before === step) return state;
  // the log keeps an ISO time whatever the caller passed (the Book's buttons pass Date.now(), found by the live check)
  const when = typeof at === "number" ? new Date(at).toISOString() : at ?? null;
  const entry = { at: when, person: personId, name, from: before ?? start ?? null, to: step, why: why ?? null, by, where: where ?? scene ?? null };
  const next = {
    ...state,
    attitudes: { ...state.attitudes, [personId]: step },
    attitudeLog: [...(state.attitudeLog ?? []), entry].slice(-MAX_ATTITUDE_LOG)
  };
  return withEvent(next, at, scene, `${name} is now ${step}${why ? ` (${why})` : ""}.`);
}

/** Move a person `steps` along hostile…helpful, stopping at either end. */
export function shiftAttitude(state, personId, steps, cast = {}, opts = {}) {
  const from = ATTITUDES.indexOf(attitudeOf(state, personId, cast));
  const to = Math.max(0, Math.min(ATTITUDES.length - 1, from + steps));
  return setAttitude(state, personId, ATTITUDES[to], { name: cast[personId]?.name ?? personId, from: ATTITUDES[from], ...opts });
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
      next = shiftAttitude(next, effect.person, effect.steps, cast, { at, scene, why, by: "outcome" });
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

/**
 * The Book's state as a file for the harvest (design/session-cycle.md §3): `storage/book-state-<day>.json`, one per
 * evening, the last write of the day winning. A world setting never leaves the server, so without this the flags,
 * choices, landings and clocks a session set would never come home for the debrief. Straight into storage/ itself with
 * a name prefix, not a subfolder: Foundry's createDirectory is unreliable there (foundry/io.mjs, writeStorageFile).
 */
export function bookStateExport(state, nowIso) {
  const day = String(nowIso ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`Expected an ISO timestamp, got ${JSON.stringify(nowIso)}.`);
  return { filename: `book-state-${day}.json`, data: { savedAt: nowIso, state: normalizeBookState(state) } };
}
