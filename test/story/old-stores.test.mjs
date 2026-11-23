// The last old stores come into canon (D099, tools/story/import/old-stores.mjs, tools/story/places.mjs): places the story
// uses, the NPC files' secrets and the cast list's knowledge, as pencil by an import record, with a proof that nothing in
// them is left unlooked-at and a rule that every place the story uses is a place in canon.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { loadModel, parseWorld, checkModel, npcEntity, ROOT } from "../../tools/story/lib.mjs";
import { scrub, addPencilFacts, newPlaceFile, plan, coverage, undo, IMPORT_RECORD } from "../../tools/story/import/old-stores.mjs";
import { usedLocations, checkPlaces } from "../../tools/story/places.mjs";

const model = loadModel();

test("a pointer at an old document is taken out and named, a clean line is left alone", () => {
  assert.deepEqual(scrub("A plain room (see data/npcs/nobu.json for his voice). It echoes."), { text: "A plain room. It echoes.", dropped: ["(see data/npcs/nobu.json for his voice)"] });
  const sentence = scrub("It is Kit Issue's real location. See data/scene-briefs/x.json for the beat. It smells of oil.");
  assert.equal(sentence.text, "It is Kit Issue's real location. It smells of oil.");
  assert.deepEqual(sentence.dropped, ["See data/scene-briefs/x.json for the beat."]);
  assert.deepEqual(scrub("Nothing  old   here."), { text: "Nothing old here.", dropped: [] });
  assert.deepEqual(scrub(undefined), { text: "", dropped: [] });
  assert.equal(scrub("Run it as a haunt (design/haunts.md): a menu.").text, "Run it as a haunt: a menu.");
});

const FACT = { id: "a.new", key: "npc:a.new", text: "A new thing.", known: "nobody" };

test("pencil facts go after the last fact and before the Cards, and a file with no Pencil line gets one", () => {
  const withCards = "# A\nkind: person\n\n## a.old\nOld.\nstatus: decided · source: D001 · known: some · told: start\n\n## Pencil\n\n## Cards\n\n### One\n- a.x\n";
  const out = addPencilFacts(withCards, [FACT]);
  assert.ok(out.indexOf("## a.new") > out.indexOf("## Pencil") && out.indexOf("## a.new") < out.indexOf("## Cards"));
  assert.match(out, /## a\.new\nA new thing\.\nstatus: sketch · by: claude · source: D099 · from: npc:a\.new · known: nobody · told: later/);
  const bare = addPencilFacts("# A\nkind: person\n\n## a.old\nOld.\nstatus: decided · source: D001 · known: some · told: start\n", [FACT]);
  assert.equal((bare.match(/^## Pencil$/gm) || []).length, 1);
  const w = parseWorld(bare, "a");
  assert.deepEqual(w.facts.map((f) => [f.id, f.status, f.zone]), [["a.old", "decided", "ink"], ["a.new", "sketch", "pencil"]]);
  assert.equal(w.facts[1].origin, "npc:a.new");
  assert.equal(addPencilFacts(withCards, []), withCards, "nothing to add is a no-op");
});

test("a file with Windows line endings keeps them", () => {
  const crlf = "# A\r\nkind: person\r\n\r\n## a.old\r\nOld.\r\nstatus: decided · source: D001 · known: some · told: start\r\n";
  const out = addPencilFacts(crlf, [FACT]);
  assert.ok(!/[^\r]\n/.test(out));
  assert.equal(parseWorld(out, "a").facts.length, 2);
});

test("a new place reads back as a place whose facts all say where they came from", () => {
  const text = newPlaceFile({ id: "long-hall", title: "Long Hall", facts: [{ id: "long-hall.what-it-is", key: "loc:long-hall.summary", text: "The canteen.", known: "everyone" }, { id: "long-hall.what-the-gm-knows", key: "loc:long-hall.gmOnly", text: "Vetch reads here.", known: "nobody" }] });
  const w = parseWorld(text, "long-hall");
  assert.equal(w.kind, "place");
  assert.equal(w.title, "Long Hall");
  assert.deepEqual(w.facts.map((f) => [f.known, f.origin, f.status, f.by]), [["everyone", "loc:long-hall.summary", "sketch", "claude"], ["nobody", "loc:long-hall.gmOnly", "sketch", "claude"]]);
});

test("REAL DATA: the import record is Claude's, brings in only pencil, and lists every fact it added", () => {
  const d = model.decisions.find((x) => x.id === IMPORT_RECORD);
  assert.ok(d, "D099 exists");
  assert.equal(d.kind, "import");
  assert.ok(d.changes.length >= 100);
  assert.ok(d.changes.every((c) => c.verb === "add"));
  const imported = model.world.flatMap((e) => e.facts).filter((f) => f.source.includes(IMPORT_RECORD));
  assert.equal(imported.length, d.changes.length, "the Changes list is every fact that cites the record");
  // Inked later by a decision in Ingram's own words (accept or decide): the import brought it in as pencil, and she made it ink.
  const inkedByHer = (f) => ["accepted", "decided"].includes(f.status) && (f.source || []).some((s) => model.decisions.some((d) => d.id === s && (d.kind || "decision") === "decision"));
  assert.ok(imported.every((f) => f.origin && f.told === "later" && (inkedByHer(f) || f.status === "cut" || (f.status === "sketch" && f.by === "claude" && f.zone === "pencil"))), "pencil, inked by her, or cut since (D116)");
  assert.ok(imported.some((f) => f.entity === "long-hall") && imported.some((f) => f.entity === "deputy-director") && imported.some((f) => f.entity === "section-officer"));
});

test("a place the story uses without a canon file is an error naming where it is used", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "places-"));
  try {
    fs.mkdirSync(path.join(root, "data/locations"), { recursive: true });
    fs.mkdirSync(path.join(root, "data/campaign"), { recursive: true });
    fs.mkdirSync(path.join(root, "canon/book/c1e1"), { recursive: true });
    fs.writeFileSync(path.join(root, "data/locations/the-hall.json"), JSON.stringify({ id: "the-hall", name: "The Hall" }));
    fs.writeFileSync(path.join(root, "data/campaign/scene-set.json"), JSON.stringify({ scenes: [{ id: "e1-x", locationRef: "the-hall" }, { id: "e1-y", locationRef: "nowhere-at-all" }, { id: "e1-z" }] }));
    fs.writeFileSync(path.join(root, "canon/book/c1e1/01-a.md"), "---\nid: c1e1-a\nplace: the-hall\n---\n\nBody.\n");
    const none = checkPlaces({ root, world: [], scenes: [] });
    assert.equal(none.length, 1);
    assert.equal(none[0].level, "error");
    assert.match(none[0].message, /page:01-a, siting:e1-x/);
    assert.match(none[0].message, /canon\/world\/the-hall\.md/);
    assert.deepEqual(checkPlaces({ root, world: [{ id: "the-hall", kind: "place" }], scenes: [] }), []);
    assert.equal(checkPlaces({ root, world: [{ id: "the-hall", kind: "person" }], scenes: [] }).length, 1, "it must be a place");
    assert.deepEqual(checkPlaces({ world: [] }), [], "a model with no root has nothing to read");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a 2.0 scene's siting is judged by the 2.0 place store, never canon: the place must stand there, cite the scene, and be valid or off the map", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "places20-"));
  try {
    fs.mkdirSync(path.join(root, "data/locations"), { recursive: true });
    fs.mkdirSync(path.join(root, "data/campaign"), { recursive: true });
    fs.mkdirSync(path.join(root, "reviews/plot-2.0/ledger"), { recursive: true });
    for (const id of ["the-ferry-terminal", "the-city-station", "the-old-pier"]) fs.writeFileSync(path.join(root, `data/locations/${id}.json`), "{}");
    fs.writeFileSync(path.join(root, "reviews/plot-2.0/ledger/places.md"), [
      "# Places", "",
      "## at-ferry-terminal · The ferry terminal", "meant: Where the ferry comes in on the road in (B1.C1.E1.S2, B1.C1.E1.S11).", "map: the-ferry-terminal (The ferry terminal), the live map's place there", "status: valid", "",
      "## at-city-station · The city station", "meant: Where the train comes in (B1.C1.E1.S21).", "map: the-city-station (The city station)", "status: valid", "",
      "## at-old-pier · The old pier", "meant: A pier (B1.C1.E1.S2).", "map: the-old-pier (The old pier)", "status: to check", "",
    ].join("\n"));
    const site = (scenes) => fs.writeFileSync(path.join(root, "data/campaign/scene-set.json"), JSON.stringify({ scenes }));

    site([{ id: "b1c1e1s2-ferry", locationRef: "the-ferry-terminal" }]);
    assert.deepEqual(checkPlaces({ root, world: [], scenes: [] }), [], "an adopted place whose record cites the scene passes, with no canon/world file");

    site([{ id: "b1c1e1s2-train", locationRef: "the-city-station" }]);
    const s21 = checkPlaces({ root, world: [], scenes: [] });
    assert.equal(s21.length, 1);
    assert.match(s21[0].message, /does not cite B1\.C1\.E1\.S2/, "S21 is not S2");

    site([{ id: "b1c1e1s2-pier", locationRef: "the-old-pier" }]);
    assert.match(checkPlaces({ root, world: [], scenes: [] })[0].message, /"to check", not valid or off the map/);

    site([{ id: "b1c1e1s2-ferry", locationRef: "the-ferry-terminal" }, { id: "b1c1e1s2-lorry", locationRef: "nowhere-in-the-store" }]);
    fs.writeFileSync(path.join(root, "data/locations/nowhere-in-the-store.json"), "{}");
    const unknown = checkPlaces({ root, world: [{ id: "nowhere-in-the-store", kind: "place" }], scenes: [] });
    assert.equal(unknown.length, 1, "an unknown place fails, and a canon file does not rescue a 2.0 scene");
    assert.match(unknown[0].message, /b1c1e1s2-lorry \(B1\.C1\.E1\.S2\).*no record of reviews\/plot-2\.0\/ledger\/places\.md stands at nowhere-in-the-store/);

    site([{ id: "e1-x", locationRef: "the-ferry-terminal" }]);
    assert.match(checkPlaces({ root, world: [], scenes: [] })[0].message, /canon\/world\/the-ferry-terminal\.md/, "anything not 2.0 keeps the canon rule");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("taking the import back removes its facts, the places it made and its record, and nothing else", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "undo-"));
  try {
    fs.mkdirSync(path.join(root, "canon/world"), { recursive: true });
    fs.mkdirSync(path.join(root, "canon/decisions"), { recursive: true });
    const mine = { id: "a.new", key: "npc:a.new", text: "Mine.", known: "nobody" };
    const person = "# A\nkind: person\n\n## a.old\nOld.\nstatus: decided · source: D001 · known: some · told: start\n";
    fs.writeFileSync(path.join(root, "canon/world/a.md"), addPencilFacts(person, [mine]));
    fs.writeFileSync(path.join(root, "canon/world/hall.md"), newPlaceFile({ id: "hall", title: "Hall", facts: [{ id: "hall.what-it-is", key: "loc:hall.summary", text: "A hall.", known: "everyone" }] }));
    fs.writeFileSync(path.join(root, "canon/decisions/D099.md"), "# D099\n");
    assert.deepEqual(undo(root), { facts: 2, files: 1 });
    const w = parseWorld(fs.readFileSync(path.join(root, "canon/world/a.md"), "utf8"), "a");
    assert.deepEqual(w.facts.map((f) => f.id), ["a.old"], "only the imported fact went");
    assert.ok(!fs.existsSync(path.join(root, "canon/world/hall.md")), "the place the import made is gone");
    assert.ok(!fs.existsSync(path.join(root, "canon/decisions/D099.md")), "and so is the record");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a scene's npcRef stands for the entity its NPC file links to, or an entity of the same id", () => {
  const m = { world: [{ id: "section-officer" }, { id: "night-regulars" }, { id: "hulda-brack" }], npcCanon: new Map([["vetch-file", "section-officer"], ["kazue", "night-regulars.kazue"], ["lost", "no-such-entity"]]) };
  assert.equal(npcEntity(m, "vetch-file"), "section-officer");
  assert.equal(npcEntity(m, "kazue"), "night-regulars", "a person inside a group stands for the group");
  assert.equal(npcEntity(m, "hulda-brack"), "hulda-brack", "no file, but an entity of the same id");
  assert.equal(npcEntity(m, "lost"), null);
  assert.equal(npcEntity(m, "nobody"), null);
});

test("REAL DATA: the story check has no errors, and its notes are few enough to read", () => {
  const problems = checkModel(loadModel());
  assert.deepEqual(problems.filter((p) => p.level === "error"), []);
  assert.ok(problems.filter((p) => p.level === "warn").length < 40, "the notes say something again");
});

// 2 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/story/old-stores.test.mjs.
