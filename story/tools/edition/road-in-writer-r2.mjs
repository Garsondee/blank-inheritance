// The Road In's new read-aloud (29 November 2026), from the prose writer's second round
// (reviews/writer/the-road-in/round-2/checked.md), checked twice (notes.md there), entered word for word: R0 replaces
// the scene's opening paragraph, R1 the ferry's, R2 the lorry's, and R3 to R5 the paragraph that held the tram, the
// train and home. The plan's lines round them stay. The hole that goes with it: every recruit has had their letter
// since the Induction, and says the night before what they are doing with it (the Mind's Eye), so the home road's
// "the letter on the mat", as if it had just come, becomes the letter where they left it, in three places (Scene 2's
// note on home, On the stage's moment, and the Induction's Round the table). To run it stays about twenty minutes:
// the prose is about fifteen if every road is taken, and the table's answers fill the rest. The Road In and the
// Induction are sealed (C121).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');
const src = lf(fs.readFileSync(`${ROOT}../reviews/writer/the-road-in/round-2/checked.md`, 'utf8'));
const blocks = {};
for (const part of src.split(/^## /m).slice(1)) {
  const [head, ...rest] = part.split('\n');
  blocks[head.split(' · ')[0].trim()] = rest.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
for (const id of ['R0', 'R1', 'R2', 'R3', 'R4', 'R5']) if (!blocks[id]) problems.push(`no block ${id}`);
const render = (ids) => ids.flatMap((id) => blocks[id] || []).flatMap((p, i) => [...(i ? [''] : []), ...wrap(p).split('\n')]);

const a = lines.indexOf('### Scene 2 · The Road In');
const b = lines.indexOf('### Scene 3 · Intake Medicals');
if (a < 0 || b < a) problems.push('the Road In not found');
const sec = lines.slice(a, b);
const span = (start) => {
  const hits = sec.map((l, i) => (l.startsWith(start) ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) { problems.push(`not found once: ${start}`); return null; }
  let j = hits[0]; while (j < sec.length && sec[j].trim()) j += 1;
  return [hits[0], j];
};
const work = [];
const s0 = span('Each of them comes into Kurose by one of five roads');
const s1 = span('On the ferry a deckhand, an athamaru called Saba');
const s2 = span('On a lorry full of crates a police sergeant');
const s3 = span('On the tram, nobody gets on at the stop for the temples.');
if (s0) work.push([s0, render(['R0'])]);
if (s1) work.push([s1, render(['R1'])]);
if (s2) work.push([s2, render(['R2'])]);
if (s3) {
  const joined = sec.slice(...s3).join(' ').replace(/\s+/g, ' ');
  if (!joined.includes('from now on that player is the table\'s ear for the bells.')) problems.push('the home note not found');
  work.push([s3, [...render(['R3', 'R4', 'R5']), '',
    ...wrap('(Whoever comes from home. Their letter is where they left it last night, as their player said in the Mind\'s Eye, and somebody at home has an opinion about this morning. From now on that player is the table\'s ear for the bells.)').split('\n')]]);
}
for (const [[i, j], rep] of work.sort((x, y) => y[0][0] - x[0][0])) sec.splice(i, j - i, ...rep);

let text = sec.join('\n');
const rewrapPara = (t, start, from, to) => {
  const ls = t.split('\n');
  const i = ls.findIndex((l) => l.startsWith(start));
  if (i < 0) { problems.push(`not found: ${start}`); return t; }
  const item = /^(- )/.exec(ls[i]);
  let j = i + 1; while (j < ls.length && ls[j].trim() && !(item && /^- /.test(ls[j]))) j += 1;
  const joined = ls.slice(i, j).join(' ').replace(/\s+/g, ' ').trim();
  if (joined.split(from).length !== 2) { problems.push(`not once in its paragraph: ${from}`); return t; }
  const lead = item ? 'XX' : '';
  ls.splice(i, j - i, ...wrap(`${lead}${joined.replace(from, to).replace(/^- /, '')}`, item ? '  ' : '').replace(/^XX/, '- ').split('\n'));
  return ls.join('\n');
};
text = rewrapPara(text, '*On the stage* (D166). The ferry: Saba at the rail',
  'Bragga\'s séance; the letter on the mat.', 'Bragga\'s séance; the footstep that stops in the corridor at home.');

lines.splice(a, b - a, ...text.split('\n'));
// the Induction's Round the table (sealed)
{
  let t = lines.join('\n');
  t = rewrapPara(t, '- Where does your recruit live, and so which road brings them in?',
    'or the letter on the mat at home.)', 'or home, where their letter is wherever they leave it tonight.)');
  lines.splice(0, lines.length, ...t.split('\n'));
}
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  if (lines.some((l) => l.length > 114 && !before.has(l))) problems.push('a new line over 114 characters');
}
if (lines.join('\n').includes('letter on the mat')) problems.push('"the letter on the mat" is still there');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-road-in-writer-r2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
