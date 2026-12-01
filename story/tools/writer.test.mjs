// The prose writer's tool (C159): its parsing, packaging, privacy, request and costs. Nothing here touches the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  REPO, BRIEF_FILE, DEFAULT_MODEL, DEFAULT_EFFORT, DEFAULT_MAX_TOKENS, FALLBACK_BETA, KEY_ENV, KEY_FILE, NOTES_HEADING,
  BOOK_HEADER, GUIDE_HEADER, EXEMPLAR_HEADER,
  briefFrom, parseJob, parsePrivate, extractSection, redact, leftoverNames, buildPackage, buildGuide, buildBook, buildRequest,
  requestRecord, costOf, estimateRound, resolveApiKey, textOf, thinkingOf, blockWords, roundsIn, nextRound,
} from "./writer.mjs";

const JOB = `---
title: Cold open · the read-aloud
target: 800 to 950 words, in three blocks
depth: Cold open · First light | 8. First Impact
files: story/ledger/golarion.md
private: Steve = the gnoll's player; Ann = the ferry's player
---
## The task

Write B1, B2 and B3. Steve's five lines stay his.
`;

const DOC = `# Part
## 8. First Impact

The rift crossed Kortos.

### The days

Seventeen of them.

## 9. What the world did next

Later.

### Cold open · First light

It is first light.

#### A note inside

Kept with the section.

### The next scene

Not included.
`;

test("a job's settings and research are read, with the defaults filled in", () => {
  const job = parseJob(JOB);
  assert.equal(job.title, "Cold open · the read-aloud");
  assert.deepEqual(job.depth, ["Cold open · First light", "8. First Impact"]);
  assert.deepEqual(job.files, ["story/ledger/golarion.md"]);
  assert.deepEqual(job.people, []);
  assert.deepEqual(job.private, [["Steve", "the gnoll's player"], ["Ann", "the ferry's player"]]);
  assert.equal(job.model, DEFAULT_MODEL);
  assert.equal(job.effort, DEFAULT_EFFORT);
  assert.equal(job.maxTokens, DEFAULT_MAX_TOKENS);
  assert.match(job.body, /^## The task/);
});

test("a job file written on Windows (CRLF) reads the same", () => {
  assert.deepEqual(parseJob(JOB.replace(/\n/g, "\r\n")), parseJob(JOB));
});

test("a job without its title, target or research, or with an unknown setting, is refused with the reason", () => {
  assert.throws(() => parseJob("no settings"), /starts with a --- block/);
  assert.throws(() => parseJob(JOB.replace("title: Cold open · the read-aloud\n", "")), /needs a title/);
  assert.throws(() => parseJob(JOB.replace("target: 800 to 950 words, in three blocks\n", "")), /needs a target/);
  assert.throws(() => parseJob(JOB.replace(/## The task[\s\S]*$/, "")), /research/);
  assert.throws(() => parseJob(JOB.replace("title:", "colour: grey\ntitle:")), /unknown setting "colour"/);
  assert.throws(() => parseJob(JOB.replace("title:", "title: one\ntitle:")), /set twice/);
});

test("a model, effort or size outside what the tool supports is refused", () => {
  assert.throws(() => parseJob(JOB.replace("title:", "model: gpt-4\ntitle:")), /model "gpt-4"/);
  assert.throws(() => parseJob(JOB.replace("title:", "effort: extreme\ntitle:")), /effort "extreme"/);
  assert.throws(() => parseJob(JOB.replace("title:", "max tokens: 200000\ntitle:")), /max tokens/);
  assert.equal(parseJob(JOB.replace("title:", "max tokens: 100000\ntitle:")).maxTokens, 100000, "a streamed reply may run past the plain request's 21,333");
  assert.equal(DEFAULT_EFFORT, "medium", "medium by default (bi-v2i)");
  assert.ok(DEFAULT_MAX_TOKENS > 21333, "the default cap is above a plain request's");
  assert.equal(parseJob(JOB.replace("title:", "model: claude-fable-5-2\neffort: xhigh\ntitle:")).model, "claude-fable-5-2");
});

test("a private pair must be 'name = label'", () => {
  assert.throws(() => parsePrivate("Steve the gnoll's player"), /is not "name = what replaces it"/);
  assert.deepEqual(parsePrivate(""), []);
});

test("a section runs from its heading to the next heading of the same level or higher, sub-headings kept", () => {
  const cold = extractSection(DOC, "Cold open · First light");
  assert.match(cold, /^### Cold open · First light/);
  assert.match(cold, /Kept with the section/);
  assert.doesNotMatch(cold, /Not included/);
  const impact = extractSection(DOC, "8. First Impact");
  assert.match(impact, /Seventeen of them/);
  assert.doesNotMatch(impact, /Later/);
});

test("a missing or repeated heading is an error, never a silent guess", () => {
  assert.throws(() => extractSection(DOC, "Flashback 9"), /no heading "Flashback 9"/);
  assert.throws(() => extractSection(DOC + "\n### The days\n", "The days"), /2 times/);
});

test("her name and the job's private names never reach the package; whole words only", () => {
  const text = "Ingram Blakelock asked. Ingram's table. Steve plays. Steven stays. Annex stays; Ann goes.";
  const out = redact(text, [["Steve", "the gnoll's player"], ["Ann", "the ferry's player"]]);
  assert.equal(out, "the GM asked. the GM's table. the gnoll's player plays. Steven stays. Annex stays; the ferry's player goes.");
  assert.deepEqual(leftoverNames(out, [["Steve", "x"], ["Ann", "y"]]), []);
  assert.deepEqual(leftoverNames("Ingram wrote it", []), ["Ingram"]);
});

test("the package carries the length, the research, the sections and the files, with names redacted", () => {
  const job = parseJob(JOB);
  const pkg = buildPackage(job, { depth: DOC, files: { "story/ledger/golarion.md": "Our Golarion differs. Ingram said so." } });
  assert.match(pkg, /^# The package: Cold open · the read-aloud/);
  assert.match(pkg, /## The length to aim for\n\n800 to 950 words/);
  assert.ok(pkg.indexOf("## The task") < pkg.indexOf("It is first light"), "the research comes before the references");
  assert.match(pkg, /The rift crossed Kortos/);
  assert.match(pkg, /## Reference: story\/ledger\/golarion.md\n\nOur Golarion differs. the GM said so./);
  assert.match(pkg, /the gnoll's player's five lines/);
  assert.deepEqual(leftoverNames(pkg, job.private), []);
  assert.throws(() => buildPackage(job, { depth: DOC, files: {} }), /names story\/ledger\/golarion.md, which was not read/);
});

test("round 1's request: the brief and the package cached, adaptive thinking, the effort, the fallback, no sampling knobs", () => {
  const p = buildRequest({ brief: "BRIEF", packageText: "PACKAGE" });
  assert.equal(p.model, DEFAULT_MODEL);
  assert.equal(p.max_tokens, DEFAULT_MAX_TOKENS);
  assert.deepEqual(p.system, [{ type: "text", text: "BRIEF", cache_control: { type: "ephemeral" } }]);
  assert.deepEqual(p.thinking, { type: "adaptive", display: "summarized" });
  assert.deepEqual(p.output_config, { effort: DEFAULT_EFFORT });
  assert.deepEqual(p.betas, [FALLBACK_BETA]);
  assert.equal(p.fallbacks, "default");
  assert.equal(p.messages.length, 1);
  const [pkg, ask] = p.messages[0].content;
  assert.deepEqual(pkg, { type: "text", text: "PACKAGE", cache_control: { type: "ephemeral" } });
  assert.match(ask.text, /full length/);
  for (const knob of ["temperature", "top_p", "top_k"]) assert.equal(knob in p, false);
  assert.equal("budget_tokens" in p.thinking, false);
});

test("a later round sends the last draft and the checker's notes after the cached package", () => {
  const p = buildRequest({ brief: "B", packageText: "P", round: 3, previousDraft: "## B1\n\nOld words.", checkerNotes: "Too short." });
  const texts = p.messages[0].content.map((b) => b.text);
  assert.equal(texts[0], "P");
  assert.match(texts[1], /^## Your draft from round 2\n\n## B1/);
  assert.match(texts[2], /Too short\./);
  assert.match(texts[3], /This is round 3/);
  assert.equal(p.messages[0].content.filter((b) => b.cache_control).length, 1);
  assert.throws(() => buildRequest({ brief: "B", packageText: "P", round: 2 }), /needs round 1's draft/);
  assert.match(buildRequest({ brief: "B", packageText: "P", round: 2, previousDraft: "x" }).messages[0].content[2].text, /None were written/);
});

test("request.json keeps settings and sizes, never the texts", () => {
  const rec = requestRecord(buildRequest({ brief: "brief text", packageText: "secret package text" }), 1);
  assert.equal(JSON.stringify(rec).includes("secret package text"), false);
  assert.equal(rec.round, 1);
  assert.equal(rec.effort, DEFAULT_EFFORT);
  assert.ok(rec.chars > 0);
});

test("costs follow each model's prices, cache writes at 1.25x and reads at the cache price", () => {
  const usage = { input_tokens: 1_000_000, output_tokens: 1_000_000, cache_creation_input_tokens: 1_000_000, cache_read_input_tokens: 1_000_000 };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  near(costOf(usage, "claude-opus-5-5"), 29.2);
  near(costOf(usage, "claude-fable-5-2"), 58.2);
  assert.equal(costOf({}, "claude-opus-5-5"), 0);
  assert.ok(estimateRound({ cachedChars: 150_000 }).first < 1, "a 50k-token package costs well under a dollar a round on Opus");
});

test("an hour's cache write costs twice the input price, and the usage's own split wins when it has one", () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  near(costOf({ cache_creation_input_tokens: 1_000_000 }, "claude-opus-5-5", { ttl: "1h" }), 8);
  near(costOf({ cache_creation_input_tokens: 1_000_000 }, "claude-opus-5-5"), 5);
  near(costOf({ cache_creation_input_tokens: 2_000_000, cache_creation: { ephemeral_5m_input_tokens: 1_000_000, ephemeral_1h_input_tokens: 1_000_000 } }, "claude-opus-5-5", { ttl: "1h" }), 5 + 8);
});

test("the whole book: about $3.70 for a sitting's first scene on Opus, then about a tenth of that while the cache lives", () => {
  const e = estimateRound({ cachedChars: 1_300_000, freshChars: 15_000, ttl: "1h" });
  assert.ok(e.first > 3.4 && e.first < 4.0, `first ${e.first}`);
  assert.ok(e.later > 0.25 && e.later < 0.45, `later ${e.later}`);
});

test("the key comes from the tool's own variable, then its file, and is otherwise left to the SDK", () => {
  const home = "/home/x";
  const file = path.join(home, KEY_FILE);
  assert.deepEqual(resolveApiKey({ env: { [KEY_ENV]: " k1 " }, home, read: () => "k2" }), { key: "k1", from: `the ${KEY_ENV} environment variable` });
  assert.deepEqual(resolveApiKey({ env: {}, home, read: (p) => (p === file ? "k2\n" : null) }), { key: "k2", from: file });
  assert.deepEqual(resolveApiKey({ env: { ANTHROPIC_API_KEY: "k3" }, home, read: () => null }), { key: null, from: null });
});

test("only text blocks make the draft; thinking is kept apart", () => {
  const content = [{ type: "thinking", thinking: "plan" }, { type: "fallback", from: {}, to: {} }, { type: "text", text: "## B1\n\nWords." }];
  assert.equal(textOf(content), "## B1\n\nWords.");
  assert.equal(thinkingOf(content), "plan");
});

test("words are counted per block, the checker's notes left out", () => {
  const draft = `## B1 · the island\n\nIt is first light, on the longest day.\n\n## B2\n\nThe storm — gone.\n\n## ${NOTES_HEADING}\n\n- invented a mill`;
  assert.deepEqual(blockWords(draft), [{ id: "B1 · the island", words: 8 }, { id: "B2", words: 3 }]);
});

test("rounds are numbered from the folders, and the next is one past the last with a draft", () => {
  const list = () => ["round-2", "job.md", "round-1", "round-10"];
  const exists = (p) => !p.includes("round-10");
  const rounds = roundsIn("/job", list, exists);
  assert.deepEqual(rounds.map((r) => [r.n, r.hasDraft]), [[1, true], [2, true], [10, false]]);
  assert.equal(nextRound(rounds), 3);
  assert.equal(nextRound([]), 1);
});

const WHOLE = JOB.replace("title:", "whole book: d5c2a6cf\nguide: story/WRITING-GUIDE.md\nexemplar: reviews/writer/cold-open/round-1/checked.md\ntitle:");

test("a whole-book job names a commit, a guide and an exemplar; a branch name or HEAD is refused, so a sitting's bytes cannot drift", () => {
  const job = parseJob(WHOLE);
  assert.equal(job.wholeBook, "d5c2a6cf");
  assert.deepEqual(job.guide, ["story/WRITING-GUIDE.md"]);
  assert.deepEqual(job.exemplar, ["reviews/writer/cold-open/round-1/checked.md"]);
  assert.throws(() => parseJob(JOB.replace("title:", "whole book: HEAD\ntitle:")), /must be a commit id/);
  assert.equal(parseJob(JOB).wholeBook, null);
});

test("the book goes under its warning (facts, not style; nothing later hinted), redacted; the guide and the kept passages under theirs", () => {
  const job = parseJob(WHOLE);
  const sources = {
    book: "# The whole story\n\nSteve plays the gnoll. Ingram's note.",
    guide: { "story/WRITING-GUIDE.md": "Write for the ear." },
    exemplar: { "reviews/writer/cold-open/round-1/checked.md": "## B1\n\nIt is first light." },
  };
  const book = buildBook(job, sources);
  assert.ok(book.startsWith(BOOK_HEADER));
  assert.match(book, /NOT the voice of the prose you write/);
  assert.match(book, /Never hint at anything the plan keeps for later/);
  assert.match(book, /the gnoll's player plays the gnoll\. the GM's note\./);
  const guide = buildGuide(job, sources);
  assert.ok(guide.indexOf(GUIDE_HEADER) < guide.indexOf("Write for the ear.") && guide.indexOf(EXEMPLAR_HEADER) < guide.indexOf("It is first light."));
  assert.equal(buildBook(parseJob(JOB), {}), "");
  assert.throws(() => buildGuide(parseJob(JOB), {}), /story\/WRITING-GUIDE.md, which was not read/, "a job that names no guide still carries the default one");
  assert.throws(() => buildBook(job, {}), /whole book at d5c2a6cf, which was not read/);
});

test("the whole-book request caches the brief, the book and the guide for an hour, and puts the scene's package after the breakpoint", () => {
  const p = buildRequest({ brief: "B", packageText: "P", bookText: "BOOK", guideText: "GUIDE" });
  assert.deepEqual(p.system[0].cache_control, { type: "ephemeral", ttl: "1h" });
  const texts = p.messages[0].content.map((b) => b.text);
  assert.deepEqual(texts.slice(0, 3), ["BOOK", "GUIDE", "P"]);
  const marked = p.messages[0].content.filter((b) => b.cache_control);
  assert.equal(marked.length, 1);
  assert.equal(marked[0].text, "GUIDE");
  assert.deepEqual(marked[0].cache_control, { type: "ephemeral", ttl: "1h" });
  const noGuide = buildRequest({ brief: "B", packageText: "P", bookText: "BOOK" });
  assert.equal(noGuide.messages[0].content.find((b) => b.cache_control).text, "BOOK");
  const usual = buildRequest({ brief: "B", packageText: "P", guideText: "GUIDE" });
  assert.deepEqual(usual.messages[0].content.map((b) => b.text).slice(0, 2), ["GUIDE", "P"]);
  assert.deepEqual(usual.messages[0].content.filter((b) => b.cache_control).map((b) => b.text), ["GUIDE", "P"],
    "the usual mode caches the guide on its own (shared by every scene of a sitting) and the package after it");
  assert.ok([usual, p, noGuide].every((r) => 1 + r.messages[0].content.filter((b) => b.cache_control).length <= 4), "never more than four breakpoints");
  assert.equal(requestRecord(p, 1).cache_ttl, "1h");
  assert.equal(requestRecord(usual, 1).cache_ttl, "5m");
});

test("every job carries the writing guide and the kept cold open unless it names others (her word, 29 Nov 2026)", () => {
  const job = parseJob(JOB);
  assert.deepEqual(job.guide, ["story/WRITING-GUIDE.md"]);
  assert.deepEqual(job.exemplar, ["reviews/writer/cold-open/round-1/checked.md"]);
  for (const f of [...job.guide, ...job.exemplar]) assert.ok(fs.existsSync(path.join(REPO, f)), `${f} exists in the repository`);
  assert.deepEqual(parseJob(JOB.replace("title:", "guide: a.md, b.md\ntitle:")).guide, ["a.md", "b.md"]);
});

test("the brief sent is what follows its heading in story/WRITER.md, and it carries none of her names", () => {
  const brief = briefFrom(fs.readFileSync(path.join(REPO, BRIEF_FILE), "utf8"));
  assert.match(brief, /^You are a novelist/);
  assert.match(brief, /Notes for the checker/);
  assert.deepEqual(leftoverNames(brief, []), []);
  assert.throws(() => briefFrom("# no brief here"), /no "## The brief" line/);
});
