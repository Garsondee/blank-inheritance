// The attitude ledger (core/attitudes.mjs, tools/attitudes/attitudes.mjs; design/npc-agent.md "Attitudes"; Ingram 2026-11-22):
// one record of where each person stands with the group, changed in the GM Book and from the repo.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { applyAttitudeRequests, buildCastIndex, foldLegacyAttitudes, newRequest, recordAttitude, resolvePerson, standings, stepOf } from "../module/blank-inheritance/scripts/core/attitudes.mjs";
import { emptyBookState, normalizeBookState, setAttitude, shiftAttitude, MAX_ATTITUDE_LOG } from "../module/blank-inheritance/scripts/core/book/state.mjs";
import { addRequest, localCastIndex, logText, newestState, standingsText } from "../tools/attitudes/attitudes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");

const INDEX = buildCastIndex([
  { cast: [{ id: "vetch", name: "Section Officer Vetch", npc: "section-officer", start: "indifferent" }, { id: "wren", name: "Wren Ashida", npc: "comms-officer", start: "friendly" }] },
  { scenes: [{ regulars: [{ id: "kazue", name: "Kazue Tsurumi", npc: "kazue", start: "indifferent" }] }] }
]);

test("a person is found by their cast id or their data file, and stands at their start until moved", () => {
  assert.equal(resolvePerson(INDEX, "section-officer"), "vetch");
  assert.equal(resolvePerson(INDEX, "vetch"), "vetch");
  assert.equal(resolvePerson(INDEX, "a-stranger"), "a-stranger", "someone the Book does not know keeps their own id");
  const s = emptyBookState();
  assert.equal(stepOf(s, INDEX, "comms-officer"), "friendly");
  assert.equal(stepOf(s, INDEX, "a-stranger"), "indifferent");
});

test("every change is logged with who made it, why and from where; nothing is logged when nothing moves", () => {
  let s = recordAttitude(emptyBookState(), INDEX, "section-officer", { to: "friendly", why: "they found his pen", by: "gm", where: "the-canteen", at: "t1" });
  assert.equal(s.attitudes.vetch, "friendly");
  assert.deepEqual(s.attitudeLog, [{ at: "t1", person: "vetch", name: "Section Officer Vetch", from: "indifferent", to: "friendly", why: "they found his pen", by: "gm", where: "the-canteen" }]);
  s = recordAttitude(s, INDEX, "vetch", { shift: 5, by: "haunt", at: "t2" });
  assert.equal(s.attitudes.vetch, "helpful", "a shift stops at the top");
  assert.equal(recordAttitude(s, INDEX, "vetch", { to: "helpful" }), s, "no move, no entry");
  assert.throws(() => recordAttitude(s, INDEX, "vetch", { to: "smitten" }), /hostile, unfriendly/);
  // the Book's own outcomes go through the same log
  const out = shiftAttitude(emptyBookState(), "wren", -1, { wren: { name: "Wren Ashida", start: "friendly" } }, { at: "t3", by: "outcome", why: "a lie found out" });
  assert.deepEqual(out.attitudeLog.at(-1), { at: "t3", person: "wren", name: "Wren Ashida", from: "friendly", to: "indifferent", why: "a lie found out", by: "outcome", where: null });
});

test("the log is capped, and an old saved state without it reads as empty", () => {
  let s = emptyBookState();
  for (let i = 0; i < MAX_ATTITUDE_LOG + 10; i++) s = setAttitude(s, "vetch", i % 2 ? "friendly" : "unfriendly", { at: `t${i}` });
  assert.equal(s.attitudeLog.length, MAX_ATTITUDE_LOG);
  const old = normalizeBookState({ version: 1, attitudes: { vetch: "friendly" } });
  assert.deepEqual([old.attitudeLog, old.attitudeRequests, old.attitudes.vetch], [[], [], "friendly"]);
});

test("the repo's requests are applied once each; a bad one is refused once and reported", () => {
  const requests = [
    { id: "r1", person: "section-officer", to: "friendly", why: "returned his ledger" },
    { id: "r2", person: "wren", shift: -2, why: "they read her mail" },
    { id: "r3", person: "vetch", to: "smitten", why: "typo" },
    { id: "r4", person: "vetch", why: "neither" }
  ];
  const first = applyAttitudeRequests(emptyBookState(), requests, INDEX, { at: "t" });
  assert.deepEqual(first.applied.map((a) => [a.id, a.person, a.from, a.to]), [["r1", "vetch", "indifferent", "friendly"], ["r2", "wren", "friendly", "unfriendly"]]);
  assert.deepEqual(first.refused.map((r) => r.id), ["r3", "r4"]);
  assert.deepEqual(first.state.attitudeRequests, ["r1", "r2", "r3", "r4"]);
  assert.equal(first.state.attitudeLog.every((e) => e.by === "claude"), true);
  const again = applyAttitudeRequests(first.state, requests, INDEX);
  assert.deepEqual([again.applied, again.refused], [[], []], "a second sync changes nothing");
  assert.equal(again.state, first.state);
});

test("the older stores are folded in once: the latest haunt change wins, the ledger is never overwritten", () => {
  const places = {
    "the-bathhouse": { attitudes: { kazue: "friendly" }, history: [{ regular: "kazue", to: "friendly", at: "2026-10-04T11:00:00Z" }] },
    "the-crew-mess": { attitudes: { kazue: "unfriendly" }, history: [{ regular: "kazue", to: "unfriendly", at: "2026-10-05T09:00:00Z" }] }
  };
  const { state, taken } = foldLegacyAttitudes(emptyBookState(), INDEX, { places, actorFlags: { "section-officer": "hostile" } });
  assert.deepEqual(taken.map((t) => [t.person, t.step]), [["kazue", "unfriendly"], ["vetch", "hostile"]]);
  assert.equal(state.attitudeLog.every((e) => e.by === "migration"), true);
  const again = foldLegacyAttitudes(state, INDEX, { places, actorFlags: { "section-officer": "helpful" } });
  assert.deepEqual(again.taken, [], "a person the ledger has recorded keeps their ledger step");
  const atStart = foldLegacyAttitudes(emptyBookState(), INDEX, { places: { p: { attitudes: { kazue: "indifferent" } } } });
  assert.deepEqual(atStart.taken, [], "a copy that only says where they started adds nothing");
});

test("standings and a new request", () => {
  const s = recordAttitude(emptyBookState(), INDEX, "vetch", { to: "unfriendly", why: "w", at: "t" });
  const rows = standings(s, INDEX);
  assert.deepEqual(rows.find((r) => r.id === "vetch"), { id: "vetch", name: "Section Officer Vetch", npc: "section-officer", start: "indifferent", step: "unfriendly", moved: true, last: s.attitudeLog[0] });
  assert.equal(rows.find((r) => r.id === "wren").moved, false);
  const r1 = newRequest([], { person: "vetch", to: "friendly", why: "x", at: "2026-11-22T21:00:00.000Z" });
  assert.equal(r1.id, "20261122T210000-1");
  assert.equal(newRequest([r1], { person: "vetch", shift: 1, why: "y", at: "2026-11-22T21:00:00.000Z" }).id, "20261122T210000-2");
  assert.throws(() => newRequest([], { person: "vetch", why: "z" }), /to\) or how far/);
});

test("the command writes a request the core accepts, and reads a state back from a storage folder", async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "attitudes-"));
  try {
    const file = path.join(dir, "attitude-requests.json");
    // a fixture Book in a scratch root (the real one is empty since the old plot left, D154, 2026-11-23)
    mkdirSync(path.join(dir, "data", "book"), { recursive: true });
    writeFileSync(path.join(dir, "data", "book", "c9e9.json"), JSON.stringify({ cast: [{ id: "vetch", name: "Section Officer Vetch", npc: "section-officer", start: "indifferent" }] }));
    const index = localCastIndex(dir);
    assert.ok(index.byId.vetch && index.byNpc["section-officer"] === "vetch", "the Book's built data has its cast");
    const r = addRequest({ person: "section-officer", to: "friendly", why: "found his pen", at: "2026-11-22T21:00:00.000Z" }, { file, index });
    assert.equal(r.person, "vetch");
    assert.throws(() => addRequest({ person: "nobody-at-all", to: "friendly", why: "x" }, { file, index }), /nobody called/);
    assert.throws(() => addRequest({ person: "vetch", to: "friendly" }, { file, index }), /say why/);
    const requests = JSON.parse(readFileSync(file, "utf8")).requests;
    const { state } = applyAttitudeRequests(emptyBookState(), requests, index, { at: "t" });
    writeFileSync(path.join(dir, "book-state-2026-11-22.json"), JSON.stringify({ savedAt: "t", state }));
    writeFileSync(path.join(dir, "book-state-2026-11-01.json"), JSON.stringify({ savedAt: "old", state: emptyBookState() }));
    const { folderInbox } = await import("../tools/scene-edits/inbox.mjs");
    const found = await newestState(folderInbox(dir));
    assert.equal(found.name, "book-state-2026-11-22.json", "the newest day's copy");
    assert.match(standingsText(found.state, index), /\* Section Officer Vetch\s+friendly/);
    assert.match(logText(found.state, "section-officer", index), /indifferent -> friendly {2}by claude: found his pen/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the requests file ships with the campaign data at the path the module reads", async () => {
  const { SYNCED_CAMPAIGN_DIRS } = await import("../tools/module-sync/stage-campaign-data.mjs");
  assert.ok(SYNCED_CAMPAIGN_DIRS.includes("campaign"));
  assert.ok(existsSync(path.join(repo, "data/campaign/attitude-requests.json")));
  const ledger = readFileSync(path.join(repo, "module/blank-inheritance/scripts/foundry/attitude-ledger.mjs"), "utf8");
  assert.match(ledger, /REQUESTS_PATH = "data\/campaign\/campaign\/attitude-requests\.json"/, "data/campaign/* lands under the doubled campaign/campaign/ path");
  const sync = readFileSync(path.join(repo, "module/blank-inheritance/scripts/foundry/world-sync.mjs"), "utf8");
  assert.match(sync, /foldLegacyAttitudeStores\(\)/);
  assert.match(sync, /applyRepoAttitudeRequests\(\)/);
});

test("every attitude writer in the module goes through the ledger", () => {
  const read = (p) => readFileSync(path.join(repo, "module/blank-inheritance/scripts", p), "utf8");
  const haunts = read("foundry/runner-rest-deck.mjs");
  assert.match(haunts, /attitudes: \{\} \} \}\);/, "a place no longer stores a regular's step");
  assert.match(haunts, /updateBook\(\(s\) => setBookAttitude\(s, regularId, entry\.to/);
  const card = read("foundry/character-card.mjs");
  assert.match(card, /recordAttitudeChange\(sourceId, target\.dataset\.attitude, \{ by: "card"/);
  assert.match(card, /attitudeNow\(sourceId\)/);
});

test("the log keeps an ISO time and where they stood before, as the GM Book's own button calls it (found live)", () => {
  const s = setAttitude(emptyBookState(), "vetch", "friendly", { at: Date.UTC(2026, 10, 22, 21, 0, 0), scene: "c1e1-assembly", name: "Vetch", why: "the GM's call", by: "gm", from: "indifferent" });
  assert.deepEqual(s.attitudeLog[0], { at: "2026-11-22T21:00:00.000Z", person: "vetch", name: "Vetch", from: "indifferent", to: "friendly", why: "the GM's call", by: "gm", where: "c1e1-assembly" });
  const book = readFileSync(path.join(repo, "module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");
  assert.match(book, /setAttitude\(s, target\.dataset\.personId, target\.dataset\.step, \{[^}]*by: "gm", from: person\?\.start \?\? "indifferent" \}\)/);
});
