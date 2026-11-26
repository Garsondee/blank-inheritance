// Feedback wave 1 (26 November 2026): seven small fixes and two checks from an outside reading of DEPTH.md that she
// pasted, as the Boss weighed it (reviews/feedback-wave-1-2026-11-26.md). No fact changes; each says plainly what was
// there to be misread. None of it is in a sealed scene (E0, the cold open, Scenes 1 to 3).
//
//  1. Part One, the exile: the waking of the forty-one is dated (about 4812, after the Ban) and the sleepers' theft
//     too (Whale Night, 4797), so that it no longer reads as 4741, the paragraph before it.
//  2. S-nobu: what he pays for is the still's way on the island (the crates' carriage and their cover), not the still.
//  3. Nozomi: why the provost has not found her, from what is there: the notice is on the island, the provost has no
//     cause to look at a city tram at night, and Hanae, who knows the line, says nothing.
//  4. The Lid: "more than ninety years" (4786 to 4879), in sections 11 and 13.
//  5. S-sap: the doctor holds the second order, which he placed.
//  6. The makers' medicine works in a body built or grown, where Part One explains it (D160); not in E0, sealed.
//  7. First Period: "the rest of the class groans", so that the narration never speaks for the players.
//  8. S-ibuki-free: the six know the curse is gone, because they lifted it; what is unseen is that nothing shows when
//     he lies, as she put it ("the unseen effect of this is that the Secretary is now able to lie to everyone without
//     being detected and they don't make it public knowledge that this has changed").
//  9. S-hinata: at Kamo-ya, pressed gently, she tells the six about the clerk who lied for her family, so the table
//     and the six can learn it there, and not never.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));

// within one paragraph, found by words in it: replace words, and wrap the paragraph again (a list item keeps its hang)
function swap(file, anchor, from, to) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  const starts = (l) => /^\s*(- |\d+\. )/.test(l);
  let a = at; while (a > 0 && lines[a - 1].trim() && !starts(lines[a])) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim() && !starts(lines[b])) b += 1;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  if (old.split(from).length !== 2) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" is not once in its paragraph`); return; }
  const item = /^(\s*)(- |\d+\. )/.exec(lines[a]);
  const hang = item ? item[1] + ' '.repeat(item[2].length) : '';
  const lead = item ? item[1] : '';
  const wrapped = wrap(`${'X'.repeat(lead.length)}${old.replace(from, to)}`, hang).replace(/^X*/, lead);
  lines.splice(a, b - a, ...wrapped.split('\n'));
  files.set(file, lines.join('\n'));
}
// one field of one ledger record
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2].split(from).length !== 2) { problems.push(`${id}: ${name}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
}

const DEPTH = `${ROOT}DEPTH.md`;
const SECRETS = `${ROOT}ledger/secrets.md`;
// 1
swap(DEPTH, 'The same stolen medicine let him do one thing more.', 'In Cheliax he woke the forty-one sleepers he had taken,',
  'In Cheliax, about 4812, after the Ban, he woke the forty-one sleepers he had taken on Whale Night, in 4797,');
// 2
field(SECRETS, 'S-nobu', 'truth', 'by being kind to recruits, and by quietly paying for the still.',
  'by being kind to recruits, and by quietly paying the still\'s way on the island: not the still itself, which Baldwin\'s money gave, but its crates\' carriage and their cover at the checkpoints.');
// 3
swap(DEPTH, 'She took the job because nobody on that tram ever looks at the conductor.', 'The provost has her name, and the notice has a small reward on it.',
  'The provost has her name, and the notice has a small reward on it. Nobody has looked for her where she is: the notice hangs outside the adjutant\'s office on the island, where no tram passenger will read it; the provost has no cause to look at a city tram at night; and Hanae, the one person on the island who knows the line, has said nothing.');
// 4
swap(DEPTH, 'The Council got a weapon, and the four got a key (D168).', 'It was not fired for ninety years.', 'It was not fired for more than ninety years.');
swap(DEPTH, 'The island had a weapon of its own by then, its tenth', 'and after ninety years the Council wanted proof', 'and after more than ninety years the Council wanted proof');
// 5
field(SECRETS, 'S-sap', 'holders', 'Baldwin · Evangeline.', 'Baldwin · Evangeline · the doctor, of the second order only: he placed it, and knows whom he buys from.');
// 6
swap(DEPTH, 'Why they lost their shape. Mitflits are organic robots', 'which Anabala has spent centuries on, can work at all.)',
  'which Anabala has spent centuries on, can work at all. The medicine asks nothing of how a body came to be: it works as well in one that was built or grown, and that is the way into a Gen Two for a recruit who was made (D160).)');
// 7
swap(DEPTH, 'That one does not count, sir.', 'and the whole class groans.', 'and the rest of the class groans.');
// 8
field(SECRETS, 'S-ibuki-free', 'truth', 'he can lie to everyone without being detected, and he tells nobody that this has changed. City Hall, the mayor and the six go on trusting the foxfire that is no longer there.',
  'he can lie to everyone without being detected, and he does not make it public that this has changed. City Hall and the mayor go on trusting the foxfire that is no longer there. The six know that the curse is gone, because they lifted it; what they may not think of is that from then on nothing shows when he lies, to them as to anyone.');
// 9
field(SECRETS, 'S-hinata', 'table', 'never', 'B1.C2/liberty-in-the-fortnight-kamo-ya');
field(SECRETS, 'S-hinata', 'six', 'never', 'B1.C2/liberty-in-the-fortnight-kamo-ya');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-feedback-wave1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles');
