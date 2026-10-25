// The GM Book's own pages (canon/book): every page parses, the whole Book passes its checks, and the compiled files in
// data/book are what the pages say. The checks are the design (design/gm-book.md §5): every flag set is read later,
// every flag read is set first, every choice has a player's line and a GM's line, every landing tells the players
// something, every scene fits its budget.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook, knownIds, compile } from "../../tools/book/build.mjs";
import { validateBook, readBeforeSet } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { books, errors } = await readBook();
const findings = validateBook(books, await knownIds());

test("every Book page parses", () => {
  assert.deepEqual(errors, []);
  assert.ok(books.length >= 2, "Episodes One and Two are both in the Book");
});

test("the whole Book passes its checks, warnings included", () => {
  assert.deepEqual(findings.map((f) => `${f.level} ${f.file}:${f.line} ${f.message}`), []);
});

test("no flag is read before a scene that could set it", () => {
  assert.deepEqual(readBeforeSet(books), []);
});

test("data/book holds exactly what the pages compile to (run npm run book after editing a page)", () => {
  for (const book of books) {
    const built = JSON.parse(readFileSync(path.join(REPO, "data", "book", `${book.episode.id}.json`), "utf8"));
    assert.deepEqual(built, JSON.parse(JSON.stringify(compile(book))), `data/book/${book.episode.id}.json is stale`);
  }
});

test("every choice in Episode One carries forward into a later scene", () => {
  // The brief: "fun choices ... that have fun impacts". A choice whose options set nothing would be a menu, not a choice.
  const [one] = books;
  for (const scene of one.scenes) {
    for (const lever of scene.levers.filter((l) => l.kind === "choice")) {
      const sets = lever.options.some((o) => o.effects.length);
      assert.ok(sets, `${scene.id} / ${lever.id}: no option changes anything`);
    }
  }
});

test("the scenes stay readable at the table: no read-aloud page longer than a GM can say in one breath of attention", () => {
  for (const book of books) {
    for (const scene of book.scenes) {
      for (const page of scene.open.read) {
        const words = page.paragraphs.join(" ").split(/\s+/).length;
        assert.ok(words <= 420, `${scene.id} / ${page.id} is ${words} words`);
      }
    }
  }
});
