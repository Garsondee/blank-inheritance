/**
 * Perception and the three saves as liquid-crystal windows on the deck's spine, in the four round keys' places
 * (Ingram, 2026-11-30, round two of the LCD design, design/ui/lcd-gallery/round-2.html: "the windows replace the round
 * keys"). Each window shows its short name, its modifier large, and its DC beneath; pressed, it rolls as the round key
 * did. A roll made with it shows its total and degree for a few seconds, then the window goes back to its modifier.
 *
 * Pure: what each window says. The numbers are sf2e's own (foundry/sheet-data.mjs reads the statistic's trace data,
 * `dc` included), never worked out here (design/ux-doctrine.md Law 1).
 */

import { fixedNumber } from "./segments.mjs";

/** The short names, in fourteen segments. */
export const DEFENCE_SHORT = Object.freeze({ perception: "PER", fortitude: "FORT", reflex: "REF", will: "WILL" });

/** A roll's degree in five segments or fewer, for the window's lower line. */
export const OUTCOME_SHORT = Object.freeze({ criticalSuccess: "CRIT+", success: "SUCC", failure: "FAIL", criticalFailure: "CRIT-" });

/** How long a window shows a roll before it goes back to its modifier. */
export const SAVE_ROLL_HOLD_MS = 8000;

/**
 * A defence entry (sheet-data's enriched entry, or askTheTable's) shaped for its window. `big` and `low` are what the
 * two lines draw, with the segment kind each uses; a missing defence stays null (the window keeps its place, blank).
 */
export function saveWindow(entry) {
  if (!entry) return null;
  const short = DEFENCE_SHORT[entry.slug] ?? String(entry.label ?? "").slice(0, 4).toUpperCase();
  if (entry.ask) return { ...entry, short, big: "ASK", bigKind: "fourteen", low: "", lowKind: "fourteen" };
  const dc = Number.isFinite(entry.dc) ? entry.dc : null;
  return { ...entry, short, big: fixedNumber(entry.modLabel ?? ""), bigKind: "seven", low: dc == null ? "" : `DC${dc}`, lowKind: "fourteen" };
}

/**
 * What a window shows for a roll just made with it: the total, and the degree when sf2e knew the DC. `tone` is
 * "crit" or "fumble" for the two criticals (the crit walks a marching line round the window), else "rolled".
 */
export function saveRollReadout(roll) {
  if (!roll || !Number.isFinite(roll.total)) return null;
  const outcome = Object.hasOwn(OUTCOME_SHORT, roll.outcome ?? "") ? roll.outcome : null;
  return {
    big: fixedNumber(String(Math.trunc(roll.total))),
    low: outcome ? OUTCOME_SHORT[outcome] : "",
    tone: outcome === "criticalSuccess" ? "crit" : outcome === "criticalFailure" ? "fumble" : "rolled"
  };
}
