// The Dawnflower is not taken seriously; it is not that everybody laughs (30 November 2026, C162). Her correction,
// of the Plot Agent's "The Dawnflower bell is recorded but never counted, and everybody laughs at it": "As per usual
// LLMs treat people as if they were binary 'and everyone laughs' isn't about laughter itself it just means that the
// bell isn't taken seriously, not that literally people are always laughing about it." Applied where the same
// mistake actually is (PROTOCOL section 4), and nowhere else: six lines that made the city's view of the bell into
// one laugh from everybody, or the table's into a laugh it must give. A groan in one classroom, half a tea room
// laughing, and the old joke stay: those are moments, and people. Manako's profile, First Period (three lines), the
// Errand's bracket on Manako, and the Harbour Kinema's organist, who plays it as a joke (so that his stopping, in
// Chapter Four, still reads).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');

const swaps = [
  ['one bell in particular, which the whole city laughs at, and which is the only one that ever rang for his wife.',
    'one bell in particular, which the city does not take seriously, and which is the only one that ever rang for his wife.'],
  ['And they have to have laughed at the Dawnflower themselves, with the rest of the class, or the end of this Book will not land.',
    'And they have to have taken the Dawnflower as lightly as the rest of the city does, or the end of this Book will not land.'],
  ['Then the table is not yet laughing at the Dawnflower, and that is fine: the Canteen\'s radio and the tea house this afternoon will do it for them.',
    'Then the table has not yet caught the city\'s habit of shrugging off the Dawnflower, and that is fine: the tea house this afternoon and the Canteen\'s radio tonight will show it to them.'],
  ['If the whole table groaned at the Dawnflower, the end of this Book is ready.',
    'If the table took the Dawnflower as lightly as the class did, the end of this Book is ready.'],
  ['and who is the only person in the city who respects the one bell that everybody else thinks is a joke.)',
    'and who takes seriously the one bell that the room has just shrugged off.)'],
  ['and the Dawnflower last, and the whole house laughs.',
    'and the Dawnflower last, as a joke, and the cheap seats laugh.'],
];

// blocks: a paragraph, or one list item at the margin; [start, end)
const blocks = [];
for (let i = 0; i < lines.length;) {
  if (!lines[i].trim()) { i += 1; continue; }
  const item = /^- /.test(lines[i]);
  let j = i + 1;
  while (j < lines.length && lines[j].trim() && !/^\s*- /.test(lines[j]) && !(item && !/^\s/.test(lines[j]))) j += 1;
  blocks.push([i, j, item]);
  i = j;
}
const flat = (i, j) => lines.slice(i, j).join(' ').replace(/\s+/g, ' ').trim();
const work = new Map();
for (const [from, to] of swaps) {
  const hits = blocks.filter(([i, j]) => flat(i, j).includes(from));
  if (hits.length !== 1 || flat(...hits[0]).split(from).length !== 2) { problems.push(`not once: ${from.slice(0, 70)}`); continue; }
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

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-dawnflower-not-taken-seriously.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log(`  DEPTH.md (blocks at ${changed.reverse().join(', ')})`);
