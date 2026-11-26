// C144 step 1 (26 November 2026): the read's two gaps, and the rule for keyed rooms.
//  1. The floor under Getting there first: a table that found none of the three clues is still in Bell Street,
//     knowing less, by two roads already in the world: the Soldier's word in the last week (written with Episode
//     Eight) and Wren's footnote at dusk. Chapter 4's How to deal it says two of three, one, or none.
//  2. The garrison's moments, on the ground as the Map Agent checked it (c79255ef): at the scrapyard Lieutenant Arima
//     stands at the head of the flats lane, a third of a mile up from the yard's gate, where the mile ends; behind
//     Croglang Works the edge is the shore road, a few hundred yards behind the works, where the gate road meets it.
//     Asking leave wins him; crossing without it loses him. The record of Book One carries both landings.
//  3. PROTOCOL 15.2: a scene of investigation or a complex problem is keyed room by room, in the form agreed (C145).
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
function after(file, anchor, para, hang = '') {
  const p = find(file, anchor); if (!p) return;
  if (hang) { p.lines.splice(p.b, 0, ...wrap(para, hang).split('\n')); files.set(file, p.lines.join('\n')); return; }
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
// a table row: replace words inside the one row that starts with this cell
function row(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`${path.basename(file)}: the row "${first}" found ${rows.length} times`); return; }
  if (rows[0].split(from).length !== 2) { problems.push(`row "${first}": "${from.slice(0, 50)}" is not once in it`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}

const DEPTH = `${ROOT}DEPTH.md`;
const PROTOCOL = `${ROOT}ledger/PROTOCOL.md`;

// ---------------------------------------------------------------- 1. the floor
swap(DEPTH, '**How to deal it.** The week ends on a fixed evening, which is an anniversary.',
  'Getting there first needs at least two of three things: the discredited papers, the calendar in the booking office, and the walls that a boy has been painting.',
  'Getting there first is planned from three things: the discredited papers, the calendar in the booking office, and the walls that a boy has been painting. Two of them let the six plan the night; one, and Sumida trades; none, and the night still finds them (Getting there first says how).');
after(DEPTH, '**The prediction, for you.** Three things point at the evening, and any two are enough.',
  '(If they have none of the three. The night still finds them, by two roads that are already in the world. In the last week the Soldier comes for them once more, in the lanes of the Slope, and tells them in the only way he knows to keep their guns off the Slope on the fourteenth: the Soldier\'s word, in Episode Eight. And at dusk on the day, if nobody has telephoned them the count, Wren says it on the net in her footnote voice: the count is nought, and it is a year tonight. She does not say go. So they can be in Bell Street, knowing less than a table that planned. They have no method, so they cannot know what will rise, or when. Nothing is known of the stewards or the warehouse, Section Four and the inspector have not been told, and there is no plan on the fitter\'s bench. They come from the island as the lanterns catch, and if they ask the fitter for their machines, she signs them out, live, as the standing order says. A table that chose to obey Vetch has heard both, and stays where it chose.)');
after(DEPTH, '**They obey Vetch, and stay on the island.** It is a lawful order. Then Bell Street happens without them,',
  '- **They have none of the three.** The Soldier\'s word and Wren\'s footnote bring them, late, as the bracket above says. Bell Street is played as written from the moment they arrive.', '  ');

// ---------------------------------------------------------------- 2. the garrison: the scrapyard, at the head of the flats lane
after(DEPTH, '**Three ways it goes.** A **raid** done to the letter takes the yard, the stock and the customers\' book,',
  '**The lane, and the lieutenant.** The yard is well inside the mile: its landward gate opens onto the open mud flats, not the city. A lane runs from the gate across the flats, past the long sheds, to the head of the flats lane, a third of a mile up, where it meets the first city street. That corner is the edge of the mile, and Lieutenant Arima is standing on it with his notebook, as he stood at the Point, because this is the first raid in machines. When the fight turns, one of the four rigs makes a run for the city. Whatever follows it has a third of a mile of open flats to cross before it leaves the mile, with the lieutenant at the end of the lane, and the run up the lane can be the evening\'s best moment. Asked on the way, he gives leave for that street and that hour, and writes it down: the garrison\'s standing rises a step. Followed past him without asking, it is a machine where it has no leave, and the standing falls. Let go, the rig is gone into the city with its Sister, and the city\'s bounty for it goes with it.');
swap(DEPTH, '**Levers.** Four rigs, a magnet, and mud. What to do about a woman who is right to be angry.',
  'Whether to check a signature.', 'Whether to check a signature. A rig on the flats lane, and a lieutenant at the end of it.');
swap(DEPTH, '*Shimazu:* **an enemy**, or **in their debt**, with a night and a place where a delivery is made.',
  'with a night and a place where a delivery is made.',
  'with a night and a place where a delivery is made. *The garrison:* **asked** at the head of the lane, **crossed without leave**, or the rig **let go**.');

// ---------------------------------------------------------------- 2. the garrison: Croglang Works, at the shore road
after(DEPTH, '**What they are really after.** Not the workers, and not, in the end, the machines.',
  '(The edge of the mile. Croglang Works is inside it. Behind the works the gate road runs a few hundred yards to the shore road, and the shore road is where the mile ends. The railway\'s crossing is further inland, outside it. Lieutenant Arima is at the corner where the gate road meets the shore road. Three things led out of the yard and across that road have left the mile, and so has any machine that follows them. Asked on the net, he gives leave for the hour, and the garrison\'s standing rises a step. Not asked, he writes it down, and it falls. A table that leads them the other way, down the crane track and inside the walls, never needs to ask him anything.)');
swap(DEPTH, '**Levers.** Section Four, down in the track. The mill, and its two hundred.',
  'The list of what each machine leans on.', 'The list of what each machine leans on. The shore road behind the works, and a lieutenant at its corner.');
swap(DEPTH, '*The workers:* **all out**, or the number who were not. *Section Four:* **got clear with grace**,',
  '*The grey:* where it went.', '*The grey:* where it went. *The garrison:* **asked**, or **crossed without leave**, if anything was led over the shore road.');

// ---------------------------------------------------------------- the record of Book One
row(DEPTH, 'The scrapyard', '*Shimazu:* **an enemy**, or **in their debt** | The warehouse\'s rigs; the delivery night; Book Two |',
  '*Shimazu:* **an enemy**, or **in their debt**; *the garrison:* **asked**, **crossed without leave**, or **let go** | The warehouse\'s rigs; the delivery night; Bell Street; Book Two |');
row(DEPTH, 'The Works Yard', '*the portraits and the photograph*; *the grey* | The ready room; Founding Day; Book Three |',
  '*the portraits and the photograph*; *the grey*; *the garrison:* **asked**, or **crossed without leave** | The ready room; Founding Day; Bell Street; Book Three |');

// ---------------------------------------------------------------- 3. PROTOCOL 15.2: the rule, in the form agreed
{
  const t = get(PROTOCOL);
  const hits = [...t.matchAll(wordsRe('what the six can see, change and sway is written.'))];
  if (hits.length !== 1) problems.push(`PROTOCOL: the narrative pass's sentence found ${hits.length} times`);
  else {
    const lines = t.split('\n');
    const a = t.slice(0, hits[0].index).split('\n').length - 1;
    const b = t.slice(0, hits[0].index + hits[0][0].length).split('\n').length; // the line after the match
    const span = lines.slice(a, b).join(' ').replace(/\s+/g, ' ');
    const add = ' A scene whose objective is investigation, or which asks the players to resolve a complex problem, is keyed room by room (C144), in the form agreed for `DEPTH.md`, the GM Book page and the stage (C145). "Lots of scenes won\'t need it" (C144), and those are not keyed.';
    const at = span.indexOf('is written.') + 'is written.'.length;
    if (at < 'is written.'.length) problems.push('PROTOCOL: "is written." not found on its lines');
    else { lines.splice(a, b - a, ...wrap(`${span.slice(0, at)}${add}${span.slice(at)}`).split('\n')); files.set(PROTOCOL, lines.join('\n')); }
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c144-step1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
