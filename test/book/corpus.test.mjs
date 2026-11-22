// The GM Book's own pages (canon/book): every page parses, the whole Book passes its checks, and the compiled files in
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
  assert.ok(books.length >= 2, "Episodes One and Two are both in the Book");
});

test("the whole Book passes its checks, warnings included", () => {
  assert.deepEqual(findings.map((f) => `${f.level} ${f.file}:${f.line} ${f.message}`), []);
});

test("no flag is read before a scene that could set it", () => {
  assert.deepEqual(readBeforeSet(books), []);
});

test("data/book holds exactly what the pages compile to, the pages still on the line (rig only: yes) left out (run npm run book after editing a page)", () => {
  for (const book of liveBooks(books)) {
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

test("what the players hear keeps the held-back secrets and leaves the cut facts out (cold review, 2026-10-25)", () => {
  // Read-aloud, Then say, choice prompts, option lines and told lines are the only words that reach the players.
  // These may never name what canon holds back in Episodes One and Two, nor bring back facts that were cut.
  // The founders' names are public (First Period teaches them); that the elf at the end of the platform is one is not.
  const HELD = [/\bSap\b/, /\belf\b[^.]*\b(Rupiah|founder)/i, /\b(Rupiah|founder)[^.]*\belf\b/i, /\bcult\b/i, /\bWatcher\b/, /article nine/i, /hydraulic compensation/i, /seventh cup/i];
  const said = [];
  for (const book of books) {
    for (const s of book.scenes) {
      const put = (where, text) => text && said.push([`${s.id} ${where}`, text]);
      for (const r of s.open.read) for (const p of r.paragraphs) put("read", p);
      for (const line of s.open.say ?? []) put("then say", line);
      for (const l of s.levers) {
        for (const r of l.read ?? []) for (const p of r.paragraphs ?? [r]) put(`${l.id} read`, typeof p === "string" ? p : "");
        put(`${l.id} ask`, l.ask);
        for (const o of l.options ?? []) put(`${l.id} option`, `${o.label} ${o.blurb}`);
      }
      for (const land of s.landings) put(`${land.id} told`, land.told);
    }
  }
  assert.ok(said.length > 200, "the check found the player-facing words");
  const leaks = said.flatMap(([where, text]) => HELD.filter((re) => re.test(text)).map((re) => `${where}: ${re}`));
  assert.deepEqual(leaks, []);
});

test("every told line is true whichever way the fight went: the fight's landings never give credit the table did not earn", () => {
  const fight = books[1].scenes.find((s) => s.id === "c1e2-first-contact");
  const withdrew = fight.landings.find((l) => l.id === "withdrew");
  assert.ok(withdrew, "a party that obeyed has a landing of its own");
  assert.doesNotMatch(withdrew.told, /stopped all three|before they reached anyone/);
  assert.ok(fight.levers.some((l) => l.id === "help-in-steps"), "the encounter's help in steps is on a card");
});
