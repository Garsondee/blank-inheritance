// The GM's notepad: end-of-session notes, and End the session (design/session-notes.md, bd bi-lfb.13, C117).
// Ingram: "a big notepad for me to record lots of information in for you ... and probably a button to let me end the
// session once I take all the notes at the end about what players are wanting to do next and their thoughts."
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  MAX_ENDED,
  emptyNotes,
  endEvening,
  eveningId,
  eveningRecord,
  idFromFilename,
  normalizeNotes,
  notesExport,
  notesFilename,
  notesMarkdown,
  validateNotesFile,
  writeNotes
} from "../module/blank-inheritance/scripts/core/session-notes.mjs";
import { KEPT_SETTINGS, RESET_SETTINGS } from "../module/blank-inheritance/scripts/core/admin.mjs";
import { bringHome } from "../tools/session-notes/home.mjs";
import { folderInbox } from "../tools/scene-edits/inbox.mjs";

const T0 = "2026-11-25T19:00:00.000Z";
const T1 = "2026-11-25T22:41:00.000Z";
const NOTES = "They want to go back to the drain.\nMitsu's player thinks Seki is lying.";

test("saving: her first word begins the evening, named by its date; each save keeps her text exactly", () => {
  const n0 = emptyNotes();
  assert.equal(writeNotes(n0, "   ", { nowIso: T0 }), n0, "an empty box begins nothing");
  const n1 = writeNotes(n0, "They", { nowIso: T0 });
  assert.deepEqual(n1.current, { id: "2026-11-25", text: "They", startedAt: T0, updatedAt: T0, endedAt: null });
  const n2 = writeNotes(n1, NOTES, { nowIso: T1 });
  assert.equal(n2.current.text, NOTES);
  assert.equal(n2.current.startedAt, T0);
  assert.equal(n2.current.updatedAt, T1);
  assert.equal(writeNotes(n2, NOTES, { nowIso: T1 }), n2, "the same text again changes nothing");
  assert.equal(writeNotes(n2, "", { nowIso: T1 }).current.text, "", "she may clear her own box");
});

test("the reload: the store survives a round trip whole, and anything strange is an empty notepad", () => {
  const saved = writeNotes(emptyNotes(), NOTES, { nowIso: T0 });
  assert.deepEqual(normalizeNotes(JSON.parse(JSON.stringify(saved))), saved);
  for (const bad of [null, "x", {}, { version: 9 }, { version: 1, current: { id: 3 }, ended: "no" }]) {
    assert.deepEqual(normalizeNotes(bad).ended, []);
  }
  assert.equal(normalizeNotes({ version: 1, current: { id: 3 } }).current, null);
});

test("ending the session: stamps the end, keeps the evening, empties the box, and changes nothing else", () => {
  const before = writeNotes(emptyNotes(), NOTES, { nowIso: T0 });
  const { notes, ended } = endEvening(before, { nowIso: T1 });
  assert.equal(ended.endedAt, T1);
  assert.equal(ended.text, NOTES);
  assert.equal(notes.current, null, "the box is empty for the next evening");
  assert.deepEqual(notes.ended, [ended]);
  assert.deepEqual(Object.keys(notes).sort(), ["current", "ended", "version"], "the store is all it touches");
  const next = writeNotes(notes, "Second evening", { nowIso: T1 });
  assert.equal(next.current.id, "2026-11-25-2", "a second evening the same day");
  const empty = endEvening(emptyNotes(), { nowIso: T1 });
  assert.equal(empty.ended.text, "", "an evening with no notes still ends, stamped");
  let many = emptyNotes();
  for (let i = 0; i < MAX_ENDED + 3; i += 1) many = endEvening(many, { nowIso: T1 }).notes;
  assert.equal(many.ended.length, MAX_ENDED);
});

test("an evening's id and file name", () => {
  assert.equal(eveningId("2026-11-25T23:00:00Z", ["2026-11-25", "2026-11-25-2"]), "2026-11-25-3");
  assert.throws(() => eveningId("tonight"));
  assert.equal(notesFilename("2026-11-25-2"), "session-notes-2026-11-25-2.json");
  assert.equal(idFromFilename("session-notes-2026-11-25-2.json"), "2026-11-25-2");
  assert.equal(idFromFilename("book-state-2026-11-25.json"), null);
});

test("the evening's record holds what happened while it ran, and the Book's ticks, endings and rolls", () => {
  const evening = { id: "2026-11-25", text: NOTES, startedAt: T0, endedAt: T1 };
  const log = [
    { at: "2026-11-25T18:00:00.000Z", text: "Before the evening." },
    { at: "2026-11-25T19:30:00.000Z", text: "Live: Intake Medicals.", scene: "Medical" },
    { at: "2026-11-25T23:30:00.000Z", text: "After it ended." }
  ];
  const book = {
    ticks: { s3: { "lever:known-by": "2026-11-25T19:40:00.000Z", "open:say": "2026-11-24T20:00:00.000Z" } },
    endings: { s2: { "lever:old": { note: "last week", at: Date.parse("2026-11-24T20:00:00.000Z") } } },
    results: { "s3/known-by": [{ who: "Ren", degree: "fail", at: Date.parse("2026-11-24T20:00:00.000Z") }, { who: null, degree: "success", at: Date.parse("2026-11-25T19:41:00.000Z") }] },
    flags: { x: {} }
  };
  const record = eveningRecord(evening, { log, book });
  assert.deepEqual(record.log.map((l) => l.text), ["Live: Intake Medicals."]);
  assert.deepEqual(Object.keys(record).sort(), ["endings", "log", "results", "ticks"]);
  assert.deepEqual(record.ticks, { s3: { "lever:known-by": "2026-11-25T19:40:00.000Z" } }, "only this evening's ticks");
  assert.deepEqual(record.endings, {}, "an earlier evening's note stays with that evening");
  assert.deepEqual(record.results["s3/known-by"].map((r) => r.degree), ["success"]);
  const data = notesExport(evening, record);
  assert.deepEqual(validateNotesFile(data), []);
  const md = notesMarkdown(data);
  assert.ok(md.includes(NOTES), "her notes, word for word");
  assert.match(md, /Live: Intake Medicals\./);
  assert.match(md, /known-by: the table, success/);
  assert.match(notesMarkdown(notesExport({ ...evening, endedAt: null }, record)), /still open/);
});

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "bi-notes-"));
const saveTo = (dir, evening) => writeFileSync(path.join(dir, notesFilename(evening.id)), JSON.stringify(notesExport(evening, { log: [], ticks: {}, endings: {}, results: {} }), null, 2));

test("bringing it home: a dated page to read, the open evening marked, her words to the rants archive once", async () => {
  const storage = tmp();
  const home = tmp();
  const rants = path.join(tmp(), "rants", "Blank Inheritance.md");
  try {
    saveTo(storage, { id: "2026-11-25", text: NOTES, startedAt: T0, updatedAt: T0, endedAt: null });
    writeFileSync(path.join(storage, "book-state-2026-11-25.json"), "{}");
    let r = await bringHome({ inbox: folderInbox(storage), dir: home, rantsPath: rants });
    assert.deepEqual(r.evenings, [{ id: "2026-11-25", state: "new", open: true, toRants: false }]);
    assert.ok(readFileSync(path.join(home, "2026-11-25.md"), "utf8").includes(NOTES));
    assert.equal(existsSync(rants), false, "an open evening is not yet her final word");

    r = await bringHome({ inbox: folderInbox(storage), dir: home, rantsPath: rants });
    assert.equal(r.evenings[0].state, "same");

    saveTo(storage, { id: "2026-11-25", text: NOTES, startedAt: T0, updatedAt: T1, endedAt: T1 });
    r = await bringHome({ inbox: folderInbox(storage), dir: home, rantsPath: rants });
    assert.deepEqual(r.evenings, [{ id: "2026-11-25", state: "updated", open: false, toRants: true }]);
    const archive = readFileSync(rants, "utf8");
    assert.match(archive, /## 2026-11-25 · end-of-session notes/);
    assert.ok(archive.includes("> They want to go back to the drain.\n> Mitsu's player thinks Seki is lying."), "word for word, quoted");

    r = await bringHome({ inbox: folderInbox(storage), dir: home, rantsPath: rants });
    assert.equal(r.evenings[0].toRants, false, "never appended twice");
    assert.equal(readFileSync(rants, "utf8"), archive);
  } finally {
    for (const d of [storage, home, path.dirname(path.dirname(rants))]) rmSync(d, { recursive: true, force: true });
  }
});

test("bringing it home refuses a broken file, and --no-rants leaves the archive alone", async () => {
  const storage = tmp();
  const home = tmp();
  try {
    writeFileSync(path.join(storage, "session-notes-2026-11-26.json"), "{ not json");
    saveTo(storage, { id: "2026-11-27", text: NOTES, startedAt: T0, updatedAt: T1, endedAt: T1 });
    const r = await bringHome({ inbox: folderInbox(storage), dir: home, rantsPath: null });
    assert.match(r.problems.join(), /session-notes-2026-11-26\.json: not JSON/);
    assert.deepEqual(r.evenings, [{ id: "2026-11-27", state: "new", open: false, toRants: false }]);
  } finally {
    for (const d of [storage, home]) rmSync(d, { recursive: true, force: true });
  }
});

test("a reset never clears her notes", () => {
  assert.ok("sessionNotes" in KEPT_SETTINGS && !RESET_SETTINGS.includes("sessionNotes"));
});

test("the Foundry half: a drawer in the Book, End armed by two presses, and only her notes' setting is written", () => {
  const root = path.resolve(import.meta.dirname, "../module/blank-inheritance");
  const book = readFileSync(path.join(root, "scripts/foundry/book.mjs"), "utf8");
  const hbs = readFileSync(path.join(root, "templates/book/book.hbs"), "utf8");
  const notes = readFileSync(path.join(root, "scripts/foundry/session-notes.mjs"), "utf8");
  assert.match(hbs, /data-drawer="notes"/);
  assert.match(hbs, /textarea name="bi-notes"/);
  assert.match(hbs, /Press again: end the session and save these notes for Claude/);
  assert.match(book, /if \(!this\.#arm\("endSession"\)\) return;/);
  assert.doesNotMatch(book, /DialogV2/, "no modal (PAT-4)");
  assert.match(book, /_preRender[\s\S]{0,300}selectionStart/, "her place in the box survives a redraw");
  const sets = [...notes.matchAll(/game\.settings\.set\(([^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(sets, ["MODULE_ID, SETTING_NOTES, after"], "End the session changes nothing in the world but her notes");
  assert.match(notes, /export const SETTING_NOTES = "sessionNotes"/);
});
