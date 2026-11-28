// The GM Book's width and the size of its words (core/book/layout.mjs). Ingram, 2026-11-21: "The Scene Runner needs a way to
// shrink it's width and it would be nice to include a + / - set of buttons to change font size." On her 2560-wide window the
// narrowest of the three widths it had was 760 pixels.

import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOK_WIDTH, TEXT_SIZES, bookWidthCss, clampBookWidth, stepTextSize, textSizeOf, textSizeView } from "../../module/blank-inheritance/scripts/core/book/layout.mjs";

test("the Book can be drawn far narrower than the old Narrow, but never too narrow to use nor wider than most of the window", () => {
  assert.ok(BOOK_WIDTH.least < 760 / 2, "less than half the old narrowest on her window");
  assert.equal(clampBookWidth(420, 2560), 420);
  assert.equal(clampBookWidth(100, 2560), BOOK_WIDTH.least, "too narrow: the least");
  assert.equal(clampBookWidth(5000, 2560), Math.floor(2560 * BOOK_WIDTH.mostShare), "too wide: most of the window, no more");
  assert.equal(clampBookWidth(0, 2560), 0, "nothing kept: the usual width");
  assert.equal(clampBookWidth(NaN, 2560), 0);
  assert.equal(bookWidthCss(0, 2560), BOOK_WIDTH.usual);
  assert.equal(bookWidthCss(430.4, 2560), "430px");
});

test("A- and A+ step through the sizes and stop at either end; the header shows the size and which can still be pressed", () => {
  assert.equal(stepTextSize(1, -1), 0.9);
  assert.equal(stepTextSize(1, 1), 1.1);
  assert.equal(stepTextSize(TEXT_SIZES[0], -1), TEXT_SIZES[0], "already the smallest");
  assert.equal(stepTextSize(TEXT_SIZES.at(-1), 1), TEXT_SIZES.at(-1), "already the biggest");
  assert.equal(textSizeOf(0.93), 0.9, "a size kept by hand lands on the nearest step");
  assert.equal(textSizeOf(undefined), 1);
  assert.deepEqual(textSizeView(1), { value: 1, label: "100%", canDown: true, canUp: true });
  assert.deepEqual(textSizeView(TEXT_SIZES[0]), { value: TEXT_SIZES[0], label: "70%", canDown: false, canUp: true });
  assert.ok(TEXT_SIZES.includes(1), "the Book as designed is one of the steps");
});

test("the old 90% is the new 100%: the Book is drawn at 0.9 of the chosen size (C158)", async () => {
  const { BOOK_BASE_ZOOM, bookZoomOf } = await import("../../module/blank-inheritance/scripts/core/book/layout.mjs");
  assert.equal(BOOK_BASE_ZOOM, 0.9);
  assert.equal(bookZoomOf(1), 0.9, "100% is drawn as 90% was");
  assert.equal(bookZoomOf(undefined), 0.9, "a browser with no size kept starts at the new 100%");
  assert.equal(bookZoomOf(1.1), 0.99);
  assert.equal(textSizeView(1).label, "100%", "and it says 100%");
});

test("the parts of a page are Intro, Main and Outro, with no numbers or counts on their tabs (C158)", async () => {
  const { tabLabel, TABS } = await import("../../module/blank-inheritance/scripts/core/book/view.mjs");
  assert.deepEqual(TABS.map((id) => tabLabel(id)), ["Intro", "Main", "Outro"]);
  assert.deepEqual(TABS.map((id) => tabLabel(id, true)), ["Intro", "The night", "Morning"]);
  const { readFileSync } = await import("node:fs");
  const hbs = readFileSync("module/blank-inheritance/templates/book/book.hbs", "utf8");
  const tabs = hbs.slice(hbs.indexOf('<nav class="bi-book__tabs"'), hbs.indexOf("</nav>", hbs.indexOf('<nav class="bi-book__tabs"')));
  assert.doesNotMatch(tabs, /tab-n|tab-count|\{\{n\}\}|\{\{count\}\}/, "the tab holds its name and nothing else");
});
