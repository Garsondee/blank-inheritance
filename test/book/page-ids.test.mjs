// Ingram's edits and seals name a 2.0 page by its id (the section id and a slug, e0-the-induction, b1c1e1s1-dawn) and
// its file in any episode folder of the Book's home, gm-book/. Until 2026-11-23 the records took only the old plot's ids
// (c1e1-…, rest--…), so her first edit of a 2.0 page would have been refused as broken. Until 2026-11-26 the home was
// canon/book/ (D189, the canon cut): a record she saved before the move names its page there, and is still a Book page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOK_HOME, BOOK_PAGE_FILE, hashSource, makeEditRecord, pageFileNow, validateEditRecord } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { makeSealRecord, validateSealRecord } from "../../module/blank-inheritance/scripts/core/book/seals.mjs";

const PAGES = [
  ["e0-the-induction", "e0", "gm-book/e0/01-the-induction.md"],
  ["b1c1e1s1-dawn", "b1c1e1", "gm-book/b1c1e1/02-dawn.md"],
  ["rest--sample", "haunts", "gm-book/haunts/01-sample.md"]
];
const edit = (sceneId, episode, file) => makeEditRecord({ sceneId, episode, file, baseText: "a", text: "b", at: "2027-01-08T19:00:00.000Z", rand: "abc123", by: "Gamemaster" });
const seal = (sceneId, episode, file) => makeSealRecord({ sceneId, episode, file, sourceHash: hashSource("the page as she read it"), at: "2027-01-08T19:00:00.000Z", rand: "seal01", by: "Ingram" });

test("an edit and a seal of a 2.0 page are valid records", () => {
  for (const [sceneId, episode, file] of PAGES) {
    assert.deepEqual(validateEditRecord(edit(sceneId, episode, file)), [], `${sceneId}: edit`);
    assert.deepEqual(validateSealRecord(seal(sceneId, episode, file)), [], `${sceneId}: seal`);
  }
});

test("the record rule names the Book's home, the one name the build reads it from", () => {
  assert.equal(BOOK_HOME, "gm-book");
  assert.ok(BOOK_PAGE_FILE.test(`${BOOK_HOME}/b1c1e1/02-dawn.md`), "a page in the home is a Book page");
});

test("a record saved before the move names its page in canon/book/: still a valid record, and the same page in gm-book/ now", () => {
  for (const [sceneId, episode, file] of PAGES) {
    const old = file.replace(/^gm-book\//, "canon/book/");
    assert.deepEqual(validateEditRecord(edit(sceneId, episode, old)), [], `${sceneId}: an edit saved before the move`);
    assert.deepEqual(validateSealRecord(seal(sceneId, episode, old)), [], `${sceneId}: a seal pressed before the move`);
    assert.equal(pageFileNow(old), file, `${old} is ${file} now`);
    assert.equal(pageFileNow(file), file, "a path in the home is left as it is");
  }
});

test("a record whose file is not a page in the Book's home is still refused", () => {
  for (const file of ["data/book/e0.json", "gm-book/cast.md", "gm-book/e0/_episode.md", "gm-book/e0/handouts/the-letter.md", "canon/world/manako.md", "story/DEPTH.md", "book/e0/01-the-induction.md", "x/gm-book/e0/01-the-induction.md"]) {
    assert.ok(validateEditRecord(edit("e0-the-induction", "e0", file)).some((p) => /Book page/.test(p)), `${file}: edit`);
    assert.ok(validateSealRecord(seal("e0-the-induction", "e0", file)).some((p) => /Book page/.test(p)), `${file}: seal`);
  }
});
