// The story's web on the real canon and on synthetic files (tools/story/links.mjs, names.mjs, links-check.mjs, rants.mjs,
// book-index.mjs, research.mjs; design/linked-story.md, D098). The core engine has its own tests (tier1-story-links).
import { test } from "node:test";
import assert from "node:assert/strict";

import { loadModel, parseWorld } from "../../tools/story/lib.mjs";
import { linkGraph, entityWeb } from "../../tools/story/links.mjs";
import { setNamesLine, readNamesLine, namesLine, suggestNames, seedPlan, knownNames, SEED } from "../../tools/story/names.mjs";
import { checkNames } from "../../tools/story/links-check.mjs";
import { parseRants, loadRants } from "../../tools/story/rants.mjs";
import { bookIndex } from "../../tools/story/book-index.mjs";
import { researchBrief, ripple, subjectOf } from "../../tools/story/research.mjs";
import { contextPack } from "../../tools/story/context.mjs";
import { ROOT } from "../../tools/story/lib.mjs";

const model = loadModel();

// ---- the names line ---------------------------------------------------------------------------------------------

const FILE = ["# The Section Officer", "kind: person", "lane: directorate", "", "## section-officer.vetch", "Vetch.", "status: decided · source: D001 · known: some · told: start", ""];

test("the names line is added after kind, replaced in place, removed when empty, and nothing else in the file moves", () => {
  const raw = FILE.join("\n");
  const added = setNamesLine(raw, ["Vetch", "Section Officer"]);
  assert.deepEqual(added.split("\n").slice(0, 4), ["# The Section Officer", "kind: person", "names: Vetch, Section Officer", "lane: directorate"]);
  assert.equal(added.split("\n").length, raw.split("\n").length + 1);
  assert.equal(setNamesLine(added, ["Vetch"]).split("\n")[2], "names: Vetch");
  assert.equal(setNamesLine(added, []), raw, "removing it gives the file back exactly");
  assert.equal(setNamesLine(raw, []), raw, "an empty list on a file with no line is a no-op");
  assert.equal(setNamesLine(added, ["Vetch", "Section Officer"]), added, "setting the same list is a no-op");
});

test("a file with Windows line endings keeps them", () => {
  const crlf = FILE.join("\r\n");
  const out = setNamesLine(crlf, ["Vetch"]);
  assert.ok(out.includes("names: Vetch\r\n"));
  assert.ok(!/[^\r]\n/.test(out), "no bare line feed was introduced");
  assert.equal(setNamesLine(out, []), crlf);
});

test("a names line is read back as written, minus entries kept as drops", () => {
  assert.deepEqual(readNamesLine(FILE.join("\n")), []);
  assert.deepEqual(readNamesLine(setNamesLine(FILE.join("\n"), ["Vetch", "-the age"])), ["Vetch", "-the age"]);
  assert.equal(namesLine([]), null);
  assert.equal(namesLine(["A", "B"]), "names: A, B");
});

test("parseWorld reads the names line from the head only, and a fact's about", () => {
  const w = parseWorld(["# Kiri", "kind: person", "names: the illusionist, -Kiri", "", "## kiri.card", "A card. names: not a name line here.", "status: decided · source: D001 · known: some · told: start · about: manako, cicada", ""].join("\n"), "kiri");
  assert.deepEqual(w.names, ["the illusionist"]);
  assert.deepEqual(w.dropNames, ["Kiri"]);
  assert.deepEqual(w.facts[0].about, ["manako", "cicada"]);
  assert.deepEqual(parseWorld("# A\nkind: thing\n", "a").names, []);
});

// ---- suggestions ------------------------------------------------------------------------------------------------

test("a person is also called by their bare name and the parts of it; a job title is never a name", () => {
  const person = { id: "x", title: "Mrs. Chieko Hanabusa", kind: "person" };
  assert.deepEqual(suggestNames(person), ["Chieko Hanabusa", "Chieko", "Hanabusa"]);
  assert.deepEqual(suggestNames({ id: "y", title: "The Deputy Director", kind: "person" }), [], "a role gets no tokens");
  assert.deepEqual(suggestNames({ id: "z", title: "Kiri", kind: "person" }), []);
  assert.deepEqual(suggestNames({ id: "w", title: "A treated lens", kind: "thing" }, [{ name: "Wren", whole: true }]), [], "only people and groups take names from NPC files");
  // what the repo knows: an NPC file's name and the Book cast's name and short name
  const known = [{ name: "Wren Ashida", whole: true }, { name: "Wren", whole: true }, { name: "The clerk", whole: true }];
  assert.deepEqual(suggestNames({ id: "c", title: "The Comms Officer", kind: "person" }, known), ["Wren Ashida", "Wren", "Ashida"]);
  // a group lists its members by full name, and a short name from the cast
  assert.deepEqual(suggestNames({ id: "g", title: "The night regulars", kind: "group" }, [{ name: "Kazue Tsurumi", whole: false }, { name: "Tomoe", whole: true }]), ["Kazue Tsurumi", "Tomoe"]);
});

test("the seed leaves a name two things would share to the thing whose title it is", () => {
  const world = [
    { id: "kudo", title: "Kudo", kind: "person", names: [], dropNames: [], facts: [] },
    { id: "shinobu", title: "Shinobu Kudo", kind: "person", names: [], dropNames: [], facts: [] },
  ];
  const { plan, clashes } = seedPlan({ world }, ROOT);
  assert.deepEqual(clashes.map((c) => c.name), ["Kudo"]);
  assert.deepEqual(plan.get("shinobu"), ["Shinobu"]);
  assert.ok(SEED.party.includes("the party"));
});

// ---- the rules --------------------------------------------------------------------------------------------------

const world = (extra = []) => [
  { id: "a", title: "Alpha", kind: "person", names: [], dropNames: [], facts: [{ id: "a.one", about: [] }] },
  { id: "b", title: "Beta", kind: "person", names: [], dropNames: [], facts: [] },
  ...extra,
];

test("a name shared by two things is an error, a repeated or pointless name a note", () => {
  const ok = checkNames({ world: world() });
  assert.deepEqual(ok, []);
  const clash = checkNames({ world: world([{ id: "c", title: "Gamma", kind: "person", names: ["Alpha"], dropNames: [], facts: [] }]) });
  assert.equal(clash.length, 1);
  assert.equal(clash[0].level, "error");
  assert.match(clash[0].message, /"Alpha" is a name of a and c/);
  const odd = checkNames({ world: [{ id: "d", title: "Delta", kind: "thing", names: ["Delta", "x", "x"], dropNames: ["Nothing"], facts: [] }] });
  assert.deepEqual(odd.map((p) => p.level), ["warn", "warn", "warn"]);
});

test("a fact that says what it is about must name a real entity", () => {
  const w = world();
  w[0].facts[0].about = ["b", "nobody"];
  const problems = checkNames({ world: w });
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /about: nobody is not an entity/);
  assert.equal(problems[0].level, "error");
});

test("REAL DATA: the canon's names are clean", () => {
  assert.deepEqual(model.problems.filter((p) => /names|about:/.test(p.message)), []);
});

// ---- rants, the Book, the graph ----------------------------------------------------------------------------------

test("her rants are entries with a date, what she was answering, and her words as paragraphs", () => {
  const entries = parseRants(["# S002", "", "preamble", "", "## 2026-10-18 · how she wants to work", "", "answering: the first brief.", "", "> One.", ">", "> Two about Kiri.", "", "Filed in D088.", "", "## 2026-10-19 · next", "", "> Three."].join("\n"));
  assert.equal(entries.length, 2);
  assert.deepEqual(entries.map((e) => e.id), ["S002.1", "S002.2"]);
  assert.equal(entries[0].answering, "the first brief.");
  assert.deepEqual(entries[0].quotes, ["One.\n\nTwo about Kiri."]);
  assert.deepEqual(entries[1].quotes, ["Three."]);
});

test("REAL DATA: every rant in S002 is read, the newest last, with her words", () => {
  const rants = loadRants(ROOT);
  assert.ok(rants.length >= 16, `${rants.length} rants`);
  assert.ok(rants.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date)));
  assert.ok(rants.some((r) => r.date === "2026-10-31" && r.quotes.some((q) => /five gold star/.test(q))), "her goal of 31 October is there");
});

// ---- research and ripple ---------------------------------------------------------------------------------------

test("a subject is found whatever kind of id it is", () => {
  assert.equal(subjectOf(model, "kiri").kind, "entity");
  assert.equal(subjectOf(model, "kiri.voice").kind, "fact");
  assert.equal(subjectOf(model, "the-lieutenants").kind, "thread");
  assert.equal(subjectOf(model, "who-wrote-cicada").kind, "question");
  assert.equal(subjectOf(model, "episode-c1e1--the-errand").kind, "scene");
  assert.equal(subjectOf(model, "chapter-03").kind, "chapter");
  assert.equal(subjectOf(model, "no-such-thing"), null);
});

test("REAL DATA: a research brief has its eight parts, follows the web out, and ends with what to read next", () => {
  const brief = researchBrief(model, ["kiri"]);
  const heads = [...brief.matchAll(/^## (\d)\. /gm)].map((m) => m[1]);
  assert.deepEqual(heads, ["1", "2", "3", "4", "5", "6", "7", "8"]);
  assert.match(brief, /\*\*Manako\*\* \(manako, person\)[\s\S]*kiri\.loves-manako/);
  assert.match(brief, /thread \*\*The four lieutenants\*\*/);
  assert.match(brief, /question \*\*Who wrote Cicada\?\*\*/);
  assert.match(brief, /story context manako/);
  // several things at once: the web is the union, and the things being changed are not "related" to each other
  const two = researchBrief(model, ["kiri", "manako"]);
  assert.doesNotMatch(two.split("## 2.")[1].split("## 3.")[0], /\*\*Manako\*\*/);
  assert.match(researchBrief(model, ["no-such-thing"]), /Nothing in canon has/);
});

test("REAL DATA: a research brief for a scene, a question and a thread works too", () => {
  for (const id of ["episode-c1e1--the-errand", "who-wrote-cicada", "the-lieutenants", "chapter-03", "manako.cicada"]) {
    const brief = researchBrief(model, [id]);
    assert.match(brief, /^# Research brief/);
    assert.match(brief, /## 8\. Read next/);
  }
});

// 6 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/story/links.test.mjs.
