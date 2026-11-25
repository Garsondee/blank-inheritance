/**
 * A tick that can end several ways asks what the players did (design/book-follows-the-table.md §1b, bi-a67.73).
 *
 * Ingram, 25 November 2026 (C117): "We could also make it so that some of the check boxes for the Book automatically
 * bring up a dialogue to let me record what the players did if that checkbox could end in multiple ways."
 *
 * Which sections ask is read from the page, never guessed: a lever's card whose page names two or more endings (a
 * check's outcomes, a choice's options, a fight's endings), and only while the Book has no answer for it yet. A
 * per-player question never asks: its own picks panel asks each player, and one press cannot say what six people each
 * did. A named ending is recorded through exactly the path of the card's own buttons (recordResult, recordPicks), so
 * its effects fire as they would from the card and the card's Undo takes it back. "Something else" is a note, and fires
 * nothing. Pure: no Foundry.
 */

import { DEGREES } from "./parse.mjs";
import { picksFor, recordPicks, recordResult, resultsFor } from "./state.mjs";

export const SOMETHING_ELSE = "something-else";

export const DEGREE_LABELS = Object.freeze({ crit: "Critical success", success: "Success", fail: "Failure", critfail: "Critical failure" });

const leverOf = (scene, key) => (String(key).startsWith("lever:") ? (scene?.levers ?? []).find((l) => `lever:${l.id}` === key) ?? null : null);

/** A per-player question: a choice or fight asked of each player, or a check every recruit rolls. */
const perPlayer = (lever) => lever.each === true || lever.check?.each === true;

/**
 * The endings a section's page names, in the page's order and words: [{ id, label }]. Empty for anything but a lever's
 * card, and for a per-player question.
 */
export function endingsOf(scene, key) {
  const lever = leverOf(scene, key);
  if (!lever || perPlayer(lever)) return [];
  if ((lever.kind === "choice" || lever.kind === "fight") && Array.isArray(lever.options)) {
    return lever.options.filter((o) => o.id !== SOMETHING_ELSE).map((o) => ({ id: o.id, label: o.label, kind: "option" }));
  }
  return DEGREES.filter((d) => lever.outcomes?.[d]).map((d) => ({ id: d, label: DEGREE_LABELS[d], kind: "degree" }));
}

/** Whether the Book already holds an answer for this section: a result, picks, or a "something else" note. */
export function isAnswered(state, sceneId, key) {
  const id = String(key).replace(/^lever:/, "");
  return resultsFor(state, sceneId, id).length > 0 || Object.keys(picksFor(state, sceneId, id)).length > 0 || Boolean(state.endings?.[sceneId]?.[key]);
}

/** Whether ticking this section on should ask what the players did. */
export function asksForEnding(scene, state, key) {
  return endingsOf(scene, key).length >= 2 && !isAnswered(state, scene.id, key);
}

/**
 * Record the ending pressed in the dialogue. A named ending goes through the card's own path: a degree is the table's
 * result (as "Success" on the card), an option the table's answer (as the option's pick). SOMETHING_ELSE keeps her note
 * beside the tick, and fires nothing. An ending the page does not name changes nothing.
 */
export function recordEnding(state, scene, key, { ending, note = null, at = null, cast = {}, names = {} } = {}) {
  const lever = leverOf(scene, key);
  if (!lever) return state;
  if (ending === SOMETHING_ELSE) {
    const page = { ...(state.endings?.[scene.id] ?? {}), [key]: { note: cleanNote(note), at } };
    return { ...state, endings: { ...(state.endings ?? {}), [scene.id]: page } };
  }
  const found = endingsOf(scene, key).find((e) => e.id === ending);
  if (!found) return state;
  if (found.kind === "degree") return recordResult(state, scene, lever, { who: null, degree: ending, at, cast });
  const picks = { ...picksFor(state, scene.id, lever.id), table: ending };
  return recordPicks(state, scene, lever, picks, { names: { ...names, table: "The table" }, at, cast });
}

const cleanNote = (note) => {
  const text = String(note ?? "").replace(/\s+/g, " ").trim();
  return text || null;
};

/** The session log's line: "Ended: <section> · Success." or "Ended: <section> · Something else: <note>." */
export function endingLogLine(title, scene, key, ending, note = null) {
  if (ending === SOMETHING_ELSE) {
    const text = cleanNote(note);
    return `Ended: ${title} · Something else${text ? `: ${text.replace(/[.\s]+$/, "")}` : ""}.`;
  }
  const found = endingsOf(scene, key).find((e) => e.id === ending);
  return found ? `Ended: ${title} · ${found.label.replace(/[.\s]+$/, "")}.` : null;
}
