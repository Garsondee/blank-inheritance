// The Casebook's Part Zero (tools/casebook/detail.mjs), 2026-09-27. Ingram reads rebuilt scenes there, so it must
// show what canon holds: every scene waiting for her read (or approved) in full, and the plan's throughlines.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detailData, detailHtml, detailMarkdown } from "../tools/casebook/detail.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

test("Part Zero shows the plan's throughlines, on the page and in the Markdown copy", () => {
  const d = detailData(ROOT);
  assert.match(d.throughlines, /old town is on the waterfront/);
  assert.ok(detailHtml(d, esc).includes("Throughlines to carry into the rebuilds"));
  assert.ok(detailMarkdown(d, (s) => s).includes("### Throughlines to carry into the rebuilds"));
});

// 1 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/casebook-part-zero.test.mjs.
