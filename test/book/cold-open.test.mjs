// The cold open, B1.C1.E1/cold-open-first-light (bd bi-a67.10), as the Book Agent built it from DEPTH.md and its card:
// rig only until the Boss says "go live"; nobody named on a player's screen (the four held back behind what the table
// calls them, the two who stand apart never explained); Steve's five lines for him alone; nothing rolled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook, rigOnlyLine } from "../../tools/book/build.mjs";
import { heldBackNames } from "../../tools/playtest/core/canaries.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const { books } = await readBook();
const book = books.find((b) => b.episode.id === "b1c1e1");
const page = book?.scenes.find((s) => s.id === "b1c1e1-cold-open-first-light");

test("the cold open is Episode One's first page, and stays in the rig until the Boss sends it live", () => {
  assert.ok(page, "canon/book/b1c1e1/01-cold-open-first-light.md");
  assert.equal(book.scenes[0].id, page.id);
  const source = readFileSync(path.join(REPO, "canon", "book", "b1c1e1", "01-cold-open-first-light.md"), "utf8");
  assert.equal(rigOnlyLine(source)?.value, "yes");
});

test("its six are on the cast, and the four founders' names are held back from players' screens", () => {
  const cast = new Set(book.cast.map((p) => p.id));
  for (const id of ["hyuck", "rupiah", "shucks", "anabala", "stranger-one", "stranger-two"]) assert.ok(cast.has(id), id);
  const held = heldBackNames([{ ...book, cast: book.cast.filter((p) => cast.has(p.id)) }], { knownNames: new Set(), flags: new Set() }).map((h) => h.name);
  for (const name of ["Hyuck", "Rupiah", "Shucks", "Anabala"]) assert.ok(held.includes(name), `${name} is held back`);
  for (const p of book.cast.filter((x) => x.id.startsWith("stranger-"))) assert.equal(p.called, undefined, "the two who stand apart have no name to hold back");
});

test("nothing is rolled; Steve's lines go to one player; one landing writes down what he added", () => {
  for (const lever of page.levers) assert.equal(lever.check, undefined, `${lever.id} rolls nothing`);
  const give = page.levers.find((l) => l.kind === "give");
  assert.equal(give.handout.handoutId, "steves-five-lines");
  assert.equal(book.handouts.find((h) => h.id === "steves-five-lines").to, "one");
  const added = page.landings.find((l) => l.id === "what-he-added");
  assert.ok(added.effects.some((e) => e.type === "set" && e.flag === "hyuck-added"));
});

test("the table is never told a name, what the bead is, or where this is", () => {
  const told = [...page.open.read.flatMap((r) => (typeof r === "string" ? [r] : r.paragraphs ?? [])), ...page.open.say, ...page.landings.map((l) => l.told), ...page.levers.flatMap((l) => (l.read ?? []).flatMap((r) => (typeof r === "string" ? [r] : r.paragraphs ?? [])))].join(" ");
  assert.doesNotMatch(told, /\b(Hyuck|Rupiah|Shucks|Anabala|Mordant|Absalom|rift)\b/i);
});
