// Manako's round (28 November 2026; C154). Her answers carried into Book One:
//  - Manako's fire: kind and driven at once (her 1 November paragraph): forty years worked to the bone at one goal,
//    standing up where others bend, regretting his rash choices (the fire of 4879 first); sixty-two, grey and robust,
//    larger in a room than anybody expects; remedies that do more than a chemist's should, and powers he never shows.
//    In his profile, in the Book's people at the top, and where the six first meet him (the Errand).
//  - His chemistry for the crime lords (31 October): anything but what can only hurt, and a trail of different
//    compounds back to him. Its rule is in his profile; its first link is the forgers' ink in the Counting House's
//    cellar, beside the press; its end is the corner table in Book Two (S-manako).
//  - Cicada's hard core (31 October): about twenty-five officers of the hundred, most of them in Bell Street that night.
//  - The lies on the forms (18 October): at Intake Medicals the GM asks each player whether their recruit wrote a lie.
//    Intake Medicals is sealed and live: the lines changed are named in the report, for its page and its re-seal.
// Kept for later marks the four. No other sealed section is touched.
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

// ================================================================ Manako's fire
swap(DEPTH, '**Who he is.** A kind old chemist, who keeps the corner table at Shigure-an, his tea house, and founded Cicada.',
  '**Who he is.** A kind old chemist, who keeps the corner table at Shigure-an, his tea house, and founded Cicada.',
  '**Who he is.** A kind old chemist, who keeps the corner table at Shigure-an, his tea house, and founded Cicada. He is kind, and he is driven. For forty years he has worked himself to the bone at one goal, to make the city see what is in its sky, and where others would have bent he has stood up for himself: before six hundred scientists who ruined him, and through his circle\'s trial. He regrets his rash choices, and the first of them most: the night in 4879 when a trusting thing came near him and he struck at it with fire. He is sixty-two, grey and robust, a broad, vigorous man and no frail old gentleman, and he is larger in a room than anybody expects. His teas and remedies do more than a chemist\'s should, and whatever else he can do, he has never shown anybody.');
after(DEPTH, '**What he wants.** To be asked a real question, and the city to see what is in its sky before the Directorate',
  '**What he does for the crime lords.** He makes them what they ask, chemicals, processes and powders, with one line that they all know: nothing that can only hurt. Acid to burn through a vault door, yes; anything to use on a person, never. Inks and fixatives for the forgers he makes gladly, and street drugs never. The crime lords know that he finds out how his work is used, and for now they use it without violence. That will not always be so. Each of their jobs uses a different compound of his, so the trail of them leads back to him in the end. Its first link is the forgers\' ink in the Counting House\'s cellar, in Book One, and its end is the corner table, in Book Two (S-manako).');
swap(DEPTH, '- **Manako.** The kind old chemist at the corner table. He founded the cult the city fears.',
  'The kind old chemist at the corner table.', 'The kind old chemist at the corner table, and the most driven man in the city.');
swap(DEPTH, '**Shigure-an.** And there is Manako, at a corner table by an open window, who reads the docket before they have',
  'and he is the kindest person they have met all day.',
  'and he is the kindest person they have met all day. He is bigger than they expected, too: a broad, grey, vigorous man of sixty-two, with a chemist\'s scarred hands, who fills the corner he sits in and laughs from the chest.');

// ================================================================ the chemistry trail's first link
swap(DEPTH, '(What is in the building. The Tally Men forge Cicada\'s permits, and wash its money through the nightly game.',
  'He has been careful not to learn who.)',
  'He has been careful not to learn who. And the permits pass because of their ink. Beside the press is a shelf of inks and a tray of powders that no printer in Kurose sells, made by a chemist who works for the crime lords and will make them anything except a thing that can only hurt (Part One, Manako\'s profile). It is the first link of a trail: a different compound at each of their jobs, which ends, in Book Two, at the corner table.)');
after(DEPTH, '- **They go to the cellar first.** The press is bolted down, too heavy to move,',
  '- **They take a sample from the shelf by the press.** The island\'s labs can tell them what it does: it is a fixative that lets ink take a seal and pass the Directorate\'s tests, beautifully made, and nobody in Kurose sells it. Who makes it, nothing in Book One says.', '  ');
swap(DEPTH, '**What can be found, given or taken.** *Abacus\'s thanks,* if he and his book came out: the evening\'s whole pot,',
  '*Abacus\'s thanks,*', '*A phial of the forgers\' ink,* from the shelf by the press, if somebody thinks to take one: the first link of a trail. *Abacus\'s thanks,*');
swap(DEPTH, '- **Kept back.** Nobody dies in the fire, Abacus included, whatever the six choose to save.',
  'Nobody dies in the fire, Abacus included, whatever the six choose to save.',
  'Nobody dies in the fire, Abacus included, whatever the six choose to save. Whose ink it is: nobody in the building names him (S-manako).');

// ================================================================ Cicada's hard core
after(DEPTH, 'What he could do was stop asking first. The circle became Cicada.',
  'Of its hundred, about twenty-five are its hard core, and its officers now, under the four lieutenants. Most of them were in Bell Street that night. They saw the violence, and they saw the first thing the sky had ever shown the city, and it only made them surer. They are his closest, and the strongest people Cicada has.');

// ================================================================ the lies on the forms (Intake Medicals: sealed)
after(DEPTH, 'The morning is a school crossed with a passport office. There is a form that asks for mother\'s maiden name twice.',
  '(Ask each player, as their recruit fills in the form, whether they write anything on it that is not true. Write down what each says, and keep it: a lie on an Intake form is something the island can find out later, and something you can pay off.)');
swap(DEPTH, '- **Landings.** *Who read the note.* They know, before anybody has told them, that somebody wants the six kept',
  '*Who refused.* The doctor writes *deferred*, and asks once more at the second queue.',
  '*Who refused.* The doctor writes *deferred*, and asks once more at the second queue. *Who lied on the form,* and what: kept, to be paid later.');
rowSwap(DEPTH, 'Intake Medicals', '*who refused* |', '*who refused*; *who lied on the form* |');

// ================================================================ Kept for later: the four
swap(DEPTH, '**Manako\'s fire** (31 October, 1 and 21 November; decided 28 November).',
  'For Book One, in a round of its own: his profile, and the voice he speaks in.',
  'Done: his profile, the Book\'s people at the top, and the Errand, where the six first meet him.');
swap(DEPTH, '**Manako\'s chemistry for the crime lords** (31 October; kept 28 November).',
  'For Book One\'s crimes, and Book Two.', 'Begun: its rule is in his profile, and its first link in the Counting House\'s cellar; the rest is for Book Two.');
swap(DEPTH, '**Cicada\'s hard core** (31 October; kept 28 November).', 'For Book One, with Manako\'s round.', 'Done: Part One, section 14.');
swap(DEPTH, '**The lies on the forms** (18 October; kept 28 November).',
  'For Book One, Intake Medicals, a sealed scene, so the line goes in with a note.', 'Done: Book One, Intake Medicals.');

// ================================================================ the ledger
inRecord(`${ROOT}ledger/notes.md`, 'C154', 'and the Thursdays are named the circle\'s day.',
  'and the Thursdays are named the circle\'s day. Manako\'s round (tools/edition/manako-c154.mjs) carried his fire, the rule of his chemistry and the trail\'s first link in the Counting House, Cicada\'s hard core, and the lies on the forms at Intake Medicals. Open until the gem list\'s other ideas reach their scenes; they wait in Kept for later.');
{
  const F = `${ROOT}proposals/C144-chapters-3-and-4.md`;
  swap(F, '**Where I am.** Approved by the Boss', 'then Manako\'s round.', 'then Manako\'s round (`tools/edition/manako-c154.mjs`).');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-manako-c154.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
