/**
 * Ingram's edits to a Book page, the pure half (design/gm-book.md §11).
 *
 * She rewrites scenes only on the live server (design/scene-edits.md: "I ONLY WILL REWRITE SCENES ON THE REMOTE
 * SERVER"), and nothing old may overwrite what she wrote. A Book page is a Markdown file, so an edit is the whole page
 * as she left it: one immutable record in the module's storage/, holding her text, the text she started from, and a
 * hash of each. The Book shows her text at once and after every deploy (`overlayEdits`) until the merged page is
 * deployed, whose hash then equals hers. Repo-side, tools/book/edits.mjs pulls the records home and merges each one
 * three ways (her start, her text, the page as it is now); a merge that cannot be made cleanly is a clash, settled
 * by her text unless she says otherwise.
 *
 * Nothing here touches Foundry or the file system.
 */

export const RECORD_PREFIX = "book-edit-";
// Any page id in slug form (2.0's are the section id and a slug, e0-the-induction, b1c1e1s1-dawn; the old plot's were
// c1e1-… and rest--…): the stamp and the random suffix anchor the end, so the id is never mistaken for them.
const ID = /^book-edit-([a-z0-9]+(?:-{1,2}[a-z0-9]+)*)-(\d{8}T\d{9})-([A-Za-z0-9]{4,12})$/;

/**
 * Where the Book's pages live in the repo (tools/book/build.mjs reads them there), and so the path a record names its
 * page by: the home, an episode folder, then the page (gm-book/b1c1e1/02-dawn.md). Until 26 November 2026 the pages were
 * in canon/book/ (D189, the canon cut), so a record saved before the move names its page there: it is still a Book
 * page, and `pageFileNow` gives the path it has today.
 */
export const BOOK_HOME = "gm-book";
const OLD_BOOK_HOME = "canon/book";
export const BOOK_PAGE_FILE = /^(?:gm-book|canon\/book)\/[a-z0-9-]+\/\d{2}-[a-z0-9-]+\.md$/;

/** A record's page as it is named today: a page named in the old home (canon/book/…) is the same page in gm-book/. */
export function pageFileNow(file) {
  const f = String(file ?? "");
  return f.startsWith(`${OLD_BOOK_HOME}/`) ? `${BOOK_HOME}/${f.slice(OLD_BOOK_HOME.length + 1)}` : f;
}

/** The text a hash is taken of: line endings made LF, so a Windows checkout and a browser agree. */
export function normalizeSource(text) {
  return String(text ?? "").replace(/\r\n?/g, "\n");
}

/** A short, stable hash of a page's text: two 32-bit FNV-1a passes, 16 hex characters. The same in Node and a browser. */
export function hashSource(text) {
  const s = normalizeSource(text);
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c ^ (i & 0xff), 0x01000193) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}

const stamp = (iso) => iso.replace(/[-:.Z]/g, "").slice(0, 18);

/**
 * One edit record. `baseText` is the page as the Book showed it when she started (her own earlier edit, if she had
 * one); `text` is the page as she saved it.
 */
export function makeEditRecord({ sceneId, episode, file, baseText, text, at, rand, by = null }) {
  const base = normalizeSource(baseText);
  const mine = normalizeSource(text);
  return {
    kind: "book-edit",
    version: 1,
    id: `${RECORD_PREFIX}${sceneId}-${stamp(at)}-${rand}`,
    sceneId,
    episode,
    file,
    at,
    by,
    baseHash: hashSource(base),
    textHash: hashSource(mine),
    baseText: base,
    text: mine
  };
}

export const recordFilename = (record) => `${record.id}.json`;

export function recordIdFromFilename(name) {
  const id = String(name ?? "").replace(/\.json$/, "");
  return ID.test(id) ? id : null;
}

/** What is wrong with a record, as plain sentences; an empty list means it can be used. */
export function validateEditRecord(record) {
  const out = [];
  if (!record || typeof record !== "object") return ["it is not an object"];
  if (record.kind !== "book-edit") out.push("its kind is not book-edit");
  if (record.version !== 1) out.push("its version is not 1");
  if (!ID.test(record.id ?? "")) out.push("its id is not a book edit id");
  for (const key of ["sceneId", "episode", "file", "at", "baseText", "text", "baseHash", "textHash"]) {
    if (typeof record[key] !== "string") out.push(`it has no ${key}`);
  }
  if (typeof record.text === "string" && hashSource(record.text) !== record.textHash) out.push("its text does not match its hash");
  if (typeof record.baseText === "string" && hashSource(record.baseText) !== record.baseHash) out.push("its starting text does not match its hash");
  if (typeof record.file === "string" && !BOOK_PAGE_FILE.test(record.file)) out.push("its file is not a Book page");
  if (record.sceneId && record.id && !record.id.startsWith(`${RECORD_PREFIX}${record.sceneId}-`)) out.push("its id names another scene");
  return out;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * When an edit was saved, said the way a person would: "saved just now", "saved 12 min ago", "saved today at 14:05",
 * "saved yesterday at 22:10", "saved on 24 October". Local time; a time in the future reads as "saved just now".
 */
export function savedLabel(atIso, now = Date.now()) {
  const at = Date.parse(atIso ?? "");
  if (!Number.isFinite(at)) return "saved";
  const ms = now - at;
  if (ms < 60000) return "saved just now";
  if (ms < 3600000) return `saved ${Math.floor(ms / 60000)} min ago`;
  const then = new Date(at);
  const today = new Date(now);
  const hhmm = `${String(then.getHours()).padStart(2, "0")}:${String(then.getMinutes()).padStart(2, "0")}`;
  const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((dayStart(today) - dayStart(then)) / 86400000);
  if (days === 0) return `saved today at ${hhmm}`;
  if (days === 1) return `saved yesterday at ${hhmm}`;
  return `saved on ${then.getDate()} ${MONTHS[then.getMonth()]}`;
}

/** Records in the order they were made: by time, then by id. */
export function sortEdits(records) {
  return [...records].sort((x, y) => (x.at === y.at ? (x.id < y.id ? -1 : 1) : x.at < y.at ? -1 : 1));
}

/** Her latest record for each scene. */
export function latestEdits(records) {
  const out = {};
  for (const r of sortEdits(records)) out[r.sceneId] = r;
  return out;
}

/**
 * The scenes as the Book shows them: each deployed scene, or her latest edit of it where the deployed page is not yet
 * her text. `parse(text, scene)` turns her Markdown into a scene (core/book/parse.mjs#parseScene, with the deployed
 * scene's order); a page that does not parse is shown as deployed, and the problem is reported.
 *
 * Each overlaid scene carries `edit`: who saved it and when, and `clash` when the page changed under her (the deployed
 * page is neither what she started from nor what she wrote). Her words are shown either way.
 *
 * `ledger` is data/book/edits.json as deployed: a record it calls settled (merged into the page, or set aside by her)
 * is never laid over a page again, so a later change to a page she once edited is not undone by her old record. A
 * record in clash is not settled: her words stay on screen until the clash is resolved.
 *
 * @returns {{scenes: object[], edits: Record<string, object>, problems: string[]}}
 */
export const SETTLED = Object.freeze(["merged", "merged-hers", "superseded", "withdrawn"]);

export function isSettled(ledger, id) {
  return SETTLED.includes(ledger?.entries?.[id]?.state);
}

export function overlayEdits(scenes, records, parse, ledger = { entries: {} }) {
  const settled = (r) => isSettled(ledger, r.id);
  const latest = latestEdits(records.filter((r) => !settled(r)));
  const edits = {};
  const problems = [];
  const shown = scenes.map((scene) => {
    const record = latest[scene.id];
    if (!record || record.textHash === scene.sourceHash) return scene;
    let parsed;
    try {
      parsed = parse(record.text, scene);
    } catch (err) {
      problems.push(`${scene.title}: the saved edit does not read as a page (${err.message}); the deployed page is shown`);
      return scene;
    }
    if (!parsed || parsed.id !== scene.id) {
      problems.push(`${scene.title}: the saved edit changed the page's id; the deployed page is shown`);
      return scene;
    }
    const info = { id: record.id, at: record.at, by: record.by, clash: record.baseHash !== scene.sourceHash };
    edits[scene.id] = info;
    return { ...parsed, file: scene.file, source: record.text, sourceHash: record.textHash, edit: info };
  });
  return { scenes: shown, edits, problems };
}

/** Lines that are hers: in her text and not in the text she started from (as a multiset; blank lines ignored). */
export function addedLines(baseText, text) {
  const count = new Map();
  for (const line of normalizeSource(baseText).split("\n")) if (line.trim()) count.set(line, (count.get(line) ?? 0) + 1);
  const out = [];
  for (const line of normalizeSource(text).split("\n")) {
    if (!line.trim()) continue;
    const n = count.get(line) ?? 0;
    if (n > 0) count.set(line, n - 1);
    else out.push(line);
  }
  return out;
}

/**
 * The guard: for each merged record, the lines she wrote that the page no longer has. A later edit of her own may
 * take a line back out; nothing else may. `records` are her merged records for this page, `current` the page now.
 */
export function missingHerLines(current, records) {
  const now = new Set(normalizeSource(current).split("\n"));
  const ordered = sortEdits(records);
  const out = [];
  ordered.forEach((record, i) => {
    const later = ordered.slice(i + 1);
    for (const line of addedLines(record.baseText, record.text)) {
      if (now.has(line)) continue;
      const takenBackByHer = later.some((l) => !normalizeSource(l.text).split("\n").includes(line));
      if (!takenBackByHer) out.push({ record: record.id, line });
    }
  });
  return out;
}
