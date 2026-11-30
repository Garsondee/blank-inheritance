/**
 * The Book's tracks: counts that run across pages and sessions and fill by themselves (Ingram, 2026-11-30: "any levers which
 * you can effectively fully automate (I get to the part of the Book which asks for a skill roll, they roll and it records
 * the results, then this automatically tallies towards an objective even if that objective is a long way away and takes a
 * lot of time to get there).... we can have more things that we track IF they are the sort of thing you can automate";
 * of the playability pass's three, "Yes, automate them"). Pure.
 *
 * A track is declared once, in an episode's `## Tracks` (core/book/parse.mjs#parseTrack): GM Core's Victory Points
 * (`progress`, Bells), Influence (`influence`, Section Four's regard) or a time limit counted down (`countdown`, Daylight).
 * It moves three ways, none of them a lever of its own:
 *   a check that `feeds` it, as the check closes: each roller's degree (or, `once`, the best degree once, for a group's one
 *     plan), scored by the track's own table (GM Core's: critical +2, success +1, failure 0, critical failure -1);
 *   a card that `costs` it, as the GM ticks the card (it happened) and back as it is unticked;
 *   a page that `costs` it, as the page goes live.
 * Each threshold fires once, as the count reaches or passes it either way, and puts its payoff line on the live page.
 * The state is the Book's own (core/book/state.mjs, `tracks`), so it carries across pages and sessions and resets with it.
 */

import { recordEvent } from "./state.mjs";

/** GM Core's Victory Points: how a check's degree moves the points (core/trackers.mjs#DEGREE_POINTS, in the Book's words). */
export const DEFAULT_SCORES = Object.freeze({ crit: 2, success: 1, fail: 0, critfail: -1 });

const DEGREE_ORDER = Object.freeze(["critfail", "fail", "success", "crit"]);

export const emptyTrackState = () => ({ value: null, fired: [], marks: [], spent: {} });

/** A track's state in the Book's state, its start when nothing has moved it yet. */
export function trackState(state, track) {
  const t = state?.tracks?.[track.id];
  return { ...emptyTrackState(), ...(t ?? {}), value: Number.isFinite(t?.value) ? t.value : track.start };
}

const withTrack = (state, track, t) => ({ ...state, tracks: { ...(state?.tracks ?? {}), [track.id]: t } });

/**
 * Move a track by `delta`. The count never goes below 0. Every threshold it reaches or passes, either way, that has not
 * fired yet, fires: its payoff line goes on the live page's record. Returns { state, value, crossed: [{ at, text }] }.
 */
export function moveTrack(state, track, delta, { at = null, scene = null } = {}) {
  const t = trackState(state, track);
  const from = t.value;
  const to = Math.max(0, from + (Number(delta) || 0));
  const fired = new Set(t.fired);
  const crossed = (track.thresholds ?? []).filter((h) => !fired.has(h.at) && ((from < h.at && to >= h.at) || (from > h.at && to <= h.at)));
  let next = withTrack(state, track, { ...t, value: to, fired: [...t.fired, ...crossed.map((h) => h.at)] });
  for (const h of crossed) next = recordEvent(next, { at, scene, text: `${track.name} ${to}: ${h.text}` });
  return { state: next, value: to, crossed };
}

/**
 * A closed check that feeds the track. `results`: [{ name, degree }] in the Book's degrees (crit, success, fail, critfail),
 * every roller's. `once`: only the best degree counts, once (a group's one plan); else each roller's counts. A roller's
 * critical success is marked on the track when it has a mark (Bells: "knows the count cold"). Returns as moveTrack.
 */
export function feedTrack(state, track, results = [], { once = false, at = null, scene = null } = {}) {
  const scores = { ...DEFAULT_SCORES, ...(track.scores ?? {}) };
  const rolled = results.filter((r) => DEGREE_ORDER.includes(r?.degree));
  if (!rolled.length) return { state, value: trackState(state, track).value, crossed: [] };
  const counted = once ? [rolled.reduce((best, r) => (DEGREE_ORDER.indexOf(r.degree) > DEGREE_ORDER.indexOf(best.degree) ? r : best))] : rolled;
  const delta = counted.reduce((n, r) => n + (scores[r.degree] ?? 0), 0);
  let next = state;
  if (track.mark) {
    const t = trackState(next, track);
    const names = rolled.filter((r) => r.degree === "crit" && r.name).map((r) => r.name);
    if (names.length) next = withTrack(next, track, { ...t, marks: [...new Set([...t.marks, ...names])] });
  }
  return moveTrack(next, track, delta, { at, scene });
}

/**
 * A spend that is not a roll (a stop taken, the tram), under `key` (a card's or a page's): `on` spends `amount` once, and
 * off gives it back, so ticking a card twice never spends twice. Returns as moveTrack.
 */
export function spendTrack(state, track, key, amount, on = true, { at = null, scene = null } = {}) {
  const t = trackState(state, track);
  const has = Object.prototype.hasOwnProperty.call(t.spent, key);
  if (on === has) return { state, value: t.value, crossed: [] };
  const spent = { ...t.spent };
  if (on) spent[key] = amount; else delete spent[key];
  const moved = moveTrack(withTrack(state, track, { ...t, spent }), track, on ? -amount : t.spent[key], { at, scene });
  return moved;
}

/** What a page that reads the track shows: its count, against its rival, the payoffs reached, and who is marked. */
export function trackView(state, track) {
  const t = trackState(state, track);
  const against = track.against ? { name: track.against.name, value: track.against.value, standing: t.value > track.against.value ? "ahead" : t.value === track.against.value ? "level" : "behind" } : null;
  return {
    id: track.id,
    name: track.name,
    kind: track.kind,
    value: t.value,
    start: track.start,
    against,
    reached: (track.thresholds ?? []).filter((h) => t.fired.includes(h.at)).map((h) => ({ at: h.at, text: h.text })),
    next: (track.thresholds ?? []).find((h) => !t.fired.includes(h.at)) ?? null,
    mark: track.mark ?? null,
    marks: t.marks
  };
}

/** `daylight 2, bells 1`: what a card or a page costs. */
export function parseCosts(raw) {
  if (!raw) return [];
  return String(raw).split(",").map((s) => s.trim()).filter(Boolean).map((part) => {
    const m = part.match(/^([a-z0-9][a-z0-9-]*)\s+(\d+)$/);
    if (!m) throw new Error(`a cost is "<track> <points>", like "daylight 2" (got "${part}")`);
    return { track: m[1], amount: Number(m[2]) };
  });
}

/**
 * Where a track comes up across the Book, so the GM knows what to look out for (her word, 2026-11-30: "Do you have ways for me to manually nudge results up and down incase I'm feeling generous or they
 * do something that might step them backwards? Would it be possible for me to have a screen which keeps track of ongoing
 * processes so that I'm aware of what to look out for during normal play?"): every check that feeds it, every
 * card and page that costs it, every page that reads it, in the Book's order. `books`: [{ episode, scenes }].
 */
export function trackUses(books, trackId) {
  const out = [];
  for (const { episode, scenes } of books ?? []) {
    for (const scene of scenes ?? []) {
      const where = { episode: episode?.id ?? null, sceneId: scene.id, page: scene.title };
      if ((scene.reads ?? []).includes(trackId)) out.push({ ...where, how: "reads" });
      for (const c of scene.costs ?? []) if (c.track === trackId) out.push({ ...where, how: "costs", amount: c.amount });
      for (const l of scene.levers ?? []) {
        for (const f of l.check?.feeds ?? []) if (f.track === trackId) out.push({ ...where, how: "feeds", card: l.title, once: !!f.once });
        for (const c of l.costs ?? []) if (c.track === trackId) out.push({ ...where, how: "costs", amount: c.amount, card: l.title });
      }
    }
  }
  return out;
}

/** One use, in words: "First Period: Ota's count game feeds it", "The Errand: Shigure-an costs 2", "The Canteen reads it". */
export function useInWords(u) {
  const at = u.card ? `${u.page}: ${u.card}` : u.page;
  if (u.how === "reads") return `${at} reads it`;
  if (u.how === "costs") return `${at} costs ${u.amount}`;
  return `${at} feeds it${u.once ? " (once)" : ""}`;
}
