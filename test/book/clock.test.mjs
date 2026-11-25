// The day ring follows the 2.0 Book (bi-a67.72, C117): each page may carry its own `clock: day <n>, <quarter>`, and
// going live on it moves the ring there, forward only. Ingram: "Does the clock in the middle of the UI change
// automatically to show the time of day?"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseScene, parseClock } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { ringMoveFor } from "../../module/blank-inheritance/scripts/core/day-ring.mjs";

const page = (front) => `---\nid: t\ntitle: T\n${front}---\n\nThe point: A test.\n`;

test("the parser reads a page's clock, and a page without one has none", () => {
  assert.deepEqual(parseScene(page("clock: day 2, morning\n")).clock, { day: 2, quarter: "morning" });
  assert.deepEqual(parseScene(page("clock: Day 3, Night\n")).clock, { day: 3, quarter: "night" });
  assert.deepEqual(parseScene(page("clock: day 0, evening\n")).clock, { day: 0, quarter: "evening" }, "the day before");
  assert.equal(parseScene(page("")).clock, null);
});

test("a clock that is not a day and a quarter is refused, never guessed", () => {
  for (const bad of ["day -1, morning", "day 2, dawn", "morning", "day two, evening", "day 2 morning"]) {
    assert.throws(() => parseClock(bad), /a clock is "day <n>, <morning\|afternoon\|evening\|night>"/, bad);
  }
  assert.throws(() => parseScene(page("clock: day 2, noon\n")), /a clock is/);
});

test("going live on a page with a later time moves the ring forward", () => {
  assert.deepEqual(ringMoveFor({ clock: { day: 1, quarter: "evening" } }, { day: 1, quarter: "morning" }), { day: 1, quarter: "evening" });
  assert.deepEqual(ringMoveFor({ clock: { day: 2, quarter: "morning" } }, { day: 1, quarter: "night" }), { day: 2, quarter: "morning" });
});

test("an earlier page, or the same moment, never winds it back", () => {
  assert.equal(ringMoveFor({ clock: { day: 1, quarter: "morning" } }, { day: 1, quarter: "night" }), null);
  assert.equal(ringMoveFor({ clock: { day: 1, quarter: "night" } }, { day: 2, quarter: "morning" }), null);
  assert.equal(ringMoveFor({ clock: { day: 2, quarter: "morning" } }, { day: 2, quarter: "morning" }), null);
});

test("a page without a time, or a haunt, leaves it alone", () => {
  assert.equal(ringMoveFor({ clock: null }, { day: 1, quarter: "morning" }), null);
  assert.equal(ringMoveFor({}, { day: 1, quarter: "morning" }), null);
  assert.equal(ringMoveFor({ kind: "haunt", clock: { day: 9, quarter: "night" } }, { day: 1, quarter: "morning" }), null);
});

test("the Foundry layer reads the page's clock, and no longer the old plot's episode files", () => {
  const src = readFileSync(new URL("../../module/blank-inheritance/scripts/foundry/book.mjs", import.meta.url), "utf8");
  const fn = src.slice(src.indexOf("async function followDayRing"), src.indexOf("async function episodeOf"));
  assert.match(fn, /ringMoveFor\(scene, currentMoment\(\)\)/);
  assert.doesNotMatch(src, /data\/campaign\/episodes/);
});

test("the live pages carry DEPTH.md's time: the day before through its quarters, then the first morning", async () => {
  const { readBook } = await import("../../tools/book/build.mjs");
  const { books } = await readBook();
  const clockOf = (id) => books.flatMap((b) => b.scenes).find((s) => s.id === id).clock;
  assert.equal(clockOf("e0-the-induction"), null, "the Induction is outside the story's clock");
  assert.equal(clockOf("b1c1e1-cold-open-first-light"), null, "the cold open is two hundred years ago");
  const want = {
    "b1c1e1s1-dawn": [0, "morning"], "b1c1e1s1-morning": [0, "morning"], "b1c1e1s1-late-morning": [0, "morning"],
    "b1c1e1s1-afternoon": [0, "afternoon"], "b1c1e1s1-evening": [0, "evening"], "b1c1e1s1-night": [0, "night"], "b1c1e1s1-close": [0, "night"],
    "b1c1e1s2-roads": [1, "morning"], "b1c1e1s2-ferry": [1, "morning"], "b1c1e1s2-lorry": [1, "morning"], "b1c1e1s2-tram": [1, "morning"],
    "b1c1e1s2-train": [1, "morning"], "b1c1e1s2-home": [1, "morning"], "b1c1e1s3-intake-medicals": [1, "morning"]
  };
  for (const [id, [day, quarter]] of Object.entries(want)) assert.deepEqual(clockOf(id), { day, quarter }, id);
});
