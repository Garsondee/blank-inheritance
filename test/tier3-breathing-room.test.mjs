// C158, Ingram's first live test of the GM Book (2026-11-28): "Some CSS failings. Lack of breathing room."
// Three of her screenshots outside the Book (reviews/feedback-2026-11-28-book-test/): the deck's round ASK keys, the
// sidebar's edge, the pressed chat tab. Each failing is held here so it cannot come back.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const styles = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance", "styles");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const components = strip(readFileSync(path.join(styles, "bi-components.css"), "utf8"));
const bridge = strip(readFileSync(path.join(styles, "bi-foundry-bridge.css"), "utf8"));
const rule = (css, selector) => {
  const m = css.match(new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule for ${selector}`);
  return m[1];
};
const px = (body, prop) => Number(body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)px`))?.[1]);

test("02: the save windows and the keys under them stand at least 7px apart", async () => {
  // Each flank holds two of the save windows (2026-11-30: in the round keys' places, the names now inside them) and the
  // Init / turn key, and on a player's deck SHEET or PARTY beside it. Before C158 the names touched the keys and the
  // pill. Since round three (2026-11-30) the windows stand where core/save-windows.mjs puts them, shaped to the orb, and
  // the keys in the band under them: what is held is the space between the rows, and under the lower one.
  const { SAVE_WINDOW_LAYOUT } = await import("../module/blank-inheritance/scripts/core/save-windows.mjs");
  const [[, upperEnd], [lowerTop, lowerEnd]] = SAVE_WINDOW_LAYOUT.rows;
  assert.ok(lowerTop - upperEnd >= 7, `the rows stand ${lowerTop - upperEnd}px apart`);
  // the keys are the membrane keypad's since round three: one strip a side, its top the keys' top
  const keys = px(rule(components, ".bi-membrane"), "top");
  assert.ok(keys - lowerEnd >= 7, `the keypad stands ${keys - lowerEnd}px under the lower windows`);
});

test("03: the sidebar's strip is not framed as a box, and no bright rule runs down beside it", () => {
  const tabs = rule(bridge, "body.bi-theme #sidebar-tabs");
  assert.doesNotMatch(tabs, /border(-radius)?:|box-shadow:|background:/, "no frame, corner, lit edge or fill to hang below the last key");
  const face = rule(bridge, "body.bi-theme #sidebar-content");
  assert.doesNotMatch(face, /border-left:|box-shadow:/, "no olive border and lit line down the face's edge");
});

test("04: the keys stand in the middle of their column, apart, and the pressed one is not jammed against the edge", () => {
  const tabs = rule(bridge, "body.bi-theme #sidebar-tabs");
  const [vertical, horizontal] = tabs.match(/padding:\s*(\d+)px\s+(\d+)px\s*;/)?.slice(1).map(Number) ?? [];
  assert.ok(horizontal >= 8 && vertical >= 8, "even padding on both sides of the keys (Foundry's own is 16px right, 0 left)");
  assert.ok(px(rule(bridge, "body.bi-theme #sidebar-tabs > menu"), "gap") >= 10, "keys 10px apart");
  const pressed = rule(bridge, "body.bi-theme #sidebar-tabs button.ui-control[aria-pressed=true]");
  assert.match(pressed, /inset 0 0 0 2px var\(--bi-mil-tan-300\)/, "the pressed key carries a ring, readable when Foundry fades the idle interface");
});
