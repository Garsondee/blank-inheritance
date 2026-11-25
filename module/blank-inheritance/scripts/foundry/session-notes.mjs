/**
 * The GM's notepad: end-of-session notes, and End the session (design/session-notes.md, bd bi-lfb.13) -- the Foundry
 * half. The rules are core/session-notes.mjs; this keeps them in a world setting, saves the evening's file to the
 * module's storage for the harvest (npm run notes), and makes the GM's macro. The drawer itself is the Book's
 * (foundry/book.mjs, "notes").
 */

import {
  emptyNotes,
  endEvening,
  eveningRecord,
  normalizeNotes,
  notesExport,
  notesFilename,
  writeNotes
} from "../core/session-notes.mjs";
import { deriveFoundryId } from "../core/ids.mjs";
import { fetchModuleJson, writeStorageJson } from "./io.mjs";
import { currentEntries, loadSessionLog } from "./session-log.mjs";

const MODULE_ID = "blank-inheritance";
export const SETTING_NOTES = "sessionNotes";
const MACRO_SOURCE_ID = "macro-session-notes";

/** The local date as an ISO-like string, so an evening is named by the day she sat down, not UTC's. */
const localDay = (date = new Date()) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

export function registerSessionNotesSettings(onChange = () => {}) {
  game.settings.register(MODULE_ID, SETTING_NOTES, {
    scope: "world",
    config: false,
    type: Object,
    default: emptyNotes(),
    onChange
  });
}

export function sessionNotes() {
  try {
    return normalizeNotes(game.settings.get(MODULE_ID, SETTING_NOTES));
  } catch {
    return emptyNotes();
  }
}

let writing = Promise.resolve();
/** Every change goes through one queue, so two quick saves never race and lose a word. */
function updateNotes(step) {
  const run = writing.then(async () => {
    const before = sessionNotes();
    const after = step(before);
    if (!after || after === before) return before;
    await game.settings.set(MODULE_ID, SETTING_NOTES, after);
    return after;
  });
  writing = run.catch(() => {});
  return run;
}

/** Her text, saved to the server. GM only. Returns the saved store. */
export async function saveNotesText(text) {
  if (!game.user?.isGM) return sessionNotes();
  const now = new Date();
  const after = await updateNotes((n) => writeNotes(n, text, { nowIso: now.toISOString(), localDay: localDay(now) }));
  if (after.current) exportEveningSoon(after.current);
  return after;
}

/** The session log's lines for an evening: its first day's file and today's, which differ when it ran past midnight. */
async function logFor(evening, nowIso) {
  await loadSessionLog(nowIso).catch(() => null);
  const today = currentEntries();
  const firstDay = String(evening.startedAt ?? "").slice(0, 10);
  if (!firstDay || firstDay === nowIso.slice(0, 10)) return today;
  const earlier = await fetchModuleJson(`storage/sessions/${firstDay}.json`, { fresh: true }).catch(() => null);
  return [...(earlier?.entries ?? []), ...today];
}

async function bookNow() {
  try {
    return game.settings.get(MODULE_ID, "bookState") ?? {};
  } catch {
    return {};
  }
}

/** The evening's file in storage/, for the harvest: her notes, and the evening's record. */
async function exportEvening(evening) {
  const nowIso = new Date().toISOString();
  const record = eveningRecord(evening, { log: await logFor(evening, nowIso), book: await bookNow() });
  await writeStorageJson("", notesFilename(evening.id), notesExport(evening, record));
}

let exportTimer = null;
/** The file is written about two seconds after a save, so an evening that never presses End still reaches home. */
function exportEveningSoon(evening) {
  clearTimeout(exportTimer);
  exportTimer = setTimeout(() => {
    exportEvening(evening).catch((e) => console.warn("Blank Inheritance | the session notes were not saved for the harvest:", e));
  }, 2000);
}

/**
 * End the session: stamp the end, save the notes with the evening's record, and empty the box for the next evening.
 * Changes nothing in the world and resets nothing. GM only. Returns the evening that ended, or null.
 */
export async function endSession(text) {
  if (!game.user?.isGM) return null;
  const now = new Date();
  const nowIso = now.toISOString();
  let ended = null;
  await updateNotes((n) => {
    const written = writeNotes(n, text ?? n.current?.text ?? "", { nowIso, localDay: localDay(now) });
    const result = endEvening(written, { nowIso, localDay: localDay(now) });
    ended = result.ended;
    return result.notes;
  });
  clearTimeout(exportTimer);
  if (ended) await exportEvening(ended);
  return ended;
}

/** The GM's "Session notes" macro: made at a GM's login if missing, GM-owned, and put once into a free hotbar slot. */
export async function createSessionNotesMacroIfMissing() {
  if (!game.user?.isGM) return;
  const macroId = await deriveFoundryId(MACRO_SOURCE_ID);
  if (game.macros.get(macroId)) return;
  const macro = await Macro.create(
    {
      _id: macroId,
      name: "Session notes",
      type: "script",
      img: "icons/svg/book.svg",
      command: `await game.modules.get("${MODULE_ID}").api.openSessionNotes();`
    },
    { keepId: true }
  );
  const free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((slot) => !game.user.hotbar?.[slot]);
  if (macro && free) await game.user.assignHotbarMacro(macro, free).catch(() => null);
  console.log("Blank Inheritance | Created the Session notes macro.");
}
