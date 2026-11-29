// The Mind's Eye's Dawn: new read-aloud (29 November 2026), from the prose writer's first round with a researched
// package (reviews/writer/minds-eye-dawn-a/round-1/checked.md), checked by the Boss (notes.md there), under her word
// of today: "construct the research required, set the task, read the results and then fact check them before
// entering them as new material". Word for word: B1 replaces "It begins where the table began ... Then it drops.";
// B2 to B5 replace Dawn's read-aloud, from "At the foot of the temple hill" to "and packs it again.", with the lead
// "**Dawn: the count.**" kept. Paragraph breaks kept, block headings not carried. The brackets, "On the stage" and
// everything after Dawn stay. The running time moves from about twenty minutes to about half an hour: the view from
// up here and the dawn read in about seven, and the other five glimpses keep their two or three minutes each.
// Checked first against DEPTH.md and the map: the island lies east of the city, so morning comes in from the sea;
// the island has its sea wall; nothing in DEPTH.md gives the trams a colour, the bay's shores a shape, or the Bell
// Office's street its neighbours. The Mind's Eye is sealed (C121): the Boss re-seals it after the page follows.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');
const src = lf(fs.readFileSync(`${ROOT}../reviews/writer/minds-eye-dawn-a/round-1/checked.md`, 'utf8'));
const blocks = {};
for (const part of src.split(/^## /m).slice(1)) {
  const [head, ...rest] = part.split('\n');
  blocks[head.split(' · ')[0].trim()] = rest.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
for (const id of ['B1', 'B2', 'B3', 'B4', 'B5']) if (!blocks[id]) problems.push(`no block ${id}`);
const paras = (ids) => ids.flatMap((id) => blocks[id] || []);
const render = (ps) => ps.flatMap((p, i) => [...(i ? [''] : []), ...wrap(p).split('\n')]);

const a = lines.indexOf('### Scene 1 · The Mind\'s Eye');
const b = lines.indexOf('### Scene 2 · The Road In');
if (a < 0 || b < a) problems.push('the Mind\'s Eye not found');
const sec = lines.slice(a, b);
const para = (start) => {
  const hits = sec.map((l, i) => (l.startsWith(start) ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) { problems.push(`not found once: ${start}`); return null; }
  let j = hits[0]; while (j < sec.length && sec[j].trim()) j += 1;
  return [hits[0], j];
};
const dawn = para('**Dawn: the count.** At the foot of the temple hill');
const top = para('It begins where the table began: from very high up');
if (dawn) {
  const joined = sec.slice(...dawn).join(' ').replace(/\s+/g, ' ');
  if (!joined.endsWith('and packs it again.')) problems.push('Dawn\'s read-aloud does not end where expected');
  const ps = paras(['B2', 'B3', 'B4', 'B5']);
  if (ps.length) ps[0] = `**Dawn: the count.** ${ps[0]}`;
  sec.splice(dawn[0], dawn[1] - dawn[0], ...render(ps));
}
if (top) {
  const joined = sec.slice(...top).join(' ').replace(/\s+/g, ' ');
  if (!joined.endsWith('Then it drops.')) problems.push('the opening narration does not end where expected');
  sec.splice(top[0], top[1] - top[0], ...render(paras(['B1'])));
}
let text = sec.join('\n');
const once = (from, to) => { const flat = text; if (flat.split(from).length !== 2) problems.push(`not once: ${from.slice(0, 60)}`); else text = text.replace(from, to); };
once('*About twenty minutes · the day before · told by you, with a picture for each glimpse*',
  '*About half an hour · the day before · told by you, with a picture for each glimpse*');
// the two brackets that state the time, rewrapped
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
rewrapPara('(On purpose. Twenty minutes of watching', 'Twenty minutes of watching', 'Half an hour of watching');
rewrapPara('**To run it.** About twenty minutes: the picture from very high up, six glimpses of two or three minutes each,',
  'About twenty minutes: the picture from very high up, six glimpses of two or three minutes each,',
  'About half an hour: the picture from very high up and the first glimpse, the dawn, in about seven minutes together, then five more glimpses of two or three minutes each,');
{
  const before = new Set(lines.slice(a, b).filter((l) => l.length > 114));
  if (text.split('\n').some((l) => l.length > 114 && !before.has(l))) problems.push('a new line over 114 characters');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-minds-eye-dawn-writer-r1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
lines.splice(a, b - a, ...text.split('\n'));
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
