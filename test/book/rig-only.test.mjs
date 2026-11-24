// A page still on the line (reviews/plot-2.0/TEAM.md, stages 5 and 6) says `rig only: yes`: the playtest rig's Book has it,
// the live server's does not. data/book is what the auto-sync deploys, so the plain build must leave such a page out of
// it, and only `--rig` may write it, into the rig (bd bi-a67.7, design/gm-book.md §16).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildBook, liveBooks, rigOnlyLine, readBook } from "../../tools/book/build.mjs";

const roots = [];
after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

const EP1 = `---
id: t1
title: Test One
number: 1
---

The point: A test episode.

## Flags

- went-left: Went left — took the left door.
`;

const FIRST = `---
id: t1-first
title: The First Room
shape: choice
---

The point: They pick a door.

## Open
> Two doors.

### Then say
- You can take the left door or the right.

## Levers
### Choice · Which door?
ask: Which door do you take?
each: no
- Left | The left door. | It leads on. [+went-left]
- Right | The right door. | Nothing changes.

## Landings
### Through the left {#left}
looks like: They went left.
told: They went through the left door.
next: t1-second

### Through the right {#right}
looks like: They went right.
told: They went through the right door.
`;

const SECOND = `---
id: t1-second
title: The Second Room
shape: talk
rig only: yes
---

The point: The left door pays off.

## Because
- if went-left: They came in by the left door.

## Open
> A second room.

## Landings
### On {#on}
looks like: They go on.
told: They went on.

### Back {#back}
looks like: They turn back.
told: They turned back.
`;

const EP2 = `---
id: t2
title: Test Two
number: 2
---

The point: An episode still on the line.
`;

const ONLY = (mark) => `---
id: t2-only
title: The Only Room
rig only: ${mark}
---

The point: Nothing yet.

## Open
> An empty room.

## Landings
### Done {#done}
looks like: It is done.
told: It was done.

### Not done {#not-done}
looks like: It is not.
told: It was not.
`;

/** A small Book in a temp folder: Episode t1 (a live page and one on the line), Episode t2 (nothing but a page on the line). */
function fixture({ onlyMark = "yes" } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "bi-book-rig-"));
  roots.push(root);
  const dir = path.join(root, "book");
  const put = (rel, text) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  };
  put("index.json", JSON.stringify({ episodes: ["t1", "t2"] }));
  put("t1/_episode.md", EP1);
  put("t1/01-first.md", FIRST);
  put("t1/02-second.md", SECOND);
  put("t2/_episode.md", EP2);
  put("t2/01-only.md", ONLY(onlyMark));
  return { dir, live: path.join(root, "live"), rig: path.join(root, "rig") };
}

const json = (file) => JSON.parse(readFileSync(file, "utf8"));

test("a page's rig only: line is read from its front matter only", () => {
  assert.deepEqual(rigOnlyLine("---\nid: x\nrig only: yes\n---\n\nThe point: y."), { value: "yes", line: 3 });
  assert.deepEqual(rigOnlyLine("---\r\nid: x\r\nrig only:  yes \r\n---\r\n"), { value: "yes", line: 3 });
  assert.equal(rigOnlyLine("---\nid: x\n---\n\nrig only: yes"), null, "a rig only: line below the front matter is page text");
  assert.equal(rigOnlyLine("The point: no front matter."), null);
});

test("with no page on the line, the live Book is the Book itself", () => {
  const books = [{ episode: { id: "x" }, scenes: [{ id: "a" }], files: { rig: [] } }];
  assert.equal(liveBooks(books), books);
});

test("the live build leaves out every page on the line, and an episode that has nothing else", async () => {
  const f = fixture();
  const { failed, findings } = await buildBook({ dir: f.dir, outDir: f.live, known: {} });
  assert.equal(failed, false, findings.map((x) => `${x.level} ${x.message}`).join("\n"));
  const index = json(path.join(f.live, "index.json"));
  assert.deepEqual(index.episodes.map((e) => [e.id, e.scenes]), [["t1", 1]]);
  assert.equal(existsSync(path.join(f.live, "t2.json")), false, "an episode with nothing but pages on the line is not written");
  const t1 = json(path.join(f.live, "t1.json"));
  assert.deepEqual(t1.scenes.map((s) => s.id), ["t1-first"]);
  assert.equal(t1.scenes[0].landings.find((l) => l.id === "left").next, null, "a landing never sends the live Book to a page it does not have");
  assert.match(t1.scenes[0].source, /next: t1-second/, "the page itself is kept word for word");
});

test("what fails only in the live part is a warning, because its other half is on the line", async () => {
  const f = fixture();
  const { findings } = await buildBook({ dir: f.dir, write: false, known: {} });
  const unpaid = findings.filter((x) => /went-left/.test(x.message));
  assert.equal(unpaid.length, 1);
  assert.equal(unpaid[0].level, "warn");
  assert.match(unpaid[0].message, /in the live Book only/);
});

test("the rig build writes the whole Book, pages on the line included", async () => {
  const f = fixture();
  const { failed } = await buildBook({ dir: f.dir, rig: true, outDir: f.rig, known: {} });
  assert.equal(failed, false);
  assert.deepEqual(json(path.join(f.rig, "index.json")).episodes.map((e) => [e.id, e.scenes]), [["t1", 2], ["t2", 1]]);
  const t1 = json(path.join(f.rig, "t1.json"));
  assert.deepEqual(t1.scenes.map((s) => s.id), ["t1-first", "t1-second"]);
  assert.equal(t1.scenes[0].landings.find((l) => l.id === "left").next, "t1-second");
  assert.ok(existsSync(path.join(f.rig, "t2.json")));
});

test("any other value stops the build and names the line, so a typo can never put a page live", async () => {
  const f = fixture({ onlyMark: "yse" });
  const { failed, findings } = await buildBook({ dir: f.dir, outDir: f.live, known: {} });
  assert.equal(failed, true);
  const bad = findings.find((x) => x.level === "error" && /rig only: yse/.test(x.message));
  assert.ok(bad, "the misspelt value is named");
  assert.equal(bad.line, 4);
  assert.equal(existsSync(path.join(f.live, "index.json")), false, "nothing is written");
});

test("the real Book reads which of its pages are on the line: every one of them is a page of the Book", async () => {
  const { books } = await readBook();
  for (const book of books) for (const id of book.files.rig) assert.ok(book.scenes.some((s) => s.id === id), `${id} is on the line but not a page`);
});

test("a page put back on the line leaves no episode file behind, and the build touches nothing else in the folder", async () => {
  const f = fixture();
  const page = path.join(f.dir, "t2", "01-only.md");
  const onTheLine = readFileSync(page, "utf8");
  writeFileSync(page, onTheLine.replace(/^rig only: yes\r?\n/m, ""));
  assert.equal((await buildBook({ dir: f.dir, outDir: f.live, known: {} })).failed, false);
  assert.ok(existsSync(path.join(f.live, "t2.json")), "live while off the line");
  writeFileSync(path.join(f.live, "edits.json"), JSON.stringify({ $schema: "../schema/book-edits.schema.json", entries: {} }));
  writeFileSync(path.join(f.live, "notes.json"), "{ not json");
  writeFileSync(page, onTheLine);
  const { removed } = await buildBook({ dir: f.dir, outDir: f.live, known: {} });
  assert.deepEqual(removed, ["t2.json"]);
  assert.equal(existsSync(path.join(f.live, "t2.json")), false, "back on the line: its old file is gone");
  for (const kept of ["t1.json", "index.json", "edits.json", "notes.json"]) assert.ok(existsSync(path.join(f.live, kept)), `${kept} is kept`);
  assert.deepEqual(json(path.join(f.live, "index.json")).episodes.map((e) => e.id), ["t1"]);
});

test("a flag only pages on the line use is left out of the live episode; one a live page uses stays", () => {
  const flags = [{ id: "theirs" }, { id: "shared" }, { id: "unused" }];
  const live = { id: "t1-live", landings: [{ id: "a", effects: [{ type: "set", flag: "shared" }] }] };
  const line = { id: "t1-line", landings: [{ id: "b", effects: [{ type: "set", flag: "theirs" }, { type: "set", flag: "shared" }] }] };
  const [book] = liveBooks([{ episode: { id: "t1", flags }, scenes: [live, line], files: { rig: ["t1-line"] } }]);
  assert.deepEqual(book.episode.flags.map((f) => f.id), ["shared", "unused"], "an unused flag stays, so the whole Book's check still names it");
  assert.deepEqual(book.scenes.map((s) => s.id), ["t1-live"]);
});

test("a paper only pages on the line give is left out of the live episode; one a live page gives, or none, stays", () => {
  const give = (id, handoutId) => ({ id, levers: [{ id: "g", kind: "give", handout: { briefRef: null, handoutId } }] });
  const handouts = [{ id: "theirs" }, { id: "shared" }, { id: "nobodys" }];
  const scenes = [give("t1-live", "shared"), { ...give("t1-line", "theirs"), levers: [...give("x", "theirs").levers, ...give("y", "shared").levers] }];
  const [book] = liveBooks([{ episode: { id: "t1" }, scenes, handouts, files: { rig: ["t1-line"] } }]);
  assert.deepEqual(book.handouts.map((h) => h.id), ["shared", "nobodys"]);
  const [whole] = liveBooks([{ episode: { id: "t1" }, scenes: [give("t1-live", "shared")], handouts, files: { rig: [] } }]);
  assert.equal(whole.handouts, handouts, "with nothing on the line the papers are untouched");
});
