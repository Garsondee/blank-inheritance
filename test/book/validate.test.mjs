// The Book's validator (module/blank-inheritance/scripts/core/book/validate.mjs) on small made-up books, never the live
// pages: the rules a page's stage and screen need. These came from the scene tests, which were removed on 28 November 2026
// (C155: a scene's story is judged by reading, and only the code is tested).
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

test("the build refuses a held-back person's portrait in cast.md, and a page portrait whose art id holds their name (H11)", () => {
  const person = { id: "shucks", name: "Shucks", called: "the very thin one", line: 1 };
  const scene = (portrait) => ({ id: "t1-a", title: "A", cast: ["shucks"], people: [{ id: "shucks", name: "Shucks", portrait, line: 2 }], levers: [], landings: [] });
  const run = (castEntry, portrait) => validateBook([{ episode: { id: "t1", flags: [], threads: [] }, cast: [castEntry], scenes: [scene(portrait)], files: { scenes: { "t1-a": "t1/01-a.md" } } }], {}).map((f) => f.message);
  assert.ok(run({ ...person, portrait: "shucks-mordant" }).some((m) => /held back, so their portrait is the page's/.test(m)));
  assert.ok(run(person, "shucks-mordant").some((m) => /holds the held-back name "Shucks"/.test(m)));
  assert.ok(!run(person, "founder-silhouette-thin").some((m) => /portrait/.test(m)), "a neutral art id is fine");
  assert.ok(run(person, "Shucks Art.webp").some((m) => /stage art id/.test(m)), "an id, not a path");
});

test("comes on and goes off must name a cue in the page's own ## Stage", () => {
  const scene = (person) => ({ id: "t1-a", title: "A", cast: ["x"], people: [{ id: "x", name: "X", line: 2, ...person }], stage: [{ id: "cue-a", line: 3 }], levers: [], landings: [] });
  const run = (person) => validateBook([{ episode: { id: "t1", flags: [], threads: [] }, cast: [{ id: "x", name: "X", line: 1 }], scenes: [scene(person)], files: { scenes: { "t1-a": "t1/01-a.md" } } }], {}).map((f) => f.message).filter((m) => /comes on|goes off/.test(m));
  assert.deepEqual(run({ "comes on": "cue-a" }), []);
  assert.equal(run({ "comes on": "cue-b" }).length, 1, "a cue the page does not have");
  assert.equal(run({ "goes off": "cue-b" }).length, 1);
  assert.equal(run({ "comes on": "cue-a", "goes off": "cue-a" }).length, 1, "on and off on the same cue");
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
