// Ingram's edits and seals name a 2.0 page by its id (the section id and a slug, e0-the-induction, b1c1e1s1-dawn) and
// its file in any episode folder of canon/book. Until 2026-11-23 the records took only the old plot's ids (c1e1-…,
// rest--…), so her first edit of a 2.0 page would have been refused as broken.
import { test } from "node:test";
import assert from "node:assert/strict";
import { hashSource, makeEditRecord, validateEditRecord } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { makeSealRecord, validateSealRecord } from "../../module/blank-inheritance/scripts/core/book/seals.mjs";

const PAGES = [
  ["e0-the-induction", "e0", "canon/book/e0/01-the-induction.md"],
  ["b1c1e1s1-dawn", "b1c1e1", "canon/book/b1c1e1/01-dawn.md"],
  ["rest--sample", "haunts", "canon/book/haunts/01-sample.md"]
];

test("an edit and a seal of a 2.0 page are valid records", () => {
  for (const [sceneId, episode, file] of PAGES) {
    const edit = makeEditRecord({ sceneId, episode, file, baseText: "a", text: "b", at: "2027-01-08T19:00:00.000Z", rand: "abc123", by: "Gamemaster" });
    assert.deepEqual(validateEditRecord(edit), [], `${sceneId}: edit`);
    const seal = makeSealRecord({ sceneId, episode, file, sourceHash: hashSource("the page as she read it"), at: "2027-01-08T19:00:00.000Z", rand: "seal01", by: "Ingram" });
    assert.deepEqual(validateSealRecord(seal), [], `${sceneId}: seal`);
  }
});

test("a record whose file is not a page in canon/book is still refused", () => {
  const edit = makeEditRecord({ sceneId: "e0-the-induction", episode: "e0", file: "data/book/e0.json", baseText: "a", text: "b", at: "2027-01-08T19:00:00.000Z", rand: "abc123", by: "Gamemaster" });
  assert.ok(validateEditRecord(edit).some((p) => /Book page/.test(p)));
});
