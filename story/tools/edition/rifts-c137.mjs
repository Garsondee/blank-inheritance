// C137, step 3a (26 November 2026): RIFTS.md is merged into DEPTH.md, and goes to the attic (git mv, after this script
// has read it). With it, her answer of today: a mitflit is one of Golarion's own peoples (C138, D191).
//
// RIFTS.md (23 November) told the four's secret research. The Books already carry what she decided: the fitter copying
// the four's notes at the nine doors (D170), the four's work, the augury and the Council kept out at the Glass Shoal
// (D168, D172), what the taken saw kept for later (D171), and blackmail then exposure at the ransom (D173). What Part
// One lacked is the history, and goes in here: in section 8, why the four crushed the rift and did not close it gently
// (her own question, "the risk of the world was too great to close it gently?", and RIFTS's mend of it); in section 9,
// the work they began in secret from the Proof, kept from the Council, augured regularly (D168, D172), and why the
// augury never saw Baldwin (no god's sight sees the makers' work); in section 11, the Lid of 4786, a weapon for the
// Council with a key for the four in it (D168), and the second vial's year, 4731, from the spine; section 13 then
// points to section 11 instead of saying it again. The two mends are small plot holes fixed and reported (C71); the
// check allows no mark of who wrote what in DEPTH.md (N054), so they stand as the story's own words, and the Lid's
// name, a flourish and no mend, stays in the attic. Left in the attic, undecided: the breadcrumbs RIFTS itself marked
// as not taken, the code names, who could hold the secret over the four, and the Lid's name; each founder's own part
// goes with FOUNDERS.md, next.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const REPO = path.resolve(ROOT, '..');
const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));

// a paragraph, found by words in it, replaced by new words, wrapped as the story is
function para(file, anchor, make) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim()) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim()) b += 1;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  const now = make(old);
  if (now === null) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}": its paragraph did not change`); return; }
  lines.splice(a, b - a, ...now.map((p) => (p === '' ? '' : wrap(p))).join('\n').split('\n'));
  files.set(file, lines.join('\n'));
}
const after = (file, anchor, ...paras) => para(file, anchor, (old) => [old, ...paras.flatMap((p) => ['', p])]);
const swap = (file, anchor, from, to) => para(file, anchor, (old) => (old.split(from).length === 2 ? [old.replace(from, to)] : null));

const DEPTH = `${ROOT}DEPTH.md`;
const RIFTS = '../attic/story/RIFTS.md';

// section 8: why they crushed it
after(DEPTH, 'The petal they spent on two strangers is the reason the rift was closed and not destroyed.',
  '(Why they crushed it, and did not close it gently. One petal closes a small tear gently, as it had closed the splinter, the way a small wound closes. The rift had run for seventeen days across Kortos, and by that morning it was inside Absalom, where Sarenrae held it with the hand it had left her. Closing it gently would have taken days that the city did not have. Only the whole flower, broken at once, was fast enough, and breaking crushes. The risk to the world was too great. So the four chose the city in front of them over the thousands behind the light, knowing who those people were ◇.)');
// section 9: the work the charter did not name
after(DEPTH, 'That is where the Directorate has its name (D138), and why the man who runs it today is the Deputy Director.',
  '(What the charter did not say (D168, D172). The four knew that the taken were alive, and that people can be brought back. From that year on they worked in secret to learn to open a rift on purpose, so that it could be closed gently and everyone inside it brought home. The Council was never told: the people it had charged with preventing a second rift were learning how to make one, and that is blackmail over the four and over the Directorate still. They knew they were playing with fire, so they regularly augured the future with magic of the highest power, so as to stop if their own work would end in the Second Impact. Every reading came back clear, and they never accounted for Baldwin. ◇ The augury had the blind spot this story already has: no god\'s sight can see anything that runs through the makers\' work, which is why the bells never ring for the Unrung. Baldwin has lived on the makers\' medicine since 4741, and his machine is built from their drawings, so to the augury he is not there. Section 11 says what the work built, and Book Three what it opened.)');
// section 11: the Lid, a weapon with a key in it
after(DEPTH, 'It is the first hard proof that somebody was here before the founders.',
  'In 4786 the Directorate finished a weapon of its own, built from study of the second vial of fuel, which had been found in the ship in 4731: the Lid, which fights a rift with a rift. The Council ordered it as a weapon against the next rift. The four led its making, and built into it the one thing the Council must never know they wanted: a way to open a rift and hold it open, so that it could be closed gently. The Council got a weapon, and the four got a key (D168). It was not fired for ninety years.',
  '(◇ Why it is called the Lid: a lid holds a pot shut, and a lid can be lifted.)');
// section 13: said once, in section 11
swap(DEPTH, 'The island had a weapon of its own by then, its tenth', 'the Lid, built from study of the second vial, which fights a rift with a rift.', 'the Lid, which fights a rift with a rift (section 11).');
// the Induction: the mitflit, the one exception (D191)
swap(DEPTH, '**Who a recruit can be.** Anybody, of any people in the books (D160).', 'or a mitflit, which the terminal offers like any other people (D182).',
  'or a mitflit, which the terminal offers like any other people (D182). A mitflit is the one exception to that line between the books: no Pathfinder book makes it a people a player can choose, yet it is one of Golarion\'s own peoples, whom the city knows and treats as vermin, so a mitflit recruit walks as themselves, and hides nothing (D191).');
// Part Three: her words wait as before; Part One carries them now, and the page is in the attic
swap(DEPTH, '**The founders\' secret research** (23 November).', 'For Part One, the Glass Shoal in Book Three,', 'For Part One (told since C137), the Glass Shoal in Book Three,');
swap(DEPTH, '**The founders\' secret research** (23 November).', '`RIFTS.md`', `\`${RIFTS}\``);

// the working file of Intake Medicals names the page twice
const S3 = `${ROOT}scenes/B1.C1.E1.S3.md`;
{ const t = get(S3); if (t.split('`RIFTS.md`').length !== 3) problems.push('B1.C1.E1.S3.md: `RIFTS.md` is not there twice'); else files.set(S3, t.split('`RIFTS.md`').join(`\`${RIFTS}\``)); }

// the decisions' in:
const DEC = `${ROOT}ledger/decisions.md`;
const IN = {
  D168: ['pending, P1.8, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8, doc:RIFTS.md, doc:FOUNDERS.md', `pending, P1.8, P1.9, P1.11, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8, doc:${RIFTS}, doc:FOUNDERS.md`],
  D170: ['pending, B4.C14/the-ransom, doc:RIFTS.md', `B3.C10/the-nine-doors, B4.C14/the-ransom, doc:${RIFTS}`],
  D171: ['pending, F1, B3.C11/the-glass-shoal, doc:RIFTS.md', `pending, F1, B3.C11/the-glass-shoal, doc:${RIFTS}`],
  D172: ['pending, B3.C11/the-glass-shoal, B4.C14/the-ransom, doc:RIFTS.md', `pending, P1.9, B3.C11/the-glass-shoal, B4.C14/the-ransom, doc:${RIFTS}`],
  D173: ['pending, B4.C14/the-ransom, doc:RIFTS.md', `B4.C14/the-ransom, doc:${RIFTS}`],
};
for (const [id, [from, to]] of Object.entries(IN)) {
  const t = get(DEC);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?in: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2] !== from) { problems.push(`${id}: in: is "${m ? m[2] : 'missing'}", not as read`); continue; }
  files.set(DEC, t.replace(re, (all, head) => `${head}${to}\n`));
}
// her answer, and its decision
const NOTES = `${ROOT}ledger/notes.md`;
if (/\n## C138 · /.test(get(NOTES))) problems.push('C138 is taken');
if (/\n## D191 · /.test(get(DEC))) problems.push('D191 is taken');
files.set(NOTES, `${get(NOTES).replace(/\n*$/, '\n')}
## C138 · A mitflit recruit counts as one of Golarion's own peoples, the one exception to her rule of 26 September
when: 26 Nov 2026
where: her answer on the board (bi-se9.12), relayed by the Boss Agent
summary: Asked whether the Induction treats a mitflit recruit as one of Golarion's own peoples, the one exception to her rule of 26 September that a people with no Pathfinder ancestry is an alien one, she said yes.
words: 2026-11-26 · she pressed "Yes, the one exception"
status: done
did: D191, and DEPTH.md's line in Who a recruit can be (E0), in the edition that merged RIFTS.md (C137).
`);
files.set(DEC, get(DEC).replace(/\n*$/, `\n\n## D191 · A mitflit recruit is one of Golarion's own peoples: the one exception to the rule of 26 September
says: A people with no Pathfinder ancestry is an alien one, and a recruit of an alien people hides (her rule of 26 September). The mitflit is the one exception: no Pathfinder book makes it a people a player can choose, yet it is one of Golarion's own peoples, whom the city knows and treats as vermin. A mitflit recruit walks as themselves and hides nothing (D182), and the terminal's terrestrial tag says so.
topic: method
from: C138
in: E0
status: fixed\n`));
// the attic's index
const INDEX = path.join(REPO, 'attic/README.md');
{
  const t = get(INDEX);
  const row = '| `story/RECOMMENDATIONS.md` (first `reviews/plot-2.0/RECOMMENDATIONS.md`)';
  const at = t.indexOf(row);
  if (at < 0) problems.push('the attic index: the C137 section was not found');
  else {
    const end = t.indexOf('\n', at);
    files.set(INDEX, `${t.slice(0, end)}\n| \`story/RIFTS.md\` (first \`reviews/plot-2.0/RIFTS.md\`) | The four's secret research (23 November): why they worked to open rifts, the Lid, how the research reaches Baldwin, the augury, and her two choices (D168, D170 to D173) | Merged: what she decided is in DEPTH.md (Part One sections 8, 9, 11 and 13; the nine doors, the Glass Shoal and the ransom). Left here, undecided: the breadcrumbs it marked as not taken, the code names, and who could hold the secret over the four |${t.slice(end)}`);
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-rifts-c137.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(REPO, f)}`);
}
console.log('Now: git mv story/RIFTS.md attic/story/RIFTS.md; node tools/plot.mjs lock --because "C138: ..."');
