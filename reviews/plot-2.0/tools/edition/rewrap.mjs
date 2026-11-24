// Wrap every paragraph and list item of DEPTH.md evenly at the story's width, after an edition's edits have left
// ragged or over-long lines. Tables, headings, rules and anything unusual are left exactly as they are.
// It cannot change a word: it compares the words before and after, and writes nothing if they differ.
//
//   node tools/edition/rewrap.mjs            (DEPTH.md)
//   node tools/edition/rewrap.mjs --dry      (say what would change, write nothing)
//
// A list may hold items one level deep, as a scene's mechanics card does (SCENE-MECHANICS.md): an item that opens
// "  - " is its own item, wrapped with its continuation four spaces in. (Until 23 November a nested item was read as
// the line before it running on, and was folded into it: E0's edition found it.)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, lf, wrap, writeSafe } from './edlib.mjs';

const WIDTH = 114;

/** One list block, wrapped: top-level items with a hanging indent of two, nested items ("  - ") with four. */
function wrapList(lines) {
  const items = [];
  let cur = null;
  for (const l of lines) {
    if (l.startsWith('- ')) { if (cur) items.push(cur); cur = { nested: false, text: l }; }
    else if (/^ {2}- /.test(l)) { if (cur) items.push(cur); cur = { nested: true, text: l.slice(2) }; }
    else cur.text += ` ${l.trim()}`;
  }
  if (cur) items.push(cur);
  return items.map((it) => (it.nested
    ? wrap(it.text, '  ', WIDTH - 2).split('\n').map((l) => `  ${l}`).join('\n')
    : wrap(it.text, '  ', WIDTH))).join('\n');
}

/** The whole text, rewrapped. Returns the new text and how many blocks changed or were left alone. */
export function rewrapText(before) {
  let changed = 0;
  let skipped = 0;
  const out = before.split('\n\n').map((b) => {
    const lines = b.split('\n');
    if (!b.trim() || lines.some((l) => /^(#|\||---$|```|>|\d+\. )/.test(l) || / {2}$/.test(l))) return b;
    let fixed;
    if (lines[0].startsWith('- ')) {
      // every line is an item, a nested item, or the continuation of one; anything deeper is left alone
      if (lines.some((l) => !/^(- | {2}- | {2}\S| {4}\S)/.test(l)) || lines.some((l) => /^ {4,}- /.test(l))) { skipped++; return b; }
      fixed = wrapList(lines);
    } else {
      if (lines.some((l) => /^ *- /.test(l))) { skipped++; return b; }
      fixed = wrap(lines.join(' '), '', WIDTH);
    }
    if (fixed !== b) changed++;
    return fixed;
  }).join('\n\n');
  return { out, changed, skipped };
}

const words = (s) => s.split(/\s+/).filter(Boolean).join(' ');

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const dry = process.argv.includes('--dry');
  const file = `${ROOT}DEPTH.md`;
  const before = lf(fs.readFileSync(file, 'utf8'));
  const { out, changed, skipped } = rewrapText(before);
  if (words(out) !== words(before)) { console.error('STOPPED: wrapping would have changed a word. Nothing was written.'); process.exit(1); }
  if (!dry) writeSafe(file, out);
  console.log(`${changed} paragraphs ${dry ? 'would be' : 'were'} wrapped again; ${skipped} unusual blocks left alone; not one word changed.`);
}
