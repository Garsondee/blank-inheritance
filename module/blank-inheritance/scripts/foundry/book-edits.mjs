/**
 * Ingram's edits to a Book page, the Foundry half (design/gm-book.md §11; the rules are core/book/edits.mjs).
 *
 * WHERE AN EDIT GOES. One JSON record per save, straight into the module's storage/ folder (writeStorageJson with no
 * subfolder, as foundry/scene-edits.mjs does and for the same reason): storage/ is the one folder a deploy never
 * overwrites or prunes, so her words are safe the moment the upload returns. Records are never changed; a second save
 * is a second record.
 *
 * WHAT THE BOOK SHOWS. Each compiled episode with her latest unsettled record for each page laid over it. The ledger
 * of settled records (data/book/edits.json, deployed at data/campaign/book/edits.json) is written only by
 * tools/book/edits.mjs on my side.
 *
 * GM-only in practice: the Book is never built on a player's client, and only a GM may upload into storage/.
 */

import { BookParseError, parsePage } from "../core/book/parse.mjs";
import { isSettled, makeEditRecord, overlayEdits, recordFilename, recordIdFromFilename, validateEditRecord } from "../core/book/edits.mjs";
import { makeSealRecord, overlaySeals, sealFilename, sealIdFromFilename, validateSealRecord } from "../core/book/seals.mjs";
import { fetchModuleJson, tryListModuleJsonIds, writeStorageJson } from "./io.mjs";

const LEDGER_PATH = "data/campaign/book/edits.json";

const known = new Map();
/** Her Seal this page presses (core/book/seals.mjs), by id. */
const seals = new Map();
let ledger = { entries: {} };
let loaded = false;
let loading = null;
let listError = null;
let lastAt = 0;
let version = 0;

/** Read every Book edit record in storage/, and the ledger. Cached for the page; `refresh` lists again. */
export async function loadBookEdits({ refresh = false } = {}) {
  if (loaded && !refresh) return bookEditsState();
  if (loading) return loading;
  loading = (async () => {
    ledger = await fetchModuleJson(LEDGER_PATH, { fresh: true }).catch(() => ({ entries: {} }));
    const ids = await tryListModuleJsonIds("storage");
    if (ids === null) listError = "storage/ could not be listed";
    else {
      listError = null;
      const names = ids.filter((id) => recordIdFromFilename(id) && !known.has(id) && !isSettled(ledger, id)).map((id) => `${id}.json`);
      const sealNames = ids.filter((id) => sealIdFromFilename(id) && !seals.has(id) && ledger.entries?.[id]?.state !== "sealed").map((id) => `${id}.json`);
      await Promise.all(
        sealNames.map(async (name) => {
          try {
            const record = await fetchModuleJson(`storage/${name}`, { fresh: true });
            if (validateSealRecord(record).length === 0 && sealFilename(record) === name) seals.set(record.id, record);
          } catch (err) {
            console.error(`Blank Inheritance | Could not read Book seal ${name}:`, err);
          }
        })
      );
      await Promise.all(
        names.map(async (name) => {
          try {
            const record = await fetchModuleJson(`storage/${name}`, { fresh: true });
            if (validateEditRecord(record).length === 0 && recordFilename(record) === name) known.set(record.id, record);
            else console.error(`Blank Inheritance | Book edit ${name} is not a usable record and was ignored:`, validateEditRecord(record));
          } catch (err) {
            console.error(`Blank Inheritance | Could not read Book edit ${name}:`, err);
          }
        })
      );
    }
    loaded = true;
    version += 1;
    return bookEditsState();
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export function bookEditsState() {
  return { records: [...known.values()], ledger, listError, version };
}

/** Forget the ledger and list storage/ again on the next load (a deploy has landed). */
export function resetBookEditsCache() {
  loaded = false;
}

/** A compiled episode with her edits laid over it; each overlaid scene carries `edit` (who, when, clash). */
export function overlayEpisode(book) {
  if (!book?.scenes) return book;
  const parse = (text, scene) => parsePage(text, { file: scene.file ?? "page.md", order: scene.order ?? null });
  const { scenes, edits, problems } = overlayEdits(book.scenes, [...known.values()], parse, ledger);
  if (problems.length) for (const p of problems) console.warn(`Blank Inheritance | ${p}`);
  return { ...book, scenes: overlaySeals(scenes, [...seals.values()], ledger), edits, editProblems: problems };
}

/**
 * Whether a page as typed can be saved: it reads as a page, and it is still the same scene. Returns what the edit
 * sheet says under the text box.
 */
export function checkPage(text, scene) {
  try {
    const parsed = parsePage(text, { file: scene.file ?? "page.md", order: scene.order ?? null });
    if (parsed.id !== scene.id) return { ok: false, line: null, message: `The id must stay ${scene.id}.` };
    const count = (k, one, many) => {
      const n = parsed[k]?.length ?? 0;
      return `${n} ${n === 1 ? one : many}`;
    };
    if (parsed.kind === "haunt") return { ok: true, line: null, message: `Reads as a haunt: ${count("regulars", "regular", "regulars")}, ${count("events", "event in the deck", "events in the deck")}${parsed.rumours.length ? `, ${count("rumours", "rumour set", "rumour sets")}` : ""}.` };
    return { ok: true, line: null, message: `Reads as a page: ${count("levers", "card", "cards")}, ${count("people", "person", "people")}, ${count("landings", "ending", "endings")}.` };
  } catch (err) {
    if (err instanceof BookParseError) return { ok: false, line: err.line, message: `Line ${err.line}: ${err.message.replace(/^.*?:\d+: /, "")}` };
    return { ok: false, line: null, message: err?.message ?? String(err) };
  }
}

/**
 * Save her seal on a page: the press of Seal this page (D097), naming the text she read. Throws if the server did not
 * take it, so the page is never shown as sealed when it is not.
 */
export async function saveBookSeal({ scene, episode }) {
  const now = Math.max(Date.now(), lastAt + 1);
  lastAt = now;
  const record = makeSealRecord({ sceneId: scene.id, episode, file: scene.file, sourceHash: scene.sourceHash, at: new Date(now).toISOString(), rand: foundry.utils.randomID(6), by: game.user?.name ?? null });
  await writeStorageJson("", sealFilename(record), record);
  seals.set(record.id, record);
  version += 1;
  return record;
}

/** Save one edit of a page. Throws if the server did not take it: the caller keeps her text on screen and says so. */
export async function saveBookEdit({ scene, episode, text }) {
  const now = Math.max(Date.now(), lastAt + 1);
  lastAt = now;
  const record = makeEditRecord({
    sceneId: scene.id,
    episode,
    file: scene.file,
    baseText: scene.source,
    text,
    at: new Date(now).toISOString(),
    rand: foundry.utils.randomID(6),
    by: game.user?.name ?? null
  });
  await writeStorageJson("", recordFilename(record), record);
  known.set(record.id, record);
  version += 1;
  return record;
}
