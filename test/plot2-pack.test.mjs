// Plot 2.0 briefing pack: it carries the three weights, the Core word for word and Ingram's own request.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildPack, demote, herWords } from "../tools/plot2/build-pack.mjs";

test("demote nests headings and leaves other lines alone", () => {
  assert.equal(demote("# A\ntext #1\n## B", 2), "### A\ntext #1\n#### B");
});

test("herWords keeps only the dated Plot 2.0 / Fable sections, verbatim", () => {
  const s = "## 2026-11-01 · Other\n\n> no\n\n## 2026-11-13 · Plot 2.0: x\n\n> yes, her words\n";
  assert.equal(herWords(s), "## 2026-11-13 · Plot 2.0: x\n\n> yes, her words");
});

test("the pack holds every section, the Core verbatim and her request", () => {
  const md = buildPack();
  for (let n = 1; n <= 10; n++) assert.match(md, new RegExp(`^## ${n}\\. `, "m"), `section ${n}`);
  assert.match(md, /not sacred/);
  const firstCoreLine = fs.readFileSync("canon/core.md", "utf8").replace(/\r\n/g, "\n").split("\n").find((l) => l.startsWith("- "));
  assert.ok(md.includes(firstCoreLine), "the Core is copied word for word");
  assert.match(md, /### 2026-11-13 · .*Plot 2\.0/);
});
