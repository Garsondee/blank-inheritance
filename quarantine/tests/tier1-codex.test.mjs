// The Codex, the pure half (module core/codex.mjs, tools/story/codex.mjs; design/linked-story.md, D098): every entry of
// canon as a journal page with links to the pages it names, on a small hand-made codex and on the real one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CODEX_ID, CODEX_NAME, CODEX_PATH, GENERATED_NOTE, buildCodexSource, codexIds, codexPageHtml, entryFor, escapeHtml, linkTo } from "../module/blank-inheritance/scripts/core/codex.mjs";
import { buildJournalEntryData } from "../module/blank-inheritance/scripts/core/generators/journal.mjs";
import { loadModel } from "../tools/story/lib.mjs";
import { codexFile, codexText } from "../tools/story/codex.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

const CODEX = {
  version: 1,
  byCast: { vetch: "section-officer", ghost: "nobody" },
  byNpc: { "shop-boss": "hulda-brack" },
  entries: [
    { id: "section-officer", type: "entity", kind: "person", title: "The Section Officer", names: ["the Section Officer", "Vetch"], settled: [{ id: "section-officer.vetch", text: "Vetch runs <Section Nine>.", status: "decided", known: "some", told: "in:episode-c1e1--assembly" }, { id: "section-officer.his-book", text: "He keeps a book.", status: "provisional", known: "everyone", told: "start" }], open: [{ id: "section-officer.rand", text: "Was he ever in a Frame?", candidates: ["yes", "no"], decideBy: "before chapter 2" }], pencil: 3, linked: [{ id: "party", n: 9, out: 4, in: 1, threads: ["section-nine"], questions: ["who-is-rand"], pages: 3 }, { id: "gone", n: 1, out: 1, in: 0, threads: [], questions: [], pages: 0 }], pages: [{ id: "c1e1-assembly", how: "stands", title: "Assembly", episode: "c1e1", where: "The drill hall." }], scenes: [], threads: ["section-nine"], questions: ["who-is-rand"] },
    { id: "party", type: "entity", kind: "group", title: "Section Nine", names: ["Section Nine"], settled: [], open: [], pencil: 1, linked: [], pages: [], scenes: [], threads: [], questions: [] },
    { id: "section-nine", type: "thread", kind: "front", title: "Section Nine", lane: "play", text: "The six.", impulse: "To be believed.", doom: "Nobody listens.", entities: ["party", "section-officer"], clocks: [{ name: "Trust", steps: ["a.b", "c.d"] }] },
    { id: "who-is-rand", type: "question", kind: "question", title: "Who is Rand?", text: "A name on a vial.", answer: "shucks.rand", misdirect: null, raised: "in:episode-c1e1--the-errand", answered: "in:chapter-04", roads: [{ kind: "physical", fact: "a.b", core: true }, { kind: "testimony", fact: "c.d", core: false }] },
  ],
};

test("an entity, a thread and a question can share an id without sharing a page", async () => {
  const ids = await codexIds(CODEX);
  assert.match(ids.journalId, /^[A-Za-z0-9]{16}$/);
  assert.equal(new Set(ids.pageIds.values()).size, 4, "four entries, four different pages");
  const again = await codexIds(CODEX);
  assert.deepEqual([...again.pageIds], [...ids.pageIds], "the same canon gives the same ids, so a re-sync lands on the same documents");
  assert.ok(ids.pageIds.has("entity:party") && ids.pageIds.has("thread:section-nine"));
});

test("a link to an entry is a Foundry enricher with a label that cannot break it, and a name canon lacks is plain words", async () => {
  const ids = await codexIds(CODEX);
  const link = linkTo(ids, "entity", "party", "Section [Nine] {one}");
  // only a closing bracket or brace can end an enricher early, so only those are taken out of a label
  assert.match(link, /^@UUID\[JournalEntry\.[A-Za-z0-9]{16}\.JournalEntryPage\.[A-Za-z0-9]{16}\]\{Section \[Nine \{one\}$/);
  assert.equal(linkTo(ids, "entity", "nobody", "<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");
});

test("a person's page says what is settled and what is not, escapes every word, and links what it names", async () => {
  const ids = await codexIds(CODEX);
  const by = new Map(CODEX.entries.map((e) => [`${e.type}:${e.id}`, e]));
  const html = codexPageHtml(CODEX.entries[0], { ids, by });
  assert.ok(html.includes(escapeHtml(GENERATED_NOTE)));
  assert.match(html, /<strong>A person<\/strong> · also called Vetch</, "the title is not 'also called'");
  assert.match(html, /<h3>Settled<\/h3><ul><li>Vetch runs &lt;Section Nine&gt;\. <em>\(known by some · told in c1e1 · assembly\)<\/em><\/li>/);
  assert.match(html, /He keeps a book\. <em>\(known by everyone · told from Scene 0 · awaiting her read\)<\/em>/);
  assert.match(html, /<h3>Not decided yet: Ingram's to settle<\/h3>[\s\S]*Was he ever in a Frame\?[\s\S]*Candidates: yes \| no[\s\S]*Decide by: before chapter 2/);
  assert.match(html, /<h3>Linked to<\/h3>[\s\S]*@UUID\[JournalEntry\.[A-Za-z0-9]+\.JournalEntryPage\.[A-Za-z0-9]+\]\{Section Nine\}[\s\S]*its facts name it \(4\) · it names this \(1\) · thread: Section Nine · question: Who is Rand\? · 3 GM Book pages together/);
  assert.match(html, /gone <em>/, "a name canon has no entry for stays plain words");
  assert.match(html, /<h3>In the GM Book<\/h3><ul><li>Stands on <strong>Assembly<\/strong>/);
  assert.match(html, /3 more facts about it are pencil: not shown here/);
  assert.ok(!/<script|onerror/i.test(html));
});

test("pencil is counted and never shown", async () => {
  const ids = await codexIds(CODEX);
  const by = new Map(CODEX.entries.map((e) => [`${e.type}:${e.id}`, e]));
  const html = codexPageHtml({ ...CODEX.entries[0], pencil: 1, settled: [] }, { ids, by });
  assert.match(html, /Nothing about it is settled yet\./);
  assert.match(html, /1 more fact about it is pencil/);
  assert.ok(!html.includes("<h3>Settled</h3>"));
});

test("threads and questions have pages of their own, with their people linked", async () => {
  const ids = await codexIds(CODEX);
  const by = new Map(CODEX.entries.map((e) => [`${e.type}:${e.id}`, e]));
  const thread = codexPageHtml(CODEX.entries[2], { ids, by });
  assert.match(thread, /<strong>A front<\/strong> · play/);
  assert.match(thread, /What it wants:<\/strong> To be believed\./);
  assert.match(thread, /\{Section Nine\}[\s\S]*\{The Section Officer\}/);
  assert.match(thread, /<strong>Trust<\/strong>: a\.b → c\.d/);
  const q = codexPageHtml(CODEX.entries[3], { ids, by });
  assert.match(q, /<strong>Answer:<\/strong> shucks\.rand/);
  assert.match(q, /Raised in the-errand|Raised in c1e1 · the-errand|Raised in/);
  assert.match(q, /<strong>Core road<\/strong> · physical: a\.b/);
});

test("the journal is one page per entry, named for what it is about, built by the ordinary journal generator", async () => {
  const source = await buildCodexSource(CODEX);
  assert.equal(source.id, CODEX_ID);
  assert.equal(source.name, CODEX_NAME);
  assert.deepEqual(source.pages.map((p) => p.name), ["The Section Officer", "Section Nine", "Section Nine", "Who is Rand?"]);
  const data = await buildJournalEntryData(source);
  assert.equal(data.pages.length, 4);
  assert.equal(data.name, "The Codex");
  assert.ok(data.pages.every((p) => /^[A-Za-z0-9]{16}$/.test(p._id) && p.type === "text" && p.text.format === 1));
});

test("a cast person, an NPC file or an entity names the entry the Codex opens at", () => {
  assert.deepEqual(entryFor(CODEX, { castId: "vetch" }), { type: "entity", id: "section-officer" });
  assert.deepEqual(entryFor(CODEX, { entityId: "party" }), { type: "entity", id: "party" });
  assert.equal(entryFor(CODEX, { castId: "ghost" }), null, "a cast person whose entity has no entry opens at the top");
  assert.equal(entryFor(CODEX, {}), null);
  assert.equal(CODEX_PATH, "data/campaign/campaign/codex.json");
});

// ---- the real canon ---------------------------------------------------------------------------------------------

const model = loadModel();
const real = codexFile(model);

test("REAL DATA: the generated file is the codex canon builds, with an entry for every entity, thread and question", () => {
  assert.equal(real.counts.entities, model.world.length);
  assert.equal(real.counts.threads, model.threads.length);
  assert.equal(real.counts.questions, model.questions.length);
  assert.equal(real.entries.length, model.world.length + model.threads.length + model.questions.length);
  const onDisk = readFileSync(path.join(repoRoot, "data/campaign/codex.json"), "utf8").replace(/\r\n/g, "\n");
  assert.equal(onDisk, codexText(real), "data/campaign/codex.json is what canon builds; run `story build`");
  assert.deepEqual(JSON.parse(onDisk).entries.length, real.entries.length);
});

test("REAL DATA: nothing that is pencil is written into the Codex, and every settled fact is", () => {
  const settled = new Set(["decided", "accepted", "provisional", "proposal"]);
  const pencil = model.world.flatMap((e) => e.facts).filter((f) => f.status === "sketch");
  const inCodex = JSON.stringify(real.entries);
  for (const f of pencil.slice(0, 300)) assert.ok(!inCodex.includes(JSON.stringify(f.text).slice(1, -1)), `pencil ${f.id} leaked into the Codex`);
  for (const e of real.entries.filter((x) => x.type === "entity")) {
    const own = model.world.find((w) => w.id === e.id).facts.filter((f) => settled.has(f.status));
    assert.deepEqual(e.settled.map((f) => f.id), own.map((f) => f.id), `${e.id}: its settled facts`);
    assert.equal(e.pencil, model.world.find((w) => w.id === e.id).facts.filter((f) => f.status === "sketch").length);
  }
});

test("REAL DATA: every cast person and NPC file maps to an entry, and a person's entry knows where the Book stands on them", () => {
  const entity = new Set(real.entries.filter((e) => e.type === "entity").map((e) => e.id));
  for (const [castId, id] of Object.entries(real.byCast)) assert.ok(entity.has(id), `${castId} -> ${id}`);
  for (const [npc, id] of Object.entries(real.byNpc)) assert.ok(entity.has(id), `${npc} -> ${id}`);
  assert.equal(real.byCast.vetch, "section-officer");
  const vetch = real.entries.find((e) => e.id === "section-officer");
  assert.ok(vetch.pages.filter((p) => p.how === "stands").length >= 10);
  assert.ok(vetch.linked.some((l) => l.id === "party"));
});

test("REAL DATA: every page of the journal builds, and every link on it lands on a page that exists", async () => {
  const source = await buildCodexSource(real);
  const data = await buildJournalEntryData(source);
  assert.equal(data.pages.length, real.entries.length);
  const pageIds = new Set(data.pages.map((p) => p._id));
  let links = 0;
  for (const p of data.pages) {
    for (const m of p.text.content.matchAll(/@UUID\[JournalEntry\.([A-Za-z0-9]+)\.JournalEntryPage\.([A-Za-z0-9]+)\]\{([^}]*)\}/g)) {
      links++;
      assert.equal(m[1], data._id);
      assert.ok(pageIds.has(m[2]), `${p.name} links to a page that is not there`);
    }
  }
  assert.ok(links > 500, `${links} links between pages`);
});
