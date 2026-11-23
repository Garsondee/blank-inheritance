// E0, stage 3: the Induction's edition (23 November). Carries the narrative pass and the mechanics card of
// scenes/E0.md into DEPTH.md (PROTOCOL 10a): the Induction rewritten from tools/edition/e0-texts.md, and the first
// entries of the gallery, a new section of Book One before "How a scene is written here". The ledger first: E0's
// card, and D148 to D150 and D156 from waiting to the sections that carry them out. Every change or none.
// Archive DEPTH.md into archive/editions/ before running. Run once: node tools/edition/e0-edition.mjs,
// then node tools/edition/rewrap.mjs, then compare the two editions and read back every new paragraph.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const src = fs.readFileSync(path.join(ROOT, 'tools/edition/e0-texts.md'), 'utf8').replace(/\r\n/g, '\n');
const parts = src.split(/^=== (?:E0|GALLERY)\n/m);
if (parts.length !== 3) throw new Error('e0-texts.md: expected an E0 block and a GALLERY block');
const e0 = `${parts[1].replace(/\s+$/, '')}\n\n`;
const gallery = `${parts[2].replace(/\s+$/, '')}\n\n`;
if (!e0.startsWith('## Episode 0 · Induction\n') || !e0.trimEnd().endsWith('---')) throw new Error('the E0 block must start at its heading and end at its rule');
if (!gallery.startsWith('### The gallery\n')) throw new Error('the GALLERY block must start at its heading');

// The ledger first. A field of one record, found by its heading, replaced: every change found exactly once, or none.
function setFields(rel, changes) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  for (const { heading, key, from, to } of changes) {
    const at = lines.findIndex((l) => l.startsWith(heading));
    if (at < 0 || lines.findIndex((l, i) => i > at && l.startsWith(heading)) >= 0) throw new Error(`${rel}: ${heading} not found exactly once`);
    let end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
    if (end < 0) end = lines.length;
    const hits = [];
    for (let i = at + 1; i < end; i++) if (lines[i].startsWith(`${key}: `)) hits.push(i);
    if (hits.length !== 1) throw new Error(`${rel}: ${heading}: ${hits.length} "${key}:" lines`);
    if (lines[hits[0]] !== `${key}: ${from}`) throw new Error(`${rel}: ${heading}: "${key}" is not what was expected: ${lines[hits[0]]}`);
    lines[hits[0]] = `${key}: ${to}`;
  }
  return () => { fs.writeFileSync(file, lines.join(eol)); console.log(`${rel}: ${changes.length} fields changed.`); };
}

const cards = setFields('ledger/plan.md', [
  { heading: '## E0 · ', key: 'beat',
    from: 'The letters. Each reporting date has been brought forward, and nothing explains it.',
    to: 'The six are made, the terms of the game are settled on a page for the players, and each recruit is given a letter whose reporting date has been brought forward, with nothing to explain it.' },
]);
const decisions = setFields('ledger/decisions.md', [
  { heading: '## D148 · ', key: 'in', from: 'pending, doc:RECOMMENDATIONS.md', to: 'E0, B1/the-gallery, doc:RECOMMENDATIONS.md' },
  { heading: '## D149 · ', key: 'in', from: 'pending, doc:RECOMMENDATIONS.md', to: 'E0, B1/the-gallery, doc:RECOMMENDATIONS.md' },
  { heading: '## D150 · ', key: 'in', from: 'pending, doc:RECOMMENDATIONS.md', to: 'E0, B1/the-gallery, doc:RECOMMENDATIONS.md' },
  { heading: '## D156 · ', key: 'in', from: 'pending, doc:FRAME-SCALE.md', to: 'pending, E0, B1/the-gallery, doc:FRAME-SCALE.md' },
]);

// The story: every change or none (edlib stops before writing if an anchor is missing or doubled).
edit('DEPTH.md', [
  { name: 'E0, the new edition', between: ['## Episode 0 · Induction', '# Book One · Grunt Work'], with: e0 },
  { name: 'the gallery, its first entries', find: '### How a scene is written here', before: gallery },
]);
cards();
decisions();
