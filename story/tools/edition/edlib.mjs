// A small all-or-nothing editor for DEPTH.md and the ledger (PROTOCOL section 10a).
//
// Every change is described first and checked first. If any anchor is missing, or is found more than once,
// nothing at all is written and the script says which. Line breaks inside an anchor may fall anywhere: an anchor
// is matched as words, with any white space between them.
//
//   import { edit } from './edlib.mjs';
//   edit('DEPTH.md', [
//     { name: 'what it is', find: 'words already there', to: 'words to put in their place' },
//     { name: '...', find: 'words already there', after: '\n\nA new paragraph.' },
//     { name: '...', find: 'words already there', before: 'A new paragraph.\n\n' },
//     { name: '...', between: ['## One heading', '## The next'], with: 'everything between them, replaced' },
//   ]);
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotBeforeWrite } from '../snapshot.mjs';

export const ROOT = `${path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..').replace(/\\/g, '/')}/`;
export const lf = (s) => s.replace(/\r\n/g, '\n');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const wordsRe = (anchor) => new RegExp(anchor.trim().split(/\s+/).map(esc).join('\\s+'), 'g');

/** Wrap one paragraph to the width the story is kept at. `indent` is the hanging indent of a list item. */
export function wrap(text, indent = '', width = 114) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const lead = lines.length ? indent : '';
    if (line && (lead + line + ' ' + w).length > width) { lines.push(lead + line); line = w; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push((lines.length ? indent : '') + line);
  return lines.join('\n');
}

/**
 * Write a file, and try again if Windows holds it for a moment just after an earlier write (Defender or a sync
 * client): the error is UNKNOWN, EBUSY, EPERM or EACCES. Five tries, a short pause between them; any other error,
 * or the fifth failure, is thrown. `write` is for the tests.
 *
 * Before DEPTH.md itself is written, it is snapshotted as it is, inside git (story/tools/snapshot.mjs, C162): every
 * edition is a point it can be brought back to. A snapshot that cannot be taken stops the write. A stand-in `write`,
 * as the tests use, takes no snapshot unless the test passes its own `snapshot`.
 */
export function writeSafe(file, text, { tries = 5, pauseMs = 250, write = fs.writeFileSync, snapshot } = {}) {
  const snap = snapshot !== undefined ? snapshot : (write === fs.writeFileSync ? snapshotBeforeWrite : null);
  if (snap) snap(file);
  for (let i = 1; ; i++) {
    try { return write(file, text); } catch (e) {
      if (i >= tries || !['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      console.error(`${path.basename(String(file))} was held (${e.code}); trying again (${i + 1} of ${tries}).`);
      if (pauseMs) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, pauseMs);
    }
  }
}

export function edit(rel, changes, root = ROOT) {
  let text = lf(fs.readFileSync(root + rel, 'utf8'));
  const problems = [];
  changes.forEach((c, i) => {
    const name = c.name || `change ${i + 1}`;
    if (c.between) {
      const a = text.indexOf(c.between[0]);
      if (a >= 0 && text.indexOf(c.between[0], a + 1) >= 0) { problems.push(`${name}: "${c.between[0]}" is there more than once, so the block is not certain`); return; }
      const b = a < 0 ? -1 : text.indexOf(c.between[1], a + c.between[0].length);
      if (a < 0 || b < 0) { problems.push(`${name}: the block between "${c.between[0]}" and "${c.between[1]}" was not found`); return; }
      text = text.slice(0, a) + c.with + text.slice(b);
      return;
    }
    const hits = [...text.matchAll(wordsRe(c.find))];
    if (hits.length !== 1) { problems.push(`${name}: found ${hits.length} times, wanted once: "${c.find.slice(0, 70)}"`); return; }
    const at = hits[0].index;
    const len = hits[0][0].length;
    if (c.after !== undefined) text = text.slice(0, at + len) + c.after + text.slice(at + len);
    else if (c.before !== undefined) text = text.slice(0, at) + c.before + text.slice(at);
    else text = text.slice(0, at) + c.to + text.slice(at + len);
  });
  if (problems.length) { console.error(`STOPPED. ${rel} was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
  writeSafe(root + rel, text);
  console.log(`${rel}: ${changes.length} changes made.`);
}
