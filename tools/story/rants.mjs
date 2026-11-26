// Ingram's rants as data (story/sources/S002.md since C134; canon/README.md "What lives here"): every message she types in a story
// conversation, word for word, newest last. Each entry is a `## date · what she was answering` heading, an `answering:`
// line, then her words as quoted paragraphs. Reading them as entries, not one long file, lets a question about Kiri find
// the three times she talked about Kiri without anyone having to remember which day.
import fs from "node:fs";
import path from "node:path";

import { lf, quotesOf } from "./format.mjs";

/** The entries of a rants file: [{ id: "S002.7", source, n, date, title, answering, quotes: [paragraphs], line }]. */
export function parseRants(text, source = "S002") {
  const lines = lf(text).split("\n");
  const entries = [];
  let cur = null;
  lines.forEach((line, i) => {
    const h = line.match(/^## (\d{4}-\d{2}-\d{2}) · (.+)$/);
    if (h) {
      cur = { id: `${source}.${entries.length + 1}`, source, n: entries.length + 1, date: h[1], title: h[2].trim(), answering: null, body: [], line: i + 1 };
      entries.push(cur);
    } else if (cur) cur.body.push(line);
  });
  return entries.map(({ body, ...e }) => {
    const raw = body.join("\n");
    return { ...e, answering: (raw.match(/^answering: (.+)$/m) || [])[1] || null, quotes: quotesOf(raw) };
  });
}

/** Every rant on record in this repo (S002 only; the cross-project file in ~/.claude/rants holds the same words). */
export function loadRants(root) {
  const file = path.join(root, "story/sources/S002.md");
  if (!fs.existsSync(file)) return [];
  return parseRants(fs.readFileSync(file, "utf8"), "S002");
}
