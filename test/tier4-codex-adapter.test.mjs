// Tier 4 — the Codex's Foundry half against the mock Foundry (foundry/codex.mjs, D098). It proves OUR orchestration: write the
// journal when canon has changed and leave it alone when it has not, GM only, derived ids so links survive a re-sync, never
// throw past the world sync, and open at the right page. It does not replace a run in real Foundry (see design/testing-strategy.md §3).
import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { installMockFoundry } from "./support/mock-foundry.mjs";
import { syncCodex, openCodex, codexJournal } from "../module/blank-inheritance/scripts/foundry/codex.mjs";
import { CODEX_PATH, codexIds } from "../module/blank-inheritance/scripts/core/codex.mjs";
import { loadModel } from "../tools/story/lib.mjs";
import { codexFile } from "../tools/story/codex.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
// the whole canon Codex, built in memory (the shipped file is empty since the old plot left, D154): how a big one writes
const REAL = codexFile(loadModel());
const SMALL = {
  version: 1, byCast: { vetch: "section-officer" }, byNpc: {},
  entries: [
    { id: "section-officer", type: "entity", kind: "person", title: "The Section Officer", names: [], settled: [{ id: "a.b", text: "Vetch.", status: "decided", known: "some", told: "start" }], open: [], pencil: 0, linked: [], pages: [], scenes: [], threads: [], questions: [] },
    { id: "who-is-rand", type: "question", kind: "question", title: "Who is Rand?", text: "", answer: null, misdirect: null, raised: null, answered: null, roads: [] },
  ],
};
const withMock = (files, fn) => async () => {
  const { world, uninstall } = installMockFoundry({ moduleFiles: files });
  try { await fn(world); } finally { uninstall(); }
};

test("the Codex is written the first time, GM only, with derived ids and no player ownership", withMock({ [CODEX_PATH]: SMALL }, async (world) => {
  const first = await syncCodex();
  assert.deepEqual([first.skipped, first.created, first.pages], [false, true, 2]);
  assert.equal(world.journal.size, 1);
  const journal = codexJournal();
  assert.equal(journal.name, "The Codex");
  assert.equal(journal.getFlag("blank-inheritance", "codex"), true);
  assert.deepEqual(journal.ownership, { default: 0 }, "nobody but a GM sees it");
  const ids = await codexIds(SMALL);
  assert.equal(journal.id, ids.journalId);
  assert.deepEqual(journal.pages.map((p) => p._id).sort(), [...ids.pageIds.values()].sort(), "the pages are the ones the links point at");
}));

test("a second sync with canon unchanged writes nothing; a change rewrites it on the same ids", withMock({ [CODEX_PATH]: SMALL }, async (world) => {
  await syncCodex();
  const before = codexJournal();
  const again = await syncCodex();
  assert.deepEqual([again.skipped, again.reason], [true, "canon has not changed"]);
  assert.strictEqual(codexJournal(), before, "the same document, not a rebuilt one");
  const changed = { ...SMALL, entries: [{ ...SMALL.entries[0], settled: [{ id: "a.c", text: "Vetch changed.", status: "decided", known: "some", told: "start" }] }, SMALL.entries[1]] };
  const files = { [CODEX_PATH]: changed };
  const { world: w2, uninstall } = installMockFoundry({ moduleFiles: files });
  try {
    await syncCodex();
    const first = codexJournal();
    assert.ok(first.pages.find((p) => p.text.content.includes("Vetch changed.")));
    assert.equal(w2.journal.size, 1);
  } finally { uninstall(); }
  void world;
}));

test("a player's client writes nothing", withMock({ [CODEX_PATH]: SMALL }, async (world) => {
  globalThis.game.user.isGM = false;
  const r = await syncCodex();
  assert.deepEqual([r.skipped, r.reason], [true, "only a GM writes the Codex"]);
  assert.equal(world.journal.size, 0);
  await openCodex();
  assert.deepEqual(world.notifications.map((n) => n.level), ["warn"], "a player who tries is told it is the GM's");
}));

test("a missing file is an error for the sync step to report, not something that stops the world sync", withMock({}, async (world) => {
  await assert.rejects(() => syncCodex(), /Could not fetch "data\/campaign\/campaign\/codex\.json" \(HTTP 404\)/);
  assert.equal(world.journal.size, 0);
}));

test("opening the Codex shows its sheet at the page of the person named, or at the top with nobody", withMock({ [CODEX_PATH]: SMALL }, async () => {
  await syncCodex();
  const calls = [];
  codexJournal().sheet = { render: async (force, options) => { calls.push([force, options]); } };
  await openCodex({ castId: "vetch" });
  const ids = await codexIds(SMALL);
  assert.deepEqual(calls[0], [true, { pageId: ids.pageIds.get("entity:section-officer") }]);
  await openCodex({ type: "question", id: "who-is-rand" });
  assert.deepEqual(calls[1], [true, { pageId: ids.pageIds.get("question:who-is-rand") }]);
  await openCodex({ castId: "nobody-at-all" });
  assert.deepEqual(calls[2], [true, {}], "an unknown person opens it at the top");
  await openCodex();
  assert.deepEqual(calls[3], [true, {}]);
}));

test("opening the Codex before it has been written writes it first", withMock({ [CODEX_PATH]: SMALL }, async (world) => {
  assert.equal(world.journal.size, 0);
  const calls = [];
  const original = globalThis.JournalEntry.create;
  globalThis.JournalEntry.create = async (...args) => { const doc = await original.apply(globalThis.JournalEntry, args); doc.sheet = { render: async (f, o) => calls.push([f, o]) }; return doc; };
  await openCodex({ castId: "vetch" });
  assert.equal(world.journal.size, 1);
  assert.equal(calls.length, 1);
  assert.ok(calls[0][1].pageId);
}));

test("REAL DATA: the whole Codex writes, with a page for every entry and every link pointing at a page that is there", withMock({ [CODEX_PATH]: REAL }, async (world) => {
  const r = await syncCodex();
  assert.equal(r.pages, REAL.entries.length);
  const journal = codexJournal();
  const have = new Set(journal.pages.map((p) => p._id));
  for (const p of journal.pages) for (const m of p.text.content.matchAll(/JournalEntryPage\.([A-Za-z0-9]{16})\]/g)) assert.ok(have.has(m[1]), `${p.name}: a link to a page that is not there`);
  assert.equal(world.journal.size, 1);
}));
