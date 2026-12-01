// Rebuilds one stretch of DEPTH.md from templates (PROTOCOL section 10a, step 6).
//
// A template is new prose, one paragraph to a line, with directives that copy text from the old edition word for
// word, so that nothing which stays is ever retyped:
//
//     {{keep "first words" .. "last words"}}
//
// Anchors are matched as words, so line breaks do not matter. Each must be found exactly once in the old stretch.
// A line of new text straight after a directive is joined to the kept paragraph. New paragraphs are wrapped to
// the story's width; headings, tables and rules are left alone. If any directive fails, nothing is written.
//
// It reports how many passages were kept, and lists every old paragraph that was NOT carried over as it stood, so
// that each one dropped is a choice and never an accident.
//
//   node tools/edition/assemble.mjs --old archive/editions/DEPTH.fourth-edition.md \
//        --from "## Episode 0 · Induction" --to "# Book Two · The Big Leagues" --templates <folder> [--dry]
//
// The templates are every file named tpl-*.md in the folder, in name order. It was written for the fifth edition.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, lf, wordsRe, wrap, writeSafe } from './edlib.mjs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
const dry = process.argv.includes('--dry');
const oldRel = arg('old');
const from = arg('from');
const to = arg('to');
const folder = arg('templates');
if (!oldRel || !from || !to || !folder) {
  console.error('usage: assemble.mjs --old <old edition> --from "<first heading>" --to "<heading after the stretch>" --templates <folder> [--dry]');
  process.exit(1);
}

const old = lf(fs.readFileSync(ROOT + oldRel, 'utf8'));
const A = old.indexOf(from);
const B = old.indexOf(to);
if (A < 0 || B < A) { console.error('the old stretch was not found'); process.exit(1); }
const region = old.slice(A, B);

const problems = [];
const spans = [];
function keep(a, b) {
  const ha = [...region.matchAll(wordsRe(a))];
  if (ha.length !== 1) { problems.push(`start found ${ha.length} times: "${a}"`); return ''; }
  const hb = [...region.matchAll(wordsRe(b))];
  if (hb.length !== 1) { problems.push(`end found ${hb.length} times: "${b}"`); return ''; }
  const start = ha[0].index;
  const end = hb[0].index + hb[0][0].length;
  if (end <= start) { problems.push(`end comes before start: "${a}" .. "${b}"`); return ''; }
  for (const s of spans) if (start < s[1] && end > s[0]) problems.push(`kept twice: "${a}" overlaps "${s[2]}"`);
  spans.push([start, end, a]);
  return region.slice(start, end);
}

const names = fs.readdirSync(folder).filter((n) => /^tpl-.*\.md$/.test(n)).sort();
if (!names.length) { console.error(`no tpl-*.md files in ${folder}`); process.exit(1); }
const template = names.map((n) => lf(fs.readFileSync(path.join(folder, n), 'utf8')).trim()).join('\n\n');
const KEEP = /^\{\{keep "([^"]+)" \.\. "([^"]+)"\}\}(?:\n([\s\S]*))?$/;
let newWords = 0;
const out = [];
for (const block of template.split(/\n{2,}/)) {
  const b = block.trim();
  if (!b) continue;
  const k = KEEP.exec(b);
  if (k) { out.push(keep(k[1], k[2]) + (k[3] ? `\n${wrap(k[3])}` : '')); if (k[3]) newWords += k[3].split(/\s+/).length; continue; }
  if (b.includes('{{keep')) { problems.push(`a directive is not at the start of its block: ${b.slice(0, 80)}`); continue; }
  newWords += b.split(/\s+/).length;
  if (/^(#|\||---$)/.test(b)) { out.push(b); continue; }
  const lines = b.split('\n');
  if (lines.every((l) => l.startsWith('- '))) { out.push(lines.map((l) => wrap(l, '  ')).join('\n')); continue; }
  if (lines.some((l) => l.startsWith('- '))) { problems.push(`a list is mixed with a paragraph: ${b.slice(0, 80)}`); continue; }
  out.push(wrap(lines.join(' ')));
}
const newRegion = `${out.join('\n\n')}\n\n`;

const covered = (s, e) => spans.some((x) => s >= x[0] && e <= x[1]);
const dropped = [];
let pos = 0;
for (const para of region.split(/\n{2,}/)) {
  const s = region.indexOf(para, pos);
  const e = s + para.length;
  pos = e;
  if (para.trim() && !covered(s, e)) dropped.push(para.trim().replace(/\s+/g, ' '));
}

if (problems.length) { console.error(`STOPPED. Nothing was written.\n  ${problems.join('\n  ')}`); process.exit(1); }
console.log(`${names.length} templates. Kept ${spans.length} passages of the old edition, word for word.`);
console.log(`New or rewritten: about ${newWords} words.`);
console.log(`\n${dropped.length} old paragraphs were not carried over as they stood:`);
for (const d of dropped) console.log(`  · ${d.length > 150 ? `${d.slice(0, 110)} … ${d.slice(-36)}` : d}`);
if (dry) console.log('\nDry run: nothing was written.');
// writeSafe snapshots DEPTH.md inside git before writing it (story/tools/snapshot.mjs, C162): a large rewrite above all.
else { writeSafe(`${ROOT}DEPTH.md`, old.slice(0, A) + newRegion + old.slice(B)); console.log('\nDEPTH.md written.'); }
