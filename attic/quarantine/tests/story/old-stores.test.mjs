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

test("REAL DATA: the old stores are all in canon: every line has a fact or a reason, and a second import finds nothing to add", () => {
  const { keys, missing } = coverage(model, ROOT);
  assert.ok(keys.length >= 140, `${keys.length} old-store lines`);
  assert.deepEqual(missing, [], "every line of the old stores is accounted for");
  const again = plan(model, ROOT);
  assert.equal(again.places.length, 0, "no place is left to add");
  assert.equal(again.facts.length, 0, "no fact is left to add");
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

test("REAL DATA: every place the story uses is a place in canon, and the ones the import made carry the location file's lore", () => {
  const used = usedLocations(ROOT, { scenes: model.scenes });
  assert.ok(used.size >= 25, `${used.size} places in use`);
  const places = new Set(model.world.filter((e) => e.kind === "place").map((e) => e.id));
  assert.deepEqual([...used.keys()].filter((id) => !places.has(id)), []);
  assert.deepEqual(checkPlaces(model), []);
  const hall = model.world.find((e) => e.id === "long-hall");
  assert.equal(hall.kind, "place");
  assert.ok(hall.facts.some((f) => /canteen/i.test(f.text)));
  assert.ok(!model.world.flatMap((e) => e.facts).some((f) => f.source.includes(IMPORT_RECORD) && /data\/npcs\/|LEDGER|design\/haunts/.test(f.text)), "no pointer at an old document came in");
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
