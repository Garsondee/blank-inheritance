// Round A (28 November 2026): why the Directorate keeps its best at home (C150), carried through Book One, with the
// warning over the vault's deepest door restored in her words (C151).
//  - The inscription: her nine lines of 24 October (sources/S002.md, taken from there word for word by this script),
//    carved by the four in several languages on huge granite blocks over the last door of Cold Storage, where the
//    second vial lies (Part One, section 11). Flashback 6 gives the words to the old players, who carve them; the six
//    read them on the ride down in Book Two, where they learn what is behind the door; Book Three's vault points to
//    them.
//  - The Rock first: Chapter 2's world answers keep the Lance on the island whatever the count, at five minutes for
//    the Rock and never for the city, the public reason ("the island comes first") kept apart from the true one; the
//    Rule of the count, the people who pay and R4's papers follow; the ready room gives the official half. The one
//    watching machine that Captain Oshiro asked for in Chapter 2 still goes to each call, and is said so wherever the
//    rule is stated; R5's row on the Works Yard and Bell Street's "walks into the city" are aligned with it.
//  - A new secret, S-vial: the last vial lies under the Rock. The six and the table learn it on the ride down (Book
//    Two), the world in Book Four.
// No sealed section is touched.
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
// a new block of raw lines after the paragraph that holds the anchor
function afterRaw(file, anchor, rawLines) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...rawLines);
  files.set(file, p.lines.join('\n'));
}
const after = (file, anchor, para) => afterRaw(file, anchor, wrap(para).split('\n'));
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2].split(from).length !== 2) { problems.push(`${id}: ${name}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
}

// one exact text on one line (a table row), swapped where it stands
function lineSwap(file, from, to) {
  const t = get(file);
  const n = t.split(from).length - 1;
  if (n !== 1) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" found ${n} times`); return; }
  if (from.includes('\n')) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" spans lines`); return; }
  files.set(file, t.split(from).join(to));
}

const DEPTH = `${ROOT}DEPTH.md`;
const SECRETS = `${ROOT}ledger/secrets.md`;
const SPINE = `${ROOT}ledger/spine.md`;

// ---------------------------------------------------------------- her nine lines, word for word from S002
const NINE = (() => {
  const s = lf(fs.readFileSync(`${ROOT}sources/S002.md`, 'utf8')).split('\n');
  const a = s.findIndex((l) => l.startsWith('> "This place is a message...'));
  if (a < 0) { problems.push('S002: the inscription was not found'); return []; }
  const out = s.slice(a, a + 9).map((l) => l.replace(/^> /, ''));
  if (out.length !== 9 || !out[8].includes('This place is best shunned and left uninhabited.')) { problems.push('S002: the inscription is not nine lines as expected'); return []; }
  out[0] = out[0].replace(/^"/, '');
  out[8] = out[8].replace(/" - Written in several languages on huge granite blocks arranged near the entrance\.$/, '');
  if (out[8].endsWith('"') || /Written in several/.test(out[8])) problems.push('S002: the inscription\'s last line did not trim cleanly');
  return out;
})();
const quoteBlock = NINE.flatMap((l, i) => [...wrap(`> ${l}`, '> ').split('\n'), ...(i < NINE.length - 1 ? ['>'] : [])]);

// ---------------------------------------------------------------- Part One, section 11: the door, and its words
swap(DEPTH, 'The sleepers stayed where they lay, because it was already the coldest, driest and safest place',
  'The second vial of fuel was laid down beside them, under a warning carved over the last door.',
  'The second vial of fuel was laid down beside them, behind the last door of what the island now calls Cold Storage. Over that door, and on huge granite blocks arranged before it, the four carved a warning in every language they could write between them.');
afterRaw(DEPTH, 'On the Directorate\'s books three thousand people are a single line: *Inventory, cold. Inert.*', [
  ...wrap('The warning reads the same in each of its languages:').split('\n'),
  '',
  ...quoteBlock,
  '',
  ...wrap('(Why those words. The four knew exactly what the fuel had done in 4721, and they wrote for whoever would come after them, in whatever tongue that person spoke, and long after anybody remembered why. The words are an homage to the warnings that people in our own world have written for places that must never be disturbed. Your old players carve them in Flashback 6. The six read them on the ride down in Book Two, and learn what is behind the door. In Book Three everybody in the deepest vault stands under them, and nobody there dares strike a blow.)').split('\n'),
]);

// ---------------------------------------------------------------- Flashback 6, and Book Three's vault
swap(DEPTH, 'The evening before, your players go down the lower levels of the Rock: a maze built against an invasion,',
  'They lay down a vial, and carve a warning over the last door, in their own words: the danger is unleashed only if this place is disturbed.',
  'They lay down a vial, and carve a warning over the last door, and on the granite blocks before it, in every language the four can write between them: the nine lines of Part One, section 11. Give your old players the words, and let them read the nine lines aloud in turn, as their founders cut them.');
swap(DEPTH, 'Manako, accused and out of time, sends his people to break the Lid before morning,',
  'because of what is carved over the last door, and your old players carved it.',
  'because of what is carved over the last door, and your old players carved it: the warning of Part One, section 11, in every language the four could write, over all their heads.');

// ---------------------------------------------------------------- Book Two's descent: the six read it, and learn what is behind it
after(DEPTH, 'Whoever put a hand on the door at pump watch knows the black glass of the upper half',
  'Halfway down, the cage passes a gallery mouth, and the lamp catches the last door of Cold Storage, and the huge granite blocks before it, cut with the same words in language after language. The engineer riding with them reads it aloud, as it is read to every new face on this ride (Part One, section 11, gives the words; read them in full). Then he tells them what is behind it, because officers who ride this cage are told: the second vial of the fuel that opened the first rift. That is why the island keeps its best machines at home.');
swap(DEPTH, '(What is learned here. The six and your table see the ship, and the call it has made,',
  'and that the island reads their messages.',
  'and that the island reads their messages. And they learn the true half of why the Lance stays home: the last vial lies behind the door they rode past (S-vial). The city does not know, and the six may not tell it.');

// ---------------------------------------------------------------- the Rock first, through Book One
swap(DEPTH, '- **The Deputy Director.** *I have two boxes for a thing in the sky, and I ticked the smaller one, aloud,',
  'He posts the official line, forbids Section Nine to speak to the papers, puts the Duty Lance at an hour\'s notice whatever the count, and answers a police sergeant\'s question with a stores audit.',
  'He posts the official line, forbids Section Nine to speak to the papers, and answers a police sergeant\'s question with a stores audit. He keeps the Duty Lance on the island whatever the count, at five minutes for the Rock and never for the city: the most it sends to a call is one machine, to watch, and that only because its Captain asks. In public the Lance stays home because the island comes first. The true reason is what lies under the Rock (S-vial), and the thing that stood up out of the channel onto his own range beach without a minute\'s warning.');
swap(DEPTH, '- **Its numbers.** One for a bad day; three and run home; seven\'s the red count; twenty\'s the end.',
  'on a nought it stands down altogether.',
  'on a nought it stands down altogether. From the third day the Deputy Director keeps it on the island whatever the count, at five minutes for the Rock and never for the city: the most it sends to a call is one machine, to watch (Chapter 2\'s world answers).');
swap(DEPTH, 'He does not tell them to lie. He tells them what is at stake: the budget,',
  'the Duty Lance at an hour\'s notice,', 'the Duty Lance at five minutes for the Rock,');
swap(DEPTH, '- **The papers.** *The market held*, or *the market ran*, and the porter\'s name, and the mayor\'s photograph.',
  'and the mayor\'s photograph.',
  'and the mayor\'s photograph. And they ask again what the Lance is for: the Young One stood at the edge of the fish market in a Lance machine, with his hatch open, and did not fire.');
after(DEPTH, 'The six have known three of the Lance\'s pilots since the week after the third day.',
  '(Why the Lance is still in its ready room. The order of the day keeps it on the island whatever the count, at five minutes for the Rock and never for the city: the most it sends to a call is one machine, to watch. If anybody asks Captain Oshiro why the Lance sits on a rock while recruits answer the city\'s calls, she gives them the island\'s answer, that the island comes first, and does not pretend to like it. That is the official half, and all she has been told. The true half is under the Rock (S-vial), and the six learn it on the ride down in Book Two.)');

// ---------------------------------------------------------------- the one watching machine, kept true where the Lance is named
lineSwap(DEPTH, '| The Duty Lance did not leave the island all week, and Section Nine was made Duty Section |',
  '| At the Works Yard the Duty Lance only watched, and Section Nine was made Duty Section |');
swap(DEPTH, 'Everyone in Kurose with a weapon is within a hundred yards.',
  'for the first time in its history, it walks into the city.', 'for the first time in its history, it walks into the city to fight.');

// ---------------------------------------------------------------- the ledger
{
  const t = get(SECRETS);
  if (t.includes('\n## S-vial ')) problems.push('S-vial is already in secrets.md');
  else {
    const at = t.indexOf('\n## S-sleepers · ');
    if (at < 0) problems.push('secrets.md: S-sleepers not found');
    else files.set(SECRETS, `${t.slice(0, at)}\n## S-vial · The last vial lies under the Rock\ntruth: The second vial of the ship's fuel, the only fuel within ten thousand miles, lies behind the last door of Cold Storage under the Rock, beside the three thousand sleepers, under the warning that the four carved in several languages on huge granite blocks. It is what the Directorate guards. It keeps its best machines on the island for fear that the things from the sea will reach it, and tells the city only that the island comes first. Kurose does not know that the chemical behind the first rift is stored beside it. By the end of Book Three the cradle is empty: the fitter took it.\ncover: The island comes first.\nholders: the four · the senior Directorate · the Council · Evangeline · Baldwin.\ntable: B2.C8/down\nsix: B2.C8/down\nworld: B4.C13/a-city-that-knows\nroads: B1.C2/the-world-answers, B1.C4/the-world-answers, B1.C4/the-ready-room, F6, B3.C12/three-parties-underground, B3.C12/the-empty-cradle\npays: The Directorate guards the wrong door: by the end of Book Three the cradle is empty, and the fitter is not surprised. And when the city learns what was kept beside it, the island loses what trust it had left.\nrests: E-first-on-the-rock, E-second-vial\nmark: ◆ C150, C151 (the warning, her words of 24 October)\n${t.slice(at)}`);
  }
}
field(SPINE, 'E-first-on-the-rock', 'what', 'They lay the second vial there and carve a warning over the last door',
  'They lay the second vial there and carve a warning over the last door, on huge granite blocks, in every language they can write');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-round-a.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
