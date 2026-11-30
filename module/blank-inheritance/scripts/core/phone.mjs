/**
 * The personal comm device: pure logic only (foundry/phone.mjs is its Foundry half).
 *
 * What stays: dice, the staggered alert delays, and the session log's formatting and filters, which the GM's LOG app,
 * the Console and the deck all use. The games went on 30 Nov 2026 at Ingram's word ("Remove the games": Snake, Pet and
 * Fortune), when the device became the deck's comms module (phase 3 of the 1980s build).
 */

/**
 * Roll `count` dice of `sides`, plus a flat `bonus`. `random` is injectable
 * (defaults to Math.random) so this is deterministic under test — the same
 * shape every dice-driven system in this repo already uses.
 */
export function rollDice(sides, count = 1, bonus = 0, random = Math.random) {
  if (!Number.isInteger(sides) || sides < 2) throw new Error(`bad die size: ${sides}`);
  if (!Number.isInteger(count) || count < 1) throw new Error(`bad die count: ${count}`);
  const rolls = Array.from({ length: count }, () => Math.floor(random() * sides) + 1);
  const total = rolls.reduce((a, b) => a + b, 0) + bonus;
  return { sides, count, bonus, rolls, total };
}

/**
 * The Attack Alert app's one confirmed, load-bearing mechanic: a few
 * seconds of staggered delay between when different players are notified a
 * Contact is happening, "so the table doesn't learn simultaneously" (the
 * idea entry calls this out as the best part). Returns one delay in ms per
 * candidate, in the SAME order they were given — the caller decides what
 * "candidate order" means (duty roster, seat order, whatever); this just
 * guarantees the delays are staggered, sorted, and never identical.
 *
 * @param {number} count how many recipients
 * @param {{minMs?:number, maxMs?:number, random?:()=>number}} [opts]
 */
export function staggeredAlertDelays(count, opts = {}) {
  const { minMs = 400, maxMs = 6000, random = Math.random } = opts;
  if (!Number.isInteger(count) || count < 1) throw new Error(`bad recipient count: ${count}`);
  const delays = Array.from({ length: count }, () => Math.round(minMs + random() * (maxMs - minMs)));
  delays.sort((a, b) => a - b);
  // De-duplicate adjacent equal values (two people should not appear to
  // learn at EXACTLY the same millisecond) by nudging the later one later.
  for (let i = 1; i < delays.length; i++) {
    if (delays[i] <= delays[i - 1]) delays[i] = delays[i - 1] + 1;
  }
  return delays;
}

/**
 * The phone's Session Log app: today's recorded entries (core/log-entry.mjs),
 * newest first, with a table-ready HH:MM instead of a full ISO timestamp.
 * The command bar's own log zone already shows the last three as a receipt
 * (foundry/director-bar.mjs); this is the same data, just all of it, for
 * catching up on what the table did five scenes ago without scrolling the bar.
 */
export function formatLogEntriesForDisplay(entries = []) {
  return [...entries].reverse().map((entry) => ({
    ...entry,
    time: typeof entry.at === "string" ? entry.at.slice(11, 16) : ""
  }));
}

/**
 * The Log drawer's filter options (design/ux-doctrine.md §10.7: "the review
 * surface, and where a post-session pass happens if the GM wants one" —
 * unfilterable was the one thing left unbuilt, since scrolling the whole
 * session's worth of typed notes to find one scene's own is exactly the kind
 * of friction doctrine exists to remove). Options are DERIVED from what the
 * log actually contains, never a fixed list — the tag types in
 * design doc §10.3's table are an accelerator a GM may ignore entirely, so a
 * log recorded in plain untagged sentences must still offer real filters
 * (its scenes), not an empty type list.
 */
export function logFilterOptions(entries = []) {
  const types = [...new Set(entries.map((e) => e.tag).filter(Boolean))].sort();
  const scenes = [...new Set(entries.map((e) => e.context?.scene).filter(Boolean))].sort();
  return { types, scenes };
}

/** Entries matching both filters, empty string meaning "no filter" on that axis. */
export function filterLogEntries(entries = [], { type = "", scene = "" } = {}) {
  return entries.filter((e) => (!type || e.tag === type) && (!scene || e.context?.scene === scene));
}

/** The pager's count: two digits, held at 99 (the deck's number displays hold a sign and two digits; a count has no sign). */
export const PAGER_COUNT_MAX = 99;

/**
 * The closed device's two-line liquid-crystal ticker and its count (phase 3 of the deck's 1980s build): who wrote last
 * and their first words, or the device's name and "NO MESSAGES". Fourteen segments draw capitals, so the lines are
 * upper-cased and cut to fit. `latest`: { from, text } or null; `count`: new messages (a player), or messages to
 * characters still to be answered (the GM). Round three (30 Nov): the count stands alone in a small square, with no
 * word written beside it, so the ticker holds more of the message.
 */
export function pagerLines({ latest = null, count = 0, width = 26, idle = ["COMMS", "NO MESSAGES"] } = {}) {
  const fit = (text) => String(text ?? "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, width).trimEnd();
  const n = Math.max(0, Math.min(PAGER_COUNT_MAX, Math.trunc(Number(count) || 0)));
  return {
    line1: fit(latest ? latest.from : idle[0]),
    line2: fit(latest ? latest.text : idle[1]),
    count: String(n).padStart(2, "0"),
    lit: n > 0
  };
}
