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
