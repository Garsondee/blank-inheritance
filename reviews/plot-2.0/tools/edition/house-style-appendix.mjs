// Step 3's change 5 (D183), the last part, 25 November 2026: the seven corrections of HOUSE-STYLE.md section 6 that
// no sweep or audit has needed (reviews/step3-evidence.md, 2.2, "Never in play") move to an appendix at the end, word
// for word, with their numbers. A one-line pointer stays in the list, so that "rule 12" or "rule 19" elsewhere still
// means the same rule. The script checks that every word moved is the same word. Every change or none.
import fs from 'node:fs';
import { writeSafe, ROOT, lf } from './edlib.mjs';

const MOVE = [1, 2, 10, 13, 14, 16, 18];
const file = `${ROOT}HOUSE-STYLE.md`;
const before = lf(fs.readFileSync(file, 'utf8'));
const lines = before.split('\n');
const from = lines.findIndex((l) => l.startsWith('## 6. '));
const to = lines.findIndex((l, i) => i > from && l.startsWith('## 7. '));
if (from < 0 || to < 0) { console.error('STOPPED: section 6 was not found'); process.exit(1); }

// the items of section 6: a numbered line, and its indented continuation lines
const items = [];
for (let i = from + 1; i < to; i += 1) {
  const m = /^(\d+)\. (.*)$/.exec(lines[i]);
  if (!m) continue;
  let j = i + 1;
  while (j < to && /^\s+\S/.test(lines[j])) j += 1;
  items.push({ n: Number(m[1]), from: i, to: j, text: lines.slice(i, j) });
}
const moved = items.filter((it) => MOVE.includes(it.n));
if (moved.length !== MOVE.length) { console.error(`STOPPED: found ${moved.map((m) => m.n)} of ${MOVE}`); process.exit(1); }

const title = (it) => /^\d+\. (\*\*[^*]+\*\*)/.exec(it.text[0])?.[1];
for (const it of [...moved].reverse()) {
  if (!title(it)) { console.error(`STOPPED: rule ${it.n} has no bold title`); process.exit(1); }
  lines.splice(it.from, it.to - it.from, `${it.n}. ${title(it)} In the appendix, at the end.`);
}
const appendix = [
  '',
  '## Appendix: corrections no sweep or audit has needed',
  '',
  '*Moved here on 25 November 2026, word for word and with their numbers, from section 6 (D183, change 5). No sweep or',
  'audit has found a breach of them (`reviews/step3-evidence.md`, 2.2). They still stand. Rules 1 and 2 are said in the',
  'Summary as well. Rule 13\'s last sentence is about process, and the arrow (D183) now does part of it. Rule 10 is D99',
  'too (PROTOCOL section 5).*',
  '',
  ...moved.flatMap((it) => it.text),
];
let after = lines.join('\n').replace(/\n+$/, '');
after = `${after}\n${appendix.join('\n')}\n`;

// every word that left the list is in the appendix, unchanged
const words = (a) => a.join(' ').split(/\s+/).filter(Boolean).join(' ');
const appended = after.slice(after.indexOf('## Appendix: corrections')).split('\n');
for (const it of moved) {
  const block = appended.slice(appended.findIndex((l) => l.startsWith(`${it.n}. `)));
  if (words(block.slice(0, it.text.length)) !== words(it.text)) { console.error(`STOPPED: rule ${it.n} would change`); process.exit(1); }
}
// Markdown would number an ordered list from its first item, so the appendix writes "10\." to show each rule's own.
const at = after.indexOf('## Appendix: corrections');
after = after.slice(0, at) + after.slice(at).replace(/^(\d+)\. /gm, (m, n) => `${n}\\. `);
writeSafe(file, after);
console.log(`HOUSE-STYLE.md: rules ${MOVE.join(', ')} moved to the appendix; a pointer for each stays in section 6.`);
