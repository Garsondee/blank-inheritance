/**
 * The reckoning under a risen roll: how its total was reached, what it was rolled against, and whose roll it was, as the
 * pieces the result card lays out (render/dice-results.mjs). Pure.
 *
 * Ingram, 2026-11-29: "currently the clarity of how things come together to create the result are not obvious at all";
 * "showing which player rolled what result underneath (or the character name if revealed or the PC name)".
 *
 * The risen dice themselves are the equation's first terms; this says what follows them:
 *   terms   the modifiers, in SF2E's order, each { sign: "+" | "−", value: "7", label: "Athletics" }. A breakdown the
 *           table keeps from this screen is one term, "?", so the sum still reads true.
 *   total   the total, as text, when it says more than the die itself does; else null
 *   dc      what it was rolled against, when this screen may know it; else null
 *   degree  its degree of success, 0 (critical failure) to 3 (critical success), when this screen may know it; else null
 *   tone    the look that follows from the degree: one of TONES, or "neutral" with none
 *   who     { name, colour } of whoever rolled, or null
 */

/** The degrees' looks, worst first, as SF2E numbers its degrees of success. */
export const TONES = Object.freeze(["critical-failure", "failure", "success", "critical-success"]);

/** What a die counts for in the sum: a percentile's tens die its tens, its units die its units. */
export function countOf(d) {
  const r = Number(d?.result) || 0;
  if (d?.face === "tens") return Math.floor((r % 100) / 10) * 10;
  if (d?.face === "units") return r % 10;
  return r;
}

const DIE_LABEL = /^\d*d\d+$/;

/**
 * @param o.story   core/dice/read.mjs#storyOf's answer for this screen: { parts, dc, degree, hidden }
 * @param o.dice    the dice thrown: [{ face, result, kept }]
 * @param o.total   Foundry's total, or null
 * @param o.who     { name, colour } (core/dice/reckoning.mjs#whoOf), or null
 * @param o.read    whether this screen may read the roll's numbers at all
 */
export function reckoningOf({ story = {}, dice = [], total = null, who = null, read = true } = {}) {
  const name = typeof who?.name === "string" ? who.name.replace(/\s+/g, " ").trim() : "";
  const person = name ? { name, colour: who.colour ?? null } : null;
  const none = { terms: [], total: null, dc: null, degree: null, tone: "neutral", who: person };
  if (!read || !Number.isFinite(total)) return none;
  const parts = Array.isArray(story?.parts) ? story.parts : [];
  const kept = dice.filter((d) => d.kept !== false);
  const diceSum = kept.reduce((n, d) => n + countOf(d), 0);
  const isDie = (p, i) => p.die === true || (i === 0 && p.die !== false && DIE_LABEL.test(p.label ?? ""));
  // a die taken away ("1d20 − 1d4") cannot be read off the risen row, which only ever adds: then every die is a term too
  const dieTakenAway = parts.some((p, i) => isDie(p, i) && p.value < 0);
  let terms = [];
  parts.forEach((p, i) => {
    if (isDie(p, i) && !dieTakenAway) return;
    terms.push({ sign: p.value < 0 ? "−" : "+", value: String(Math.abs(p.value)), label: String(p.label ?? "") });
  });
  // the table keeps the breakdown from this screen: one term for all of it, so the dice and the total still agree
  if (!terms.length && story?.hidden && total !== diceSum) terms = [{ sign: total < diceSum ? "−" : "+", value: "?", label: "" }];
  const plain = kept.length === 1 && countOf(kept[0]) === total;
  const showTotal = terms.length > 0 || kept.length !== 1 || !plain;
  const dc = Number.isFinite(story?.dc) ? story.dc : null;
  const degree = Number.isInteger(story?.degree) && story.degree >= 0 && story.degree <= 3 ? story.degree : null;
  return { terms, total: showTotal ? String(total) : null, dc, degree, tone: degree === null ? "neutral" : TONES[degree], who: person };
}

/**
 * Who rolled, as this screen may name them (Ingram, 2026-11-29: "the character name if revealed or the PC name"):
 *   - the card that threw it, by the name the table knows it by (the adventure publishes only the revealed, under the name
 *     the table uses, so a card's name is never a secret);
 *   - else a player's roll: their character's name, else the name they speak as, else their own;
 *   - else the GM's: by the GM's own name when speaking as themselves; as someone the table has not met (no card), named
 *     only on the GM's own screens.
 * @param o.card     { name, colour } of the throwing card, or null
 * @param o.author   { isGM, name, character, colour } of the message's author, or null
 * @param o.speaker  { name, asSelf } : the name the message speaks as, and whether that is the author themself
 */
export function whoOf({ card = null, author = null, speaker = null, viewerIsGM = false } = {}) {
  const clean = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
  if (clean(card?.name)) return { name: clean(card.name), colour: card.colour ?? null };
  if (!author) return null;
  if (!author.isGM) {
    const name = clean(author.character) || clean(speaker?.name) || clean(author.name);
    return name ? { name, colour: author.colour ?? null } : null;
  }
  if (!clean(speaker?.name) || speaker?.asSelf) return clean(author.name) ? { name: clean(author.name), colour: author.colour ?? null } : null;
  return viewerIsGM ? { name: clean(speaker.name), colour: author.colour ?? null } : null;
}

/**
 * When a roll's dice rise and its card comes in, on the shared clock (Ingram, 2026-11-29: "build in a system for revealing
 * results in a queue"): once its own dice have settled and lain a beat (`own`), and not before `space` seconds after the
 * last roll still showing rose (`showing`, their rising times), so each result is read before the next one comes.
 */
export function riseAt(own, showing = [], space = 1.2) {
  return showing.reduce((at, s) => Math.max(at, s + space), own);
}
