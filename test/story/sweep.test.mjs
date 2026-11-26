// The loose documents (tools/story/sweep.mjs, canon/loose.json; design/linked-story.md, D098). Filing rule 2 says the story lives
// in canon alone. This is what keeps it true: every file outside canon that talks about the story has been judged, in writing,
// and a new one cannot appear without a judgement.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { loadModel, ROOT } from "../../tools/story/lib.mjs";
import { sweep, readLedger, unjudged, sweepReport, isCanonCopy, DISPOSITIONS, GENERATED, LEDGER } from "../../tools/story/sweep.mjs";

const model = loadModel();
const found = sweep(model, ROOT);
const ledger = readLedger(ROOT);

test("REAL DATA: every file outside canon that talks about the story has been judged in canon/loose.json", () => {
  assert.deepEqual(unjudged(found, ledger).map((f) => f.file), [], "a new file talks about the story: say what it is in canon/loose.json (pointer, craft, tooling, history, generated, runtime or todo with a card)");
  assert.ok(found.length >= 30, `${found.length} files talk about the story`);
});

test("REAL DATA: the ledger names no file that is gone or no longer talks about the story, and every judgement is one of the allowed", () => {
  const present = new Set(found.map((f) => f.file));
  const stale = Object.keys(ledger.files).filter((f) => !present.has(f));
  assert.deepEqual(stale, [], "a ledger line for a file that no longer needs one: remove it");
  for (const [file, e] of Object.entries(ledger.files)) {
    assert.ok(Object.keys(DISPOSITIONS).includes(e.disposition), `${file}: "${e.disposition}" is not a disposition`);
    assert.ok(e.note && e.note.length > 10, `${file} needs a note saying why`);
  }
});

test("REAL DATA: story still to be moved into canon is only ever left with a card, and there is not much of it", () => {
  const todo = Object.entries(ledger.files).filter(([, e]) => e.disposition === "todo");
  assert.ok(todo.length <= 4, `${todo.length} files hold story that is still to move: that number only goes down`);
  for (const [file, e] of todo) assert.match(e.card || "", /^bi-[a-z0-9]+(\.\d+)?$/, `${file} is a todo with no beads card`);
});

test("REAL DATA: nothing in canon's own tree, the old stores' quarantine or the attic (D189) is swept, and generated copies are not asked about", () => {
  assert.ok(!found.some((f) => /^(canon|quarantine|attic)\//.test(f.file)));
  assert.ok(!found.some((f) => GENERATED.some((re) => re.test(f.file))));
  assert.ok(found.every((f) => f.count >= 6));
  assert.ok(found.every((f, i) => i === 0 || found[i - 1].count >= f.count), "most first");
  assert.equal(LEDGER, "canon/loose.json");
});

test("the report says what each file is, and marks the ones nobody has judged", () => {
  const text = sweepReport(model, ROOT);
  assert.match(text, /files outside canon name six or more/);
  const shown = text.split("\n").filter((l) => /names ·/.test(l));
  assert.ok(shown.length > 0 && shown.every((l) => /\[(pointer|craft|tooling|history|generated|runtime|todo)[: ]/.test(l)), "each file is shown with what the ledger says it is");
  assert.ok(!/NOT JUDGED/.test(text), "nothing is unjudged");
  assert.deepEqual(sweepReport(model, ROOT, { onlyNew: true }).split("\n").filter((l) => l.trim()).length, 1, "only new: just the headline when nothing is new");
});

test("a scene brief or check in data/ that canon holds the same id of is a generated copy: the sweep does not ask about it", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sweep-copy-"));
  try {
    const story = "Kiri works for Manako. Cicada recruits at shows. Vetch and Shucks and Rupiah disagree about the Section Officer and the Mayor.";
    for (const d of ["data/scene-briefs", "data/challenges", "canon/scenes", "canon/challenges"]) fs.mkdirSync(path.join(root, d), { recursive: true });
    fs.writeFileSync(path.join(root, "data/scene-briefs/has-canon.json"), story);
    fs.writeFileSync(path.join(root, "canon/scenes/has-canon.json"), "{}");
    fs.writeFileSync(path.join(root, "data/challenges/has-canon.json"), story);
    fs.writeFileSync(path.join(root, "canon/challenges/has-canon.json"), "{}");
    fs.writeFileSync(path.join(root, "data/scene-briefs/data-only.json"), story);
    const hits = sweep({ world: model.world }, root).map((h) => h.file);
    assert.deepEqual(hits, ["data/scene-briefs/data-only.json"], "only the brief canon does not hold is a home that needs judging");
    assert.equal(isCanonCopy(root, "data/scene-briefs/has-canon.json"), true);
    assert.equal(isCanonCopy(root, "data/challenges/has-canon.json"), true);
    assert.equal(isCanonCopy(root, "data/scene-briefs/data-only.json"), false);
    assert.equal(isCanonCopy(root, "design/anything.md"), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a new document that talks about the story is found, and is unjudged until the ledger says what it is", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sweep-"));
  try {
    fs.mkdirSync(path.join(root, "design"), { recursive: true });
    fs.mkdirSync(path.join(root, "canon"), { recursive: true });
    fs.writeFileSync(path.join(root, "design/new-notes.md"), "Kiri works for Manako. Cicada recruits at shows. Vetch and Shucks and Rupiah disagree about the Section Officer and the Mayor.");
    fs.writeFileSync(path.join(root, "design/few.md"), "Kiri alone is not a story.");
    const fake = { world: model.world };
    const hits = sweep(fake, root);
    assert.deepEqual(hits.map((h) => h.file), ["design/new-notes.md"]);
    assert.ok(hits[0].count >= 6);
    assert.deepEqual(unjudged(hits, readLedger(root)).map((h) => h.file), ["design/new-notes.md"]);
    fs.writeFileSync(path.join(root, "canon/loose.json"), JSON.stringify({ files: { "design/new-notes.md": { disposition: "craft", note: "an example in craft notes" } } }));
    assert.deepEqual(unjudged(hits, readLedger(root)), []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a document in the attic is never swept, however much story it holds (D189)", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sweep-attic-"));
  try {
    const story = "Kiri works for Manako. Cicada recruits at shows. Vetch and Shucks and Rupiah disagree about the Section Officer and the Mayor.";
    fs.mkdirSync(path.join(root, "design"), { recursive: true });
    fs.mkdirSync(path.join(root, "attic/design"), { recursive: true });
    fs.writeFileSync(path.join(root, "design/new-notes.md"), story);
    fs.writeFileSync(path.join(root, "attic/design/old-notes.md"), story);
    assert.deepEqual(sweep({ world: model.world }, root).map((h) => h.file), ["design/new-notes.md"], "what left the house is kept as it was, not judged again");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("the GM Book's pages are never swept, however much story they hold: gm-book/ is skipped as canon/book/ was (D189)", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sweep-book-"));
  try {
    const story = "Kiri works for Manako. Cicada recruits at shows. Vetch and Shucks and Rupiah disagree about the Section Officer and the Mayor.";
    fs.mkdirSync(path.join(root, "design"), { recursive: true });
    fs.mkdirSync(path.join(root, "gm-book/e0"), { recursive: true });
    fs.writeFileSync(path.join(root, "design/new-notes.md"), story);
    fs.writeFileSync(path.join(root, "gm-book/cast.md"), story);
    fs.writeFileSync(path.join(root, "gm-book/e0/01-a-page.md"), story);
    assert.deepEqual(sweep({ world: model.world }, root).map((h) => h.file), ["design/new-notes.md"], "the play text is not canon's to judge");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
