/**
 * Rooms mode's round: every player picks, at the same time, the room their character spends the round in, and the GM
 * presses Go (design/stagecraft/rooms.md §4). Pure.
 *
 * Ingram, 26 November 2026: "To make things fair between players a good way to do this is to ask all the players at the
 * same time to pick a room and I'll ask them what they are doing in each." And, 28 November (C147): everybody sees the
 * others' picks as they come, and everybody moves together on Go.
 *
 * The round IS her choice prompt (core/choice-prompt.mjs), of a kind of its own: one GM button, a pick from every
 * player, and "Something else" always last. Its options are the places the plan offers, written from the plan, never by
 * hand; a pick a player's character cannot make is refused, with a reason. Where the tokens can go is the stage's to
 * say: this file is given each token's targets, and never works them out.
 */

import { ELSE_ID, openPrompt, applyPromptPick, promptTally, settlePrompt } from "../choice-prompt.mjs";

export const ROOMS_PROMPT = "rooms";
export const STAY_ID = "stay";
export const ROUND_QUESTION = "Where do you go?";

/**
 * The words on a target's button. `rooms` maps a room id to its label (from the GM Book page). `floors` maps a floor id
 * to the label a player may see (never a secret floor still folded), and `spans` is the rooms that run through several
 * floors, whose landings are told apart by their floor ("Stair, first floor"). A stair or a wall into the unknown is a
 * direction, to a floor by name when that floor is shown; a way into the unknown is a way: no button names a room nobody
 * has found.
 */
export function targetLabel(target, rooms = {}, { floors = {}, spans = [] } = {}) {
  const [room, floor] = String(target.to ?? "").split("@");
  const onFloor = floors[floor] ? ` to the ${floors[floor].toLowerCase()}` : "";
  if (target.kind === "stay") return "Stay here";
  if (target.kind === "room") {
    const label = rooms[room] ?? room;
    return spans.includes(room) && floors[floor] ? `${label}, ${floors[floor].toLowerCase()}` : label;
  }
  if (target.kind === "stair") return `${target.dir === "down" ? "Down" : "Up"} the stair${onFloor}`;
  if (target.kind === "climb") return `Climb ${target.dir === "down" ? "down" : "up"}${onFloor}`;
  // a way into the unknown says what it is, never where it leads
  return WAY_WORDS[target.wayKind] ?? "Through the way";
}

const WAY_WORDS = Object.freeze({ door: "Through the door", window: "Out of the window", hatch: "Through the hatch", exit: "Outside" });

/**
 * The round's options: every target any party token may pick, once each, in a steady order: stay, the rooms, the
 * stair and the climb (up before down, as on a lift's panel), then the ways into the unknown. "Something else" is added
 * by the prompt itself. `targetsByToken` maps a token id to its list; `context` is targetLabel's.
 */
export function roundOptions(targetsByToken, rooms = {}, { wayLabel = null, ...context } = {}) {
  const order = { stay: 0, room: 1, stair: 2, climb: 2, through: 3 };
  const dir = { up: 0, level: 1, down: 2 };
  const seen = new Map();
  for (const list of Object.values(targetsByToken ?? {})) {
    for (const t of list ?? []) if (!seen.has(t.id)) seen.set(t.id, t);
  }
  return [...seen.values()]
    .sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || (dir[a.dir] ?? 1) - (dir[b.dir] ?? 1) || a.id.localeCompare(b.id, undefined, { numeric: true }))
    .map((t) => ({ id: t.id, label: (t.kind === "through" && wayLabel?.(t)) || targetLabel(t, rooms, context), blurb: null }));
}

/** A round, opened: a choice prompt of the rooms kind, for a numbered round of a kind ("explore" or "danger"). */
export function openRoomsRound({ id, sceneId, round = 1, kind = "explore", options = [], openedAt = null } = {}) {
  const prompt = openPrompt({ id, briefId: `rooms:${sceneId}`, beatId: `round-${round}`, choicePoint: { label: ROUND_QUESTION, options }, openedAt });
  return { ...prompt, kind: ROOMS_PROMPT, round, roundKind: kind };
}

/**
 * One player's pick, judged. `allowed` is the target ids that player's character can pick (their token's targets);
 * "Something else" is always allowed, and `optionId` null takes a pick back. A refusal says why, so a click is never
 * silently lost.
 */
export function applyRoomPick(prompt, { userId, optionId = null } = {}, allowed = []) {
  if (optionId != null && optionId !== ELSE_ID && !allowed.includes(optionId)) return { ok: false, reason: "no-way-through" };
  return applyPromptPick(prompt, { userId, optionId });
}

/**
 * Follow the Expert: a follower spends the round in their expert's room (the rules' question 10). A follower who has not
 * picked goes with their expert's pick; one who picked somewhere else has stopped following, for this round.
 * `followers` maps a follower's user id to their expert's. Returns `{ picks, following, stopped }`.
 */
export function withFollowers(picks = {}, followers = {}) {
  const out = { ...picks };
  const following = [];
  const stopped = [];
  for (const [follower, expert] of Object.entries(followers ?? {})) {
    const theirs = picks[follower];
    const expertPick = picks[expert];
    if (theirs == null) {
      if (expertPick != null) { out[follower] = expertPick; following.push(follower); }
    } else if (theirs === expertPick) following.push(follower);
    else stopped.push(follower);
  }
  return { picks: out, following, stopped };
}

/**
 * The round, closed by Go: each party token's move, who picked Something else (the GM asks them), and who did not pick
 * (they stay). `tokenOf` maps a user id to their token's id. The prompt's own settlement is kept for the record.
 */
export function closeRoomsRound(prompt, roster = [], tokenOf = {}, { followers = {} } = {}) {
  const { picks } = withFollowers(prompt?.picks ?? {}, followers);
  const moves = {};
  const elsewhere = [];
  for (const [userId, optionId] of Object.entries(picks)) {
    if (optionId === ELSE_ID) { elsewhere.push(userId); continue; }
    if (!(prompt?.options ?? []).some((o) => o.id === optionId)) continue;
    const token = tokenOf[userId];
    if (token) moves[token] = optionId;
  }
  const tally = promptTally({ ...prompt, picks }, roster);
  const undecided = tally.rows.filter((r) => !r.done).map((r) => r.userId);
  return { moves, elsewhere: elsewhere.sort(), undecided, settled: settlePrompt({ ...prompt, picks }) };
}

/**
 * The order the GM resolves the rooms in, after Go (GM Core pg. 34: begin with whoever is using the activity that
 * matters most to what is in front of them). Rooms where something triggered by itself come first; then rooms where
 * somebody's activity bears on what the room holds; then by how many are there; then lowest floor first.
 *   occupied   landing -> token ids there
 *   triggered  landings with an automatic result this round
 *   relevant   landings where an activity bears on the room
 *   floorOf    landing -> the floor's place, lowest first
 */
export function resolveOrder({ occupied = {}, triggered = [], relevant = [], floorOf = () => 0 } = {}) {
  const hit = new Set(triggered);
  const bears = new Set(relevant);
  return Object.entries(occupied)
    .filter(([, tokens]) => (tokens ?? []).length > 0)
    .map(([landing, tokens]) => ({ landing, score: (hit.has(landing) ? 100 : 0) + (bears.has(landing) ? 10 : 0) + tokens.length, floor: floorOf(landing) }))
    .sort((a, b) => b.score - a.score || a.floor - b.floor || a.landing.localeCompare(b.landing))
    .map((r) => r.landing);
}
