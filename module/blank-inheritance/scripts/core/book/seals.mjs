/**
 * Ingram's seal on a Book page, the pure half (design/gm-book.md §12; D097, 2026-10-25).
 *
 * She reads a page in the Book and presses Seal this page: that is her approval of what the page says, and it replaces
 * the Sign-Off's five passes for a Book page. The press is one immutable record in the module's storage/, naming the
 * page and the hash of the text she read. The Book shows the page as sealed at once; repo-side, tools/book/edits.mjs
 * brings the record home and, if the page in the repo is still the text she sealed, has tools/book/seal.mjs (the one
 * writer of a seal) record it. Nothing here touches Foundry or the file system.
 */

import { BOOK_PAGE_FILE } from "./edits.mjs";

export const SEAL_PREFIX = "book-seal-";
// Any page id in slug form, as core/book/edits.mjs takes it (2.0's ids are the section id and a slug).
const ID = /^book-seal-([a-z0-9]+(?:-{1,2}[a-z0-9]+)*)-(\d{8}T\d{9})-([A-Za-z0-9]{4,12})$/;
const stamp = (iso) => iso.replace(/[-:.Z]/g, "").slice(0, 18);

export function makeSealRecord({ sceneId, episode, file, sourceHash, at, rand, by = null }) {
  return { kind: "book-seal", version: 1, id: `${SEAL_PREFIX}${sceneId}-${stamp(at)}-${rand}`, sceneId, episode, file, sourceHash, at, by };
}

export const sealFilename = (record) => `${record.id}.json`;

export function sealIdFromFilename(name) {
  const id = String(name ?? "").replace(/\.json$/, "");
  return ID.test(id) ? id : null;
}

export function validateSealRecord(record) {
  const out = [];
  if (!record || typeof record !== "object") return ["it is not an object"];
  if (record.kind !== "book-seal") out.push("its kind is not book-seal");
  if (record.version !== 1) out.push("its version is not 1");
  if (!ID.test(record.id ?? "")) out.push("its id is not a Book seal id");
  for (const key of ["sceneId", "episode", "file", "at"]) if (typeof record[key] !== "string") out.push(`it has no ${key}`);
  if (!/^[0-9a-f]{16}$/.test(record.sourceHash ?? "")) out.push("it does not say which text was sealed");
  if (typeof record.file === "string" && !BOOK_PAGE_FILE.test(record.file)) out.push("its file is not a Book page");
  if (record.sceneId && record.id && !record.id.startsWith(`${SEAL_PREFIX}${record.sceneId}-`)) out.push("its id names another scene");
  return out;
}

const SETTLED = ["sealed", "superseded", "withdrawn"];

/**
 * The scenes with her pending seals shown: a scene whose shown text (her edit included) is exactly the text she sealed
 * reads as sealed (`status: "live"`, `sealPending` with who and when) until the seal is merged and deployed. A seal of
 * text the page no longer shows is ignored here (the pull reports it).
 */
export function overlaySeals(scenes, records, ledger = { entries: {} }) {
  const latest = {};
  for (const r of [...records].sort((a, b) => (a.at < b.at ? -1 : 1))) if (!SETTLED.includes(ledger?.entries?.[r.id]?.state)) latest[r.sceneId] = r;
  return scenes.map((scene) => {
    const r = latest[scene.id];
    if (!r || r.sourceHash !== scene.sourceHash || scene.status === "live" || scene.status === "final") return scene;
    return { ...scene, status: "live", sealPending: { id: r.id, at: r.at, by: r.by } };
  });
}
