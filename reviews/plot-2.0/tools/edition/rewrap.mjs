// Wrap every paragraph and list item of DEPTH.md evenly at the story's width, after an edition's edits have left
// ragged or over-long lines. Tables, headings, rules and anything unusual are left exactly as they are.
// It cannot change a word: it compares the words before and after, and writes nothing if they differ.
//
//   node tools/edition/rewrap.mjs            (DEPTH.md)
//   node tools/edition/rewrap.mjs --dry      (say what would change, write nothing)
import fs from 'node:fs';
import { ROOT, lf, wrap } from './edlib.mjs';

const dry = process.argv.includes('--dry');
const file = `${ROOT}DEPTH.md`;
const before = lf(fs.readFileSync(file, 'utf8'));
let changed = 0;
let skipped = 0;
const out = before.split('\n\n').map((b) => {
  const lines = b.split('\n');
  if (!b.trim() || lines.some((l) => /^(#|\||---$|```|>|\d+\. )/.test(l) || / {2}$/.test(l))) return b;
  let fixed;
  if (lines[0].startsWith('- ')) {
    if (lines.some((l) => !l.startsWith('- ') && !l.startsWith('  '))) { skipped++; return b; }
    const items = [];
    let cur = null;
    for (const l of lines) { if (l.startsWith('- ')) { if (cur !== null) items.push(cur); cur = l; } else cur += ` ${l.trim()}`; }
    if (cur !== null) items.push(cur);
    fixed = items.map((it) => wrap(it, '  ')).join('\n');
  } else {
    if (lines.some((l) => l.startsWith('- '))) { skipped++; return b; }
    fixed = wrap(lines.join(' '));
  }
  if (fixed !== b) changed++;
  return fixed;
}).join('\n\n');
const words = (s) => s.split(/\s+/).filter(Boolean).join(' ');
if (words(out) !== words(before)) { console.error('STOPPED: wrapping would have changed a word. Nothing was written.'); process.exit(1); }
if (!dry) fs.writeFileSync(file, out);
console.log(`${changed} paragraphs ${dry ? 'would be' : 'were'} wrapped again; ${skipped} unusual blocks left alone; not one word changed.`);
