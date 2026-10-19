// Her small state file, the briefs Claude posts to her, and a scene as something to read.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { emptyState, handoff, loadReceiptLines, markRun, mutate, park, readState, saveReceipt, setToday, snooze, stateFile, tickToday, todayOf, writeState } from "../../tools/launch-control/core/state.mjs";
import { addBrief, answerBrief, answerMessage, dismissBrief, validateBrief } from "../../tools/launch-control/core/briefs.mjs";
import { readerMarkdown, rollsOf } from "../../tools/launch-control/core/reader.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "lc-"));

test("a missing or damaged state file is an empty state, never an error", () => {
  const dir = tmp();
  const file = stateFile(dir);
  assert.deepEqual(readState(file), emptyState());
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "{ not json");
  assert.deepEqual(readState(file), emptyState());
});

test("state is written whole and atomically, and mutate keeps what was there", () => {
  const dir = tmp();
  const file = stateFile(dir);
  mutate(file, (s) => park(s, "ask Pippa about the ferry", "2026-10-19T10:00:00Z"));
  mutate(file, (s) => park(s, "the mayor's reasons", "2026-10-19T11:00:00Z"));
  const s = readState(file);
  assert.deepEqual(s.parked.map((p) => p.id), ["p1", "p2"]);
  assert.equal(fs.readdirSync(path.dirname(file)).filter((f) => f.endsWith(".tmp")).length, 0);
  assert.throws(() => park(emptyState(), "   ", "x"), /nothing to park/);
});

test("today's three reset on a new day, hold at most three and tick off", () => {
  const s = emptyState();
  setToday(s, "2026-10-19", ["a", "b", "c", "d", "a"]);
  assert.deepEqual(s.today.ids, ["a", "b", "c"]);
  tickToday(s, "2026-10-19", "b");
  tickToday(s, "2026-10-19", "b");
  assert.deepEqual(todayOf(s, "2026-10-19").done, ["b"]);
  tickToday(s, "2026-10-19", "b", false);
  assert.deepEqual(todayOf(s, "2026-10-19").done, []);
  assert.deepEqual(todayOf(s, "2026-10-20"), { date: "2026-10-20", ids: [], done: [] });
});

test("snoozes, hand-off notes (the last twenty) and runs are kept", () => {
  const s = emptyState();
  snooze(s, "bi-1", "2026-10-22");
  assert.equal(s.snoozed["bi-1"], "2026-10-22");
  for (let i = 0; i < 25; i += 1) handoff(s, `note ${i}`, "2026-10-19T00:00:00Z");
  assert.equal(s.handoff.length, 20);
  assert.equal(s.handoff.at(-1).text, "note 24");
  markRun(s, "scene-a", "h1", "2026-10-19");
  assert.deepEqual(s.runs["scene-a"], { hash: "h1", at: "2026-10-19" });
});

test("a read receipt keeps the hash in the state and the lines apart", () => {
  const dir = tmp();
  const s = emptyState();
  saveReceipt(dir, s, "episode-c1e1--assembly", { hash: "abc", at: "2026-10-19T10:00:00Z", lines: [{ k: "title", t: "Assembly" }] });
  assert.deepEqual(s.receipts["episode-c1e1--assembly"], { hash: "abc", at: "2026-10-19T10:00:00Z" });
  assert.deepEqual(loadReceiptLines(dir, "episode-c1e1--assembly"), [{ k: "title", t: "Assembly" }]);
  assert.equal(loadReceiptLines(dir, "episode-c1e1--nope"), null);
  writeState(stateFile(dir), s);
  assert.equal(readState(stateFile(dir)).receipts["episode-c1e1--assembly"].hash, "abc");
});

const decision = (over = {}) => ({
  kind: "decision",
  title: "Who is Taka?",
  where: "Chapter 3, before the Retrofit is written",
  fixed: "He is warm and wants them to do well.",
  whyNow: "Chapter 3 cannot be written without his age and rank.",
  options: [
    { key: "a", label: "A senior cadet", short: "He mentors them.", medium: "He is promoted away.", long: "He returns as a captain.", ifPlayersDeviate: "Anyone can be his friend; the role is fixed, not the person." },
    { key: "b", label: "A veteran pilot", short: "He teaches them.", medium: "He is grounded.", long: "He pilots the Gen 2.", ifPlayersDeviate: "If they ignore him he finds them." },
  ],
  recommendation: { key: "a", why: "It keeps the cast young and the stakes personal." },
  ...over,
});

test("a decision brief cannot be posted without its context, and the refusal names what is missing", () => {
  const ok = validateBrief(decision());
  assert.equal(ok.ok, true);
  assert.equal(ok.brief.options.length, 2);

  const bad = validateBrief(decision({ whyNow: "", options: [{ key: "a", label: "Only", short: "x" }] }));
  assert.equal(bad.ok, false);
  assert.ok(bad.missing.some((m) => m.startsWith("whyNow")));
  assert.ok(bad.missing.some((m) => m.startsWith("options (two to four")));
  assert.ok(bad.missing.some((m) => m.startsWith("options[0].medium")));
  assert.match(bad.message, /cannot be posted yet\. It still needs:/);

  assert.equal(validateBrief(decision({ recommendation: { key: "z", why: "x" } })).ok, false);
  assert.equal(validateBrief(decision({ recommendation: { key: "a", why: "" } })).ok, false);
  assert.equal(validateBrief(decision({ options: [{ ...decision().options[0] }, { ...decision().options[0] }] })).ok, false);
  assert.equal(validateBrief({ kind: "mystery" }).ok, false);
});

test("questions and notices have their own minimum", () => {
  assert.equal(validateBrief({ kind: "questions", title: "Grill me", questions: [{ text: "Who funds the cult?" }] }).ok, true);
  assert.equal(validateBrief({ kind: "questions", title: "Grill me", questions: [] }).ok, false);
  const five = validateBrief({ kind: "questions", title: "Grill me", questions: [1, 2, 3, 4, 5].map((n) => ({ text: `q${n}` })) });
  assert.equal(five.ok, false);
  assert.ok(five.missing.some((m) => m.startsWith("questions (one to four)")));
  assert.equal(validateBrief({ kind: "notice", title: "FYI", text: "Merged." }).ok, true);
  assert.equal(validateBrief({ kind: "notice", title: "FYI" }).ok, false);
});

test("her answer is stored verbatim and goes back to Claude framed as the panel's, her words quoted and flagged", () => {
  const s = emptyState();
  const stored = addBrief(s, validateBrief(decision()).brief, "2026-10-19T10:00:00Z");
  assert.equal(stored.id, "b1");
  assert.throws(() => answerBrief(s, "b1", {}, "t"), /chosen option or her own words/);
  assert.throws(() => answerBrief(s, "b1", { choice: "z" }, "t"), /not one of this brief's options/);
  const done = answerBrief(s, "b1", { choice: "b", words: "He should be older.\nMuch older." }, "2026-10-19T10:05:00Z");
  assert.equal(done.status, "answered");
  assert.equal(done.answer.words, "He should be older.\nMuch older.");
  const msg = answerMessage(done);
  assert.match(msg, /She chose option b: A veteran pilot\./);
  assert.match(msg, /> He should be older\.\n> Much older\./);
  assert.match(msg, /never reworded/);
  assert.throws(() => answerBrief(s, "b1", { choice: "a" }, "t"), /already answered/);
  assert.throws(() => answerBrief(s, "b9", { choice: "a" }, "t"), /no brief b9/);
});

test("question briefs take answers by key; dismissing closes a brief", () => {
  const s = emptyState();
  const b = addBrief(s, validateBrief({ kind: "questions", title: "Grill me", questions: [{ key: "one", text: "First?" }, { key: "two", text: "Second?" }] }).brief, "t");
  assert.throws(() => answerBrief(s, b.id, { answers: {} }, "t"), /at least one/);
  const done = answerBrief(s, b.id, { answers: { one: " Yes. ", two: "" } }, "t");
  assert.deepEqual(done.answer.answers, { one: "Yes." });
  assert.match(answerMessage(done), /one\. First\?\n> Yes\./);
  const n = addBrief(s, validateBrief({ kind: "notice", title: "FYI", text: "Merged." }).brief, "t");
  dismissBrief(s, n.id, "t2");
  assert.equal(s.briefs.find((x) => x.id === n.id).status, "dismissed");
});

const SCENE = {
  id: "s",
  title: "Assembly",
  summary: "The whole base in the drill hall.",
  goal: "They hear the address.",
  howToPlay: "Ceremonial and sincere.",
  runsAbout: "20-25 minutes",
  mode: "social",
  intro: { where: "The drill hall.", readAloud: "It smells of floor polish.\nFour hundred people stand.", carriesIn: [{ when: "If anyone overheard", then: "they can ask." }] },
  cast: [{ id: "dd", label: "Deputy Director", role: "Senior officer.", brief: { wants: "Respect.", voice: { register: "Measured." } } }],
  beats: [
    { id: "anthem", kind: "check", mandatory: true, delivery: "table", text: "Everyone stands. <trig id=\"x\"/> Then <chk>roll</chk>.", readAloud: "A piano starts.", note: "Offer the check.", challengeRef: "c1", checkRef: "the-anthem" },
    { id: "speech", kind: "action", mandatory: false, text: "He speaks." },
  ],
  outro: { endsWhen: "Vetch has led them out.", transition: { mechanism: "Vetch marches them." } },
  temptations: [{ id: "t", text: "A heckler." }],
};
const CHALLENGES = { c1: { checks: [{ id: "the-anthem", name: "Get through the anthem", skillOptions: ["performance", "deception"], dc: { value: 13, basis: "level 1, easy" }, outcomes: { criticalSuccess: "Nods.", success: "Fine.", failure: "Asked where from.", criticalFailure: "Noted." }, repeatable: false }, { id: "other", name: "Other", skillOptions: [], outcomes: {} }] } };

test("the rolls of a scene come from the checks its beats point at, and only those", () => {
  const rolls = rollsOf(SCENE, CHALLENGES);
  assert.equal(rolls.length, 1);
  assert.deepEqual(rolls[0].skills, ["Performance", "Deception"]);
  assert.equal(rolls[0].dc, 13);
  assert.equal(rolls[0].outcomes.criticalFailure, "Noted.");
  assert.deepEqual(rollsOf({ beats: [{ id: "x", challengeRef: "missing" }] }, CHALLENGES), []);
});

test("a scene reads as Markdown: read-aloud in quotes, rolls with their four outcomes, no markup from the Runner", () => {
  const md = readerMarkdown(SCENE, CHALLENGES);
  assert.match(md, /^# Assembly\n\n\*The whole base in the drill hall\.\*/);
  assert.match(md, /> It smells of floor polish\.\n> Four hundred people stand\./);
  assert.match(md, /### 1\. anthem \*\(check · happens · table\)\*/);
  assert.match(md, /Everyone stands\. Then roll\./);
  assert.doesNotMatch(md, /<trig|<chk/);
  assert.match(md, /\*\*Roll: Get through the anthem\*\*, Performance or Deception, DC 13 \(level 1, easy\)/);
  assert.match(md, /- Critical failure: Noted\./);
  assert.match(md, /### 2\. speech \*\(action · optional\)\*/);
  assert.match(md, /## Ending\n\nIt ends when vetch has led them out\./);
  assert.match(md, /- \*\*Deputy Director\*\*: Senior officer\. · wants: Respect\. · voice: Measured\./);
  assert.equal(readerMarkdown({ id: "bare" }, {}).startsWith("# bare"), true);
});
