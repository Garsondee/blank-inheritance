/**
 * Rooms mode at the table: the live record of a building being searched (design/stagecraft/rooms.md §8.5). Pure.
 *
 * One record, in one world setting that only the GM's screen writes (foundry/rooms/live.mjs), as the choice prompt's is:
 * the building on the screen, its state (the stage's own: what is unfolded, found and revealed, the ways' states, the
 * conditions, who is where, the room being played), the round, and what each character has already tried where. Every
 * screen draws its own seat's view of it, and the round's picks are the choice prompt's (core/rooms/round.mjs).
 *
 * What a secret check found is never in it: that goes to the GM alone (her desk and a card whispered to her) until she
 * reveals it, which is when it reaches the plan (C147). The record holds ids and places, as the plan's own file does, and
 * no word of what is hidden.
 *
 * Where anybody can go, what a round's moves find and what each seat may see are the stage's rules, reached through the
 * bridge; this file is given their results and never works them out.
 */

import { ELSE_ID } from "../choice-prompt.mjs";

export const ROOMS_LIVE_VERSION = 1;

/** The shared record when no building is up. */
export const emptyRoomsLive = () => ({ v: ROOMS_LIVE_VERSION, live: null });

/**
 * The badge each exploration activity wears on its token (C147: chosen on the token, the sheet the truth), by sf2e's own
 * slugs. Font Awesome icons, which Foundry carries.
 */
export const ACTIVITY_BADGES = Object.freeze({
  search: "fa-magnifying-glass",
  investigate: "fa-book-open",
  "avoid-notice": "fa-user-secret",
  "detect-magic": "fa-wand-sparkles",
  scout: "fa-binoculars",
  "follow-the-expert": "fa-shoe-prints",
  "analyze-environment": "fa-gauge",
  defend: "fa-shield-halved",
  hustle: "fa-person-running"
});

/** The badge of what somebody is doing: the first of their activities that has one, or none. */
export function badgeOf(slugs = []) {
  for (const slug of slugs ?? []) if (ACTIVITY_BADGES[slug]) return ACTIVITY_BADGES[slug];
  return null;
}

const text = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

/**
 * A stage entry's `rooms` block, made plain (rooms.md §8.4): the plan's id, where the six arrive, the round's kind,
 * whether a find reaches the plan on her press or by itself, what holds for the whole place, the people standing in it
 * when the scene opens, each room's hidden things and checks (the page's `## Rooms` lines, which the Book Agent's page
 * will carry), and a room's own stage for Play this room. Null when it names no plan.
 */
export function roomsEntry(raw) {
  if (!raw || typeof raw !== "object" || !text(raw.plan)) return null;
  const people = (Array.isArray(raw.people) ? raw.people : [])
    .filter((p) => p && text(p.id) && text(p.at))
    .map((p) => ({ id: text(p.id), at: text(p.at), name: text(p.name) ?? text(p.id), img: text(p.img), hidden: p.hidden === true }));
  return {
    plan: text(raw.plan),
    arrive: text(raw.arrive),
    round: raw.round === "danger" ? "danger" : "explore",
    finds: raw.finds === "auto" ? "auto" : "press",
    place: raw.place && typeof raw.place === "object" ? { ...raw.place } : null,
    people,
    rooms: raw.rooms && typeof raw.rooms === "object" ? raw.rooms : {},
    stages: raw.stages && typeof raw.stages === "object" ? raw.stages : {}
  };
}

/**
 * The party as the plan has them: one token for each player's character, keyed by the character's id. `roster` is
 * `[{ userId, actorId, name, colour, img }]`; players with no character have no token.
 */
export function partyOf(roster = []) {
  const members = (roster ?? []).filter((m) => m && text(m.userId) && text(m.actorId));
  return {
    members,
    tokens: Object.fromEntries(members.map((m) => [m.actorId, { kind: "pc" }])),
    tokenOf: Object.fromEntries(members.map((m) => [m.userId, m.actorId])),
    userOf: Object.fromEntries(members.map((m) => [m.actorId, m.userId]))
  };
}

/** A building put up on a scene: its record, around the start state the stage gives (`state`). */
export function openLive({ id, sceneId, stage = null, entry, state, at = null } = {}) {
  return {
    id,
    sceneId,
    stage,
    planId: entry.plan,
    finds: entry.finds,
    round: { n: 0, kind: entry.round, open: false },
    shown: true,
    playing: null,
    state,
    history: null,
    openedAt: at
  };
}

/**
 * What every screen draws for each token (Stagecraft's `tokens`): the name, the player's colour, the picture, and the
 * badge of what they are doing with its name. `party` is `[{ actorId, name, colour, img, activities: [{ slug, name }] }]`
 * and `people` the entry's people.
 */
export function tokensForDrawing({ party = [], people = [] } = {}) {
  const out = {};
  for (const m of party ?? []) {
    const doing = (m.activities ?? []).find((a) => ACTIVITY_BADGES[a.slug]) ?? null;
    out[m.actorId] = { name: m.name ?? null, colour: m.colour ?? null, img: m.img ?? null, badge: doing ? ACTIVITY_BADGES[doing.slug] : null, badgeTitle: doing?.name ?? null };
  }
  for (const p of people ?? []) out[p.id] = { name: p.name ?? null, colour: null, img: p.img ?? null, badge: null, badgeTitle: null };
  return out;
}

/** The round's picks as the plan marks them: one for each player's character. Something else is not a place, so it is not marked. */
export function picksForDrawing(prompt, tokenOf = {}) {
  if (!prompt) return [];
  return Object.entries(prompt.picks ?? {})
    .filter(([userId, target]) => target && target !== ELSE_ID && tokenOf[userId])
    .map(([userId, target]) => ({ token: tokenOf[userId], target }));
}

/**
 * What a press on the plan asks for, for a player whose token stands at `here` and may pick `targets` (their token's own,
 * from the stage): a room they can reach, their own room (Stay), a stair's Up or Down, or a way into the unknown. A stair's
 * chip says its way and the landing it stands at: "this flight, from there", which is the landing at its other end once
 * that is drawn, and the way itself while it leads into the unknown. A door between two drawn rooms means the room on its
 * far side. `ways` maps a way's id, as this screen knows it, to its two ends (null where an end is not drawn). Null when
 * nothing they can pick is there, which the screen then says, so a press is never silently lost.
 */
export function clickTarget(click = {}, targets = [], { here = null, ways = {} } = {}) {
  const has = (id) => (targets ?? []).some((t) => t.id === id);
  const go = (landing) => (landing === here ? (has("stay") ? "stay" : null) : has(`go:${landing}`) ? `go:${landing}` : null);
  if (click?.way) {
    if (has(click.way)) return click.way;
    const w = ways?.[click.way];
    if (!w) return null;
    const from = click.landing ?? here;
    const far = w.a === from ? w.b : w.b === from ? w.a : w.a === here ? w.b : w.a;
    return far ? go(far) : null;
  }
  if (click?.landing) return go(click.landing);
  return null;
}

/**
 * The GM's desk (the stand-in for the page's `## Rooms` keys until the Book Agent's page has them): the round, who has
 * picked what, and after Go each occupied room in the order to resolve it, with who is there and what the automatic
 * checks found there (GM-only). `labels` maps a landing to its words; `order` is round.mjs#resolveOrder's.
 */
export function deskModel({ live = null, prompt = null, roster = [], party = [], labelOf = (x) => x, order = [], results = [] } = {}) {
  if (!live) return { up: false };
  const nameOfUser = Object.fromEntries((roster ?? []).map((r) => [r.userId, r.characterName ?? r.name ?? r.userId]));
  const nameOfToken = Object.fromEntries((party ?? []).map((m) => [m.actorId, m.name ?? m.actorId]));
  const optionLabel = Object.fromEntries((prompt?.options ?? []).map((o) => [o.id, o.label]));
  const picking = prompt
    ? (roster ?? []).map((r) => ({ who: nameOfUser[r.userId], pick: prompt.picks?.[r.userId] ? optionLabel[prompt.picks[r.userId]] ?? prompt.picks[r.userId] : null }))
    : [];
  const occupied = {};
  for (const [id, t] of Object.entries(live.state?.tokens ?? {})) {
    if (!nameOfToken[id]) continue;
    (occupied[t.at] ??= []).push({ id, name: nameOfToken[id] });
  }
  const rooms = (order?.length ? order : Object.keys(occupied)).map((landing) => ({
    landing,
    label: labelOf(landing),
    who: (occupied[landing] ?? []).map((p) => p.name),
    people: occupied[landing] ?? [],
    focus: live.state?.focus === landing,
    results: (results ?? []).filter((r) => r.landing === landing)
  }));
  return {
    up: true,
    shown: live.shown,
    playing: live.playing,
    round: { n: live.round?.n ?? 0, kind: live.round?.kind ?? "explore", open: !!prompt },
    picking,
    waiting: picking.filter((p) => !p.pick).map((p) => p.who),
    rooms
  };
}

const names = (list) => (list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

/**
 * The record's line for a round closed by Go (§4.8), for the Book's record of the session: where each went, who did
 * something else, who stayed. `moves` maps a token to its target id; `nameOf` a token or a user to a name; `labelOf` a
 * target id to its words.
 */
export function roundLine({ n, kind, moves = {}, elsewhere = [], undecided = [], nameOf = (x) => x, labelOf = (x) => x } = {}) {
  const parts = Object.entries(moves).map(([token, target]) => `${nameOf(token)}: ${labelOf(target)}`);
  if (elsewhere.length) parts.push(`${names(elsewhere.map(nameOf))}: something else`);
  if (undecided.length) parts.push(`${names(undecided.map(nameOf))} stayed`);
  return `Rooms, round ${n}${kind === "danger" ? " (danger)" : ""}: ${parts.length ? parts.join("; ") : "nobody moved"}.`;
}

/** The record's line for a secret check, as the table may know it: who looked where, never what they found. */
export function lookLine({ who, where, kind = "search" } = {}) {
  const verb = { search: "searched", seek: "sought", investigate: "investigated", notice: "moved unseen through" }[kind] ?? "searched";
  return `${who} ${verb} ${where}.`;
}

/** The record's line for a find she revealed on the plan. */
export function revealLine({ what, by = [] } = {}) {
  return by.length ? `Revealed on the plan: ${what}, found by ${names(by)}.` : `Revealed on the plan: ${what}.`;
}
