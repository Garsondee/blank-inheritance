/**
 * Rooms: a building's floor plan, drawn over the stage in plain polygons (design/stagecraft/rooms.md). Pure.
 *
 * A PLAN is the building:
 *   - floors, lowest first, each drawn as a sheet with its outline (`shell`); a floor may be `secret`, with no label
 *     until it is unfolded;
 *   - rooms, each on one floor or running through several (a stair, an outside wall), with a shape on each floor it
 *     reaches; a room `outside` the building stands beyond the outline; a room of `kind` "stair" or "climb" joins its
 *     own landings floor to floor, by flights this file makes itself;
 *   - ways between landings: a door, an exit, a window, or (authored) a stair or a climb; a way may be `hidden`.
 * Distances are metres. A position is a LANDING: a room on one of its floors, written "room@floor".
 *
 * A STATE is what the table has found and where everybody is: the floors unfolded, the rooms found, the hidden ways
 * revealed, each way's state (open, locked or blocked), conditions, the tokens, and the room being played. Every
 * function here returns a new state and never changes the plan or the state it was given.
 *
 * What a player may see is built by `viewFor`, which leaves out everything not yet found: no unfound room, no hidden
 * way, no secret floor, no hidden token, by name or by id.
 */

import { pointInPolygon, centroid, distanceToPolygon } from "./zones.mjs";

export const WAY_KINDS = Object.freeze(["door", "exit", "window", "stair", "climb"]);
export const WAY_STATES = Object.freeze(["open", "locked", "blocked"]);
export const ROUND_KINDS = Object.freeze(["explore", "danger"]);
/** Conditions with a look of their own; a scene may name others, shown as a word. */
export const CONDITIONS = Object.freeze(["smoke", "fire", "dark", "water", "searched"]);

/* -------------------------------------------------------------------- landings */

export const landingOf = (room, floor) => `${room}@${floor}`;

export function parseLanding(landing) {
  const at = String(landing ?? "").lastIndexOf("@");
  return at > 0 ? { room: landing.slice(0, at), floor: landing.slice(at + 1) } : null;
}

const uniq = (list) => [...new Set(list)].sort();
const has = (list, value) => Array.isArray(list) && list.includes(value);

/* ------------------------------------------------------------------------ index */

const INDEX = new WeakMap();

/**
 * The plan, indexed: floors by id with their order, rooms by id, every way including the flights a stair or a climb
 * makes between its own landings, and the ways at each landing. Built once per plan object.
 */
export function indexPlan(plan) {
  if (INDEX.has(plan)) return INDEX.get(plan);
  const floors = new Map((plan.floors ?? []).map((f, index) => [f.id, { ...f, index }]));
  const rooms = new Map((plan.rooms ?? []).map((r) => [r.id, r]));
  const ways = [];
  for (const w of plan.ways ?? []) ways.push({ ...w, authored: true });
  for (const r of plan.rooms ?? []) {
    if (r.kind !== "stair" && r.kind !== "climb") continue;
    const own = [...(r.floors ?? [])].filter((f) => floors.has(f)).sort((a, b) => floors.get(a).index - floors.get(b).index);
    for (let i = 1; i < own.length; i++) {
      ways.push({ id: `${r.id}:${own[i - 1]}-${own[i]}`, kind: r.kind, a: landingOf(r.id, own[i - 1]), b: landingOf(r.id, own[i]), flight: true });
    }
  }
  // each way's number, the opaque name a player's screen uses for a way into the unknown, so that no pick or option
  // a player can read spells out a room nobody has found
  ways.forEach((w, n) => { w.n = n; });
  const at = new Map();
  for (const w of ways) for (const end of [w.a, w.b]) { if (!at.has(end)) at.set(end, []); at.get(end).push(w); }
  const waysById = new Map(ways.map((w) => [w.id, w]));
  const index = { floors, rooms, ways, waysById, at };
  INDEX.set(plan, index);
  return index;
}

/** The problems with a plan, as sentences; an empty list is a plan that can be drawn and walked. */
export function checkPlan(plan) {
  const problems = [];
  const seen = new Set();
  const dup = (kind, id) => { const key = `${kind}:${id}`; if (seen.has(key)) problems.push(`${kind} "${id}" is named twice`); seen.add(key); };
  if (!Array.isArray(plan?.floors) || plan.floors.length === 0) problems.push("the plan has no floors");
  for (const f of plan?.floors ?? []) {
    dup("floor", f.id);
    if (!Array.isArray(f.shell) || f.shell.length < 3) problems.push(`floor "${f.id}" has no outline`);
  }
  const { floors, rooms } = indexPlan(plan);
  for (const r of plan?.rooms ?? []) {
    dup("room", r.id);
    if (!Array.isArray(r.floors) || r.floors.length === 0) { problems.push(`room "${r.id}" is on no floor`); continue; }
    for (const f of r.floors) {
      if (!floors.has(f)) problems.push(`room "${r.id}" is on floor "${f}", which the plan does not have`);
      if (!Array.isArray(r.shapes?.[f]) || r.shapes[f].length < 3) problems.push(`room "${r.id}" has no shape on floor "${f}"`);
    }
    if ((r.kind === "stair" || r.kind === "climb") && r.floors.every((f) => floors.has(f))) {
      const order = r.floors.map((f) => floors.get(f).index).sort((a, b) => a - b);
      for (let i = 1; i < order.length; i++) if (order[i] !== order[i - 1] + 1) problems.push(`room "${r.id}" runs through floors that are not next to each other`);
    }
    if (r.starts !== undefined && r.starts !== "discovered" && r.starts !== "unfound") problems.push(`room "${r.id}" starts "${r.starts}": it must be "discovered" or "unfound"`);
  }
  for (const w of plan?.ways ?? []) {
    dup("way", w.id);
    if (!WAY_KINDS.includes(w.kind)) problems.push(`way "${w.id}" is of no known kind ("${w.kind}")`);
    const ends = [parseLanding(w.a), parseLanding(w.b)];
    for (const end of ends) {
      if (!end) { problems.push(`way "${w.id}" has an end that is not "room@floor"`); continue; }
      const room = rooms.get(end.room);
      if (!room) problems.push(`way "${w.id}" leads to room "${end.room}", which the plan does not have`);
      else if (!has(room.floors, end.floor)) problems.push(`way "${w.id}" meets room "${end.room}" on floor "${end.floor}", where it is not`);
    }
    if (ends[0] && ends[1] && ["door", "exit", "window"].includes(w.kind) && ends[0].floor !== ends[1].floor) problems.push(`way "${w.id}" is a ${w.kind} between two floors`);
    if (ends[0] && ends[1] && ends[0].room === ends[1].room && ends[0].floor === ends[1].floor) problems.push(`way "${w.id}" leads nowhere`);
  }
  return problems;
}

/* ------------------------------------------------------------------------ state */

/**
 * The state as rooms mode opens. `arrive` is the landing the party comes in at; `tokens` maps a token id to
 * `{ at?, kind? = "pc", hidden? = false }` (a token with no `at` stands at the way in). Found from the start: every room
 * that starts "discovered", every room a token stands in, and any the caller names (`found`, `revealed`, `unfolded`:
 * what the six already know of the place). Unfolded: the floor they arrive on, and every floor a party token stands on.
 */
export function startState(plan, { arrive, tokens = {}, found = [], revealed = [], unfolded = [] } = {}) {
  const { rooms } = indexPlan(plan);
  const placed = {};
  for (const [id, t] of Object.entries(tokens)) placed[id] = { at: t?.at ?? arrive, kind: t?.kind ?? "pc", hidden: !!t?.hidden };
  const standing = Object.values(placed).filter((t) => t.kind === "pc").map((t) => parseLanding(t.at)).filter(Boolean);
  const arriving = parseLanding(arrive);
  return {
    v: 1,
    floors: uniq([...(arriving ? [arriving.floor] : []), ...standing.map((l) => l.floor), ...unfolded]),
    rooms: uniq([...[...rooms.values()].filter((r) => (r.starts ?? "discovered") === "discovered").map((r) => r.id), ...standing.map((l) => l.room), ...found]),
    revealed: uniq(revealed),
    wayStates: {},
    conditions: {},
    tokens: placed,
    focus: null
  };
}

export const floorUnfolded = (state, floor) => has(state.floors, floor);
export const roomFound = (state, room) => has(state.rooms, room);
export const wayState = (state, wayId) => state.wayStates?.[wayId] ?? "open";

/** A landing is drawn when its room is found and its floor unfolded. */
export function landingVisible(state, landing) {
  const l = parseLanding(landing);
  return !!l && roomFound(state, l.room) && floorUnfolded(state, l.floor);
}

/** A way is drawn when it is not hidden (or has been revealed), and one of its ends is a drawn landing. */
export function wayVisible(state, way) {
  if (way.hidden && !has(state.revealed, way.id)) return false;
  return landingVisible(state, way.a) || landingVisible(state, way.b);
}

const usable = (state, way) => wayVisible(state, way) && wayState(state, way.id) === "open";
const otherEnd = (way, from) => (way.a === from ? way.b : way.a);

/** The conditions at a landing: its own, and its floor's. */
export function conditionsAt(state, landing) {
  const l = parseLanding(landing);
  return uniq([...(state.conditions?.[landing] ?? []), ...(l ? state.conditions?.[`floor:${l.floor}`] ?? [] : [])]);
}

/* ----------------------------------------------------------------- reaching and picking */

/**
 * Where a token can get to, as a map of landing -> { steps, prev, via }. It walks usable ways through rooms the
 * table has found (on any floor, unfolded or not: passing a floor shows it), at most `limit` ways.
 */
function reach(plan, state, from, limit = Infinity) {
  const { at } = indexPlan(plan);
  const seen = new Map([[from, { steps: 0, prev: null, via: null }]]);
  const queue = [from];
  while (queue.length) {
    const here = queue.shift();
    const { steps } = seen.get(here);
    if (steps >= limit) continue;
    for (const way of at.get(here) ?? []) {
      if (!usable(state, way)) continue;
      const next = otherEnd(way, here);
      const l = parseLanding(next);
      if (!l || seen.has(next) || !roomFound(state, l.room)) continue;
      seen.set(next, { steps: steps + 1, prev: here, via: way.id });
      queue.push(next);
    }
  }
  return seen;
}

const direction = (plan, from, to) => {
  const { floors } = indexPlan(plan);
  const a = floors.get(parseLanding(from)?.floor)?.index;
  const b = floors.get(parseLanding(to)?.floor)?.index;
  return a == null || b == null || a === b ? "level" : b > a ? "up" : "down";
};

/**
 * What a token may pick this round (design/stagecraft/rooms.md §4.2, and the rules' question 13):
 *   - "stay";
 *   - any drawn landing it can reach through found rooms: however far in an exploration round; within one move in a
 *     danger round, or two for a character who hustles. The way there may pass a floor nobody has unfolded, which
 *     shows that floor;
 *   - one way into the unknown, taken from a drawn landing it can reach (within the moves left, in a danger round): a
 *     drawn way to a room nobody has found, or a flight to a floor nobody has unfolded. Never two steps into the
 *     unknown at once.
 * Each target is `{ id, kind, to, from?, via?, steps, dir }`. A drawn destination's id is `go:<landing>`; a way into
 * the unknown is `way:<n>`, the way's number, so that the id names nothing nobody has found.
 */
export function targetsFor(plan, state, tokenId, { round = "explore", hustle = false } = {}) {
  const token = state.tokens?.[tokenId];
  if (!token) return [];
  const limit = round === "danger" ? (hustle ? 2 : 1) : Infinity;
  const { at } = indexPlan(plan);
  const reached = reach(plan, state, token.at, limit);
  const out = [{ id: "stay", kind: "stay", to: token.at, steps: 0, dir: "level" }];
  for (const [landing, r] of reached) {
    if (landing === token.at || !landingVisible(state, landing)) continue;
    out.push({ id: `go:${landing}`, kind: "room", to: landing, steps: r.steps, dir: direction(plan, token.at, landing) });
  }
  const unknown = new Map();
  for (const [landing, r] of reached) {
    if (r.steps >= limit || !(landing === token.at || landingVisible(state, landing))) continue;
    for (const way of at.get(landing) ?? []) {
      if (!usable(state, way)) continue;
      const next = otherEnd(way, landing);
      if (landingVisible(state, next)) continue;
      const known = unknown.get(next);
      if (known && known.steps <= r.steps + 1) continue;
      const kind = way.kind === "stair" || way.kind === "climb" ? way.kind : "through";
      unknown.set(next, { id: `way:${way.n}`, kind, to: next, via: way.id, from: landing, steps: r.steps + 1, dir: direction(plan, landing, next) });
    }
  }
  return [...out, ...unknown.values()];
}

/** A target as a player's screen may hold it: its id, its kind and its direction, and where it goes only when that is drawn. */
export const publicTarget = (state, t) => ({ id: t.id, kind: t.kind, dir: t.dir, steps: t.steps, ...(landingVisible(state, t.to) ? { to: t.to } : {}) });

/** The landings a token passes on its way to a target, the first being where it stands. */
function pathTo(plan, state, token, target, limit) {
  const reached = reach(plan, state, token.at, limit);
  const end = target.kind === "room" || target.kind === "stay" ? target.to : target.from;
  if (!reached.has(end)) return null;
  const path = [];
  for (let here = end; here; here = reached.get(here).prev) path.unshift(here);
  if (target.kind !== "room" && target.kind !== "stay") path.push(target.to);
  return path;
}

/**
 * A round's moves, all at once (her round, rooms.md §4.1). `picks` maps a token id to a target id; every pick is
 * judged against the state before anybody moves, so the order of the picks changes nothing. A pick that is no longer
 * possible (a way blocked while the table was choosing) is refused, with its reason, and that token stays.
 *
 * Returns `{ state, moves, found: { rooms, floors }, refused }`: every landing a token passes unfolds its floor, and the
 * room it ends in is found.
 */
export function resolveMoves(plan, state, picks = {}, { round = "explore", hustle = {} } = {}) {
  const moves = [];
  const refused = [];
  const tokens = { ...state.tokens };
  const floors = new Set(state.floors);
  const rooms = new Set(state.rooms);
  for (const [tokenId, targetId] of Object.entries(picks)) {
    const token = state.tokens?.[tokenId];
    if (!token) { refused.push({ token: tokenId, reason: "no-such-token" }); continue; }
    const fast = !!hustle?.[tokenId];
    const target = targetsFor(plan, state, tokenId, { round, hustle: fast }).find((t) => t.id === targetId);
    if (!target) { refused.push({ token: tokenId, pick: targetId, reason: "no-way-through" }); continue; }
    if (target.kind === "stay") { moves.push({ token: tokenId, from: token.at, to: token.at, path: [token.at] }); continue; }
    const limit = round === "danger" ? (fast ? 2 : 1) : Infinity;
    const path = pathTo(plan, state, token, target, limit);
    if (!path) { refused.push({ token: tokenId, pick: targetId, reason: "no-way-through" }); continue; }
    tokens[tokenId] = { ...token, at: target.to };
    moves.push({ token: tokenId, from: token.at, to: target.to, path });
    if (token.kind === "pc") {
      for (const landing of path) floors.add(parseLanding(landing).floor);
      rooms.add(parseLanding(target.to).room);
    }
  }
  const next = { ...state, tokens, floors: uniq([...floors]), rooms: uniq([...rooms]) };
  const { floors: order } = indexPlan(plan);
  return {
    state: next,
    moves,
    found: {
      rooms: next.rooms.filter((r) => !has(state.rooms, r)),
      floors: next.floors.filter((f) => !has(state.floors, f)).sort((a, b) => (order.get(a)?.index ?? 0) - (order.get(b)?.index ?? 0))
    },
    refused
  };
}

/* ------------------------------------------------------------------ the GM's hands */

/** Found by the GM's word: rooms, hidden ways, floors (a reveal after a check, a Knows, a look up through a hole). */
export function reveal(state, { rooms = [], ways = [], floors = [] } = {}) {
  return { ...state, rooms: uniq([...state.rooms, ...rooms]), revealed: uniq([...state.revealed, ...ways]), floors: uniq([...state.floors, ...floors]) };
}

/** A way opened, locked or blocked (the fire takes a stair's flight). */
export function setWayState(state, wayId, value) {
  if (!WAY_STATES.includes(value)) throw new Error(`a way is open, locked or blocked, not "${value}"`);
  const wayStates = { ...state.wayStates };
  if (value === "open") delete wayStates[wayId];
  else wayStates[wayId] = value;
  return { ...state, wayStates };
}

/** A condition set or cleared on a landing ("room@floor") or a whole floor ("floor:<id>"). */
export function setCondition(state, key, condition, on = true) {
  const conditions = { ...state.conditions };
  const now = new Set(conditions[key] ?? []);
  if (on) now.add(condition);
  else now.delete(condition);
  if (now.size) conditions[key] = uniq([...now]);
  else delete conditions[key];
  return { ...state, conditions };
}

/**
 * A token put somewhere by the GM. A party token finds the room it is put in and unfolds its floor, because somebody of
 * the six is there; anybody else's token changes nothing a player can see.
 */
export function placeToken(state, tokenId, landing, { kind, hidden } = {}) {
  const before = state.tokens?.[tokenId] ?? { kind: kind ?? "pc", hidden: false };
  const token = { ...before, at: landing, kind: kind ?? before.kind, hidden: hidden ?? before.hidden };
  let next = { ...state, tokens: { ...state.tokens, [tokenId]: token } };
  const l = parseLanding(landing);
  if (token.kind === "pc" && l) next = reveal(next, { rooms: [l.room], floors: [l.floor] });
  return next;
}

export const setTokenHidden = (state, tokenId, hidden) =>
  state.tokens?.[tokenId] ? { ...state, tokens: { ...state.tokens, [tokenId]: { ...state.tokens[tokenId], hidden: !!hidden } } } : state;

/** The room being played ("We're here"), or none. */
export const setFocus = (state, landing) => ({ ...state, focus: landing ?? null });

/* -------------------------------------------------------------------------- views */

/**
 * What a screen draws. The GM's view holds everything, each thing marked found or not. A player's holds only what has
 * been found: floors by label (a secret floor only once unfolded), drawn landings, drawn ways, and tokens on drawn
 * landings that the GM has not hidden.
 */
export function viewFor(plan, state, seat = "player") {
  const gm = seat === "gm";
  const { floors, ways } = indexPlan(plan);
  const view = { floors: [], rooms: [], ways: [], tokens: [], focus: null };
  for (const f of [...floors.values()].sort((a, b) => a.index - b.index)) {
    const unfolded = floorUnfolded(state, f.id);
    if (!gm && f.secret && !unfolded) continue;
    view.floors.push({ id: f.id, label: f.label ?? f.id, unfolded, shell: unfolded || gm ? f.shell : null, ...(gm ? { secret: !!f.secret } : {}) });
  }
  for (const r of plan.rooms ?? []) {
    for (const floor of r.floors ?? []) {
      const landing = landingOf(r.id, floor);
      const drawn = landingVisible(state, landing);
      if (!gm && !drawn) continue;
      view.rooms.push({
        id: r.id, landing, floor, label: r.label ?? r.id, outside: !!r.outside, kind: r.kind ?? "room",
        shape: r.shapes?.[floor] ?? [], labelAt: r.labelAt?.[floor] ?? null, conditions: conditionsAt(state, landing),
        ...(gm ? { found: roomFound(state, r.id), drawn } : {})
      });
    }
  }
  for (const w of ways) {
    const drawn = wayVisible(state, w);
    if (!gm && !drawn) continue;
    // a player knows a way by its number alone, and an end only once it is drawn: a door into the unknown names nothing.
    // A stair or a climb says which way it goes from its drawn end ("up" or "down"), since the floors are labelled anyway
    const ends = [w.a, w.b].map((e) => (gm || landingVisible(state, e) ? e : null));
    const from = landingVisible(state, w.a) || !landingVisible(state, w.b) ? w.a : w.b;
    const vertical = w.kind === "stair" || w.kind === "climb";
    view.ways.push({
      id: gm ? w.id : `way:${w.n}`, n: w.n, kind: w.kind, a: ends[0], b: ends[1], at: w.at ?? null, state: wayState(state, w.id),
      ...(vertical ? { from, dir: direction(plan, from, otherEnd(w, from)) } : {}),
      ...(gm ? { hidden: !!w.hidden, revealed: has(state.revealed, w.id), drawn } : {})
    });
  }
  for (const [id, t] of Object.entries(state.tokens ?? {})) {
    const shown = !t.hidden && landingVisible(state, t.at);
    if (!gm && !shown) continue;
    view.tokens.push({ id, at: t.at, kind: t.kind, ...(gm ? { hidden: !!t.hidden } : {}) });
  }
  view.focus = gm || landingVisible(state, state.focus) ? state.focus : null;
  return view;
}

/* ------------------------------------------------------------------------- layout */

function extents(plan, floorId) {
  const { floors } = indexPlan(plan);
  const pts = [...(floors.get(floorId)?.shell ?? [])];
  for (const r of plan.rooms ?? []) if (has(r.floors, floorId)) pts.push(...(r.shapes?.[floorId] ?? []));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/**
 * The floors as sheets, side by side, lowest at the left, in the box the screen leaves (rooms.md §5.1): one row for up to
 * four floors, two rows for more. Every sheet is drawn at one scale, the largest at which every floor fits, so the
 * building reads as one building. Returns `{ k, sheets: [{ floor, label, x, y, w, h, title: { x, y }, toPx }] }`, where
 * `toPx([x, y])` turns a point in metres into the screen's pixels.
 */
export function layoutSheets(plan, state, box, { seat = "player", gap = 24, title = 28, pad = 16 } = {}) {
  const shown = viewFor(plan, state, seat).floors;
  if (!shown.length) return { k: 0, sheets: [] };
  const rows = shown.length <= 4 ? 1 : 2;
  const cols = Math.ceil(shown.length / rows);
  const cw = (box.w - gap * (cols - 1)) / cols;
  const ch = (box.h - gap * (rows - 1)) / rows;
  const ext = new Map(shown.map((f) => [f.id, extents(plan, f.id)]));
  let k = Infinity;
  for (const e of ext.values()) {
    const sx = Math.max(e.maxX - e.minX, 1e-6);
    const sy = Math.max(e.maxY - e.minY, 1e-6);
    k = Math.min(k, (cw - 2 * pad) / sx, (ch - title - 2 * pad) / sy);
  }
  k = Math.max(0, k);
  const sheets = shown.map((f, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = box.x + col * (cw + gap);
    const y = box.y + row * (ch + gap);
    const e = ext.get(f.id);
    const ox = x + (cw - (e.maxX - e.minX) * k) / 2 - e.minX * k;
    const oy = y + title + (ch - title - (e.maxY - e.minY) * k) / 2 - e.minY * k;
    return { floor: f.id, label: f.label, unfolded: f.unfolded, x, y, w: cw, h: ch, title: { x: x + cw / 2, y: y + title / 2 }, toPx: ([px, py]) => [ox + px * k, oy + py * k] };
  });
  return { k, sheets };
}

/**
 * Where a room's label sits: its authored point, or else the most open point of the room, the one farthest from its
 * walls (found on a grid, then refined round the best). The average of the corners would not do: in a room wrapped round
 * a stair it falls by the stair (regression: the test house's cellar room was labelled on top of its stair).
 */
export function labelPoint(shape, authored = null) {
  if (authored) return authored;
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  let box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  let best = null;
  for (let pass = 0; pass < 4; pass++) {
    const N = 12;
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        const x = box.x0 + ((box.x1 - box.x0) * i) / N;
        const y = box.y0 + ((box.y1 - box.y0) * j) / N;
        if (!pointInPolygon(shape, x, y)) continue;
        const d = distanceToPolygon(shape, x, y);
        if (!best || d > best.d + 1e-9) best = { x, y, d };
      }
    }
    if (!best) break;
    const w = (box.x1 - box.x0) / 6;
    const h = (box.y1 - box.y0) / 6;
    box = { x0: best.x - w, y0: best.y - h, x1: best.x + w, y1: best.y + h };
  }
  return best ? [best.x, best.y] : centroid(shape);
}

/**
 * Where `n` tokens stand inside a room's shape (in pixels): a neat grid of circles, row by row, below the label's box
 * when there is one, each wholly inside the shape and clear of the label and of each other. A small room first shrinks
 * its tokens, a step at a time down to `minSize`, so that everybody in it is seen (a stair's landing, a kiosk); only a
 * room too small even then keeps the rest as `overflow`, shown as "+n". Returns `{ spots, overflow, size }`.
 */
export function tokenSpots(shape, n, { size = 44, minSize = 22, gap = 6, label = null } = {}) {
  const sizes = [];
  for (let s = size; s > minSize; s = Math.floor(s * 0.85)) sizes.push(s);
  sizes.push(Math.min(size, minSize));
  let best = null;
  for (const s of sizes) {
    const tried = { ...spotsAt(shape, n, { size: s, gap: Math.max(2, Math.round((gap * s) / size)), label }), size: s };
    if (tried.overflow === 0) return tried;
    if (!best || tried.spots.length > best.spots.length) best = tried;
  }
  return best;
}

function spotsAt(shape, n, { size, gap, label }) {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const step = size + gap;
  const top = label ? Math.max(Math.min(...ys), label.y + label.h) + gap : Math.min(...ys) + gap;
  const r = size / 2;
  const inside = (cx, cy) => [[cx, cy], [cx - r, cy - r], [cx + r, cy - r], [cx - r, cy + r], [cx + r, cy + r]].every(([x, y]) => pointInPolygon(shape, x, y));
  const clearOfLabel = (cx, cy) => !label || cx + r <= label.x || cx - r >= label.x + label.w || cy + r <= label.y || cy - r >= label.y + label.h;
  const spots = [];
  for (let cy = top + r; cy + r <= Math.max(...ys) && spots.length < n; cy += step) {
    for (let cx = Math.min(...xs) + gap + r; cx + r <= Math.max(...xs) && spots.length < n; cx += step) {
      if (inside(cx, cy) && clearOfLabel(cx, cy)) spots.push([cx, cy]);
    }
  }
  return { spots, overflow: Math.max(0, n - spots.length) };
}
