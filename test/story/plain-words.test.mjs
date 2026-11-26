// D115 (2026-11-01): Ingram, "look for sentences, especially in law, that are essentially meaningless or read like bad
// poetry, are far too ambiguous or are otherwise a sign of an LLM writing notes about things without really understanding
// them." Each phrase below is one the scan found and fixed; this test keeps it from coming back into the lore or the Book.
// Her own quoted words (lines starting ">") and the decision and source records are never scanned.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "../../tools/story/lib.mjs";
import { quoteParts } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";
import { BOOK_HOME } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";

export const EMPTY_PHRASES = [
  [/\bif the (?:story|answer|line) lands\b/i, "say what the player has to do (D115)"],
  [/\bcomes back as the (?:city|quarter|island) (?:keeps )?chang/i, "name the scene that brings it back, or cut it"],
  [/\breturns as the island keeps growing\b/i, "name the scene that brings it back, or cut it"],
  [/\blet it land\b/i, "say what the GM does"],
  [/\bwatch this one land\b/i, "say what he wants to see"],
  [/\bhas to land\b/i, "say what must happen"],
  [/\bload-bearing\b/i, "say what it does"],
  [/\bnobody stayed to name her\b/i, "Ingram's own example of a meaningless sentence"],
  [/^What The /m, "a generated heading: \"What the …\""],
  [/\bof their own accord\b/i, "a generated heading: \"unprompted\""],
  [/\bthe care\.$/m, "say what she cares about"],
];

function files() {
  const out = [];
  const walk = (dir) => { for (const n of fs.readdirSync(dir)) { const p = path.join(dir, n); if (fs.statSync(p).isDirectory()) walk(p); else if (n.endsWith(".md")) out.push(p); } };
  walk(path.join(ROOT, "canon/world"));
  walk(path.join(ROOT, BOOK_HOME));
  return out.filter((p) => !/[\/]reviews[\/]/.test(p));
}

test("the lore and the Book carry none of the empty phrases D115 removed", () => {
  const hits = [];
  for (const file of files()) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      // Her quoted words, her own facts, and facts already cut (their retire list quotes the very words cut) are not scanned.
      const meta = lines.slice(i, i + 3).find((l) => /^status: /.test(l)) || "";
      if (line.startsWith(">") || /by: ingram|status: cut/.test(meta)) return;
      for (const [re, fix] of EMPTY_PHRASES) if (re.test(line)) hits.push(`${path.relative(ROOT, file)}:${i + 1}: ${line.trim().slice(0, 90)} (${fix})`);
    });
  }
  assert.deepEqual(hits, []);
});

test("her quoted words are never cut mid-sentence on the page: whole paragraphs, the rest behind a click", () => {
  const long = `${"First paragraph about Aoi. ".repeat(30)}

"and the child with her face in Chapter 13 has to land" - this is a plot point that I'm not fully aware of. Please explain.`;
  const { head, rest } = quoteParts(long);
  assert.ok(head.trim().endsWith("Aoi."), "the first paragraph whole");
  assert.ok(rest.endsWith("Please explain."), "the whole of her question, behind a click");
  assert.deepEqual(quoteParts("Short."), { head: "Short.", rest: "" });
  const page = fs.readFileSync(path.join(ROOT, "tools/timeline/page/inspector.js"), "utf8");
  assert.ok(page.includes("quoteParts(q)") && page.includes("The rest of her words") && !page.includes("q.slice(0, 900)"));
});
