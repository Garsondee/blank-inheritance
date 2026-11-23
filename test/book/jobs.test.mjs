// The jobs the Book took over from the Scene Runner (bd bi-jrj): objective chips on a page (design/objectives.md), a
// fight's clock on its card (the compactor, D059), and the day ring following the story (design/ux-doctrine.md §7a).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseScene, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { bookView, leverClock, objectiveChips } from "../../module/blank-inheritance/scripts/core/book/view.mjs";
import { clockOf, emptyBookState, nudgeClock, recordResult, setClockAuto } from "../../module/blank-inheritance/scripts/core/book/state.mjs";
import { isLaterMoment } from "../../module/blank-inheritance/scripts/core/day-ring.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const PAGE = `---
id: c9e9-test
title: Test
---
The point: p.

## Open
> Read.

### Then say
- Say.

## Levers

### Do · Clear the jam {#clear-the-jam}
check: Athletics DC 15
success: Clear.
fail: It lurches.

### Fight · The nest {#the-nest}
encounter: c1e1-flood-tunnel
clock: c1e1-compactor-cycle
stakes: Whoever is on the floor.

### Give · The docket {#the-docket}
handout: x/y

## Landings

### Done {#done}
told: Done.

## Objectives

- Give c1e1-the-docket @the-docket: when Vetch hands it over.
- Tick c1e1-the-docket/second-period: when second period is over.
- Close c1e1-the-docket: when it is handed in.
`;

const page = parseScene(PAGE, { file: "t.md" });

test("a page's ## Objectives reads into chips: the act, the objective, its part, the card it sits on, and when", () => {
  assert.deepEqual(
    page.objectives.map(({ line, ...o }) => o),
    [
      { act: "give", objective: "c1e1-the-docket", part: null, lever: "the-docket", when: "when Vetch hands it over." },
      { act: "tick", objective: "c1e1-the-docket", part: "second-period", lever: null, when: "when second period is over." },
      { act: "close", objective: "c1e1-the-docket", part: null, lever: null, when: "when it is handed in." }
    ]
  );
  const bad = (from, to) => () => parseScene(PAGE.replace(from, to), { file: "t.md" });
  assert.throws(bad("- Tick c1e1-the-docket/second-period", "- Tick c1e1-the-docket"), /needs the part/);
  assert.throws(bad("- Close c1e1-the-docket:", "- Close c1e1-the-docket/x:"), /whole objective/);
  assert.throws(bad("- Give c1e1-the-docket @the-docket:", "- Hand c1e1-the-docket:"), (e) => e instanceof BookParseError && /an objective line is/.test(e.message));
});

test("each chip knows whether it has happened, and nothing but a give can be pressed before the objective is given", () => {
  const before = objectiveChips(page, {});
  assert.deepEqual(before.map((c) => [c.act, c.available, c.done, c.waiting]), [["give", true, false, false], ["tick", false, false, true], ["close", false, false, true]]);
  const given = { "c1e1-the-docket": { id: "c1e1-the-docket", status: "active", parts: [{ id: "second-period", state: "open" }] } };
  const docs = { "c1e1-the-docket": { title: "Collect the levelling bubble", parts: { "second-period": "Finish second period" } } };
  const after = objectiveChips(page, { states: given, docs });
  assert.deepEqual(after.map((c) => [c.act, c.available, c.done]), [["give", false, true], ["tick", true, false], ["close", true, false]]);
  assert.equal(after[1].title, "Collect the levelling bubble");
  assert.equal(after[1].partText, "Finish second period");
  const ticked = objectiveChips(page, { states: { "c1e1-the-docket": { ...given["c1e1-the-docket"], parts: [{ id: "second-period", state: "done" }] } } });
  assert.equal(ticked[1].done, true);
  const closed = objectiveChips(page, { states: { "c1e1-the-docket": { ...given["c1e1-the-docket"], status: "done" } } });
  assert.equal(closed[2].done, true);
});

test("the page view puts a chip on the card it names, and the rest at the top of Play", () => {
  const view = bookView({ episode: { id: "c9e9", flags: [], threads: [] }, scenes: [page], cast: [] }, { ...emptyBookState(), reading: page.id });
  assert.deepEqual(view.levers.find((l) => l.id === "the-docket").objectives.map((c) => c.act), ["give"]);
  assert.deepEqual(view.objectives.map((c) => c.act), ["tick", "close"]);
});

// A clock made for this test (test/fixtures/book/clock-subsystem.json): a ceiling of 5, started at 1 by a failed Clear the jam.
const subsystem = JSON.parse(readFileSync(path.join(REPO, "test", "fixtures", "book", "clock-subsystem.json"), "utf8"));
const lever = page.levers.find((l) => l.id === "the-nest");

test("a fight card's clock starts where the scene's results put it, and moves by hand and by round", () => {
  let state = { ...emptyBookState() };
  assert.equal(leverClock(page, lever, state, subsystem).current, 0);
  assert.equal(leverClock(page, lever, state, subsystem).limit, 5);
  state = recordResult(state, page, page.levers[0], { degree: "fail", at: 1 });
  const started = leverClock(page, lever, state, subsystem);
  assert.equal(started.current, 1, "a failed Clear the jam starts the compactor at 1");
  assert.equal(started.latest.atValue, 1);
  assert.equal(started.next.atValue, 2);
  state = nudgeClock(state, page.id, lever.id, started.poolId, 1);
  state = nudgeClock(state, page.id, lever.id, started.poolId, 1);
  assert.equal(leverClock(page, lever, state, subsystem).current, 3);
  state = nudgeClock(state, page.id, lever.id, started.poolId, 9);
  assert.equal(leverClock(page, lever, state, subsystem).current, 5, "never past its ceiling");
  assert.equal(leverClock(page, lever, state, subsystem).canRaise, false);
  assert.equal(clockOf(state, page.id, lever.id).auto, true, "it rises each round unless switched off");
  state = setClockAuto(state, page.id, lever.id, false);
  assert.equal(leverClock(page, lever, state, subsystem).auto, false);
  assert.equal(leverClock(page, page.levers[0], state, subsystem), null, "a card without a clock has none");
});

test("a page's ## Stage cues: one on a card fires with it, the rest are buttons in the Open", () => {
  const staged = parseScene(PAGE.replace("## Objectives", "## Stage\n\n- nest-wakes @the-nest: The nest wakes.\n- someone-enters: Someone enters.\n\n## Objectives"), { file: "t.md" });
  assert.deepEqual(staged.stage.map(({ line, ...c }) => c), [
    { id: "nest-wakes", lever: "the-nest", label: "The nest wakes." },
    { id: "someone-enters", lever: null, label: "Someone enters." }
  ]);
  const view = bookView({ episode: { id: "c9e9", flags: [], threads: [] }, scenes: [staged], cast: [] }, { ...emptyBookState(), reading: staged.id });
  assert.deepEqual(view.levers.find((l) => l.id === "the-nest").stageCues.map((c) => c.id), ["nest-wakes"]);
  assert.deepEqual(view.stageCues.map((c) => c.id), ["someone-enters"]);
  assert.throws(() => parseScene(PAGE.replace("## Objectives", "## Stage\n\n- Nest Wakes!\n\n## Objectives")), /a stage cue is/);
});

test("the day ring only moves forward", () => {
  assert.equal(isLaterMoment({ day: 1, quarter: "evening" }, { day: 1, quarter: "morning" }), true);
  assert.equal(isLaterMoment({ day: 1, quarter: "morning" }, { day: 1, quarter: "evening" }), false);
  assert.equal(isLaterMoment({ day: 2, quarter: "morning" }, { day: 1, quarter: "night" }), true);
  assert.equal(isLaterMoment({ day: 1, quarter: "morning" }, { day: 1, quarter: "morning" }), false);
});
