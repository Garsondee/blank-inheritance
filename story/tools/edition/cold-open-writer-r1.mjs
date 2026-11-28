// The cold open's new read-aloud (28 November 2026), from the prose writer's first round
// (reviews/writer/cold-open/round-1/checked.md), checked by the Boss and approved by her "Yes, at this length". It
// goes in word for word: B1 to B5 where the island, the storm, the city, the crater and the six stood; B6 as the
// descent; B7 as what is left. The writer's block headings are not carried in; its paragraph breaks are. The
// waiting note leaves the "(Where and when" bracket (Flashback 1's stays), and the running time becomes ten minutes.
// Nothing else changes. The cold open is sealed (C121): the Boss re-seals it after the page follows.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');
const src = lf(fs.readFileSync(`${ROOT}../reviews/writer/cold-open/round-1/checked.md`, 'utf8'));

// the writer's blocks, by label, each a list of paragraphs
const blocks = {};
for (const part of src.split(/^## /m).slice(1)) {
  const [head, ...rest] = part.split('\n');
  const id = head.split(' · ')[0].trim();
  blocks[id] = rest.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
for (const id of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7']) if (!blocks[id]) problems.push(`no block ${id}`);
const as = (id) => (blocks[id] || []).flatMap((p, i) => (i ? ['', ...wrap(p).split('\n')] : wrap(p).split('\n')));

const a = lines.indexOf('### Cold open · First light');
const b = lines.indexOf('### Scene 1 · The Mind\'s Eye');
if (a < 0 || b < a) problems.push('the cold open not found');
const sec = lines.slice(a, b);
// a paragraph of the section, by its first words: [start, end) in sec
const para = (start) => {
  const i = sec.findIndex((l) => l.startsWith(start));
  if (i < 0 || sec.filter((l) => l.startsWith(start)).length !== 1) { problems.push(`not found once: ${start}`); return null; }
  let j = i; while (j < sec.length && sec[j].trim()) j += 1;
  return [i, j];
};
const swaps = [
  ['It is first light, on the longest day of the year.', as('B1')],
  ['For seventeen days a storm has crossed this island', as('B2')],
  ['Across the fields stands a city so big', as('B3')],
  ['Under the walls, in the fields, there is a crater.', as('B4')],
  ['Six people are standing on the rim.', as('B5')],
  ['The one in horsehide goes down into the crater alone.', as('B6')],
  ['What is left is at the very bottom, in the glass:', as('B7')],
];
const spans = swaps.map(([start, rep]) => [para(start), rep]).filter(([s]) => s);
// replace from the bottom up, so that earlier positions hold
for (const [[i, j], rep] of spans.sort((x, y) => y[0][0] - x[0][0])) sec.splice(i, j - i, ...rep);

// the waiting note, the running time
let text = sec.join('\n');
const once = (from, to) => { if (text.split(from).length !== 2) problems.push(`not once: ${from.slice(0, 60)}`); else text = text.replace(from, to); };
once('*Five minutes · two hundred years before', '*Ten minutes · two hundred years before');
once('**To run it.** Five minutes.', '**To run it.** Ten minutes.');
{
  const note = ' The read-aloud above falls short of that scale, and is waiting to be written to it.)';
  const flat = text.replace(/\n(?!\n)/g, ' ');
  if (flat.split(note).length !== 2) problems.push('the waiting note not found once');
  // rewrap the bracket without its last sentence
  const ls = text.split('\n');
  const i = ls.findIndex((l) => l.startsWith('(Where and when, for you.'));
  let j = i; while (j < ls.length && ls[j].trim()) j += 1;
  const joined = ls.slice(i, j).join(' ').replace(/\s+/g, ' ').trim();
  if (!joined.endsWith(note.trim())) problems.push('the bracket does not end with the waiting note');
  else { ls.splice(i, j - i, ...wrap(`${joined.slice(0, -note.trim().length).trim().replace(/\.$/, '')}.)`).split('\n')); text = ls.join('\n'); }
}
if (text.split('\n').some((l) => l.length > 114)) problems.push('a line over 114 characters');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-cold-open-writer-r1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
lines.splice(a, b - a, ...text.split('\n'));
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
