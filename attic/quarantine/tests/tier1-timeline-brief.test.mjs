// An episode at a glance, and the two of us on one story (module core/timeline-brief.mjs and timeline-together.mjs;
// design/linked-story.md, D098). Pure: a small snapshot in, plain lists out; and the same on the real canon.
import { test } from "node:test";
import assert from "node:assert/strict";

import { episodesOf, briefEpisode } from "../module/blank-inheritance/scripts/core/timeline-brief.mjs";
import { authorshipOf, whoOf, ledgerOf, byDay, waitingOf, togetherOf } from "../module/blank-inheritance/scripts/core/timeline-together.mjs";
import { loadModel } from "../tools/story/lib.mjs";
import { snapshot } from "../tools/story/snapshot.mjs";

const fact = (id, status, extra = {}) => ({ id, entity: id.split(".")[0], text: `${id} text`, status, by: null, known: "some", told: "later", ...extra });

const SNAP = {
  entities: [
    { id: "vetch", title: "The Section Officer", kind: "person", names: ["Vetch"], dropNames: [] },
    { id: "kiri", title: "Kiri", kind: "person", names: [], dropNames: [] },
    { id: "hall", title: "The Drill Hall", kind: "place", names: [], dropNames: [] },
  ],
  facts: [
    fact("vetch.vetch", "decided", { told: "in:episode-c1e1--assembly" }),
    fact("vetch.later", "sketch", { by: "claude", told: "in:chapter-04" }),
    fact("vetch.secret", "sketch", { by: "claude", known: "nobody" }),
    fact("kiri.card", "sketch", { by: "claude", told: "in:chapter-03" }),
    fact("vetch.cut", "cut"),
    fact("kiri.open", "open", { known: "nobody" }),
  ],
  order: { "episode-c1e1--assembly": 0, "episode-c1e1--the-errand": 1, "chapter-03": 2, "beat--card": 3, "chapter-04": 4 },
  scenes: [
    { id: "episode-c1e1--assembly", title: "Assembly", episode: "Episode One", chapter: 1, state: "awaiting-read" },
    { id: "episode-c1e1--the-errand", title: "The Errand", episode: "Episode One", chapter: 1, state: "approved" },
  ],
  chapters: [
    { id: "chapter-03", n: 3, title: "The Card", beats: [{ id: "beat--card", text: "Kiri hands a card to a pilot; Vetch is furious.", kind: "event", status: "sketch" }] },
    { id: "chapter-04", n: 4, title: "Irregular", beats: [] },
  ],
  questions: [
    { id: "who-is-rand", title: "Who is Rand?", status: "sketch", raised: "in:episode-c1e1--the-errand", answered: "in:chapter-04", roads: [{ fact: "vetch.vetch", core: true }] },
    { id: "unrelated", title: "Elsewhere", status: "sketch", raised: "in:chapter-03", answered: null, roads: [] },
  ],
  pages: [
    { id: "c1e1-assembly", title: "Assembly", episode: "c1e1", folder: "c1e1", status: "drafted", minutes: "20", where: "The drill hall.", when: "Day 1", point: "They hear why.", cast: ["vetch"], castEntities: ["vetch"], threads: ["rand"], place: "hall" },
    { id: "c1e1-the-errand", title: "The Errand", episode: "c1e1", folder: "c1e1", status: "live", minutes: "10-30", castEntities: ["vetch"], threads: [], place: null },
    { id: "c1e2-lesson", title: "The Lesson", episode: "c1e2", folder: "c1e2", status: "drafted", castEntities: [], threads: [] },
  ],
  book: { episodes: [{ id: "c1e1", title: "Mother's Maiden Name", point: "Six strangers arrive.", threads: [{ id: "rand", title: "Who is Rand?" }] }, { id: "c1e2", title: "Scheduled Exercise", threads: [] }], cast: [] },
  web: { vetch: { pages: [{ page: "c1e1-assembly", how: "stands" }] }, kiri: { pages: [{ page: "c1e1-assembly", how: "named" }] } },
  threads: [], ideas: [],
};

test("the episodes are the Book's, in play order, each with its pages; an episode with no pages is not one", () => {
  assert.deepEqual(episodesOf(SNAP).map((e) => [e.key, e.pages.length]), [["c1e1", 2], ["c1e2", 1]]);
  assert.deepEqual(episodesOf({}), []);
  assert.equal(briefEpisode(SNAP, "nothing"), null);
});

test("an episode's brief says who stands where, what the table learns, and what is held back", () => {
  const b = briefEpisode(SNAP, "c1e1");
  assert.equal(b.title, "Mother's Maiden Name");
  assert.equal(b.minutes, 50, "a range of minutes counts at its upper end");
  assert.deepEqual(b.cast.map((c) => [c.entity, c.pages.length, c.told]), [["vetch", 2, ["vetch.vetch"]]]);
  assert.equal(b.cast[0].laterN, 1, "one fact of his is told in a later chapter");
  assert.deepEqual(b.mentioned.map((m) => m.entity), ["kiri"], "named on a page but not standing on it");
  assert.deepEqual(b.places.map((p) => [p.entity, p.pages]), [["hall", ["c1e1-assembly"]]]);
  assert.deepEqual(b.told.map((f) => f.id), ["vetch.vetch"]);
  assert.deepEqual(b.heldBack, ["vetch.later"], "the world knows it and the table is not yet told");
  assert.deepEqual(b.secrets, ["vetch.secret"], "nobody in the world knows it yet");
  assert.deepEqual(b.health.scenes, { "awaiting-read": 1, approved: 1 });
  assert.equal(b.health.pagesSealed, 1);
  assert.equal(b.health.pagesDrafted, 1);
});

test("what an episode sets up is grouped by the chapter that picks it up: facts of its cast, and beats that name them", () => {
  const b = briefEpisode(SNAP, "c1e1");
  assert.deepEqual(b.setsUp.map((c) => [c.n, c.facts.map((f) => f.id), c.beats.map((x) => x.id)]), [[3, [], ["beat--card"]], [4, ["vetch.later"], []]]);
  assert.deepEqual(b.setsUp[0].beats[0].entities, ["vetch"], "the beat names Vetch by his other name");
});

test("the questions an episode raises say where each is answered and how many roads lead there", () => {
  const b = briefEpisode(SNAP, "c1e1");
  assert.deepEqual(b.raised.map((q) => [q.id, q.answeredChapter, q.roads, q.core]), [["who-is-rand", 4, 1, 1]]);
});

test("a question answered 'later' is not answered anywhere yet: the answer is no scene called 'er'", () => {
  // `later` is a legal value (not scheduled yet), not an `in:` reference; slicing it as one once gave answeredIn "er".
  const snap = { ...SNAP, questions: [...SNAP.questions, { id: "someday", title: "Someday", status: "sketch", raised: "in:episode-c1e1--assembly", answered: "later", roads: [] }] };
  const b = briefEpisode(snap, "c1e1");
  const q = b.raised.find((x) => x.id === "someday");
  assert.equal(q.answeredIn, null);
  assert.equal(q.answeredChapter, null);
  assert.equal(b.raised.find((x) => x.id === "who-is-rand").answeredIn, "chapter-04", "a scheduled answer still names where");
  // and on the real canon no question is "answered in" something that is not a scene, beat or chapter id
  const real = snapshot(loadModel());
  const known = new Set([...(real.scenes || []).map((s) => s.id), ...(real.chapters || []).flatMap((c) => [c.id, ...(c.beats || []).map((x) => x.id)])]);
  for (const ep of episodesOf(real)) for (const r of briefEpisode(real, ep.key).raised) assert.ok(r.answeredIn === null || known.has(r.answeredIn), `${r.id} is answered in "${r.answeredIn}", which is no place in the plan`);
});

// ---- together ---------------------------------------------------------------------------------------------------

const DECISIONS = [
  { id: "D096", date: "2026-10-24", kind: "decision", title: "Kurose", quotes: ["her words"], changes: [{ verb: "add", target: "a.b" }, { verb: "add", target: "a.c" }, { verb: "open", target: "a.d" }] },
  { id: "D099", date: "2026-10-31", kind: "import", title: "Old stores", quotes: [], changes: [{ verb: "add", target: "x.y" }] },
  { id: "D097", date: "2026-10-25", kind: "decision", title: "Book", quotes: ["a", "b"], changes: [] },
  { id: "D100", date: "2026-10-31", kind: "timeline", title: "Her edits", quotes: ["set"], changes: [] },
  { id: "D081", date: "2026-10-07", kind: "merge", title: "Merge", quotes: [], changes: [] },
];

test("every fact is held by one of us: her ink, ink she approved, Claude's drafts, pencil by each, or open", () => {
  const a = authorshipOf({ facts: [fact("a.1", "decided"), fact("a.2", "accepted"), fact("a.3", "provisional"), fact("a.4", "proposal"), fact("a.5", "sketch", { by: "ingram" }), fact("a.6", "sketch", { by: "claude" }), fact("a.7", "sketch", { by: "claude" }), fact("a.8", "open"), fact("a.9", "cut")] });
  assert.deepEqual(a, { yourInk: 1, joint: 1, claudeDraft: 2, yourPencil: 1, claudePencil: 2, open: 1, cut: 1, total: 9 });
  assert.equal(authorshipOf({}).total, 0);
});

test("a record is hers when it holds her words or her edits, and Claude's when it is an import or a merge", () => {
  assert.deepEqual(["decision", "timeline", "import", "merge"].map((kind) => whoOf({ kind })), ["you", "you", "claude", "claude"]);
});

test("the ledger is newest first, says who each record is from and what it changed, and marks what is new since she looked", () => {
  const l = ledgerOf({ decisions: DECISIONS }, { lastSeen: "D097" });
  assert.deepEqual(l.map((x) => x.id), ["D100", "D099", "D097", "D096", "D081"]);
  assert.deepEqual(l.map((x) => x.isNew), [true, true, false, false, false]);
  assert.deepEqual(l.find((x) => x.id === "D096").verbs, { add: 2, open: 1 });
  assert.equal(l.find((x) => x.id === "D097").words, 2);
  assert.ok(ledgerOf({ decisions: DECISIONS }).every((x) => x.isNew === false), "with no last look nothing is new");
  assert.equal(ledgerOf({ decisions: DECISIONS }, { limit: 2 }).length, 2);
});

test("decisions per day are split by who made them, oldest first", () => {
  assert.deepEqual(byDay({ decisions: DECISIONS }), [
    { date: "2026-10-07", you: 0, claude: 1 }, { date: "2026-10-24", you: 1, claude: 0 }, { date: "2026-10-25", you: 1, claude: 0 }, { date: "2026-10-31", you: 1, claude: 1 },
  ]);
  assert.equal(byDay({ decisions: DECISIONS }, 2).length, 2);
});

test("whose move it is: her asks count, her standing pencil does not, and her notes wait on Claude until answered", () => {
  const snap = {
    facts: [fact("a.1", "open"), fact("a.2", "open"), fact("a.3", "sketch", { by: "claude" }), fact("a.4", "sketch", { by: "claude" })],
    merges: [{ accepted: false }, { accepted: true }, { accepted: false, undone: true }, { accepted: false, gone: true }],
    scenes: [{ state: "awaiting-read" }, { state: "approved" }],
    timeline: { notes: [{ id: "N1", on: "a.1", text: "cut this beat", state: "open" }, { id: "N2", on: "a.2", text: "why?", state: "answered", reply: "because" }, { id: "N3", text: "x", state: "done" }], parked: ["a.9"] },
  };
  const w = waitingOf(snap);
  assert.deepEqual(w.onYou.map((x) => [x.key, x.n]), [["open", 2], ["merges", 1], ["scenes", 1], ["pencil", 2]]);
  assert.equal(w.onYou.find((x) => x.key === "pencil").backlog, true);
  assert.equal(w.countYou, 4, "open decisions, a merge to check and a scene to read; the pencil is a backlog");
  assert.deepEqual(w.onClaude.map((x) => [x.key, x.n]), [["notes", 1], ["answered", 1], ["parked", 1]]);
  assert.equal(w.countClaude, 1);
  assert.deepEqual(waitingOf({}), { onYou: [], onClaude: [], countYou: 0, countClaude: 0 });
});

test("the together view has all four parts and knows the newest record", () => {
  const t = togetherOf({ facts: [], decisions: DECISIONS }, { lastSeen: "D090" });
  assert.deepEqual(Object.keys(t).sort(), ["authorship", "days", "ledger", "newSince", "newest", "waiting"]);
  assert.equal(t.newest, 100);
  assert.equal(t.newSince, 4, "D096, D097, D099 and D100 are after D090; D081 is not");
});

// ---- the real canon --------------------------------------------------------------------------------------------

const snap = snapshot(loadModel());

test("REAL DATA: Episodes One and Two each read as an episode, with their pages, cast, places and questions", () => {
  assert.deepEqual(episodesOf(snap).map((e) => e.key), ["c1e1", "c1e2", "haunts"]);
  for (const key of ["c1e1", "c1e2"]) {
    const b = briefEpisode(snap, key);
    assert.ok(b.pages.length >= 10 && b.minutes > 150, `${key}: ${b.pages.length} pages, ${b.minutes} minutes`);
    assert.ok(b.cast.length >= 10 && b.mentioned.length >= 10);
    assert.ok(b.places.length >= 5, `${key} is set in ${b.places.length} places`);
    assert.ok(b.told.length >= 30);
    assert.ok(b.raised.length >= 3);
    assert.ok(b.setsUp.length >= 6, "it sets things up across the campaign");
    assert.ok(b.setsUp.every((c) => c.facts.length || c.beats.length));
    assert.ok(b.health.open > 0 && b.health.pencil > 0);
  }
  const one = briefEpisode(snap, "c1e1");
  assert.ok(one.cast.some((c) => c.entity === "section-officer" && c.pages.length >= 3));
  assert.ok(one.raised.some((q) => q.id === "who-is-rand"));
});

test("REAL DATA: the together view sees both of us in canon, and the hand-off counts only real asks", () => {
  const t = togetherOf(snap);
  assert.equal(t.authorship.total, snap.facts.length);
  assert.ok(t.authorship.yourInk > 100 && t.authorship.claudePencil > 500);
  assert.ok(t.ledger.some((l) => l.who === "you") && t.ledger.some((l) => l.who === "claude"));
  assert.ok(t.waiting.countYou < t.waiting.onYou.reduce((n, x) => n + x.n, 0), "the pencil backlog is not counted as an ask");
});

test("IMPROVISED ideas are shown with the episode they name, and only that one, and never once rejected", () => {
  const snap2 = { ...SNAP, ideas: [
    { id: "idea--a", text: "IMPROVISED, for Episode One: a third road.", state: "live" },
    { id: "idea--b", text: "IMPROVISED, for Episode Two: another.", state: "live" },
    { id: "idea--c", text: "IMPROVISED, for Episode One: dropped.", state: "rejected" },
    { id: "idea--d", text: "A plain idea about Episode One.", state: "live" },
  ] };
  assert.deepEqual(briefEpisode(snap2, "c1e1").improvised.map((i) => i.id), ["idea--a"]);
  assert.deepEqual(briefEpisode(snap2, "c1e2").improvised.map((i) => i.id), ["idea--b"]);
  assert.deepEqual(briefEpisode(SNAP, "c1e1").improvised, []);
});

test("REAL DATA: the improvised proposals for Episodes One and Two are in canon as pencil ideas and appear on the right episode", () => {
  const one = briefEpisode(snap, "c1e1").improvised.map((i) => i.id);
  const two = briefEpisode(snap, "c1e2").improvised.map((i) => i.id);
  assert.deepEqual(one, ["idea--improvised-marks-testimony", "idea--improvised-irregular-docket"]);
  assert.deepEqual(two, ["idea--improvised-tarp-testimony", "idea--improvised-tarp-absence"]);
  for (const i of snap.ideas.filter((x) => /^IMPROVISED/.test(x.text))) assert.ok(i.status === "sketch" && i.by === "claude" && i.state === "live", `${i.id} is Claude's live pencil, never a fact`);
});
