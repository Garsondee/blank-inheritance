// Episode One, Scene 1, The Mind's Eye (B1.C1.E1.S1), as the Book Agent built it from DEPTH.md and its working file: six
// glimpses and the close, one page each on Stagecraft's seven stages, live since the Boss's go-live (2026-11-23). Nobody is
// named but the mayor; every face is a neutral art id; the question at the end is answered, never rolled (H5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook, rigOnlyLine } from "../../tools/book/build.mjs";
import { heldBackNames } from "../../tools/playtest/core/canaries.mjs";
import { emptyBookState, recordPicks } from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { books } = await readBook();
const book = books.find((b) => b.episode.id === "b1c1e1");
const IDS = ["dawn", "morning", "late-morning", "afternoon", "evening", "night", "close"].map((s) => `b1c1e1s1-${s}`);
const pages = IDS.map((id) => book.scenes.find((s) => s.id === id));
const castOf = Object.fromEntries(book.cast.map((p) => [p.id, p]));
const readOf = (page) => [...(page.open?.read ?? []).flatMap((r) => (typeof r === "string" ? [r] : r.paragraphs ?? [])), ...(page.open?.say ?? []), ...(page.landings ?? []).map((l) => l.told ?? ""), ...(page.levers ?? []).map((l) => l.ask ?? "")].join(" ");

test("seven pages after the cold open, in play order, each on its own stage, all live", () => {
  assert.deepEqual(book.scenes.map((s) => s.id).slice(0, 8), ["b1c1e1-cold-open-first-light", ...IDS], "the cold open, then these seven (later scenes follow)");
  for (const page of pages) {
    assert.equal(page.backdrop, page.id, `${page.id} plays on its own stage`);
    const file = path.join(REPO, "canon", "book", "b1c1e1", `${String(IDS.indexOf(page.id) + 2).padStart(2, "0")}-${page.id.replace("b1c1e1s1-", "")}.md`);
    assert.equal(rigOnlyLine(readFileSync(file, "utf8")), null, `${page.id} is live`);
  }
  const live = JSON.parse(readFileSync(path.join(REPO, "data", "book", "b1c1e1.json"), "utf8"));
  assert.deepEqual(live.scenes.map((s) => s.id).slice(0, 8), ["b1c1e1-cold-open-first-light", ...IDS], "the live Book opens Episode One on the cold open and these seven")
});

test("the ten moments: nine cues on the glimpses, and the drop told in dawn's Open", () => {
  const cues = Object.fromEntries(pages.map((p) => [p.id.replace("b1c1e1s1-", ""), (p.stage ?? []).map((c) => c.id)]));
  assert.deepEqual(cues, {
    dawn: ["count-read-out", "bag-repacked"],
    morning: ["pale-at-the-eaves"],
    "late-morning": ["envelope-handed-up", "blue-fire", "one-bell"],
    afternoon: ["the-receipt"],
    evening: ["lamps-come-on"],
    night: ["bell-at-night"],
    close: []
  });
});

test("nobody is named to the table but the mayor, and every held-back name is guarded", () => {
  const held = heldBackNames([book], { knownNames: new Set(), flags: new Set() }).map((h) => h.name);
  for (const name of ["Miss Tanuma", "Tanuma", "Sister Marit", "Mr. Ibuki", "Mr. Pell", "Auntie Chalk", "Brother Nine", "Manako", "Hori"]) assert.ok(held.includes(name), `${name} is held back`);
  assert.ok(!held.includes("Mayor Okabe"), "his market names him");
  const told = pages.map(readOf).join(" ");
  assert.match(told, /O-ka-be!/);
  assert.doesNotMatch(told, /\b(Tanuma|Marit|Ibuki|Pell|Chalk|Nine|Manako|Hori|Rand|Rupiah)\b/);
});

test("every face is a neutral art id that is staged; Rand and the Test Pilot are never cards (answer 2)", () => {
  for (const page of pages) {
    assert.ok((page.people ?? []).length <= 6, `${page.id}: at most six cards`);
    for (const p of page.people ?? []) {
      // Every card has its face, the crowd's and the three brothers' included (the NPC Agent's card ids).
      assert.ok(p.portrait, `${page.id}: ${p.id} has a portrait`);
      assert.match(p.portrait, /^portrait-[0-9a-f]{8}$/, `${p.id}'s portrait is a neutral id`);
      assert.ok(existsSync(path.join(REPO, "module", "blank-inheritance", "assets", "stage", `${p.portrait}.webp`)), `${p.portrait}.webp is staged`);
    }
  }
  const everyone = new Set(pages.flatMap((p) => [...(p.cast ?? []), ...(p.people ?? []).map((x) => x.id)]));
  for (const id of ["rand", "test-pilot", "hyuck"]) assert.ok(!everyone.has(id), `${id} is not a card here`);
  assert.equal(castOf.mayor.called, undefined);
});

test("the close: where each recruit is tonight and the bells, answered and never rolled, written in the record of the six", () => {
  const close = pages.at(-1);
  assert.equal(close.cast?.length ?? 0, 0, "the six are the party, not cast cards");
  for (const lever of close.levers) assert.equal(lever.check, undefined, `${lever.id} rolls nothing`);
  assert.match(close.levers.find((l) => l.id === "the-bells").ask, /if you grew up somewhere else/, "a recruit from elsewhere answers too (H5)");
  assert.equal(close.levers.find((l) => l.id === "write-it-down").tool, "record-of-the-six");
  // QA M1: a table can have both answers at once, so each player's choice sets its own flag and records who picked it.
  const bells = close.levers.find((l) => l.id === "the-bells");
  assert.equal(bells.each, true, "each player picks, so Bell Street can name them");
  assert.deepEqual(bells.options.map((o) => o.effects.map((e) => e.flag)), [["bells-answered"], ["newcomer-to-the-bells"]]);
  assert.deepEqual(close.landings.map((l) => l.id), ["found", "away"]);
  for (const l of close.landings) assert.deepEqual(l.effects ?? [], [], `${l.id} sets no flag: the choice does`);
});

test("a table with both kinds of answer gets both flags, and Bell Street can name the newcomer (the Boss, M1)", () => {
  const close = pages.at(-1);
  const bells = close.levers.find((l) => l.id === "the-bells");
  const [told, nobody] = bells.options.map((o) => o.id);
  const state = recordPicks(emptyBookState(), close, bells, { u1: told, u2: told, u3: nobody }, { names: { u1: "Aiko", u2: "Ren", u3: "Sam" }, at: 1 });
  assert.ok(state.flags["bells-answered"], "some answered");
  assert.ok(state.flags["newcomer-to-the-bells"], "and one was never told");
  assert.deepEqual(state.flags["newcomer-to-the-bells"].who, ["Sam"], "the newcomer is named");
});
