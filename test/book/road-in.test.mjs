// Episode One, Scene 2, The Road In (B1.C1.E1.S2), as the Book Agent built it from DEPTH.md and its working file: each
// player picks one of five roads (any number may share one), each road a page of its own on Stagecraft's stage with only its
// recruits; the plants that pay later on their roads; nothing rolled; the why kept for the GM. Live since the Boss's go-live (2026-11-23).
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
const ROADS = ["ferry", "lorry", "tram", "train", "home"];
const IDS = ["b1c1e1s2-roads", ...ROADS.map((r) => `b1c1e1s2-${r}`)];
const page = (id) => book.scenes.find((s) => s.id === id);
const castOf = Object.fromEntries(book.cast.map((p) => [p.id, p]));
const told = (p) => [...(p.open?.read ?? []).flatMap((r) => (typeof r === "string" ? [r] : r.paragraphs ?? [])), ...(p.open?.say ?? []), ...(p.landings ?? []).map((l) => l.told ?? ""), ...(p.levers ?? []).flatMap((l) => [l.ask ?? "", ...(l.options ?? []).flatMap((o) => [o.label, o.blurb])])].join(" ");

test("six pages after the Mind's Eye: the choice, then a road each, on its own stage, all live", () => {
  const order = book.scenes.map((s) => s.id);
  assert.deepEqual(order.slice(order.indexOf("b1c1e1s1-close") + 1, order.indexOf("b1c1e1s1-close") + 7), IDS);
  assert.equal(page("b1c1e1s2-roads").backdrop, "b1c1e1s1-close", "the choice is made over the city at night, with the six's cards");
  for (const r of ROADS) assert.equal(page(`b1c1e1s2-${r}`).backdrop, `b1c1e1s2-${r}`);
  for (const [i, id] of IDS.entries()) {
    const file = path.join(REPO, "canon", "book", "b1c1e1", `${String(9 + i).padStart(2, "0")}-${id.replace("b1c1e1s2-", "")}.md`);
    assert.equal(rigOnlyLine(readFileSync(file, "utf8")), null, `${id} is live`);
  }
  const live = JSON.parse(readFileSync(path.join(REPO, "data", "book", "b1c1e1.json"), "utf8")).scenes.map((s) => s.id);
  const at = live.indexOf(IDS[0]);
  assert.deepEqual(live.slice(at, at + 6), IDS, "the live Book has these six together, after the Mind's Eye");
  assert.equal(at, 8, "the cold open and the Mind's Eye's seven come first");
  assert.equal(live[at + 6], "b1c1e1s3-intake-medicals", "and every road ends at Intake Medicals (live since 2026-11-24)");
});

test("each player picks a road, and a table split across roads records every road and who took it", () => {
  const roads = page("b1c1e1s2-roads");
  const which = roads.levers.find((l) => l.id === "which-road");
  assert.equal(which.each, true);
  assert.deepEqual(which.options.map((o) => o.effects.map((e) => e.flag)), [["took-the-ferry"], ["took-the-lorry"], ["took-the-tram"], ["took-the-train"], ["came-from-home"]]);
  const ids = which.options.map((o) => o.id);
  const state = recordPicks(emptyBookState(), roads, which, { u1: ids[0], u2: ids[0], u3: ids[1], u4: ids[4] }, { names: { u1: "Aiko", u2: "Ren", u3: "Sam", u4: "Kim" }, at: 1 });
  assert.deepEqual(state.flags["took-the-ferry"].who, ["Aiko", "Ren"], "any number may share a road");
  assert.deepEqual(state.flags["took-the-lorry"].who, ["Sam"], "whoever heard the Banker is named for the drain tonight");
  assert.deepEqual(state.flags["came-from-home"].who, ["Kim"]);
  assert.equal(state.flags["took-the-tram"], undefined);
});

test("the plants that pay later are on their roads, as cues for the stage", () => {
  const cues = (r) => (page(`b1c1e1s2-${r}`).stage ?? []).map((c) => c.id);
  assert.deepEqual(cues("ferry"), ["dreamer-bell", "tug-tips-crates"]);
  assert.deepEqual(cues("lorry"), ["banker-bell"]);
  assert.deepEqual(cues("tram"), [], "nobody is on the tram's stage: the four stepping off are the GM's telling");
  assert.deepEqual(cues("train"), ["bragga-seance"]);
  assert.deepEqual(cues("home"), ["letter-on-the-mat"]);
  assert.match(told(page("b1c1e1s2-ferry")), /As the ferry clears the breakwater, a bell rings on the hill/);
  assert.match(told(page("b1c1e1s2-ferry")), /tips three crates into the water and runs/);
  assert.match(told(page("b1c1e1s2-train")), /call it a séance/);
});

test("the people: called by what the table calls them, the knight a she, every card with neutral or generic art", () => {
  const held = heldBackNames([book], { knownNames: new Set(), flags: new Set() }).map((h) => h.name);
  for (const name of ["Saba", "Sergeant Banba", "Banba", "Old Bragga", "Bragga"]) assert.ok(held.includes(name), `${name} is held back`);
  assert.match(castOf["seasick-knight"].is, /\bshe\b/);
  for (const id of IDS) {
    const p = page(id);
    assert.doesNotMatch(told(p), /\b(Saba|Banba|Bragga|Cicada|Jiro|Sap)\b/, `${id} names nobody, and keeps the why`);
    for (const person of p.people ?? []) {
      assert.match(person.portrait ?? "", /^(portrait-[0-9a-f]{8}|generic-[a-z]+)$/, `${person.id} has neutral art`);
      assert.ok(existsSync(path.join(REPO, "module", "blank-inheritance", "assets", "stage", `${person.portrait}.webp`)), `${person.portrait}.webp is staged`);
    }
  }
  assert.equal(page("b1c1e1s2-home").people.find((x) => x.id === "home-opinion").portrait, "generic-coat", "the card the player names draws the generic fallback");
  assert.equal(page("b1c1e1s2-tram").cast?.length ?? 0, 0, "the four who have not slept are felt, not cards");
});

test("nothing is rolled; a crate opened is a matter for the Harbour Court, and nobody learns what the grey paste is; the why stays the GM's", () => {
  for (const id of IDS) for (const lever of page(id).levers ?? []) assert.equal(lever.check, undefined, `${id}/${lever.id} rolls nothing`);
  const lorry = page("b1c1e1s2-lorry");
  assert.ok(lorry.ifThey.some((i) => /Harbour Court/.test(i.then)), "a crate's seal is a matter for the Harbour Court");
  const open = lorry.levers.find((l) => l.id === "open-a-crate");
  assert.match(JSON.stringify(open), /a grey paste that nobody can name/, "a recruit who insists may open one (second sweep, fix 3)");
  assert.match(JSON.stringify(open), /writes the recruit's name on his counterfoil beside the slip/);
  assert.deepEqual(open.outcomes.mark.effects.map((e) => e.flag), ["opened-a-crate"]);
  assert.match(JSON.stringify(lorry), /nobody learns what the grey paste is/);
  assert.doesNotMatch(JSON.stringify(lorry), /nobody opens a crate/);
  assert.ok(lorry.secrets.some((s) => /quartermaster/.test(s)), "the quartermaster's slip is a secret");
  assert.ok(page("b1c1e1s2-ferry").secrets.some((s) => /Sap/.test(s)), "the Sap is a secret");
});

test("the seasick knight is Dame Ottoline Marsh, coming home, and keeps that name on the ferry (D186, C121)", async () => {
  const { readBook } = await import("../../tools/book/build.mjs");
  const { books } = await readBook();
  const ferry = books.flatMap((b) => b.scenes).find((s) => s.id === "b1c1e1s2-ferry");
  const all = JSON.stringify(ferry);
  assert.match(all, /On the ferry, a deckhand calls out the name of everything you pass/, "the read-aloud stays word for word");
  assert.match(JSON.stringify(ferry.open.read), /A seasick knight asks him which way the end of the world is, and he points her at the hiring hall\./);
  assert.doesNotMatch(JSON.stringify(ferry.open.read), /Ottoline/, "the players never hear her name on the ferry");
  const ask = JSON.stringify(ferry.levers.find((l) => l.id === "ask-the-knight"));
  assert.match(ask, /to be paid for a job across the water, and then to her tram stop/);
  assert.match(ask, /Her name: she is too busy being sick to give it/);
  assert.ok(ferry.secrets.some((s) => /She is Dame Ottoline Marsh/.test(JSON.stringify(s))), "who she is, for the GM alone");
  const kind = ferry.landings.find((l) => l.id === "kind-to-the-knight");
  assert.deepEqual(kind.effects.map((e) => e.flag), ["met-the-knight"]);
  assert.match(kind.becomes, /the first face she knows there/);
  const knight = books.flatMap((b) => b.cast ?? []).find((p) => p.id === "seasick-knight");
  assert.equal(knight.name, "The seasick knight", "her card keeps that name until the tram stop");
  assert.match(JSON.stringify(knight), /Dame Ottoline Marsh, coming home on the morning ferry/);
});
