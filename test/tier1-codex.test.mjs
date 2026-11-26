// The Codex, the pure half (module core/codex.mjs; D098): every entry as a journal page with links to the pages it names.
// On a made-up Codex with one entry of each kind of page (test/fixtures/codex/synthetic.mjs): the old canon these tests once
// read went to the attic with its builder (D189), and the shipped Codex is empty (D154).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CODEX_ID, CODEX_NAME, CODEX_PATH, GENERATED_NOTE, buildCodexSource, codexIds, codexPageHtml, entryFor, escapeHtml, linkTo } from "../module/blank-inheritance/scripts/core/codex.mjs";
import { buildJournalEntryData } from "../module/blank-inheritance/scripts/core/generators/journal.mjs";
import { CODEX } from "./fixtures/codex/synthetic.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const by = new Map(CODEX.entries.map((e) => [`${e.type}:${e.id}`, e]));
const entry = (type, id) => by.get(`${type}:${id}`);

test("an entity and a thread can share an id without sharing a page", async () => {
  const ids = await codexIds(CODEX);
  assert.match(ids.journalId, /^[A-Za-z0-9]{16}$/);
  assert.equal(new Set(ids.pageIds.values()).size, CODEX.entries.length, "one page per entry");
  assert.ok(ids.pageIds.has("entity:example-group") && ids.pageIds.has("thread:example-group"));
  assert.notEqual(ids.pageIds.get("entity:example-group"), ids.pageIds.get("thread:example-group"));
  const again = await codexIds(CODEX);
  assert.deepEqual([...again.pageIds], [...ids.pageIds], "the same entries give the same ids, so a re-sync lands on the same documents");
});

test("a link to an entry is a Foundry enricher with a label that cannot break it, and an unknown name is plain words", async () => {
  const ids = await codexIds(CODEX);
  const link = linkTo(ids, "entity", "example-group", "Example [Group] {one}");
  // only a closing bracket or brace can end an enricher early, so only those are taken out of a label
  assert.match(link, /^@UUID\[JournalEntry\.[A-Za-z0-9]{16}\.JournalEntryPage\.[A-Za-z0-9]{16}\]\{Example \[Group \{one\}$/);
  assert.equal(linkTo(ids, "entity", "nobody", "<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");
});

test("a person's page says what is settled and what is not, escapes every word, and links what it names", async () => {
  const ids = await codexIds(CODEX);
  const html = codexPageHtml(entry("entity", "example-person"), { ids, by });
  assert.ok(html.includes(escapeHtml(GENERATED_NOTE)));
  assert.match(html, /<strong>A person<\/strong> · also called Alias One</, "the title is not repeated as 'also called'");
  assert.match(html, /<h3>Settled<\/h3><ul><li>Runs &lt;Example Group&gt;\. <em>\(known by some · told in x1 · opening\)<\/em><\/li>/);
  assert.match(html, /Keeps a notebook\. <em>\(known by everyone · told from Scene 0 · awaiting her read\)<\/em>/);
  assert.match(html, /<h3>Not decided yet: Ingram's to settle<\/h3>[\s\S]*Was it ever at the example place\?[\s\S]*Candidates: yes \| no[\s\S]*Decide by: before chapter 2/);
  assert.match(html, /<h3>Linked to<\/h3>[\s\S]*@UUID\[JournalEntry\.[A-Za-z0-9]+\.JournalEntryPage\.[A-Za-z0-9]+\]\{Example Group\}[\s\S]*its facts name it \(4\) · it names this \(1\) · thread: Example Thread · question: Example Question\? · 3 GM Book pages together/);
  assert.match(html, /gone <em>/, "a name the Codex has no entry for stays plain words");
  assert.match(html, /<h3>Threads and questions<\/h3>[\s\S]*Thread: @UUID[^{]+\{Example Thread\}[\s\S]*Question: @UUID[^{]+\{Example Question\?\}/);
  assert.match(html, /<h3>In the GM Book<\/h3><ul><li>Stands on <strong>Opening<\/strong> <em>\(x1 · A hall\.\)<\/em>/);
  assert.match(html, /3 more facts about it are pencil: not shown here/);
  assert.ok(!/<script|onerror/i.test(html));
});

test("every kind of entity gets its own title, and pencil is counted and never shown", async () => {
  const ids = await codexIds(CODEX);
  const want = { "example-person": "A person", "example-group": "A group", "example-place": "A place", "example-thing": "A thing", "example-event": "An event", "example-idea": "An idea" };
  for (const [id, title] of Object.entries(want)) assert.match(codexPageHtml(entry("entity", id), { ids, by }), new RegExp(`<strong>${title}</strong>`), id);
  const group = codexPageHtml(entry("entity", "example-group"), { ids, by });
  assert.match(group, /Nothing about it is settled yet\./);
  assert.match(group, /1 more fact about it is pencil/);
  assert.ok(!group.includes("<h3>Settled</h3>"));
  assert.match(codexPageHtml(entry("entity", "example-place"), { ids, by }), /not scheduled yet[\s\S]*Where it is set: <strong>Opening<\/strong> <em>\(x1\)<\/em>/);
  assert.match(codexPageHtml(entry("entity", "example-thing"), { ids, by }), /Named on <strong>Opening<\/strong>/);
  assert.match(codexPageHtml(entry("entity", "example-event"), { ids, by }), /known by nobody · not scheduled yet · awaiting her read/);
});

test("threads, fronts and questions have pages of their own, with what is in them linked", async () => {
  const ids = await codexIds(CODEX);
  const thread = codexPageHtml(entry("thread", "example-group"), { ids, by });
  assert.match(thread, /<strong>A thread<\/strong> · story/);
  assert.ok(!thread.includes("What it wants"), "a thread with no impulse says nothing about one");
  const front = codexPageHtml(entry("thread", "example-front"), { ids, by });
  assert.match(front, /<strong>A front<\/strong> · play/);
  assert.match(front, /What it wants:<\/strong> To be noticed\./);
  assert.match(front, /Where it ends if nobody stops it:<\/strong> Nobody notices\./);
  assert.match(front, /\{Example Group\}[\s\S]*\{Example Person\}/);
  assert.match(front, /<strong>Pressure<\/strong>: a\.b → c\.d/);
  const q = codexPageHtml(entry("question", "example-question"), { ids, by });
  assert.match(q, /<strong>Answer:<\/strong> example-person\.three · <strong>The belief that misleads:<\/strong> A wrong belief\./);
  assert.match(q, /Raised in x1 · opening · answered in chapter-04\./);
  assert.match(q, /<strong>Core road<\/strong> · physical: a\.b/);
  assert.match(q, /<li>testimony: c\.d<\/li>/);
});

test("the journal is one page per entry, named for what it is about, built by the ordinary journal generator", async () => {
  const source = await buildCodexSource(CODEX);
  assert.equal(source.id, CODEX_ID);
  assert.equal(source.name, CODEX_NAME);
  assert.deepEqual(source.pages.map((p) => p.name), CODEX.entries.map((e) => e.title));
  const data = await buildJournalEntryData(source);
  assert.equal(data.pages.length, CODEX.entries.length);
  assert.equal(data.name, "The Codex");
  assert.ok(data.pages.every((p) => /^[A-Za-z0-9]{16}$/.test(p._id) && p.type === "text" && p.text.format === 1));
});

test("every link on every page lands on a page that exists", async () => {
  const data = await buildJournalEntryData(await buildCodexSource(CODEX));
  const pageIds = new Set(data.pages.map((p) => p._id));
  let links = 0;
  for (const p of data.pages) {
    for (const m of p.text.content.matchAll(/@UUID\[JournalEntry\.([A-Za-z0-9]+)\.JournalEntryPage\.([A-Za-z0-9]+)\]\{([^}]*)\}/g)) {
      links++;
      assert.equal(m[1], data._id);
      assert.ok(pageIds.has(m[2]), `${p.name} links to a page that is not there`);
    }
  }
  assert.ok(links >= 10, `${links} links between pages`);
});

test("a cast person, an NPC file or an entity names the entry the Codex opens at", () => {
  assert.deepEqual(entryFor(CODEX, { castId: "cast-a" }), { type: "entity", id: "example-person" });
  assert.deepEqual(entryFor(CODEX, { npcId: "npc-a" }), { type: "entity", id: "example-group" });
  assert.deepEqual(entryFor(CODEX, { entityId: "example-place" }), { type: "entity", id: "example-place" });
  assert.equal(entryFor(CODEX, { castId: "ghost" }), null, "a cast person whose entity has no entry opens at the top");
  assert.equal(entryFor(CODEX, {}), null);
  assert.equal(CODEX_PATH, "data/campaign/campaign/codex.json");
});

test("the shipped Codex is empty: no entry, cast link or NPC link ships from the old canon (D154)", () => {
  const shipped = JSON.parse(readFileSync(path.join(repoRoot, "data/campaign/codex.json"), "utf8"));
  assert.deepEqual(shipped.entries, []);
  assert.deepEqual([shipped.byCast, shipped.byNpc], [{}, {}]);
});
