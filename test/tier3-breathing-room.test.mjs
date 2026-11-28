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

test("02: the round keys and their names fit their 172px column with room to spare", () => {
  // The flank (top 16, bottom 8 of the 196px faceplate) holds two keys with their names and the Init / Fight pill.
  const key = px(rule(components, ".bi-deck-round"), "height");
  const gap = px(rule(components, ".bi-deck-defence"), "gap");
  const name = px(rule(components, ".bi-deck-round__label"), "font-size");
  const pill = 24;
  const used = 2 * (key + gap + name) + pill;
  assert.ok(gap >= 5, `a name stands at least 5px clear of its key (is ${gap})`);
  // Before C158: 2 x (52 + 3 + 13) + 24 = 160, 12px for three gaps, and the names touched the keys and the pill.
  assert.ok(172 - used >= 18, `at least 18px left over to space the column (${172 - used}px)`);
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
