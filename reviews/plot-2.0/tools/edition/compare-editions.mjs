// Compare two editions of DEPTH.md paragraph by paragraph, by their words alone (PROTOCOL 10a.4).
// Prints every paragraph of the new edition that the old one does not have, under the id of its section, and every
// paragraph of the old edition that is gone. Run: node tools/edition/compare-editions.mjs <old> [new]
import fs from 'node:fs';
import { ROOT, lf } from './edlib.mjs';
import { depthSections } from '../lib.mjs';

const [oldRel, newRel = 'DEPTH.md'] = process.argv.slice(2);
if (!oldRel) { console.log('usage: compare-editions.mjs <old edition> [new edition]'); process.exit(1); }
const words = (s) => s.split(/\s+/).filter(Boolean).join(' ');

function paragraphs(text) {
  const sections = depthSections(text);
  const out = [];
  for (const s of sections) {
    for (const p of s.text.split(/\n\s*\n/)) if (p.trim()) out.push({ id: s.id, w: words(p), raw: p.trim() });
    out.push({ id: s.id, w: words(`${'#'.repeat(s.level)} ${s.title}`), raw: `${'#'.repeat(s.level)} ${s.title}` });
  }
  return out;
}

const before = paragraphs(lf(fs.readFileSync(ROOT + oldRel, 'utf8')));
const after = paragraphs(lf(fs.readFileSync(ROOT + newRel, 'utf8')));
const had = new Set(before.map((p) => p.w));
const has = new Set(after.map((p) => p.w));
const added = after.filter((p) => !had.has(p.w));
const gone = before.filter((p) => !has.has(p.w));

let at = '';
for (const p of added) {
  if (p.id !== at) { console.log(`\n==== ${p.id}`); at = p.id; }
  console.log(`\n${p.raw}`);
}
console.log(`\n\n---- ${added.length} paragraphs new or changed; ${gone.length} paragraphs of the old edition are gone:`);
for (const p of gone) console.log(`  [${p.id}] ${p.w.slice(0, 110)}...`);
