// The GM Book's own pages (gm-book): every page parses, the whole Book passes its checks, and the compiled files in
// data/book are what the pages say. The checks are the design (design/gm-book.md §5): every flag set is read later,
// every flag read is set first, every choice has a player's line and a GM's line, every landing tells the players
// something, every scene fits its budget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook, knownIds, compile, liveBooks } from "../../tools/book/build.mjs";
import { validateBook, readBeforeSet } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { books, errors } = await readBook();
const findings = validateBook(books, await knownIds());

test("every Book page parses", () => {
  assert.deepEqual(errors, []);
});

test("the whole Book passes its checks, warnings included", () => {
  assert.deepEqual(findings.map((f) => `${f.level} ${f.file}:${f.line} ${f.message}`), []);
});

test("no flag is read before a scene that could set it", () => {
  assert.deepEqual(readBeforeSet(books), []);
});

test("data/book holds exactly what the pages compile to, the pages still on the line (rig only: yes) left out (run npm run book after editing a page)", () => {
  // an episode with no page yet is not written (tools/book/build.mjs#bookFiles), so there is no file to compare
  for (const book of liveBooks(books).filter((b) => b.scenes.length)) {
    const built = JSON.parse(readFileSync(path.join(REPO, "data", "book", `${book.episode.id}.json`), "utf8"));
    assert.deepEqual(built, JSON.parse(JSON.stringify(compile(book))), `data/book/${book.episode.id}.json is stale`);
  }
});
