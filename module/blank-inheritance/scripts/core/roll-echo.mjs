/**
 * Every roll reaches the deck — the pure half (Ingram, 2026-11-26, "link the SF2E system and the bottom UI panel";
 * link 1 of interface-agent/DECK-AND-SF2E.md).
 *
 * The orb already reads out any check rolled for the deck's subject (core/orb-readout.mjs). Two things did not follow
 * a roll made on the sf2e sheet or a chat card: the matching key on the deck never lit, and the session log never heard
 * of it. sf2e stamps every check with its domains (`context.domains`: "acrobatics", "perception", "fortitude", ...)
 * and its degree (`context.outcome`), so both can be read from the message alone. Her taste file: checks' degrees are
 * "kept automatically for the session record" (2026-11-25).
 */

/** sf2e's four degrees, as it writes them, with the words the log uses. */
export const OUTCOME_WORDS = Object.freeze({
  criticalSuccess: "critical success",
  success: "success",
  failure: "failure",
  criticalFailure: "critical failure"
});

/** sf2e's check context from a message's flags, or null. */
export function checkContext(flags) {
  const context = flags?.sf2e?.context ?? flags?.pf2e?.context ?? null;
  if (!context || typeof context !== "object") return null;
  if (typeof context.type === "string" && /damage/.test(context.type)) return null;
  return context;
}

/**
 * Which of the deck's keys a roll belongs to: the first of `slugs` (the slugs the deck is showing, in its own order)
 * that the check's domains name. Perception is also known by its type. Null when no key matches.
 */
export function rollSlug(context, slugs = []) {
  if (!context) return null;
  const domains = new Set(Array.isArray(context.domains) ? context.domains : []);
  if (context.type === "perception-check") domains.add("perception");
  return slugs.find((slug) => domains.has(slug)) ?? null;
}

/**
 * The log line for a check, or null when there is nothing to record (no degree means no DC was set: a bare roll is
 * the chat's, not the record's). The DC is written only when the table was allowed to see it.
 */
export function rollLogLine({ who, title, total, outcome, dc = null, dcVisible = true } = {}) {
  const degree = OUTCOME_WORDS[outcome];
  if (!degree || !Number.isFinite(total)) return null;
  const what = String(title ?? "").replace(/\s+/g, " ").trim() || "Check";
  const against = Number.isFinite(dc) && dcVisible ? ` vs DC ${dc}` : "";
  return `${who ? `${who}: ` : ""}${what} ${total}${against}, ${degree}`;
}
