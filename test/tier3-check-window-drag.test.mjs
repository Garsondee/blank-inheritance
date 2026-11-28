// The check window drags without lag (Ingram's live test, 2026-11-28: "This panel is very laggy when moving around").
// Measured by a Chrome trace of a real mouse drag in the local Foundry: paint fell from about 500 ms to 107 ms when the
// window moved on its own compositor layer. This holds the rule, and the one thing a layer would break.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const css = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance", "styles", "bi-check.css"),
  "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

test("the check window moves on its own compositor layer, so a drag does not repaint it", () => {
  assert.match(css, /\.bi-check-window\s*\{\s*will-change:\s*transform;\s*\}/);
});

test("nothing inside the check window is position: fixed, which its own layer would re-anchor to the window", () => {
  assert.doesNotMatch(css, /position:\s*fixed/);
});
