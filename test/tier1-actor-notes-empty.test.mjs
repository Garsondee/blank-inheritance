// data/campaign/actor-notes.json is kept empty (D189, the canon cut, 26 November 2026): every NPC's Actor sheet takes its blurb
// live from its own data/npcs file (core/actor-notes.mjs#npcBlurb, through #sheetEntry and #sheetNotes). These prove the
// emptying changes nothing in her world. For every NPC file, three things are the same with the emptied file as with the file as
// it stood that morning (test/fixtures/actor-notes/2026-11-26-before-the-canon-cut.json, a byte copy of it): the Actor the world
// sync builds, its source hash (so the sync's own skip-by-hash rewrites no Actor), and the rows the Approvals Desk shows.
//
// That morning's file held, for every person it listed, exactly the blurb the old build made from their file's role and
// affiliation, and nothing else: no 2.0 person has a canon link. An NPC file changed since would have had its blurb rebuilt by
// that build too, so each comparison is with that morning's entry, its blurb rebuilt the same way. For a file unchanged since,
// that is the entry exactly as it was (all 21 of them on the day the file was emptied).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { npcBlurb, sheetEntry, sheetNotes } from "../module/blank-inheritance/scripts/core/actor-notes.mjs";
import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";
import { contentHash } from "../module/blank-inheritance/scripts/core/ids.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const before = read("test/fixtures/actor-notes/2026-11-26-before-the-canon-cut.json").npcs;
const now = read("data/campaign/actor-notes.json");
const npcs = fs.readdirSync(path.join(ROOT, "data", "npcs")).filter((f) => f.endsWith(".json")).sort().map((f) => read(`data/npcs/${f}`));

/** That morning's entry for a person, as the old build would hold it for their file now; null if the file did not list them. */
function wasEntry(source) {
  const was = before[source.id];
  return was ? { ...was, blurb: npcBlurb(source) } : null;
}
/** The entry the world sync builds and hashes a person from now (foundry/sync.mjs#runRealNpcCase). */
const nowEntry = (source) => sheetEntry(source, now.npcs[source.id] ?? null);
const listed = npcs.filter((source) => before[source.id]);

test("the file is kept empty on purpose, and says why, pointing at the canon cut", () => {
  assert.deepEqual(now.npcs, {});
  assert.match(now.$comment, /^KEPT EMPTY ON PURPOSE since 26 November 2026 \(D189, the canon cut\)\./);
  assert.match(now.$comment, /takes its blurb live from its own data\/npcs file/);
  assert.match(now.$comment, /Do not refill it/);
});

test("that morning's file held only blurbs, for NPC files that still exist, so the proof below covers every person it listed", () => {
  assert.ok(listed.length > 0, "the people the file listed are still NPC files");
  for (const [id, entry] of Object.entries(before)) {
    assert.deepEqual(Object.keys(entry), ["blurb"], `${id}: a blurb and nothing else (no canon fact)`);
    assert.ok(npcs.some((n) => n.id === id), `${id} is still an NPC file`);
  }
});

test("for every NPC file the file listed, the world sync builds the same Actor from the emptied file (foundry/sync.mjs#runRealNpcCase)", async () => {
  for (const source of listed) {
    assert.deepEqual(nowEntry(source), wasEntry(source), `${source.id}: the entry the sync uses now is the one the file held`);
    assert.deepEqual(await buildNpcActorData(source, { notes: nowEntry(source) }), await buildNpcActorData(source, { notes: wasEntry(source) }), `${source.id}: the same Actor`);
  }
});

test("for every NPC file the file listed, the source hash is the same, so the sync's skip-by-hash writes nothing", async () => {
  for (const source of listed) {
    // What the sync stored before: contentHash(notes ? { source, notes } : source), with that morning's entry as `notes`.
    const stored = await contentHash({ source, notes: wasEntry(source) });
    assert.equal(await contentHash({ source, notes: nowEntry(source) }), stored, `${source.id}: the same hash, so shouldSkip holds`);
  }
});

test("for every NPC file, the Approvals Desk shows the same rows (foundry/approvals-desk.mjs#renderSheetRows renders sheetNotes)", () => {
  for (const source of npcs) {
    assert.deepEqual(sheetNotes(source, now.npcs[source.id] ?? null), sheetNotes(source, wasEntry(source)), source.id);
  }
});

test("the world sync builds and hashes every person through sheetEntry, so no hash depends on the file listing them", () => {
  const src = fs.readFileSync(path.join(ROOT, "module", "blank-inheritance", "scripts", "foundry", "sync.mjs"), "utf8");
  assert.match(src, /const entry = sheetEntry\(source, notes\);\n\s+const data = await buildNpcActorData\(source, \{ tokenImage, portraitImage, notes: entry, relink \}\);/);
  assert.match(src, /const hash = await contentHash\(\{ source, notes: entry \}\);/);
  assert.doesNotMatch(src, /contentHash\(notes \? \{ source, notes \} : source\)/, "the hash no longer changes with the file's listing");
});

test("a person added later, never listed, is built from their own blurb, as every person now is; a real entry is used as it is", () => {
  const source = { id: "someone-new", role: "Clerk", affiliation: "directorate" };
  assert.deepEqual(sheetEntry(source, null), { blurb: npcBlurb(source) });
  const given = { blurb: "Given", settled: [] };
  assert.equal(sheetEntry(source, given), given);
});
