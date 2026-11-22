// A person's file (Ingram, 2026-10-31; D101): the top of a person's page reads like an in-world file that answers the critical questions at
// once, split into a public side (what the table can find, guess or see) and a private side (what they should have a hard time uncovering),
// with a plot-importance rating near the top that tells Claude how hard to check, how far to defer and how tightly to guard secrets.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { parseFile, personFile, importanceBand, isPublicFact, IMPORTANCE_BANDS, PUBLIC_FIELDS, PRIVATE_FIELDS } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";
import { checkFiles } from "../../tools/story/files-check.mjs";
import { loadModel, ROOT } from "../../tools/story/lib.mjs";
import { snapshot } from "../../tools/story/snapshot.mjs";

const FILE = [
  "status: sketch · by: claude",
  "",
  "### Public",
  "Name: Kiri, the illusionist [kiri.name]",
  "Ancestry: not decided",
  "",
  "### Private",
  "Wants: a stage [kiri.wants, kiri.shows]",
  "not a row",
].join("\n");

test("a File section is a hand line, then Public and Private headings with Label: value rows that cite facts", () => {
  const f = parseFile(FILE);
  assert.equal(f.status, "sketch");
  assert.equal(f.by, "claude");
  assert.deepEqual(f.headed, { public: true, private: true });
  assert.deepEqual(f.rows.map((r) => [r.side, r.label, r.value, r.cites]), [
    ["public", "Name", "Kiri, the illusionist", ["kiri.name"]],
    ["public", "Ancestry", "not decided", []],
    ["private", "Wants", "a stage", ["kiri.wants", "kiri.shows"]],
  ]);
  const none = parseFile(undefined);
  assert.deepEqual([none.status, none.by, none.rows], [null, null, []]);
  assert.deepEqual(parseFile("Name: Kiri [kiri.a]").headed, { public: false, private: false }, "a row under no heading is reported by the check, not hidden");
});

test("the rating turns a number into what Claude does: how hard to check, how far to defer, how tightly to guard", () => {
  assert.deepEqual(IMPORTANCE_BANDS.map((b) => b.min), [9, 7, 4, 1]);
  assert.equal(importanceBand(10).label, "Critical");
  assert.equal(importanceBand(9).label, "Critical");
  assert.equal(importanceBand("8").label, "Major");
  assert.equal(importanceBand(5).label, "Supporting");
  assert.equal(importanceBand(3).label, "Colour");
  assert.equal(importanceBand(1).label, "Colour");
  for (const bad of [0, 11, 3.5, "high", null, undefined, ""]) assert.equal(importanceBand(bad), null, `${bad} is not a rating`);
  const b = importanceBand(10);
  assert.match(b.defer, /never decide/);
  assert.match(b.secrets, /every secret/);
  assert.ok(b.get && b.defer && b.secrets);
});

test("a fact may stand behind a public row only if the world knows it or a scene tells the table", () => {
  assert.equal(isPublicFact({ known: "some", told: "later" }), true);
  assert.equal(isPublicFact({ known: "everyone", told: "later" }), true);
  assert.equal(isPublicFact({ known: "few", told: "in:a-scene" }), true);
  assert.equal(isPublicFact({ known: "few", told: "later" }), false);
  assert.equal(isPublicFact({ known: "nobody", told: "later" }), false);
  assert.equal(isPublicFact(undefined), false);
});

test("a person's file shows every standard field of both sides in order, filed or not, then the rating and what canon computes", () => {
  const snap = {
    entities: [{ id: "kiri", title: "Kiri", kind: "person", importance: 7, notes: { File: "### Public\nName: Kiri [kiri.a]\nHobby: knots [kiri.b]\n### Private\nSecret: a debt [kiri.c]\nSibling: Rue [kiri.c]" } }],
    facts: [
      { id: "kiri.a", entity: "kiri", status: "decided", told: "in:s2" },
      { id: "kiri.b", entity: "kiri", status: "sketch", told: "in:s1" },
      { id: "kiri.c", entity: "kiri", status: "sketch", told: "later" },
      { id: "kiri.d", entity: "kiri", status: "open", told: "later", text: "Where she went is not decided. More words follow.", candidates: ["north", "south"], decideBy: "before s3" },
    ],
    scenes: [{ id: "s1", title: "The Canteen", episode: "Episode One" }, { id: "s2", title: "Later", episode: "Episode One" }],
    order: { s1: 1, s2: 2 },
  };
  const pf = personFile(snap, "kiri");
  assert.deepEqual(pf.publicRows.slice(0, PUBLIC_FIELDS.length).map((r) => r.label), PUBLIC_FIELDS);
  assert.deepEqual(pf.privateRows.slice(0, PRIVATE_FIELDS.length).map((r) => r.label), PRIVATE_FIELDS);
  assert.equal(pf.publicRows[0].value, "Kiri");
  assert.equal(pf.publicRows.find((r) => r.label === "Age").unfiled, true);
  assert.equal(pf.publicRows.at(-1).label, "Hobby", "a public row beyond the standard fields is kept, after them, on its own side");
  assert.equal(pf.privateRows.at(-1).label, "Sibling", "a private row beyond the standard fields is kept, after them, on its own side");
  assert.ok(!pf.publicRows.some((r) => r.label === "Secret"), "a private row never shows up on the public side");
  assert.equal(pf.importance.label, "Major");
  assert.equal(pf.firstMet, "The Canteen (Episode One)");
  assert.deepEqual([pf.told, pf.held, pf.open, pf.total], [2, 2, 1, 4]);
  assert.deepEqual(pf.openFacts, [{ id: "kiri.d", text: "Where she went is not decided.", candidates: ["north", "south"], decideBy: "before s3" }]);
  assert.equal(personFile(snap, "nobody"), null);
  assert.equal(personFile({ ...snap, entities: [{ ...snap.entities[0], importance: null }] }, "kiri").importance, null, "an unrated person says so rather than guessing");
});

const modelOf = (entity, facts) => ({ aliases: new Map(), world: [{ facts: [], ...entity }, { id: "other", kind: "person", facts }] });
const world = (facts) => facts.map((f) => ({ id: f[0], known: f[1], told: f[2] }));

test("the check refuses a public row that stands on a secret, and keeps the two sides apart", () => {
  const facts = world([["kiri.seen", "some", "later"], ["kiri.hidden", "nobody", "later"], ["kiri.few", "few", "in:s1"]]);
  const file = (pub, priv) => `### Public\n${pub}\n### Private\n${priv}`;
  const run = (text) => checkFiles(modelOf({ id: "kiri", kind: "person", importance: 8, notes: { File: text } }, facts)).filter((p) => p.level === "error");
  assert.deepEqual(run(file("Name: Kiri [kiri.seen, kiri.few]", "Secret: a debt [kiri.hidden]")), [], "the world knows it or a scene tells it: public; anything may stand private");
  const leak = run(file("Name: Kiri [kiri.hidden]", "Secret: a debt [kiri.hidden]"));
  assert.equal(leak.length, 1);
  assert.match(leak[0].message, /Public Name cites kiri\.hidden/);
  assert.match(leak[0].message, /move the row to Private/);
  assert.match(run("### Public\nName: Kiri [kiri.seen]")[0].message, /needs both sides.*### Private/);
  assert.match(run("Name: Kiri [kiri.seen]\n### Private\nSecret: x [kiri.hidden]").map((p) => p.message).join("\n"), /sits under no heading/);
  assert.match(run(file("Name: Kiri", "Secret: x [kiri.hidden]"))[0].message, /cites no fact/);
  assert.deepEqual(run(file("Ancestry: not decided", "Secret: x [kiri.hidden]")), [], "\"not decided\" needs no citation");
  assert.match(run(file("Name: Kiri [kiri.made-up]", "Secret: x [kiri.hidden]"))[0].message, /kiri\.made-up, which is no fact/);
  assert.match(run("status: sketch")[0].message, /no rows/);
});

test("the check holds the rating to a whole number from 1 to 10, and asks for one on a filed person", () => {
  const facts = world([["kiri.seen", "some", "later"]]);
  const File = "### Public\nName: Kiri [kiri.seen]\n### Private\nSecret: x [kiri.seen]";
  const errors = (importance) => checkFiles(modelOf({ id: "kiri", kind: "person", importance, notes: { File } }, facts)).filter((p) => p.level === "error");
  assert.deepEqual(errors(10), []);
  assert.deepEqual(errors(1), []);
  for (const bad of [0, 11, "high", 2.5]) assert.match(errors(bad)[0].message, /whole number from 1 to 10/, String(bad));
  const unrated = checkFiles(modelOf({ id: "kiri", kind: "person", importance: null, notes: { File } }, facts));
  assert.ok(unrated.some((p) => p.level === "note" && /needs a plot-importance rating/.test(p.message)));
});

test("REAL DATA: Manako is a 10 and a human male, his two sides are filled from canon, and every public row stands on what the world knows", () => {
  const model = loadModel();
  assert.deepEqual(checkFiles(model).filter((p) => p.level === "error"), []);
  const snap = snapshot(model);
  const pf = personFile(snap, "manako");
  assert.ok(pf.filed && pf.status === "sketch" && pf.by === "claude");
  assert.equal(pf.importance.n, 10);
  assert.equal(pf.importance.label, "Critical");
  const row = (rows, label) => rows.find((r) => r.label === label);
  assert.equal(row(pf.publicRows, "Gender").value, "male");
  assert.equal(row(pf.publicRows, "Ancestry").value, "human");
  for (const label of PUBLIC_FIELDS) assert.ok(row(pf.publicRows, label).value, `public ${label} is filled`);
  for (const label of ["Truth", "Wants", "Secret", "Hidden past", "Ties", "Allegiance", "Danger", "Breaks on", "Never", "Fate"]) assert.ok(row(pf.privateRows, label).value, `private ${label} is filled`);
  for (const r of [...pf.publicRows, ...pf.privateRows].filter((x) => x.value && !/^not decided/.test(x.value))) assert.ok(r.cites.length, `${r.label} cites canon`);
  const facts = new Map(snap.facts.map((f) => [f.id, f]));
  for (const r of pf.publicRows) for (const c of r.cites) assert.ok(isPublicFact(facts.get(c)), `public ${r.label} stands on ${c}, which the world knows or a scene tells`);
  for (const secret of ["manako.the-echo", "manako.the-only-rope", "manako.cicada"]) {
    assert.ok(!pf.publicRows.some((r) => r.cites.includes(secret)), `${secret} is private`);
  }
  const publicText = pf.publicRows.map((r) => r.value).join(" ").toLowerCase();
  for (const word of ["cicada", "watcher", "sap", "echo", "aoi", "hori", "shucks", "nobu"]) assert.ok(!publicText.includes(word), `the public side never says "${word}"`);
  assert.match(pf.firstMet, /The Errand/);
  assert.equal(snap.facts.find((f) => f.id === "manako.age-and-look").status, "decided", "her answer (D102): early sixties, grey hair");
  assert.match(row(pf.publicRows, "Age").value, /early sixties/);
  for (const id of ["manako.what-he-makes", "manako.crime-lords-know-his-line", "manako.chemical-trail", "aoi.non-violence"]) assert.equal(snap.facts.find((f) => f.id === id).status, "decided", id + " is her word");
  assert.ok(row(pf.privateRows, "Trail").cites.includes("manako.chemical-trail"), "the breadcrumbs are private");
  assert.match(snap.facts.find((f) => f.id === "manako.tea-house-name").text, /Shigure-an/, "her pick (D103)");
  assert.equal(snap.facts.find((f) => f.id === "manako.frail").status, "cut", "frailty is dropped (D103)");
  assert.equal(snap.facts.find((f) => f.id === "manako.human-male").status, "decided", "her word is ink");
  assert.equal(importanceBand(snap.entities.find((e) => e.id === "hulda-brack").importance).n, 3, "Hulda is a 3 for now");
  assert.ok(!fs.readFileSync(path.join(ROOT, "data/campaign/codex.json"), "utf8").includes("he gives it freely, before he is asked"), "a draft file is pencil: never in the Codex");
});

test("the page draws the rating, the two sides and her open questions at the top of a person's page, and the panel can be dragged wider", () => {
  const views = fs.readFileSync(path.join(ROOT, "tools/timeline/page/views.js"), "utf8");
  const app = fs.readFileSync(path.join(ROOT, "tools/timeline/page/app.js"), "utf8");
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  assert.ok(views.includes('if (entity.kind === "person") box.append(dossier(snap, entity.id));'));
  assert.ok(views.includes('.filter(([t]) => t !== "File")'));
  for (const piece of ["Personnel file", "Plot importance", "dossier-public", "dossier-private", "what the table can find, guess or see", "Yours to decide", "pf.publicRows", "pf.privateRows"]) assert.ok(views.includes(piece), piece);
  for (const css of [".dossier-rate", ".dossier-meter", ".dossier-private", ".dossier-public", ".dossier-open"]) assert.ok(html.includes(css), css);
  assert.ok(app.includes('grip.className = "insp-grip"') && app.includes("timeline-insp-w"));
  assert.ok(html.includes(".work.open { grid-template-columns: 1fr min(var(--insp-w, 560px), 92vw); }"), "wider by default, and its width can change");
  assert.ok(!html.includes("min(400px, 92vw)"));
});

test("story research and story context say how much a person matters before anyone touches them", async () => {
  const { researchBrief } = await import("../../tools/story/research.mjs");
  const model = loadModel();
  const brief = researchBrief(model, ["manako"]);
  assert.match(brief, /plot importance 10\/10 \(Critical\)/);
  assert.match(researchBrief(model, ["hulda-brack"]), /plot importance 3\/10 \(Colour\)/);
});
