// A tick that can end several ways asks what the players did (design/book-follows-the-table.md §1b, bi-a67.73, C117).
// Ingram: "some of the check boxes for the Book automatically bring up a dialogue to let me record what the players did
// if that checkbox could end in multiple ways."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { emptyBookState, normalizeBookState, tickSection, closeVisit, undoResult, resultsFor, picksFor, flagIsSet } from "../../module/blank-inheritance/scripts/core/book/state.mjs";
import { SOMETHING_ELSE, asksForEnding, endingLogLine, endingsOf, recordEnding } from "../../module/blank-inheritance/scripts/core/book/endings.mjs";

const PAGE = `---
id: t
title: T
---

The point: A test page.

## Open
> Read this.

### Then say
- Say this.

## Levers
### Look · What they know {#known}
check: Society DC 13
crit: As a success, and more. [+knew-more]
success: They know.
fail: Nothing.

### Choice · Which way {#which-way}
ask: Which way?
- Left | Go left. | Left it is. [+went-left]
- Right | Go right. | Right it is.

### Choice · Each their own {#each-own}
ask: Which?
each: yes
- One | One. | One.
- Two | Two. | Two.

### Do · One ending {#one}
gets: Only one way.
mark: It happened. [+it-happened]

### Look · Everyone rolls {#all-roll}
check: Perception DC 15, each
success: Seen.
fail: Missed.

## People
### Somebody {#somebody}
is: A person.

## Landings
### Done {#done}
looks like: Done.
told: Done.
`;
const scene = parseScene(PAGE);
const fresh = () => emptyBookState();

test("which sections ask: a check's outcomes and a choice's options, two or more, from the page", () => {
  assert.deepEqual(endingsOf(scene, "lever:known").map((e) => e.label), ["Critical success", "Success", "Failure"]);
  assert.deepEqual(endingsOf(scene, "lever:which-way").map((e) => e.label), ["Left", "Right"]);
  assert.ok(asksForEnding(scene, fresh(), "lever:known"));
  assert.ok(asksForEnding(scene, fresh(), "lever:which-way"));
});

test("which never ask: read-aloud, say, people, landings, one ending, per-player questions", () => {
  for (const key of ["open:read-1", "open:say", "person:somebody", "landing:done", "lever:one", "lever:each-own", "lever:all-roll", "lever:nope"]) {
    assert.equal(asksForEnding(scene, fresh(), key), false, key);
  }
});

test("an answered section never asks again: a result, picks, or a note", () => {
  let s = recordEnding(fresh(), scene, "lever:known", { ending: "success", at: 1 });
  assert.equal(asksForEnding(scene, s, "lever:known"), false);
  s = recordEnding(fresh(), scene, "lever:which-way", { ending: "left", at: 1 });
  assert.equal(asksForEnding(scene, s, "lever:which-way"), false);
  s = recordEnding(fresh(), scene, "lever:known", { ending: SOMETHING_ELSE, note: "They bribed the porter", at: 1 });
  assert.equal(asksForEnding(scene, s, "lever:known"), false);
});

test("a named ending goes through the card's own path: a degree is the table's result, and its effects fire", () => {
  const s = recordEnding(fresh(), scene, "lever:known", { ending: "crit", at: 5 });
  assert.deepEqual(resultsFor(s, "t", "known"), [{ who: null, degree: "crit", at: 5 }]);
  assert.ok(flagIsSet(s, "knew-more"));
  assert.match(s.events.at(-1).text, /rolled a critical success on “What they know”/);
  assert.deepEqual(resultsFor(undoResult(s, "t", "known"), "t", "known"), [], "the card's Undo takes it back");
});

test("an option is the table's answer, as the option's pick button records it", () => {
  const s = recordEnding(fresh(), scene, "lever:which-way", { ending: "left", at: 5, names: { u1: "Aiko" } });
  assert.deepEqual(picksFor(s, "t", "which-way"), { table: "left" });
  assert.ok(flagIsSet(s, "went-left"));
  assert.match(s.events.at(-1).text, /The table: Left/);
});

test("Something else is a note beside the tick, and fires nothing", () => {
  const s = recordEnding(fresh(), scene, "lever:known", { ending: SOMETHING_ELSE, note: "  They asked   the porter. ", at: 7 });
  assert.deepEqual(s.endings, { t: { "lever:known": { note: "They asked the porter.", at: 7 } } });
  assert.deepEqual(s.results, {});
  assert.deepEqual(s.flags, {});
  assert.equal(s.events.length, 0);
});

test("an ending the page does not name, or a section that is not a card, changes nothing", () => {
  const s = fresh();
  assert.equal(recordEnding(s, scene, "lever:known", { ending: "critfail" }), s, "the page writes no critical failure");
  assert.equal(recordEnding(s, scene, "open:say", { ending: "success" }), s);
});

test("the record survives a reload; unticking clears a note; closing a haunt's night drops it", () => {
  let s = tickSection(fresh(), "t", "lever:known", true, { at: "x", title: "What they know" });
  s = recordEnding(s, scene, "lever:known", { ending: SOMETHING_ELSE, note: "A bribe", at: 7 });
  const reloaded = normalizeBookState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(reloaded.endings, { t: { "lever:known": { note: "A bribe", at: 7 } } }, "emptyBookState has endings, so a reload keeps it");
  assert.deepEqual(tickSection(reloaded, "t", "lever:known", false, { title: "What they know" }).endings, {});
  assert.deepEqual(closeVisit(reloaded, "t").endings, {});
});

test("the log line says how it ended, in the page's words", () => {
  assert.equal(endingLogLine("What they know", scene, "lever:known", "success"), "Ended: What they know · Success.");
  assert.equal(endingLogLine("Which way", scene, "lever:which-way", "right"), "Ended: Which way · Right.");
  assert.equal(endingLogLine("What they know", scene, "lever:known", SOMETHING_ELSE, "They bribed the porter."), "Ended: What they know · Something else: They bribed the porter.");
  assert.equal(endingLogLine("What they know", scene, "lever:known", SOMETHING_ELSE, ""), "Ended: What they know · Something else.");
});

const OTHER = `---
id: u
title: U
---

The point: A second test page.

## Open
> Read this.

### Then say
- Say this.

## Levers
### Look · Known by {#known-by}
check: Medicine or Society DC 13
success: They know him.
fail: They do not.

### Do · Only one way {#only}
gets: One way.
mark: Done. [+done-it]

## Landings
### Done {#done}
looks like: Done.
told: Done.
`;

test("across a book's pages, only the cards that can end several ways ask", () => {
  const asking = [];
  for (const s of [scene, parseScene(OTHER)]) for (const l of s.levers) if (asksForEnding(s, fresh(), `lever:${l.id}`)) asking.push(`${s.id}/${l.id}`);
  assert.deepEqual(asking, ["t/known", "t/which-way", "u/known-by"]);
});

test("the Book asks in place on the card, after the tick is made, and never in a modal (PAT-4)", () => {
  const src = readFileSync(new URL("../../module/blank-inheritance/scripts/foundry/book.mjs", import.meta.url), "utf8");
  const hbs = readFileSync(new URL("../../module/blank-inheritance/templates/book/book.hbs", import.meta.url), "utf8");
  const tick = src.slice(src.indexOf("static async #onTick"), src.indexOf("static async #onEndingPick"));
  assert.ok(tick.indexOf("tickSection(") < tick.indexOf("asksForEnding("), "the tick is recorded first");
  assert.match(tick, /this\.#asking = \{ sceneId: scene\.id, key \}/);
  assert.doesNotMatch(src, /DialogV2/, "no modal");
  const record = src.slice(src.indexOf("async #recordEnding"), src.indexOf("static async #onMarkRead"));
  assert.match(record, /recordEnding\(s, scene, asking\.key/, "through the one pure record");
  assert.match(record, /endingLogLine\(/);
  assert.match(src, /event\.key === "Escape"[\s\S]{0,120}#onEndingDismiss/, "Escape is Just the tick");
  for (const action of ["endingPick", "endingElse", "endingDismiss"]) assert.match(hbs, new RegExp(`data-action="${action}"`));
  assert.match(hbs, /\{\{#if asking\}\}[\s\S]*How did it end\?/);
  assert.match(hbs, /Just the tick/);
  assert.ok(src.includes("ending.focus("), "the strip, not an ending, takes the focus: a stray Enter records nothing");
  assert.ok(!src.includes(`querySelector("[data-action='endingPick']")?.focus()`));
  assert.match(hbs, /class="bi-ending" role="group" tabindex="-1"/);
});
