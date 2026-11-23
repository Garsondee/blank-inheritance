// The rig's checks read the GM Book the rig serves, and an empty Book is never a clean bill (bd bi-a67.12 and bi-a67.8,
// design/gm-book.md §16). Found by the QA Agent, 2026-11-23: the leak scan took its GM-only lines from the repo's
// data/book, which since the old plot's retirement lists no episode, and never holds a page still on the line
// (`rig only: yes`) anyway. So `pt probe leak` searched 0 lines and called every seat clean.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { buildBook } from "../../tools/book/build.mjs";
import { isCurrent, rigBook } from "../../tools/playtest/foundry/build.mjs";
import { RunStore } from "../../tools/playtest/hub/store.mjs";
import { Hub } from "../../tools/playtest/hub/ops.mjs";
import { MODULE_DIR, RIG_BOOK_DIR } from "../../tools/playtest/paths.mjs";

const SECRET = "The sample officer has never been to the stores at all.";

const EPISODE = `---
id: t1
title: Test One
number: 1
---

The point: A test episode for the rig's own checks.
`;

const LIVE = `---
id: t1-live
title: The Live Page
shape: quiet
---

The point: A page that is live.

## Open
> A quiet room.

## Landings
### Done {#live-done}
looks like: It is done.
told: It was done.

### Not done {#live-not-done}
looks like: It is not.
told: It was not.
`;

const ON_THE_LINE = `---
id: t1-on-the-line
title: The Page on the Line
shape: quiet
rig only: yes
---

The point: A page still on the line, with a secret.

## Open
> A second room.

## Secrets
- ${SECRET}

## Landings
### Done {#line-done}
looks like: It is done.
told: It was done.

### Not done {#line-not-done}
looks like: It is not.
told: It was not.
`;

const roots = [];
test.after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});
const tmp = () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pt-rig-book-"));
  roots.push(dir);
  return dir;
};

/** The fixture Book's pages, and what the live build and the rig build make of them. */
async function fixture() {
  const root = tmp();
  const pages = path.join(root, "pages");
  const put = (rel, text) => {
    mkdirSync(path.dirname(path.join(pages, rel)), { recursive: true });
    writeFileSync(path.join(pages, rel), text);
  };
  put("index.json", JSON.stringify({ episodes: ["t1"] }));
  put("t1/_episode.md", EPISODE);
  put("t1/01-live.md", LIVE);
  put("t1/02-on-the-line.md", ON_THE_LINE);
  const build = (opts) => buildBook({ ...opts, dir: pages, known: {} });
  const live = path.join(root, "live");
  const rig = path.join(root, "rig");
  assert.equal((await build({ outDir: live })).failed, false);
  assert.equal((await build({ rig: true, outDir: rig })).failed, false);
  return { root, build, live, rig };
}

const fakeSeat = (id, role, probed, searched = []) => ({
  id,
  role,
  state: "ready",
  probe: async (name, list = []) => (probed.push(`${id} ${name}`), searched.push(...list), { ui: [], documents: [] }),
  page: { evaluate: async () => ({ state: {}, decks: {}, handouts: [] }) }
});

/** A hub with a run, a GM and two players, reading its Book from `bookDir`. */
function hubWith(bookDir) {
  const dir = tmp();
  const hub = new Hub({ persistToken: false, log: () => {} });
  hub.runDir = dir;
  hub.store = new RunStore({ dir, run: "t", seed: "s" });
  hub.bookDir = bookDir;
  hub.objectivesDir = path.join(dir, "no-objectives");
  const probed = [];
  const searched = [];
  for (const [id, role] of [["GM", "gm"], ["P1", "player"], ["P2", "player"]]) hub.seats.set(id, fakeSeat(id, role, probed, searched));
  return { hub, probed, searched };
}

test("the rig's checks read the Book the rig serves, the pages on the line included, which the live part lacks", async () => {
  const f = await fixture();
  assert.ok(hubWith(f.rig).hub.loadAuthored().canaries.includes(SECRET), "the secret on a page still on the line is searched for");
  assert.ok(!hubWith(f.live).hub.loadAuthored().canaries.includes(SECRET), "the live part of the Book (what data/book holds) does not have it");
});

test("a Book changed since the last look is read again: a page fixed between runs is what the next scan searches", async () => {
  // Found by the QA Agent, 2026-11-23: the hub kept the first Book it read for the whole life of its process.
  const f = await fixture();
  const { hub } = hubWith(f.rig);
  assert.ok(hub.loadAuthored().canaries.includes(SECRET));
  const fixed = "The sample officer keeps the stores key in his left boot.";
  writeFileSync(path.join(f.root, "pages", "t1", "02-on-the-line.md"), ON_THE_LINE.replace(SECRET, fixed));
  assert.equal((await f.build({ rig: true, outDir: f.rig })).failed, false);
  const after = hub.loadAuthored().canaries;
  assert.ok(after.includes(fixed), "the fixed line is searched");
  assert.ok(!after.includes(SECRET), "the old line is not");
  assert.equal(hub.loadAuthored(), hub.loadAuthored(), "an unchanged Book is not read again");
});

test("a Book set by hand (a test's stand-in) is kept as it is", () => {
  const { hub } = hubWith(path.join(tmp(), "not-built"));
  hub.authored = { books: [], items: [], canaries: ["A stand-in GM-only line for a test."] };
  assert.deepEqual(hub.loadAuthored().canaries, ["A stand-in GM-only line for a test."]);
});

test("by default the hub reads the rig's own copy of the module, not the repo's data/book", () => {
  const hub = new Hub({ persistToken: false, log: () => {} });
  assert.equal(hub.loadAuthored().from, RIG_BOOK_DIR);
  assert.equal(RIG_BOOK_DIR, path.join(MODULE_DIR, "data", "campaign", "book"));
});

test("a leak scan with nothing to search calls no seat clean: it files one rig finding, however often it runs", async () => {
  const empty = tmp();
  writeFileSync(path.join(empty, "index.json"), JSON.stringify({ episodes: [] }));
  const { hub, probed } = hubWith(empty);
  const text = await hub.leak();
  assert.match(text, /Searching 0 GM-only strings/);
  assert.match(text, /no seat is called clean/);
  assert.doesNotMatch(text, /no GM-only string found/, "no seat's line says it was found clean");
  assert.deepEqual(probed, [], "no seat is scanned for nothing");
  await hub.leak();
  await hub.autoLeak();
  const rig = hub.store.findings.filter((f) => f.kind === "rig");
  assert.equal(rig.length, 1, "filed once a run");
  assert.match(rig[0].summary, /leak scan had no GM-only line to search/);
});

test("a missing Book is the same: no seat is called clean", async () => {
  const { hub, probed } = hubWith(path.join(tmp(), "not-built"));
  assert.match(await hub.leak(), /Searching 0 GM-only strings/);
  assert.deepEqual(probed, []);
  assert.equal(hub.store.findings.filter((f) => f.kind === "rig").length, 1);
});

test("with the rig's Book, the scan searches its lines on every player seat, and never the GM's", async () => {
  const f = await fixture();
  const { hub, probed, searched } = hubWith(f.rig);
  const text = await hub.leak();
  assert.match(text, /^Searching \d+ GM-only string\(s\)/);
  assert.ok(searched.includes(SECRET), "the rig-only page's secret is searched");
  assert.deepEqual(probed.sort(), ["P1 leak", "P2 leak"]);
  assert.equal(hub.store.findings.filter((f) => f.kind === "rig").length, 0);
});

test("the coverage ledger with nothing to cover files a rig finding too", async () => {
  const empty = tmp();
  writeFileSync(path.join(empty, "index.json"), JSON.stringify({ episodes: [] }));
  const { hub } = hubWith(empty);
  await hub.coverage();
  const rig = hub.store.findings.filter((f) => f.kind === "rig");
  assert.equal(rig.length, 1);
  assert.match(rig[0].summary, /coverage ledger had nothing to cover/);
});

test("pt build lays the whole Book over the copy, and its check counts the Book current only when the copy has it (bi-a67.8)", async () => {
  const f = await fixture();
  const copy = path.join(f.root, "copy");
  const log = () => {};
  const before = await rigBook({ dryRun: true, outDir: copy, build: f.build, log });
  assert.equal(before.ok, true);
  assert.equal(before.current, false, "a copy without the Book is behind");
  assert.deepEqual(before.differs.sort(), ["index.json", "t1.json"]);
  assert.equal(existsSync(copy), false, "a check writes nothing");

  const built = await rigBook({ outDir: copy, build: f.build, log });
  assert.equal(built.current, true);
  assert.match(readFileSync(path.join(copy, "t1.json"), "utf8"), /t1-on-the-line/, "the page on the line is in the copy");
  assert.equal((await rigBook({ dryRun: true, outDir: copy, build: f.build, log })).current, true);

  // The deploy compares the copy with data/book, the live part, so the Book's own files always differ there.
  const deploy = { channels: { module: { sent: [] }, data: { sent: ["book/index.json", "book/t1.json"] } } };
  assert.equal(isCurrent(deploy, [], built), true, "the Book's files are judged by the rig build");
  assert.equal(isCurrent(deploy), false, "without the rig build they would read as behind");
  assert.equal(isCurrent({ channels: { data: { sent: ["book/t1.json", "campaign/scene-set.json"] } } }, [], built), false, "anything else that differs is still behind");
  assert.equal(isCurrent({ channels: { data: { sent: [] } } }, [], { ...built, current: false }), false, "a copy whose Book differs is behind");
});
