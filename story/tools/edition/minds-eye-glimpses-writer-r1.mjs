// The Mind's Eye's other six glimpses (29 November 2026; C160, ac3d2a96): new read-aloud from the prose writer, checked
// twice (each glimpse's notes.md), entered word for word as Dawn was. Each glimpse's read-aloud paragraph, from its
// bold lead, is replaced by its checked.md blocks, the lead kept at the head of the first; the plan's lines round
// them (the Who brackets, On the stage) stay as they are. The six: the read-aloud is the first sentence of "**The
// six.**", so the new blocks take its place and the questions to the players stay, as their own paragraph; the
// bracket after it no longer says the mind's eye rises, because the read-aloud now does. The running time becomes
// about thirty to thirty-five minutes. Nothing in the plot changes. The Mind's Eye is sealed (C121).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');
const load = (g) => {
  const src = lf(fs.readFileSync(`${ROOT}../reviews/writer/minds-eye-${g}/round-1/checked.md`, 'utf8'));
  return src.split(/^## /m).slice(1).flatMap((part) => part.split('\n').slice(1).join('\n').split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean));
};
const render = (ps) => ps.flatMap((p, i) => [...(i ? [''] : []), ...wrap(p).split('\n')]);

const a = lines.indexOf('### Scene 1 · The Mind\'s Eye');
const b = lines.indexOf('### Scene 2 · The Road In');
if (a < 0 || b < a) problems.push('the Mind\'s Eye not found');
const sec = lines.slice(a, b);
const span = (start) => {
  const hits = sec.map((l, i) => (l.startsWith(start) ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) { problems.push(`not found once: ${start}`); return null; }
  let j = hits[0]; while (j < sec.length && sec[j].trim()) j += 1;
  return [hits[0], j];
};
const jobs = [
  ['**Morning: the arm.**', 'morning'],
  ['**Late morning: open for business.**', 'late-morning'],
  ['**Afternoon: the Day Board.**', 'afternoon'],
  ['**Evening: the Harbour Gnoll.**', 'evening'],
  ['**Night: the open window.**', 'night'],
];
const work = [];
for (const [lead, g] of jobs) {
  const s = span(lead); if (!s) continue;
  const ps = load(g); if (!ps.length) { problems.push(`no text for ${g}`); continue; }
  ps[0] = `${lead} ${ps[0]}`;
  work.push([s, render(ps)]);
}
// the six: the read-aloud replaced, the questions kept as their own paragraph
{
  const s = span('**The six.** Then the mind\'s eye goes looking for somebody');
  if (s) {
    const joined = sec.slice(...s).join(' ').replace(/\s+/g, ' ').trim();
    const first = '**The six.** Then the mind\'s eye goes looking for somebody, and it finds the first of your players. ';
    if (!joined.startsWith(first)) problems.push('the six\'s paragraph does not start as expected');
    const ps = load('the-six');
    ps[0] = `**The six.** ${ps[0]}`;
    work.push([s, [...render(ps), '', ...wrap(joined.slice(first.length)).split('\n')]]);
  }
}
for (const [[i, j], rep] of work.sort((x, y) => y[0][0] - x[0][0])) sec.splice(i, j - i, ...rep);

let text = sec.join('\n');
const once = (from, to) => { if (text.split(from).length !== 2) problems.push(`not once: ${from.slice(0, 60)}`); else text = text.replace(from, to); };
once('*About half an hour · the day before · told by you, with a picture for each glimpse*',
  '*About thirty-five minutes · the day before · told by you, with a picture for each glimpse*');
const rewrapPara = (start, from, to) => {
  const ls = text.split('\n');
  const i = ls.findIndex((l) => l.startsWith(start));
  if (i < 0) { problems.push(`not found: ${start}`); return; }
  let j = i; while (j < ls.length && ls[j].trim()) j += 1;
  const joined = ls.slice(i, j).join(' ').replace(/\s+/g, ' ').trim();
  if (joined.split(from).length !== 2) { problems.push(`not once in its paragraph: ${from}`); return; }
  ls.splice(i, j - i, ...wrap(joined.replace(from, to)).split('\n'));
  text = ls.join('\n');
};
rewrapPara('(On purpose. Half an hour of watching', 'Half an hour of watching', 'Over half an hour of watching');
rewrapPara('**To run it.** About half an hour: the picture from very high up and the first glimpse,',
  'About half an hour: the picture from very high up and the first glimpse, the dawn, in about seven minutes together, then five more glimpses of two or three minutes each,',
  'About thirty to thirty-five minutes: the picture from very high up and the first glimpse, the dawn, in about seven minutes together, then five more glimpses of three and a half to four minutes each,');
rewrapPara('(Then the mind\'s eye rises back over the From Up Here painting, by night',
  '(Then the mind\'s eye rises back over the From Up Here painting, by night (`ART.md`: From Up Here at night), and each recruit\'s card appears on it,',
  '(The picture under the six is the From Up Here painting, by night (`ART.md`: From Up Here at night), and each recruit\'s card appears on it,');
{
  const before = new Set(lines.slice(a, b).filter((l) => l.length > 114));
  if (text.split('\n').some((l) => l.length > 114 && !before.has(l))) problems.push('a new line over 114 characters');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-minds-eye-glimpses-writer-r1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
lines.splice(a, b - a, ...text.split('\n'));
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
