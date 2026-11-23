// The record of the six (bd bi-a67.22, found by the QA Agent in E0's first proof): the Induction's answers get a GM-only
// page per recruit, opened from E0's card, and later pages read them back by their headings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RECORD_FIELDS, RECORD_SOURCE_ID, TOGETHER_TITLE, readRecord, recordPageHtml, recordPagesToMake } from "../../module/blank-inheritance/scripts/core/record-of-six.mjs";
import { orphanedSyncedDocuments } from "../../module/blank-inheritance/scripts/core/world-sync.mjs";
import { readBook } from "../../tools/book/build.mjs";
import { TOOLS } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("a page per player, named by their recruit, and one for the six together, made only once", () => {
  const players = [{ id: "u1", name: "Kim", character: "Aiko" }, { id: "u2", name: "Sam", character: null }];
  const first = recordPagesToMake(players);
  assert.deepEqual(first.map((p) => [p.kind, p.name]), [["recruit", "Aiko"], ["recruit", "Sam"], ["together", TOGETHER_TITLE]]);
  assert.deepEqual(recordPagesToMake(players, new Set(["u1", "u2"]), true), [], "nothing is made twice, so nothing she wrote is overwritten");
  const late = recordPagesToMake([...players, { id: "u3", name: "Lee", character: "Ren" }], new Set(["u1", "u2"]), true);
  assert.deepEqual(late.map((p) => p.name), ["Ren"], "a player who joined later gets a page");
  // The six together stays the last page, whenever a recruit's page is added (the QA Agent, 2026-11-23).
  const together = first.find((p) => p.kind === "together");
  assert.ok([...first.filter((p) => p.kind === "recruit"), ...late].every((p) => p.sort < together.sort));
  assert.ok(late[0].sort > first[1].sort, "a late page comes after the pages made before it");
});

test("every field of the rule has a heading, and what the GM writes under it is read back, hints left out", () => {
  const blank = recordPageHtml();
  for (const f of RECORD_FIELDS) assert.ok(blank.includes(`<h3>${f.label}</h3>`), f.label);
  assert.deepEqual(Object.values(readRecord(blank)), RECORD_FIELDS.map(() => ""), "an empty page reads as empty");
  const filled = blank.replace("<h3>Road in</h3><p><em>The ferry, a lorry, the tram or the train, or the letter on the mat at home.</em></p><p></p>", "<h3>Road in</h3><p><em>The ferry, a lorry, the tram or the train, or the letter on the mat at home.</em></p><p>The ferry, &amp; seasick.</p>").replace("<h3>Hope</h3>", "<h3> hope </h3>");
  const record = readRecord(filled.replace("<h3> hope </h3><p><em>What they hope for here.</em></p><p></p>", "<h3> hope </h3><p>To fly a Frame.</p>"));
  assert.equal(record.road, "The ferry, & seasick.");
  assert.equal(record.hope, "To fly a Frame.", "a heading matches by its words, case and spacing aside");
  assert.equal(record.fear, "");
});

test("the record is never retired by the world sync: it is not synced content", () => {
  const doc = { sourceId: RECORD_SOURCE_ID, sourceHash: undefined, name: "The record of the six" };
  assert.deepEqual(orphanedSyncedDocuments([doc], new Set()), []);
});

test("E0's four questions card opens it, and the Book opens it as a GM-only journal", async () => {
  assert.ok(TOOLS.includes("record-of-the-six"));
  const { books } = await readBook();
  const lever = books.flatMap((b) => b.scenes).find((s) => s.id === "e0-the-induction")?.levers.find((l) => l.id === "four-questions");
  assert.equal(lever?.tool, "record-of-the-six");
  const book = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "foundry", "book.mjs"), "utf8");
  assert.match(book, /lever\?\.tool === "record-of-the-six"\) \{[\s\S]*?openRecordOfSix\(\)/);
  const foundry = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "foundry", "record-of-six.mjs"), "utf8");
  assert.match(foundry, /ownership: \{ default: CONST\.DOCUMENT_OWNERSHIP_LEVELS\.NONE \}/, "players never see it");
  assert.match(foundry, /if \(!game\.user\.isGM\) return null;/);
});
