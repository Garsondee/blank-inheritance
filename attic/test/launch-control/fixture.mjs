// A small, believable world for Launch Control's tests: a board of cards, a plan of six scenes, a Sign-Off board and a state.
import { emptyState } from "../../tools/launch-control/core/state.mjs";

export const NOW = "2026-10-19T22:30:00.000Z";
export const INGRAM = "Ingram Blakelock";

let n = 0;
export const card = (over = {}) => ({
  id: over.id ?? `bi-t${++n}`,
  title: "A card",
  description: "",
  status: "open",
  priority: 1,
  issue_type: "task",
  assignee: INGRAM,
  owner: "x@example.com",
  created_at: "2026-10-01T00:00:00Z",
  updated_at: "2026-10-18T00:00:00Z",
  labels: ["human"],
  dependencies: [],
  ...over,
});

export const dep = (issue, on, type = "blocks") => ({ issue_id: issue, depends_on_id: on, type });

/** Two milestones, three epics, a spread of her cards and some of Claude's. */
export function cards() {
  return [
    card({ id: "bi-nsh", title: "Session 0: induction opens to the six", issue_type: "milestone", due_at: "2027-01-08T00:00:00Z", assignee: undefined, labels: ["induction"] }),
    card({ id: "bi-863", title: "Session 1: the first evening at the table", issue_type: "milestone", due_at: "2027-02-05T00:00:00Z", assignee: undefined, labels: ["table"] }),
    card({ id: "bi-se9", title: "Induction ready: the six can make their characters", issue_type: "epic", assignee: undefined, labels: ["induction"] }),
    card({ id: "bi-bm3", title: "Episode One, playable", issue_type: "epic", assignee: undefined, labels: ["episode-one"] }),
    card({ id: "bi-dah", title: "Book I's plot, worked out in detail", issue_type: "epic", assignee: undefined, labels: ["story"] }),
    // hers
    card({ id: "bi-se9.1", parent: "bi-se9", title: "Read the six questions on the player page", priority: 0, labels: ["human", "induction"], dependencies: [dep("bi-se9.2", "bi-se9.1")] }),
    card({ id: "bi-se9.2", parent: "bi-se9", title: "The first message to the players", priority: 1, labels: ["human", "induction"], dependencies: [dep("bi-se9.2", "bi-se9.1")] }),
    card({ id: "bi-bm3.1", parent: "bi-bm3", title: "Decide: what 'ready' means for a scene", priority: 0, issue_type: "decision", description: "B-1: rebuilt in canon, re-read and approved by Ingram. It decides how far away Session 1 is.", labels: ["episode-one", "human"] }),
    card({ id: "bi-bm3.12", parent: "bi-bm3", title: "Episode One: Assembly", external_ref: "canon:episode-c1e1--assembly", labels: ["episode-one", "human", "stage:awaiting-read"] }),
    card({ id: "bi-bm3.13", parent: "bi-bm3", title: "Episode One: Kit Issue", external_ref: "canon:episode-c1e1--kit-issue", labels: ["episode-one", "human", "stage:awaiting-read"] }),
    card({ id: "bi-dah.2", parent: "bi-dah", title: "Decide: what Nozomi says if the interview goes well", priority: 1, issue_type: "decision", updated_at: "2026-10-01T00:00:00Z", labels: ["human", "story"] }),
    card({ id: "bi-dah.10.1", parent: "bi-dah", title: "Episode Two: The Walk Out needs a place and a painting", priority: 2, labels: ["episode-two", "human", "story"] }),
    // Claude's
    card({ id: "bi-cl.1", parent: "bi-bm3", title: "Fix the Errand's place", assignee: "Claude", labels: ["episode-one"], status: "in_progress" }),
    card({ id: "bi-cl.2", parent: "bi-bm3", title: "Re-read Kit Issue", assignee: "Claude", labels: ["episode-one"] }),
    // done, iced, backup decision
    card({ id: "bi-done", parent: "bi-bm3", title: "Done thing", status: "closed", assignee: "Claude", labels: [] }),
    card({ id: "bi-ice", title: "Iced thing", status: "deferred", defer_until: "2027-02-06T00:00:00Z", assignee: undefined, labels: ["icebox"] }),
    card({ id: "bi-cy2.6", title: "Decide: where the board is backed up off this machine", issue_type: "decision", priority: 1, labels: ["github", "human"] }),
  ];
}

export const READY_IDS = new Set(["bi-cl.2", "bi-se9.1", "bi-bm3.1", "bi-bm3.12", "bi-bm3.13", "bi-dah.2", "bi-dah.10.1", "bi-cy2.6"]);

const PLAN = [
  ["episode-c1e1--from-up-here", "From Up Here", "Episode One", 0, "early morning", "awaiting-read", "Kind: plot"],
  ["episode-c1e1--the-road-in", "The Road In", "Episode One", 0, "morning", "awaiting-read", "Arrive: letters. // Next: the gate. // Kind: light"],
  ["episode-c1e1--assembly", "Assembly", "Episode One", 1, "late morning", "awaiting-read", "Arrive: the bell. // Next: first period. // Kind: plot"],
  ["episode-c1e1--kit-issue", "Kit Issue", "Episode One", 1, "afternoon", "awaiting-read", "Arrive: stores. // Next: the errand. // Kind: light"],
  ["episode-c1e1--way-in-ferry", "Way In: By Ferry", "Episode One", 0, "early morning", "unwritten", "Seat 1. // After: c1e1--the-road-in // Branch: any order // Group: ways-in // Kind: light"],
  ["episode-c1e2--the-board", "The Board", "Episode Two", 2, "morning", "old-draft", "Arrive: a board. // Next: school. // Kind: light"],
];

export function canon() {
  return {
    now: { chapter: 1 },
    presentYear: 4921,
    rereadNow: 6,
    scenes: PLAN.map(([id, title, episode, day, time, state, note]) => ({ id, title, episode, chapter: 1, day, time, state, note, inCanon: state !== "unwritten" && state !== "old-draft", beats: [] })),
    docs: new Map([
      ["episode-c1e1--from-up-here", { lines: [{ k: "title", t: "From Up Here" }], hash: "aaaa", words: 400 }],
      ["episode-c1e1--the-road-in", { lines: [{ k: "title", t: "The Road In" }], hash: "bbbb", words: 600 }],
      ["episode-c1e1--assembly", { lines: [{ k: "title", t: "Assembly" }], hash: "cccc", words: 1200 }],
      ["episode-c1e1--kit-issue", { lines: [{ k: "title", t: "Kit Issue" }], hash: "dddd", words: 900 }],
    ]),
    rereads: new Map([
      ["episode-c1e1--from-up-here", { version: 1, against: 6, date: "2026-10-18", state: "awaiting read", words: 300 }],
      ["episode-c1e1--the-road-in", { version: 1, against: 4, date: "2026-10-18", state: "awaiting read", words: 300 }],
      ["episode-c1e1--assembly", { version: 1, against: 4, date: "2026-10-18", state: "awaiting read", words: 600 }],
    ]),
    problems: [],
    byScene: new Map([["episode-c1e1--kit-issue", [{ level: "warn", message: "nobu → nobu.off-book: promised here, not told yet" }]]]),
    planAt: new Map([
      ["episode-c1e1--from-up-here", { path: "canon/plan/chapter-01.md", line: 24 }],
      ["episode-c1e1--the-road-in", { path: "canon/plan/chapter-01.md", line: 25 }],
      ["episode-c1e1--assembly", { path: "canon/plan/chapter-01.md", line: 27 }],
      ["episode-c1e1--kit-issue", { path: "canon/plan/chapter-01.md", line: 29 }],
      ["episode-c1e1--way-in-ferry", { path: "canon/plan/chapter-01.md", line: 26 }],
    ]),
    health: {
      horizon: 4,
      findings: [
        { check: "decision-due", id: "nozomi.what-she-says", message: "open, and due by chapter 2" },
        { check: "weak-question", id: "whats-under-the-tarp", message: "only 1 road(s)" },
        { check: "told-unused", id: "nobu.off-book", message: "told and unused" },
        { check: "told-unused", id: "x.y", message: "told and unused" },
      ],
    },
    merges: { total: 5, waiting: 3, accepted: 2, oldest: "2026-10-07" },
    books: [{ id: "book-i", title: "Grunt Work", status: "sketch", from: 1, to: 4 }],
    chapters: [{ id: "chapter-01", n: 1, title: "the plan", status: null, beats: 0 }],
    questions: [{ id: "whats-under-the-tarp", title: "What's under the tarp?", roads: 1 }],
    counts: { facts: 10, ideas: 2, decisions: 5 },
  };
}

export function signoff() {
  const row = (id, requiredFail, sited = true, over = {}) => [id, { id, requiredFail, recommendedFail: 0, sited, offMap: null, live: false, inReview: false, blocked: false, stale: false, status: "drafted", passes: {}, locationRef: null, failing: [], ...over }];
  const S1 = { id: "S1", pass: "seam", question: "Does the scene declare a real coordinate at each edge?", detail: "opens with no locationRef and is not `scattered` -- every other state owes a real coordinate" };
  const P2 = { id: "P2", pass: "place", question: "Is the location an exact correspondence?", detail: "marked approximate -- a guess recorded as a fact is how a map stops being trustworthy" };
  return {
    rows: new Map([
      row("episode-c1e1--from-up-here", 0),
      row("episode-c1e1--the-road-in", 0, true, { locationRef: "candidate-gate" }),
      row("episode-c1e1--assembly", 2, true, { locationRef: "the-drill-hall", failing: [S1, P2] }),
      row("episode-c1e1--kit-issue", 0, false),
    ]),
    legs: new Map([["episode-c1e1--kit-issue", { cutFires: false, legitimate: false, reason: "episode-c1e1--kit-issue has no location to arrive at", from: "episode-c1e1--assembly" }]]),
    totals: {},
    checklistVersion: 7,
  };
}

export const safe = {
  git: { available: true, uncommitted: 0, ahead: 0, behind: 0, lastCommitDays: 0, lastCommitText: "2 hours ago", branch: "master" },
  deploy: { upToDate: true, text: "up to date with this working tree (build abc)" },
  autosync: { running: true, paused: false, failed: false, pending: false, text: "Auto-sync: watching" },
  edits: { waiting: 0, clashes: 0, ok: true, text: "Nothing of yours is waiting." },
};

export function input(over = {}) {
  return { now: NOW, root: "/repo", cards: cards(), readyIds: READY_IDS, canon: canon(), signoff: signoff(), ...safe, timeline: { running: false, pages: 0, viewing: null }, state: emptyState(), ...over };
}
