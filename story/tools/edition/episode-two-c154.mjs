// The Episode Two round (28 November 2026; C154, D169). Two of her decisions carried into Book One's first days:
//  - The mad pilot at the range (D169): Hyuck's prototype tears past close enough to touch; dodging it is a check,
//    a miss costs that machine some Hit Points before First Contact, and the butts laugh all the same.
//  - The Lance in the mountains, the first time (C154): on the third day the count was nought, so the Duty Lance stood
//    down and went to exercise in the mountains behind the city, out of reach of the net. It stands beside her two
//    reasons of C150 (round A), which keep it on the Rock from then on. Its youngest pilot stayed behind to watch the
//    new section (as the Range already has him), and says he had a feeling.
// Kept for later marks both done. No sealed section is touched.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));
const starts = (l) => /^\s*(- |\d+\. )/.test(l);
function find(file, anchor) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return null; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim() && !starts(lines[a])) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim() && !starts(lines[b])) b += 1;
  return { lines, a, b };
}
function swap(file, anchor, from, to) {
  const p = find(file, anchor); if (!p) return;
  const { lines, a, b } = p;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  if (old.split(from).length !== 2) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" is not once in its paragraph`); return; }
  const item = /^(\s*)(- |\d+\. )/.exec(lines[a]);
  const hang = item ? item[1] + ' '.repeat(item[2].length) : '';
  const lead = item ? item[1] : '';
  const wrapped = wrap(`${'X'.repeat(lead.length)}${old.replace(from, to)}`, hang).replace(/^X*/, lead);
  lines.splice(a, b - a, ...wrapped.split('\n'));
  files.set(file, lines.join('\n'));
}
function after(file, anchor, para, hang = '') {
  const p = find(file, anchor); if (!p) return;
  if (hang) { p.lines.splice(p.b, 0, ...wrap(para, hang).split('\n')); files.set(file, p.lines.join('\n')); return; }
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function rowSwap(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`row "${first}" with "${from.slice(0, 40)}" found ${rows.length} times`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}
function inRecord(file, id, from, to) {
  const t = get(file);
  const a = t.indexOf(`\n## ${id} · `);
  const b = a < 0 ? -1 : t.indexOf('\n## ', a + 5);
  const rec = a < 0 ? '' : t.slice(a, b < 0 ? t.length : b);
  if (a < 0 || rec.split(from).length !== 2) { problems.push(`${path.basename(file)}: ${id}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.slice(0, a) + rec.replace(from, to) + (b < 0 ? '' : t.slice(b)));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ the Lance in the mountains, the first time
swap(DEPTH, '- **Its numbers.** One for a bad day; three and run home; seven\'s the red count; twenty\'s the end.',
  'on a nought it stands down altogether. From the third day',
  'on a nought it stands down altogether, and is free to train far from the base, as it was on the third day, in the mountains behind the city. From the third day');
swap(DEPTH, '(Where the Duty Lance is tonight. Its readiness follows the count.',
  'On a nought it stands down altogether.', 'On a nought it stands down altogether, and is free to train far from the base.');
swap(DEPTH, 'Vetch orders the six to withdraw. The Duty Lance is stood down, because it is a nought:',
  'The Duty Lance is stood down, because it is a nought: its pilots are ashore, and the nearest real fighting machine is forty minutes away.',
  'The Duty Lance is stood down, because it is a nought, and on a nought it trains: at dawn it walked out to an exercise in the mountains behind the city, where the net can hardly reach it, and the nearest real fighting machine is forty minutes away.');
swap(DEPTH, 'The Duty Lance comes over the causeway forty minutes after it was called, to a fight that is finished.',
  'The Duty Lance comes over the causeway forty minutes after it was called, to a fight that is finished. One of its machines has been standing at the edge of the range for half of that time. Its pilot is the youngest of them, and he says he had a feeling.',
  'The Duty Lance comes down out of the mountains and over the causeway forty minutes after it was called, to a fight that is finished. One of its machines has been standing at the edge of the range for half of that time. Its pilot is the youngest of them, who stayed behind that morning to watch the new section go out, and he says he had a feeling.');
swap(DEPTH, '- **Captain Oshiro, of the Duty Lance.** *For twenty years I have trained for one morning.',
  'the count was nought, and I was ashore drinking tea, by order.',
  'the count was nought, and I was in the mountains on an exercise, by order, where the net could hardly find me.');
swap(DEPTH, '- **They ask the Lance questions of their own.** Where were you? The Captain answers it straight:',
  'ashore, by order, drinking tea, and she will not be again.',
  'in the mountains on an exercise, by order, because it was a nought, and she will not be again.');

// ================================================================ the mad pilot at the range (D169)
swap(DEPTH, 'Something enormous and badly painted tears past the other way at a dead run, with a gnoll whooping over the open',
  'Range Officer Grell orders it off his range, with his whistle.',
  'Range Officer Grell orders it off his range, with his whistle. It passes close enough to touch, and every pilot on the course has to get out of its way. A miss is not their fault. It costs that machine some Hit Points, which it carries into whatever comes next, and the crews in the butts point and laugh all the same.');
after(DEPTH, '(The gnoll is Hyuck, a founder, test-piloting the worst prototype on the island.',
  '(The near miss is a check for every machine on the course, and its DC and its damage come with the scene\'s mechanics card (D169). The six go into First Contact within the hour with whatever it cost them, which is one more reason that fight is written to be easy.)');
after(DEPTH, '- **They refuse the wager.** Kage tells the range that Nine would not take it.',
  '- **A machine is dented by the near miss.** The butts laugh, and so does Section Four if the wager is on: Kage loudest. The clock does not stop for it.', '  ');
swap(DEPTH, '- **Landings.** *The wager:* **taken and won**, **taken and lost**, or **refused**. Whoever wins, nobody ever',
  '*Who noticed the pilot who was watching the gulls.* It is read again on the beach, within the hour.',
  '*Who noticed the pilot who was watching the gulls.* It is read again on the beach, within the hour. *The near miss:* who was dented, and who was laughed at.');
swap(DEPTH, '- **Kept back.** Who the gnoll is: nobody names him; he is Hyuck, and the table learns it in Book Two, at the',
  'The range: no machine fails on it, because the one that would have failed was held back in the hangar.',
  'The range: no machine breaks down on it, because the one that would have was held back in the hangar, though the near miss can dent one.');
rowSwap(DEPTH, 'The Range', '*who noticed the pilot watching the gulls* |', '*who noticed the pilot watching the gulls*; *the near miss:* who was dented |');

// ================================================================ Kept for later: both done
swap(DEPTH, '**The Lance in the mountains, the first time** (23 and 28 November).',
  'Decided, for Book One, Episode Two, in a round of its own with the mad pilot at the range.',
  'Done: Book One, Episode Two, and Chapter 2, where the Lance speaks of it.');
swap(DEPTH, 'On the third day the count was nought, so the Duty Lance stood down and went on an exercise a long way from the',
  'The round changes First Contact, the Apron, Captain Oshiro\'s voice in Chapter 2\'s world answers, which has her "ashore drinking tea", the Rule of the count, and V-lance. The forty minutes stay, and so does the Young One\'s machine at the edge of the range: he came back from the mountains early, and says he had a feeling.',
  'First Contact, the Apron, the Rule of the count, Captain Oshiro in Chapter 2 and V-lance now say so. The forty minutes stay, and so does the Young One\'s machine at the edge of the range: he stayed behind that morning to watch the new section, and says he had a feeling.');
swap(DEPTH, '**The mad pilot at the range** (23 November).',
  'Decided (D169), for Book One, Episode Two, The Range, in a round of its own with the Lance in the mountains.',
  'Done (D169): Book One, Episode Two, The Range.');

// ================================================================ the calendar: five clean weeks, ending on Monday the 14th
// The letter's struck date moves from the 27th to the 24th of Pharast, so "Moonday next" is the 10th, and the
// fourteenth of Gozran falls on the Monday after Visiting Day, as every other count in Book One already has it. The
// Thursdays are the circle's day. The delegation's Wednesday is exactly three weeks after the third day.
{
  const t = get(DEPTH);
  const from = '~~the 27th of Pharast~~';
  if (t.split(from).length !== 2) problems.push(`DEPTH.md: "${from}" not found once`);
  else files.set(DEPTH, t.replace(from, '~~the 24th of Pharast~~'));
}
swap(DEPTH, '(This is where Aoi died, and where most of the bells were cast.',
  'The flowers are fresh every Thursday.', 'The flowers are fresh every Thursday, the evening the old man\'s circle meets, and not the day she died.');
swap(DEPTH, 'On Wednesday a launch brings seven people in good coats across the harbour.',
  'Not three weeks ago it bought three things', 'Three weeks ago it bought three things');

// ================================================================ the ledger
inRecord(`${ROOT}ledger/decisions.md`, 'D169', '\nin: pending, B1.C1.E2.S6\n', '\nin: B1.C1.E2.S6\n');
inRecord(`${ROOT}ledger/voices.md`, 'V-lance', 'knows: That it arrived forty minutes late, in front of the city.',
  'knows: That it was in the mountains on an exercise, because the count was nought, and arrived forty minutes late, in front of the city.');
inRecord(`${ROOT}ledger/notes.md`, 'C154', 'the rest wait in Kept for later for their scenes.',
  'the rest wait in Kept for later for their scenes. The Episode Two round (tools/edition/episode-two-c154.mjs) carried the Lance in the mountains on the third day, beside her two reasons, and D169\'s mad pilot at the range; and, by the Boss\'s go, the calendar: the letter\'s struck date is the 24th of Pharast, so that the fourteenth is the Monday after Visiting Day, and the Thursdays are named the circle\'s day.');
{
  const F = `${ROOT}proposals/C144-chapters-3-and-4.md`;
  const t = get(F).replace(/\s+/g, ' ');
  if (!t.includes('then a round in Episode Two, for D169 and the Lance in the mountains on the third day;')) problems.push('C144 plan: the Episode Two step not found');
  else swap(F, '**Where I am.** Approved by the Boss', 'then a round in Episode Two, for D169 and the Lance in the mountains on the third day;',
    'then a round in Episode Two, for D169 and the Lance in the mountains on the third day (`tools/edition/episode-two-c154.mjs`);');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-episode-two-c154.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
