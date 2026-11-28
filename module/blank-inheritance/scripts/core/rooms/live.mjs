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
import { mergeRoomsEntry } from "./page.mjs";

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
  const rooms = raw.rooms && typeof raw.rooms === "object" ? raw.rooms : {};
  const wash = Number(raw.wash);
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
    rooms,
    stages: raw.stages && typeof raw.stages === "object" ? raw.stages : {},
    // the place's ledger id, by which the table's memory of it is kept between visits (the page's `place:`), or none
    placeId: text(raw.placeId),
    // every room's label, from the page (the plan file holds no story words, rooms.md §8.1)
    // every room's label, from the page (the plan file holds no story words, rooms.md §8.1); and the places its "(out)"
    // ways lead to, named by the page's leads ("the island, by the door (out)")
    labels: { ...Object.fromEntries(Object.entries(raw.outside && typeof raw.outside === "object" ? raw.outside : {}).filter(([, v]) => text(v)).map(([k, v]) => [k, text(v)])), ...Object.fromEntries(Object.entries(rooms).filter(([, r]) => text(r?.label)).map(([id, r]) => [id, text(r.label)])) },
    // each floor's sheet title, from the page ("The drain" where CELLAR would be wrong), by floor id
    sheets: Object.fromEntries(Object.entries(raw.sheets && typeof raw.sheets === "object" ? raw.sheets : {}).filter(([, v]) => text(v)).map(([k, v]) => [k, text(v)])),
    // how dark the picture goes under the plan, from the stage's entry (0 to 0.85), or the skin's own
    wash: raw.wash != null && Number.isFinite(wash) ? Math.min(0.85, Math.max(0, wash)) : null
  };
}

/**
 * A scene's rooms entry made plain from its two halves, named so they cannot be swapped: `page`, the GM Book page's
 * compiled `rooms` (the story's half), and `stage`, the stage entry's `rooms` in stages.json (the drawing's half). The
 * page wins on every story field (core/rooms/page.mjs#mergeRoomsEntry). Null when neither names a building.
 * (Regression: the merge's arguments were swapped under the bridge, the stage was taken for the page, and no desk opened.)
 */
export function roomsEntryOf({ page = null, stage = null } = {}) {
  return roomsEntry(mergeRoomsEntry(page, stage));
}

/**
 * The words the players may see now, which the GM's screen writes into the live record beside the ids (rooms.md §8.5):
 * the label of every room the table has found, and the name and picture of every person standing in one, not hidden.
 * Nothing else of the page reaches a player's screen (a doctor behind a screen nobody has looked behind is not named).
 */
export function publicWords(entry, state, plan = null) {
  const found = new Set(state?.rooms ?? []);
  const labels = Object.fromEntries(Object.entries(entry?.labels ?? {}).filter(([id]) => found.has(id)));
  const reached = new Set(state?.floors ?? []);
  // every floor's title, so no sheet falls back to the plan's bare word (CELLAR where it is the drain); a secret floor's
  // only once the table has reached it (`plan` says which floors are secret; with none given, only the floors reached)
  const open = new Set((plan?.floors ?? []).filter((f) => !f.secret).map((f) => f.id));
  const sheets = Object.fromEntries(Object.entries(entry?.sheets ?? {}).filter(([id]) => reached.has(id) || open.has(id)));
  const people = (entry?.people ?? [])
    // in a found room on a floor the table has reached (Sanza asleep in the sluice is not named before anybody goes down)
    .filter((p) => { const t = state?.tokens?.[p.id]; const [room, floor] = String(t?.at ?? "").split("@"); return t && !t.hidden && found.has(room) && reached.has(floor); })
    .map((p) => ({ id: p.id, at: p.at, name: p.name, img: p.img ?? null, hidden: false }));
  return { labels, sheets, people };
}

/** The plan as a screen draws it: the labels it is given put on its rooms, and the titles on its floors' sheets (none given: the plan's own). */
export function labelledPlan(plan, labels = {}, sheets = {}) {
  if (!plan) return plan;
  return {
    ...plan,
    floors: (plan.floors ?? []).map((f) => (text(sheets?.[f.id]) ? { ...f, label: text(sheets[f.id]) } : f)),
    rooms: (plan.rooms ?? []).map((r) => (text(labels?.[r.id]) ? { ...r, label: text(labels[r.id]) } : r))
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

/**
 * Where rooms mode's windows open, in window pixels, by seat (rooms.md §4.3): a player's round prompt (and the activity
 * menu, which opens over it), and the GM's desk below the session rail. One place for both the windows and the plan.
 */
export const ROOMS_CORNERS = Object.freeze({
  // the prompt as it renders (its question, Something else, the count and a two-line hint: 220 px), with a little spare,
  // so the plan need not move when it opens (regression: on a laptop it lay under the prompt's foot until the plan refitted)
  player: Object.freeze({ x: 72, y: 8, w: 320, h: 240 }),
  gm: Object.freeze({ x: 80, y: 80, w: 380, h: 250 })
});

const isBox = (b) => !!b && [b.x, b.y, b.w, b.h].every(Number.isFinite) && b.w > 0 && b.h > 0;

/**
 * What rooms mode's windows keep over the plan while it is up, for Stagecraft to lay the plan out clear of them: every
 * open one where it stands, and this seat's corner while its own window there is shut (a player's prompt comes back every
 * round, so the plan keeps still for the whole visit instead of moving twice a round), at the size it last had (`last`).
 * `own` is this seat's corner window's box when it is open, wherever it was dragged; `open` the other rooms windows.
 */
export function roomsObstacles({ seat = "player", own = null, open = [], last = null } = {}) {
  const corner = ROOMS_CORNERS[seat === "gm" ? "gm" : "player"];
  const out = isBox(own) ? [own] : [{ ...corner, ...(isBox(last) ? { w: last.w, h: last.h } : {}) }];
  for (const b of open ?? []) if (isBox(b)) out.push({ x: b.x, y: b.y, w: b.w, h: b.h });
  return out;
}
