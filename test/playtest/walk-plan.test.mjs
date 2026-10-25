/**
 * The GM walker's pure halves (tools/playtest/core/walk-plan.mjs): the plan read from the compiled GM Book, and the judgement that turns
 * what the walker saw into findings. The browser half (bots/gm-walker.mjs) is proved by a live walk on the playtest Foundry
 * (design/playtest-process.md section 13), never by calling its handlers. The Book replaced the Scene Runner on 2026-10-25 (bd bi-orp).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildWalkPlan, emptyLeverObservation, emptyObservation, judgeScene, summarizeWalk } from "../../tools/playtest/core/walk-plan.mjs";

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const book = (id) => JSON.parse(readFileSync(path.join(repo, "data", "book", `${id}.json`), "utf8"));

test("the plan for Episode One is every Book page in play order, with what each card asks the GM to press", () => {
  const c1e1 = book("c1e1");
  const plan = buildWalkPlan(c1e1);
  assert.equal(plan.episodeId, "c1e1");
  assert.equal(plan.ref, "episode-c1e1-mothers-maiden-name", "the walker opens a page through the episode it belongs to");
  assert.deepEqual(plan.missing, []);
  assert.equal(plan.scenes.length, c1e1.scenes.length);
  assert.deepEqual(plan.scenes.map((s) => s.order), [...plan.scenes.map((s) => s.order)].sort((a, b) => a - b), "in play order");
  const levers = plan.scenes.flatMap((s) => s.levers);
  const authored = c1e1.scenes.flatMap((p) => p.levers ?? []);
  assert.equal(levers.length, authored.length);
  assert.equal(levers.filter((l) => l.check).length, authored.filter((l) => l.check).length);
  assert.equal(levers.filter((l) => l.choice).length, authored.filter((l) => l.options?.length).length);
  assert.ok(levers.some((l) => l.fight), "the fight is in the plan");
  assert.ok(levers.some((l) => l.handout), "the papers are in the plan");
  assert.equal(plan.scenes.reduce((n, s) => n + s.reads.length, 0), c1e1.scenes.reduce((n, p) => n + (p.open?.read ?? []).length, 0));
  assert.ok(plan.scenes.every((s) => s.kind === "scene" && s.backdrop), "every Episode One page has a backdrop to open it through");
  assert.ok(plan.scenes.some((s) => s.objectives.length) && plan.scenes.some((s) => s.stage.length), "objective chips and stage cues are in the plan");
  assert.equal(plan.scenes.at(-1).next, null);
  assert.equal(plan.scenes[0].next, plan.scenes[1].id);
});

test("the plan for the haunts is a night per page: draw, play, deal rumours where there is a mill, rest", () => {
  const plan = buildWalkPlan(book("haunts"));
  assert.equal(plan.kind, "haunts");
  assert.ok(plan.scenes.length >= 10 && plan.scenes.every((s) => s.kind === "haunt"));
  assert.ok(plan.scenes.every((s) => s.events > 0), "every haunt has a deck");
  assert.ok(plan.scenes.some((s) => s.rumours), "the rumour mill deals rumours");
  assert.ok(plan.scenes.some((s) => s.rest), "a rest heals");
});

test("the plan can be cut to a few pages by page id, short name or backdrop, still in play order", () => {
  const plan = buildWalkPlan(book("c1e1"), { scenes: ["flood-tunnel", "episode-c1e1--the-road-in", "c1e1-canteen"] });
  assert.deepEqual(plan.scenes.map((s) => s.id), ["c1e1-the-road-in", "c1e1-canteen", "c1e1-flood-tunnel"]);
  assert.deepEqual(plan.missing, []);
  // Regression (run book-walk-4): a cut walk still expects each page's footer to offer the episode's own next page.
  assert.equal(plan.scenes[0].next, "c1e1-intake-medicals");
  assert.equal(plan.scenes[2].next, null);
});

test("a page the Book does not have is named, not walked", () => {
  const plan = buildWalkPlan(book("c1e1"), { scenes: ["no-such-page"] });
  assert.deepEqual(plan.missing, ["no-such-page"]);
  assert.equal(plan.scenes.length, 0);
});

const scene = {
  id: "s",
  kind: "scene",
  title: "A Scene",
  order: 1,
  backdrop: "episode-x--s",
  reads: ["r1", "r2"],
  levers: [
    { id: "talk", kind: "talk", title: "Talk", conditional: false, check: true, choice: null, fight: false, handout: null, departure: false, reads: false },
    { id: "pick", kind: "choice", title: "Pick", conditional: false, check: false, choice: ["x", "y"], fight: false, handout: null, departure: false, reads: false },
    { id: "later", kind: "talk", title: "Later", conditional: true, check: false, choice: null, fight: false, handout: null, departure: false, reads: false },
    { id: "brawl", kind: "fight", title: "Brawl", conditional: false, check: false, choice: null, fight: true, handout: "letter", departure: false, reads: false }
  ],
  landings: ["out"],
  objectives: [{ index: 0, act: "give", objective: "o", part: null, lever: "talk" }],
  stage: [{ index: 0, id: "cue", lever: null }],
  events: 0,
  rumours: false,
  rest: false,
  next: "t"
};

function cleanWalk() {
  const seen = emptyObservation();
  seen.reached = true;
  seen.live = true;
  seen.readsShown = 2;
  seen.readsMarked = 2;
  seen.levers.talk = { ...emptyLeverObservation(), shown: true, opened: true, checksOpened: 1, asked: 6, rolled: 6, checksClosed: 1, recorded: 6 };
  seen.levers.pick = { ...emptyLeverObservation(), shown: true, opened: true, choiceAsked: true, choiceSettled: true, picks: 6 };
  seen.levers.later = { ...emptyLeverObservation(), shown: true, opened: true };
  seen.levers.brawl = { ...emptyLeverObservation(), shown: true, opened: true, fightSetUp: true, handoutGiven: true };
  seen.objectives = { pressed: [0], done: [0], stuck: [] };
  seen.stage = { pressed: [0] };
  seen.landing = { stamped: true, closed: true };
  seen.nextOffered = true;
  return seen;
}

test("a clean walk finds nothing", () => {
  assert.deepEqual(judgeScene(scene, cleanWalk()), []);
});

test("a page the walk could not reach is one S1, and nothing else is judged", () => {
  const seen = emptyObservation();
  seen.error = "jumpToScene threw";
  const out = judgeScene(scene, seen);
  assert.equal(out.length, 1);
  assert.equal(out[0].severity, "S1");
  assert.match(out[0].summary, /could not reach "A Scene": jumpToScene threw/);
  assert.equal(out[0].channel, "walker");
  assert.match(judgeScene(scene, emptyObservation())[0].summary, /the GM Book never showed its page/);
});

test("every way a card can fail is named, at the right severity", () => {
  const seen = cleanWalk();
  seen.live = false;
  seen.readsMarked = 1;
  seen.levers.talk = { ...seen.levers.talk, rolled: 2, recorded: 0 };
  seen.levers.pick = { ...seen.levers.pick, choiceSettled: false, picks: 0 };
  seen.levers.later = { ...seen.levers.later, available: false };
  seen.levers.brawl = { ...seen.levers.brawl, fightSetUp: false, handoutGiven: false };
  seen.objectives = { pressed: [], done: [], stuck: [0] };
  seen.stage = { pressed: [] };
  seen.landing = { stamped: false, closed: false };
  seen.nextOffered = false;
  seen.errors = ["TypeError: x is undefined"];
  const out = judgeScene(scene, seen);
  const by = (re) => out.find((f) => re.test(f.summary));
  assert.equal(by(/never went live/).severity, "S2");
  assert.equal(by(/Only 1 of 2 read-aloud/).severity, "S2");
  assert.equal(by(/waits on an earlier choice/).severity, "S3", "a card with only-if may be shut");
  assert.equal(by(/Only 2 of 6/).severity, "S2");
  assert.equal(by(/none was recorded on the card/).severity, "S1");
  assert.equal(by(/never settled/).severity, "S1");
  assert.equal(by(/fight .* could not be set up/).severity, "S1");
  assert.equal(by(/did not file it in the players' Papers/).beat, "brawl");
  assert.match(by(/objective chip/).summary, /never given by then/);
  assert.match(by(/stage cue "cue"/).summary, /no button/);
  assert.match(by(/No landing/).summary, /could be stamped/);
  assert.ok(by(/could not be closed/));
  assert.equal(by(/next page/).severity, "S3");
  assert.match(by(/TypeError/).summary, /In "A Scene"/);
  assert.equal(new Set(out.map((f) => f.key)).size, out.length, "each finding has its own key, so a re-walk files it once");
});

test("a card not drawn, a card shut with no condition, a console that never opened, and no rolls at all are each S1", () => {
  const base = cleanWalk();
  const notDrawn = { ...base, levers: { ...base.levers, talk: emptyLeverObservation() } };
  assert.equal(judgeScene(scene, notDrawn).find((f) => f.beat === "talk").severity, "S1");
  const shut = { ...base, levers: { ...base.levers, pick: { ...base.levers.pick, available: false } } };
  assert.match(judgeScene(scene, shut).find((f) => f.beat === "pick").summary, /has no condition/);
  const noConsole = { ...base, levers: { ...base.levers, talk: { ...base.levers.talk, checksOpened: 0 } } };
  assert.match(judgeScene(scene, noConsole).map((f) => f.summary).join("|"), /did not open the check console/);
  const noRolls = { ...base, levers: { ...base.levers, talk: { ...base.levers.talk, rolled: 0 } } };
  assert.equal(judgeScene(scene, noRolls).find((f) => /nobody's roll arrived/.test(f.summary)).severity, "S1");
});

test("a haunt night is judged by draw, play, rumours, rest and close", () => {
  const haunt = { ...scene, kind: "haunt", levers: [], objectives: [], stage: [], landings: [], events: 9, rumours: true, rest: true };
  const seen = { ...emptyObservation(), reached: true, live: true, readsShown: 2, readsMarked: 2 };
  const out = judgeScene(haunt, seen);
  assert.match(out.map((f) => f.summary).join("|"), /Nothing could be drawn/);
  assert.match(out.map((f) => f.summary).join("|"), /rumour mill .* dealt nothing/);
  assert.match(out.map((f) => f.summary).join("|"), /rest .* could not be applied/);
  assert.match(out.map((f) => f.summary).join("|"), /night .* could not be closed/);
  const night = { ...seen, haunt: { drawn: 1, resulted: true, played: true, dealt: 2, rested: true, closed: true } };
  assert.deepEqual(judgeScene(haunt, night), []);
});

test("the summary is one line per page and a total", () => {
  const plan = { episodeId: "x", scenes: [scene] };
  const text = summarizeWalk(plan, { s: cleanWalk() });
  assert.match(text, /walked +A Scene +cards 4\/4 +checks 1\/1 +closed/);
  assert.match(text, /total: 4\/4 cards worked across 1 pages/);
  assert.match(summarizeWalk(plan, {}), /MISSED/);
});
