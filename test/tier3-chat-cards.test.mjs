// Chat cards are readable (Ingram, 2026-11-28: "CSS text visibility issues", with a screenshot of a save card and a
// strike card in the log). Found live: the log's cards were on the black face, while sf2e writes a card's labels, tags,
// timestamp and result line in a dark ink meant for a light card (1.02:1); and its trait tags put white text on the
// alternate tan (3.4:1). Measured in the local Foundry by a script over every text node of a save, a strike and a
// narration card; after the fix, none under 4.5:1.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const styles = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance", "styles");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const bridge = strip(readFileSync(path.join(styles, "bi-foundry-bridge.css"), "utf8"));
const tokens = strip(readFileSync(path.join(styles, "bi-tokens.css"), "utf8"));

const hex = (name) => tokens.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("every chat card is the white plate, with Foundry's text ramp set to the plate's inks", () => {
  const card = bridge.match(/body\.bi-theme \.chat-message\s*\{([^}]*)\}/);
  assert.ok(card, "one rule for every chat card, in the log and as a popup");
  assert.match(card[1], /background:[^;]*--bi-mil-plate/);
  for (const v of ["--color-text-primary", "--color-text-secondary", "--color-text-subtle"]) {
    assert.match(card[1], new RegExp(`${v}:\\s*var\\(--bi-mil-ink`), `${v} is an ink inside a card`);
  }
  assert.doesNotMatch(bridge, /\.chat-message[^{]*\{[^}]*background:[^;]*--bi-mil-black/, "no card on the black face");
  assert.ok(contrast(hex("--bi-mil-ink-soft"), hex("--bi-mil-plate")) >= 4.5);
});

test("sf2e's trait tags (white on the alternate colour) are readable", () => {
  const alt = bridge.match(/--color-pf-alternate:\s*var\((--bi-mil-[\w-]+)\)/)[1];
  assert.ok(contrast("#ffffff", hex(alt)) >= 4.5, `white on ${alt}`);
});
