// The cold open, B1.C1.E1/cold-open-first-light (bd bi-a67.10), as the Book Agent built it from DEPTH.md and its card:
// rig only until the Boss says "go live"; nobody named on a player's screen (the four held back behind what the table
// calls them, the two who stand apart never explained); Steve's five lines for him alone; nothing rolled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook, rigOnlyLine } from "../../tools/book/build.mjs";
import { heldBackNames } from "../../tools/playtest/core/canaries.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const { books } = await readBook();
const book = books.find((b) => b.episode.id === "b1c1e1");
const page = book?.scenes.find((s) => s.id === "b1c1e1-cold-open-first-light");

test("the cold open is Episode One's first page, and live since the Boss's go-live (QA's second run, 2026-11-23)", () => {
  assert.ok(page, "canon/book/b1c1e1/01-cold-open-first-light.md");
  assert.equal(book.scenes[0].id, page.id);
  const source = readFileSync(path.join(REPO, "canon", "book", "b1c1e1", "01-cold-open-first-light.md"), "utf8");
  assert.equal(rigOnlyLine(source), null);
  const live = JSON.parse(readFileSync(path.join(REPO, "data", "book", "b1c1e1.json"), "utf8"));
  assert.deepEqual(live.scenes.map((s) => s.id), [page.id], "the live Book has the cold open, and no later page");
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

test("the four are shapes: never their true-form art, only the neutral shapes the page names; the two stay blank (H11)", () => {
  for (const p of book.cast) assert.equal(p.portrait, undefined, `${p.id} has no portrait in cast.md`);
  const looks = Object.fromEntries(page.people.map((p) => [p.id, p.portrait]));
  assert.deepEqual(looks, { hyuck: "shape-huge-stooped", rupiah: "shape-tall", shucks: "shape-very-thin", anabala: "shape-very-small", "stranger-one": undefined, "stranger-two": undefined });
  for (const id of Object.values(looks).filter(Boolean)) assert.ok(existsSync(path.join(REPO, "module", "blank-inheritance", "assets", "stage", `${id}.webp`)), `${id}.webp is staged`);
});

test("the build refuses a held-back person's portrait in cast.md, and a page portrait whose art id holds their name (H11)", () => {
  const person = { id: "shucks", name: "Shucks", called: "the very thin one", line: 1 };
  const scene = (portrait) => ({ id: "t1-a", title: "A", cast: ["shucks"], people: [{ id: "shucks", name: "Shucks", portrait, line: 2 }], levers: [], landings: [] });
  const run = (castEntry, portrait) => validateBook([{ episode: { id: "t1", flags: [], threads: [] }, cast: [castEntry], scenes: [scene(portrait)], files: { scenes: { "t1-a": "t1/01-a.md" } } }], {}).map((f) => f.message);
  assert.ok(run({ ...person, portrait: "shucks-mordant" }).some((m) => /held back, so their portrait is the page's/.test(m)));
  assert.ok(run(person, "shucks-mordant").some((m) => /holds the held-back name "Shucks"/.test(m)));
  assert.ok(!run(person, "founder-silhouette-thin").some((m) => /portrait/.test(m)), "a neutral art id is fine");
  assert.ok(run(person, "Shucks Art.webp").some((m) => /stage art id/.test(m)), "an id, not a path");
});
