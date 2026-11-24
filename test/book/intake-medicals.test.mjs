// Intake Medicals (B1.C1.E1.S3), the GM Book page, held to what its scene and QA's proof asked of it (2026-11-24).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readBook } from "../../tools/book/build.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const { books } = await readBook();
const book = books.find((b) => b.episode.id === "b1c1e1");
const page = book.scenes.find((s) => s.id === "b1c1e1s3-intake-medicals");

test("everybody the players can walk up to has what they want and a first line (QA's Q5)", () => {
  for (const p of page.people) {
    assert.ok(p.wants, `${p.id} has wants`);
    assert.ok(p.opens, `${p.id} has a first line`);
    assert.ok(p.portrait, `${p.id} has a face`);
  }
});

test("Section Eight come on, and the doctor and the clerk go off, when the screen folds (Q3)", () => {
  const on = Object.fromEntries(page.people.map((p) => [p.id, [p["comes on"] ?? null, p["goes off"] ?? null]]));
  assert.deepEqual(on, { mordant: [null, "screen-folds"], seki: [null, "screen-folds"], mitsu: ["screen-folds", null], ren: ["screen-folds", null], lark: ["screen-folds", null] });
  assert.ok(page.stage.some((c) => c.id === "screen-folds" && c.lever === "screen-away"));
});

test("comes on and goes off must name a cue in the page's own ## Stage", () => {
  const scene = (person) => ({ id: "t1-a", title: "A", cast: ["x"], people: [{ id: "x", name: "X", line: 2, ...person }], stage: [{ id: "cue-a", line: 3 }], levers: [], landings: [] });
  const run = (person) => validateBook([{ episode: { id: "t1", flags: [], threads: [] }, cast: [{ id: "x", name: "X", line: 1 }], scenes: [scene(person)], files: { scenes: { "t1-a": "t1/01-a.md" } } }], {}).map((f) => f.message).filter((m) => /comes on|goes off/.test(m));
  assert.deepEqual(run({ "comes on": "cue-a" }), []);
  assert.equal(run({ "comes on": "cue-b" }).length, 1, "a cue the page does not have");
  assert.equal(run({ "goes off": "cue-b" }).length, 1);
  assert.equal(run({ "comes on": "cue-a", "goes off": "cue-a" }).length, 1, "on and off on the same cue");
});

test("the note can carry the count of any table with none or one refusal, and the rule for the rest (H12)", () => {
  const papers = page.levers.filter((l) => l.handout).map((l) => l.handout.handoutId);
  assert.deepEqual(papers, ["the-note-six-of-six", "the-note-five-of-six", "the-note-five-of-five", "the-note-five-of-five-made", "the-note-four-of-five"]);
  const body = (id) => book.handouts.find((h) => h.id === id).body;
  assert.match(body("the-note-five-of-five"), /Five of five\. One declined\./);
  assert.match(body("the-note-four-of-five"), /Four of five\. The fifth is made\. One declined\./);
  assert.match(body("the-note-five-of-five-made"), /Five of five\. The sixth is made\. Keep/, "the made recruit who refused: no refusal is written");
  assert.match(JSON.stringify(page.levers), /If two or more refuse, write the note out by the same rule/);
});

test("nobody is made to give blood, and a refusal is marked (H12)", () => {
  const blood = page.levers.find((l) => l.id === "the-blood");
  assert.match(JSON.stringify(blood), /Then not today\. It is your arm\./);
  assert.match(JSON.stringify(page), /Nobody is made to give blood/);
});

test("the versions of one paper are one card in the page's budget of ten", () => {
  const give = (id, handoutId) => ({ id, kind: "give", handout: { briefRef: null, handoutId } });
  const scene = (levers) => ({ id: "t1-a", title: "A", cast: [], people: [], levers, landings: [] });
  const run = (levers, handouts) => validateBook([{ episode: { id: "t1", flags: [], threads: [] }, cast: [], handouts, scenes: [scene(levers)], files: { scenes: { "t1-a": "t1/01-a.md" } } }], {}).map((f) => f.message).filter((m) => /levers; at most/.test(m));
  const notes = Array.from({ length: 5 }, (_, i) => ({ id: `note-${i}`, title: "The note on the desk", body: "<p>x</p>" }));
  const others = Array.from({ length: 9 }, (_, i) => ({ id: `l${i}` }));
  assert.deepEqual(run([...others, ...notes.map((n) => give(`g-${n.id}`, n.id))], notes), [], "nine cards and one paper in five versions is ten");
  const papers = notes.map((n, i) => ({ ...n, title: `Paper ${i}` }));
  assert.equal(run([...others, ...papers.map((n) => give(`g-${n.id}`, n.id))], papers).length, 1, "five different papers are five cards");
});
