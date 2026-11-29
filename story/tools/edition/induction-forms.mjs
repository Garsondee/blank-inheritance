// The Induction's "terminal" becomes the forms (29 November 2026). Her word, to the Book Agent: "Induction talks about
// being a 'terminal' but looks like papers, so let's just change that phrasing to indicate that they are being asked
// to fill out a form instead." The recruits are made on the intake forms, as the Book's page already says; the page
// for the players matches the page's "Ten backgrounds are Kurose's own, marked on the forms" word for word. The ferry
// terminal (Scene 7 and the father on the radio) is a real terminal and stays. Nothing in the plot changes. The
// Induction is sealed (C121): the Boss re-seals it after the page follows.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');

const swaps = [
  ['which the terminal offers like any other people', 'which the intake forms offer like any other people'],
  ['The terminal offers them first and marks them as the adventure\'s own', 'The intake forms offer them first and mark them as the adventure\'s own'],
  ['is explained in the terminal, with a payoff', 'is explained on the forms, with a payoff'],
  ['the recruits made in the terminal (ninety minutes', 'the recruits made on the intake forms (ninety minutes'],
  ['have your help at the terminal, and nobody', 'have your help with the forms, and nobody'],
  ['nothing on the page or in the terminal says anything of them', 'nothing on the page or on the forms says anything of them'],
  ['Ten backgrounds are Kurose\'s own, marked in the terminal,', 'Ten backgrounds are Kurose\'s own, marked on the forms,'],
  ['150 credits, GM Core\'s starting wealth for level 1, spent in the terminal on what they bring from home.', '150 credits, GM Core\'s starting wealth for level 1, spent, as they fill in the intake forms, on what they bring from home.'],
  ['- **In the terminal.** Any of the 51 peoples', '- **On the forms.** Any of the 51 peoples'],
  ['offered on the page and in the terminal: Kurose Lore', 'offered on the page and on the intake forms: Kurose Lore'],
];

// blocks: a paragraph, or one list item; [start, end) in lines
const blocks = [];
for (let i = 0; i < lines.length;) {
  if (!lines[i].trim()) { i += 1; continue; }
  const item = /^- /.test(lines[i]);
  let j = i + 1;
  while (j < lines.length && lines[j].trim() && !/^- /.test(lines[j]) && !(item && !/^\s/.test(lines[j]))) j += 1;
  blocks.push([i, j, item]);
  i = j;
}
const flat = (i, j) => lines.slice(i, j).join(' ').replace(/\s+/g, ' ').trim();
const work = new Map();
for (const [from, to] of swaps) {
  const hits = blocks.filter(([i, j]) => flat(i, j).includes(from));
  if (hits.length !== 1 || flat(...hits[0]).split(from).length !== 2) { problems.push(`not once: ${from}`); continue; }
  const [i, j, item] = hits[0];
  const cur = work.get(i)?.[1] ?? flat(i, j);
  work.set(i, [j, cur.replace(from, to), item]);
}
const changed = [];
for (const [i, [j, text, item]] of [...work].sort((x, y) => y[0] - x[0])) {
  const rep = item ? wrap(`XX${text.replace(/^- /, '')}`, '  ').replace(/^XX/, '- ') : wrap(text);
  lines.splice(i, j - i, ...rep.split('\n'));
  changed.push(i + 1);
}
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  if (lines.some((l) => l.length > 114 && !before.has(l))) problems.push('a new line over 114 characters');
}
const left = lines.map((l, n) => [n + 1, l]).filter(([, l]) => /terminal/i.test(l) && !/ferry terminal/.test(l));
if (left.length) problems.push(`"terminal" still at ${left.map(([n]) => n).join(', ')}`);

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-induction-forms.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log(`  DEPTH.md (paragraphs at ${changed.reverse().join(', ')})`);
