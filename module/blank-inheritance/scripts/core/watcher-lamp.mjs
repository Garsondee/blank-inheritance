/**
 * The Watcher's lamp: what the GM's screen shows of the live-play agent (pure; foundry/watcher-lamp.mjs draws it).
 *
 * Ingram, 28 November 2026, after the first live combat test: "I'd love to have a light on my UI which lights up to
 * show that you are fully active within the scene and ready to act", and "a simple line or two at a time summary of
 * what you are thinking and currently doing". The agent writes its status onto its own User document (one flag, which
 * Foundry already copies to every connected browser); the GM's browser reads it here and draws a lamp and two lines.
 *
 * The flag is `flags["blank-inheritance"].watcher`: { active: boolean, lines: string[], at: epoch ms }.
 */

export const WATCHER_FLAG = "watcher";

/** A status older than this is shown as stale: the agent may have stopped without saying so. */
export const STALE_MS = 3 * 60 * 1000;

/** At most this many lines, each at most this long: the lamp is a glance, not a log. */
export const MAX_LINES = 2;
export const MAX_LINE_LENGTH = 140;

const clean = (line) => {
  const text = String(line ?? "").replace(/\s+/g, " ").trim();
  return text.length > MAX_LINE_LENGTH ? `${text.slice(0, MAX_LINE_LENGTH - 1).trimEnd()}…` : text;
};

/**
 * The flag value the agent writes. Lines are cleaned and capped, so a long thought can't fill the GM's screen.
 * @param {{active?: boolean, lines?: string[]|string}} status
 * @param {number} now  epoch ms
 */
export function watcherStatusFlag({ active = false, lines = [] } = {}, now = Date.now()) {
  const list = (Array.isArray(lines) ? lines : [lines]).map(clean).filter(Boolean).slice(0, MAX_LINES);
  return { active: Boolean(active), lines: list, at: now };
}

/**
 * What the lamp shows, from the agent's user: online or not, and its flag.
 * - "ready": online, active, and heard from recently: the lamp is lit.
 * - "stale": online and active, but silent for longer than STALE_MS.
 * - "idle": online but not active (standing by).
 * - "offline": not connected; the lamp is dark and the lines are dropped.
 * @param {{online: boolean, flag: object|null|undefined, now: number}} input
 * @returns {{state: "ready"|"stale"|"idle"|"offline", lit: boolean, lines: string[]}}
 */
export function lampView({ online, flag, now }) {
  if (!online) return { state: "offline", lit: false, lines: [] };
  const lines = Array.isArray(flag?.lines) ? flag.lines.map(clean).filter(Boolean).slice(0, MAX_LINES) : [];
  if (!flag?.active) return { state: "idle", lit: false, lines };
  const age = typeof flag.at === "number" ? now - flag.at : Infinity;
  if (!(age <= STALE_MS)) return { state: "stale", lit: false, lines };
  return { state: "ready", lit: true, lines };
}

/**
 * Which user is the agent: the one carrying the flag. Name-free, so renaming "The Watcher" changes nothing.
 * @param {Array<{id: string, flags?: object}>} users
 */
export function findWatcherUser(users) {
  return (users ?? []).find((u) => u?.flags?.["blank-inheritance"]?.[WATCHER_FLAG] != null) ?? null;
}
