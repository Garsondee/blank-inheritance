/**
 * A Luck Throw on the record: the line the session log and the live page keep when the GM accepts a Stagecraft wheel's result (its hook
 * `stagecraft.luckThrow`, heard in foundry/stagecraft-bridge.mjs). Pure. The UI/UX audit of 2026-11-29 (§2.1): the wheel
 * could be started only from a macro, and its result went nowhere but a chat card, where every other press the Book
 * makes lands in the log; her go on its proposals the same day.
 */

/** What each of the wheel's ratings is called (Stagecraft's core/luck.mjs#RATING_WORDS, said here in the same words). */
export const LUCK_RATING_WORDS = Object.freeze({
  jackpot: "Jackpot", yes: "Yes", "yes-but": "Yes, but", wild: "Wild card", "no-but": "No, but", no: "No", disaster: "Disaster"
});

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/**
 * The line for one landed wheel: `{ name, ask, outcome: { rating, text } }` as the hook gives it. Null when there is no
 * outcome to say.
 *   "Luck Throw for Aiko: “Can I jump onto the moving tram?” Yes, but: It costs you something."
 */
export function luckLine(detail) {
  const text = clean(detail?.outcome?.text);
  if (!text) return null;
  const who = clean(detail?.name) || "a player";
  const ask = clean(detail?.ask);
  const rating = LUCK_RATING_WORDS[detail?.outcome?.rating] ?? null;
  return `Luck Throw for ${who}: ${ask ? `“${ask}” ` : ""}${rating ? `${rating}: ` : ""}${text}`;
}
