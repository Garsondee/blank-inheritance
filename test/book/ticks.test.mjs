// The GM's ticks (design/book-follows-the-table.md, part 1): a box at the head of every section the GM presents, kept in
// the Book's state per page and section, logged, kept over a reload, cleared by the episode reset. Ingram, 25 Nov 2026:
// "I need a tickbox for each section of the Book (scene runner) so that I can tick things off as I present them".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook } from "../../tools/book/build.mjs";
import { sectionsOf } from "../../module/blank-inheritance/scripts/core/book/sections.mjs";
import { bookView } from "../../module/blank-inheritance/scripts/core/book/view.mjs";
import * as S from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { books } = await readBook();
const book = books.find((b) => b.episode.id === "b1c1e1");
const page = book.scenes.find((s) => s.id === "b1c1e1s3-intake-medicals");

test("every section of a page has a key of its own, with its kind in front", () => {
  const keys = sectionsOf(page).map((x) => x.key);
  assert.equal(new Set(keys).size, keys.length, "no two sections share a key");
  assert.deepEqual(keys.filter((k) => k.startsWith("open:")), [...page.open.read.map((r) => `open:${r.id}`), "open:say"]);
  for (const l of page.levers) assert.ok(keys.includes(`lever:${l.id}`), l.id);
  for (const p of page.people) assert.ok(keys.includes(`person:${p.id}`), p.id);
  for (const l of page.landings) assert.ok(keys.includes(`landing:${l.id}`), l.id);
  const lever = { id: "mordant", title: "A card" };
  const clash = sectionsOf({ levers: [lever], people: [{ id: "mordant", name: "Mordant" }] }).map((x) => x.key);
  assert.deepEqual(clash, ["lever:mordant", "person:mordant"], "a lever and a person with one id stay apart");
  assert.deepEqual(sectionsOf({ cast: ["x"], people: [] }).map((x) => x.key), ["person:x"], "a cast member with no block of their own");
});

test("a tick is kept per page and section, with its time, and logged nowhere (C158: Lately was full of them)", () => {
  let s = S.tickSection(S.emptyBookState(), page.id, "open:say", true, { at: "2026-11-25T21:14:00Z", title: "Then say" });
  assert.equal(S.isTicked(s, page.id, "open:say"), true);
  assert.equal(S.tickedAt(s, page.id, "open:say"), "2026-11-25T21:14:00Z");
  assert.deepEqual(s.events, [], "the record of the episode is not told of a tick");
  assert.equal(S.tickSection(s, page.id, "open:say", true, { at: "later" }), s, "ticking twice changes nothing");
  s = S.tickSection(s, page.id, "open:say", false, { at: "2026-11-25T21:15:00Z", title: "Then say" });
  assert.equal(S.isTicked(s, page.id, "open:say"), false);
  assert.deepEqual(s.events, [], "nor of an untick");
  assert.deepEqual(s.ticks, {}, "an untouched page leaves no empty record");
});

test("ticks survive a reload, are cleared by the episode reset, and a haunt's go with its night", () => {
  const s = S.tickSection(S.emptyBookState(), page.id, "lever:the-blood", true, { at: "t" });
  const reloaded = S.normalizeBookState(JSON.parse(JSON.stringify(s)));
  assert.equal(S.isTicked(reloaded, page.id, "lever:the-blood"), true, "normalizeBookState keeps them");
  assert.deepEqual(S.emptyBookState().ticks, {}, "the reset starts from an empty state");
  const night = S.tickSection(S.emptyBookState(), "the-haunt", "lever:a", true, { at: "t" });
  assert.equal(S.isTicked(S.closeVisit(night, "the-haunt", { at: "u" }), "the-haunt", "lever:a"), false);
});

test("the page shows each section's box, ticked or not", () => {
  let s = S.setReading(S.emptyBookState(), page.id);
  for (const key of ["open:read-1", "open:say", "lever:the-blood", "person:mordant", "landing:all-born"]) s = S.tickSection(s, page.id, key, true, { at: "t" });
  const v = bookView(book, s, { now: 0 });
  assert.equal(v.scene.id, page.id);
  const read = v.open.flow.filter((f) => !f.isNote);
  assert.deepEqual(read.map((r) => r.tick.on), read.map((r) => r.id === "read-1"));
  assert.deepEqual(v.open.sayTick, { key: "open:say", on: true });
  assert.equal(v.levers.find((l) => l.id === "the-blood").tick.on, true);
  assert.equal(v.levers.find((l) => l.id === "compare").tick.on, false);
  assert.equal(v.people.find((p) => p.id === "mordant").tick.on, true);
  assert.equal(v.people.find((p) => p.id === "seki").tick.on, false);
  assert.equal(v.landings.find((l) => l.id === "all-born").tick.on, true);
});

test("the template puts a box on every section, and the Book answers it for the GM only", () => {
  const hbs = readFileSync(path.join(REPO, "module/blank-inheritance/templates/book/book.hbs"), "utf8");
  const boxes = hbs.match(/class="bi-tick" data-action="tick" data-tick-key="\{\{([\w.]+)\.key\}\}"/g) ?? [];
  assert.equal(boxes.length, 5, "read-aloud, Then say, card, person, landing");
  assert.match(hbs, /bi-book__say \{\{#if view\.open\.sayTick\.on\}\}is-ticked/);
  const app = readFileSync(path.join(REPO, "module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");
  assert.match(app, /tick: GMBook\.#onTick/);
  assert.match(app, /static async #onTick\(event, target\) \{\s*if \(!game\.user\?\.isGM\) return;/);
  const onTick = app.slice(app.indexOf("static async #onTick("), app.indexOf("static async #onEndingPick("));
  assert.doesNotMatch(onTick, /recordLogEntry/, "a tick goes into no session log");
});
