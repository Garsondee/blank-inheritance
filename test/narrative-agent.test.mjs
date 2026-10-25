// The Narrative Agent (design/narrative-agent.md): Ingram's story partner, an output style plus a /narrative command,
// informed by `story horizon`. These tests keep its instructions true to the repo (every command and document it names
// exists), keep its promise to her (the whole decision brief), keep story facts out of it (they belong in canon), and
// prove the briefing carries the whole plot and everything waiting on her.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "../tools/story/lib.mjs";
import { snapshot } from "../tools/story/snapshot.mjs";
import { horizonReport, noteParts, clip } from "../tools/story/horizon.mjs";
import { decisionGroups } from "../module/blank-inheritance/scripts/core/timeline-views.mjs";

const STYLE = path.join(ROOT, ".claude/output-styles/narrative-agent.md");
const COMMAND = path.join(ROOT, ".claude/commands/narrative.md");
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");

test("the output style is a whole-session persona with no coding instructions", () => {
  const text = read(STYLE);
  const front = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(front, "it has frontmatter");
  assert.match(front[1], /^name: Narrative Agent$/m);
  assert.match(front[1], /^description: .{20,}$/m);
  assert.match(front[1], /^keep-coding-instructions: false$/m, "it replaces the coding instructions, so it talks rather than reports");
});

test("it keeps its promise: every part of the decision brief, the derailment questions, the timeline and the filing", () => {
  const text = read(STYLE);
  for (const part of ["Where this sits", "What is fixed around it", "Why now", "The options, played out at the table", "If the players go another way", "What I'd do", "The question"]) {
    assert.ok(text.includes(`**${part}`), `the decision brief has "${part}"`);
  }
  for (const must of ["## When the players go off course", "## Working on the timeline with her", "## Filing what she says", "## Opening a conversation", "No quantum ogre", "Three roads", "Never settle an open question"]) {
    assert.ok(text.includes(must), `it says "${must}"`);
  }
  assert.match(text, /Never say a file\s+path, an id/, "it never talks in ids and paths");
});

test("every command, script and document it names exists", () => {
  for (const file of [STYLE, COMMAND]) {
    const text = read(file);
    const named = new Set([...text.matchAll(/`((?:tools|design|canon|test)\/[\w./-]+?\.(?:mjs|md|json))`/g)].map((m) => m[1]));
    for (const m of text.matchAll(/node (tools\/[\w./-]+\.mjs)/g)) named.add(m[1]);
    for (const m of text.matchAll(/`(\.claude\/[\w./-]+\.md)`/g)) named.add(m[1]);
    assert.ok(named.size >= (file === STYLE ? 6 : 2), `${path.basename(file)} names its tools (${named.size})`);
    for (const rel of named) assert.ok(fs.existsSync(path.join(ROOT, rel)), `${path.basename(file)} names ${rel}, which exists`);
    const usage = read(path.join(ROOT, "tools/story/story.mjs")).match(/Usage: story\.mjs (show [^\n]+)/)[1];
    for (const m of text.matchAll(/story\.mjs (\w+)/g)) assert.ok(new RegExp(`\\b${m[1]}\\b`).test(usage), `story.mjs ${m[1]} is a real command`);
    for (const m of text.matchAll(/canon\/(\w+)\//g)) assert.ok(fs.existsSync(path.join(ROOT, "canon", m[1])), `canon/${m[1]}/ exists`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, "design/narrative-agent.md")), "the design note exists");
  assert.match(read(path.join(ROOT, ".claude/launch.json")), /"name":\s*"plot-timeline"/, "the plot-timeline preview it opens is configured");
});

test("the /narrative command is the same agent: it reads the output style, never a copy of it", () => {
  const text = read(COMMAND);
  assert.match(text, /^---\ndescription: .+\n/);
  assert.ok(text.includes("`.claude/output-styles/narrative-agent.md`"));
  assert.ok(text.includes("story.mjs horizon"));
  assert.ok(text.length < read(STYLE).length / 2, "the command points at the persona rather than repeating it");
});

test("REAL DATA: no story facts in the persona: it names no person in canon (story belongs in canon, D070)", () => {
  const text = read(STYLE) + read(COMMAND);
  const people = snapshot().entities.filter((e) => e.kind === "person" && e.title.length >= 4);
  assert.ok(people.length > 20);
  for (const p of people) {
    const first = p.title.split(/[\s(]/)[0];
    assert.ok(!new RegExp(`\\b${p.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text), `the persona names ${p.title}`);
    if (first.length >= 4 && /^[A-Z]/.test(first) && !["Doctor", "Mrs.", "Inspector", "Proctor", "Madame", "Mama", "Whistle"].includes(first)) {
      assert.ok(!new RegExp(`\\b${first}\\b`).test(text), `the persona names ${first} (${p.title})`);
    }
  }
});

test("noteParts reads a plan row's note into its named parts, and clip shortens by words", () => {
  const p = noteParts("Arrive: the bell rings. // Do: they run. // Learn: the gate is shut. // Next: the yard. // Kind: light");
  assert.deepEqual(p, { arrive: "the bell rings.", do: "they run.", learn: "the gate is shut.", next: "the yard.", kind: "light" });
  assert.deepEqual(noteParts("The camera's view. // Next: later."), { lead: "The camera's view.", next: "later." });
  assert.equal(clip("one two three four", 2), "one two…");
  assert.equal(clip("one two", 5), "one two");
});

test("REAL DATA: the briefing carries the whole plot, near, middle and far, and everything waiting on her", () => {
  const snap = snapshot();
  const notes = [{ id: "N1", state: "open", on: "chapter-02", text: "Is this too long?" }, { id: "N2", state: "done", on: "x", text: "old" }];
  const text = horizonReport(snap, { notes, today: "2026-10-17" });
  for (const h of ["## Near: where the table is", "## Middle: the rest of Book", "## Far: the five Books", "## The threads", "## The questions the players will ask", "## What waits on Ingram", "## Lately"]) {
    assert.ok(text.includes(h), `it has "${h}"`);
  }
  for (const b of snap.books) assert.ok(text.includes(`Book ${b.numeral} · ${b.title}`), `Book ${b.numeral}`);
  for (const c of snap.chapters.filter((x) => x.n > 1)) assert.ok(text.includes(c.title), `Chapter ${c.n} · ${c.title}`);
  for (const t of snap.threads) assert.ok(text.includes(t.title), `the thread ${t.title}`);
  for (const q of snap.questions) assert.ok(text.includes(q.title), `the question ${q.title}`);
  const now = snap.now?.chapter ?? 1;
  for (const s of snap.scenes.filter((x) => x.chapter === now && !/rest/i.test(x.episode))) assert.ok(text.includes(s.title), `the near scene ${s.title}`);
  // Every decision is listed; the near ones with every option.
  for (const g of decisionGroups(snap)) for (const d of g.items) {
    assert.ok(text.includes(`[${d.id}]`), `the decision ${d.id}`);
    if (g.key === "now" || g.key === "book") for (const c of d.candidates) assert.ok(text.includes(c), `${d.id}'s option "${c}"`);
  }
  assert.match(text, /Her open notes for Claude \(1\)/);
  assert.ok(text.includes("Is this too long?") && !text.includes('"old"'), "only open notes");
  const words = text.split(/\s+/).length;
  assert.ok(words < 12000, `short enough to read at the start of every conversation (${words} words)`);
  const full = horizonReport(snap, { full: true, notes: [] });
  for (const d of decisionGroups(snap).flatMap((g) => g.items)) for (const c of d.candidates) assert.ok(full.includes(c), `--full carries ${d.id}'s option "${c}"`);
});
