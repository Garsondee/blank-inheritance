/**
 * The Watcher's lamp: what the GM's screen shows of the live-play agent (pure; foundry/watcher-lamp.mjs draws it).
 *
 * Ingram, 28 November 2026, after the first live combat test: "I'd love to have a light on my UI which lights up to
 * show that you are fully active within the scene and ready to act", and "a simple line or two at a time summary of
 * what you are thinking and currently doing". Then: "Remember that the players should not be allowed to see this,
 * only GMs."
 *
 * Two channels, so that a player's browser never holds what the agent thinks:
 * - its own User flag, `flags["blank-inheritance"].watcher` = { active: boolean, at: epoch ms }, which Foundry copies to
 *   every browser: only whether it is working and when it last spoke, nothing it thought;
 * - its lines, sent by the module's socket to the connected GMs only (Foundry 14's server delivers a module socket
 *   message only to the users named in `recipients`: dist/server/sockets.mjs, handleCustomSocket). A GM who joins later
 *   asks once, and the agent answers that GM alone.
 */

export const WATCHER_FLAG = "watcher";

/** The module socket's message types for the lamp. */
export const WATCHER_LINES = "watcher-lines";
export const WATCHER_ASK = "watcher-ask";

/** A status older than this is shown as stale: the agent may have stopped without saying so. */
export const STALE_MS = 3 * 60 * 1000;

/**
 * Clocks (the Boss, 2026-11-29: Ingram's PC runs about 12.4 s ahead of the server). The agent stamps `at` and the GM's
 * deck measures `now` on different machines, so both read Foundry's synced `game.time.serverTime`, never `Date.now()`.
 * That clock restarts with the server (it is the server's own uptime), so a stamp more than this far in the future is
 * from an earlier run of the server: stale, never lit.
 */
export const CLOCK_GRACE_MS = 60 * 1000;

/** At most this many lines, each at most this long: the lamp is a glance, not a log. */
export const MAX_LINES = 2;
export const MAX_LINE_LENGTH = 140;

const clean = (line) => {
  const text = String(line ?? "").replace(/\s+/g, " ").trim();
  return text.length > MAX_LINE_LENGTH ? `${text.slice(0, MAX_LINE_LENGTH - 1).trimEnd()}…` : text;
};

/** Lines as the lamp shows them: cleaned, capped, at most two. */
export function cleanLines(lines) {
  return (Array.isArray(lines) ? lines : [lines]).map(clean).filter(Boolean).slice(0, MAX_LINES);
}

/** The flag value the agent writes: whether it is active and when, never its lines. */
export function watcherStatusFlag({ active = false } = {}, now = Date.now()) {
  return { active: Boolean(active), at: now };
}

/** The socket message carrying the agent's lines. */
export function linesMessage(lines, now = Date.now()) {
  return { type: WATCHER_LINES, lines: cleanLines(lines), at: now };
}

/** Who may hear the lines: the connected GMs (Assistant GMs included), never the sender itself. */
export function gmRecipients(users, selfId = null) {
  return (users ?? []).filter((u) => u?.isGM && u?.active && u.id !== selfId).map((u) => u.id);
}

/**
 * What the lamp shows, from the agent's user (online or not, and its flag) and the lines this GM last heard.
 * - "ready": online, active, and heard from recently: the lamp is lit.
 * - "stale": online and active, but silent for longer than STALE_MS.
 * - "idle": online but not active (standing by).
 * - "offline": not connected; the lamp is dark and the lines are dropped.
 * Lines left in an old flag are never shown: only what came by the GMs' socket.
 * @param {{online: boolean, flag: object|null|undefined, lines?: string[], now: number}} input
 * @returns {{state: "ready"|"stale"|"idle"|"offline", lit: boolean, lines: string[]}}
 */
export function lampView({ online, flag, lines = [], now }) {
  if (!online) return { state: "offline", lit: false, lines: [] };
  const shown = cleanLines(lines);
  if (!flag?.active) return { state: "idle", lit: false, lines: shown };
  const age = typeof flag.at === "number" ? now - flag.at : Infinity;
  if (!(age <= STALE_MS) || age < -CLOCK_GRACE_MS) return { state: "stale", lit: false, lines: shown };
  return { state: "ready", lit: true, lines: shown };
}

/**
 * The plan log (Ingram, 28 November 2026: "a private out of character chatlog for me to understand what that token is
 * doing and what your plan is for that creature, even across multiple turns"; plans go truly GM-only, by her rule for the
 * lamp). Each plan travels like the lines, by the module socket to the connected GMs alone; a GM's deck keeps the latest
 * plan per creature and shows the newest few.
 */
export const WATCHER_PLAN = "watcher-plan";
export const PLAN_LOG_SIZE = 3;

const clip = (text, max) => {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

/** One creature's plan as it travels: who, the round, what it does now, what next, and since when. */
export function planMessage({ creature, round = null, now, next = null, since = null }, at = Date.now()) {
  if (!creature || !now) throw new Error("a plan needs the creature and what it is doing now");
  return {
    type: WATCHER_PLAN, creature: clip(creature, 60), round: Number.isFinite(round) ? round : null,
    now: clip(now, 200), next: next ? clip(next, 160) : null, since: Number.isFinite(since) ? since : null, at
  };
}

/** The log a GM keeps: the latest plan per creature, newest first, at most `size`. */
export function mergePlans(plans, plan, size = PLAN_LOG_SIZE) {
  const others = (plans ?? []).filter((p) => p.creature !== plan.creature);
  return [plan, ...others].sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, size);
}

/** What the deck prints for a plan: "round 3" and "the plan since round 2" when carried. */
export function planView(plan) {
  const carried = plan.since != null && plan.round != null && plan.since < plan.round;
  return {
    creature: plan.creature,
    when: plan.round != null ? `round ${plan.round}${carried ? `, the plan since round ${plan.since}` : ""}` : "",
    now: plan.now,
    next: plan.next
  };
}

/**
 * Which user is the agent: the one carrying the flag. Name-free, so renaming "The Watcher" changes nothing.
 * @param {Array<{id: string, flags?: object}>} users
 */
export function findWatcherUser(users) {
  return (users ?? []).find((u) => u?.flags?.["blank-inheritance"]?.[WATCHER_FLAG] != null) ?? null;
}
