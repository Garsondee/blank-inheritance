// Round 2 of the critique loop (28 November 2026; C156): one reader's attack on round 1's five commits
// (reviews/improve/round-2/R2-changes.md), all 23 notes answered where they stand.
//  R2-2 and R2-18 pull back two over-reaches into her open questions: whether a recruit who refused the needle
//  carries the marker (her question 10, D-14), and what the Charter's clause gives (her question 4, E-20). Both are
//  left hers. R2-8 is chosen by her own words of 25 November (C116): the fear of cold iron is "all in their heads",
//  shown in the hands, and the other cold iron, in the head, keeps them "civil when they should be furious".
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
function rowSwap(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`row "${first}" with "${from.slice(0, 40)}" found ${rows.length} times`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ R2-1 · the delegation's verdict, one table
swap(DEPTH, '(What it decides, for you. The seven decide on two things together:',
  'what the six tell them here, and what they see on Saturday at Sports Day. *The clean account, and the race won:* the island is paid for another year. *The clean account, and a wreck:* the budget is cut all the same, a little. *The true account, and the race won:* it is cut, but the school is kept whole, because the seven saw it worth keeping. *The true account, and a wreck:* it is cut hard. *Split, or let him speak:* it is cut, unless the race is won.',
  'what the six tell them here, and how the race goes on Saturday at Sports Day. *The clean account:* won or placed, the island is paid for another year; wrecked, the budget is cut all the same, a little. *The true account:* won, it is cut, but the school is kept whole, because the seven saw it worth keeping; placed, it is cut; wrecked, it is cut hard. *Split, or let him speak:* won, the island is paid for; placed or wrecked, it is cut.');
swap(DEPTH, '- **Landings.** **The clean account:** the delegation goes home content,',
  '**Let him speak:** nothing changes, and he notes that they chose not to choose.',
  '**Let him speak:** the money turns on the race alone, as the bracket above says, and he notes that they chose not to choose.');
swap(DEPTH, '- **Landings.** **The clean account:** the delegation goes home content,',
  'the island is paid for unless the race is a wreck,', 'the island is paid for unless the race is wrecked,');
after(DEPTH, '- **The donors\' demand.** The delegation\'s question grows into a demand to be shown what the makers left:',
  '- **The budget.** If the delegation cut it, Hulda Brack\'s shop has lost a third of its crews, and every refit waits longer for it.', '  ');

// ================================================================ R2-2 · the refused needle at the tarp (her question 10 stays hers)
swap(DEPTH, '(If one of the six declined both needles. They walk into the far hangar not knowing,',
  'Whether one wakes for them is a fact about their recruit\'s mother\'s line, and that is the player\'s to say, as their recruit\'s story is (D75).)',
  'The machine wakes for them as for the others.)');
swap(DEPTH, '(If one of the six still declined at the second queue. He has nothing of their blood,',
  'Whatever he tells the others is true of them too, or not, and he cannot say which.)',
  'Whatever he tells the others, he cannot yet say of them, and he says that too.)');

// ================================================================ R2-3, R2-4 · Oshiro at the mile's edge
swap(DEPTH, 'Six has reported a fault, and afterwards no fitter can find it. So Captain Oshiro takes the watching machine',
  'which is as far as any machine of the island has leave to go.',
  'which is as far as any machine of the island has leave to go. From there she cannot see the street. She watches it by the net, as Wren reads it out, and by the telephone at the tram depot, where Lieutenant Arima can see it.');
swap(DEPTH, '- **The island,** across the water: Major Hesk on the net, and Captain Oshiro in the Lance\'s one watching machine',
  'and he sends it further than the order meant.',
  'and he sends it further than the order meant. It has no leave to be there: Arima writes it down, the garrison\'s standing falls a step, and at the hearing the breach is the Lance\'s, and Oshiro answers for it herself.');
rowSwap(DEPTH, 'Playing the enemy', 'Bell Street, when the Lance walks', 'Bell Street, where Oshiro watches');

// ================================================================ R2-5 · the refused order, on foot
swap(DEPTH, '(If they stayed on the island, or went on foot. There is no hearing, because nothing walked out of the gate.',
  '(If they stayed on the island, or went on foot. There is no hearing, because nothing walked out of the gate. Vetch has nothing to complain of, and says so, and is not pleased. The Deputy Director\'s ruling is the same as below, and it depends on the street all the same.)',
  '(If they stayed on the island, there is no hearing. Vetch has nothing to complain of, and says so, and is not pleased, and the Deputy Director\'s ruling is the same as below, depending on the street all the same. If they went on foot, nothing walked out of the gate, so the walk and the mile are not tried. The refused order is: Vetch repeated Hesk\'s order to open fire on the section\'s own channel, and the six refused it in the street. The hearing is short, on that one charge, and the ruling on it is the same as below.)');

// ================================================================ R2-6 · one length for the lag
swap(DEPTH, '(Why here, and why at dawn. In Book One the children can only form where Sap has been spilt.',
  'That is why the children always form hours after the grey is let go, and never as it is let go.',
  'That is why the children always form hours after the grey is let go, when the place is next at its loudest, and never as it is let go: here, that was this morning\'s auction, a day after.');

// ================================================================ R2-7 · Old Masa, read again
swap(DEPTH, 'Next morning there is a box at the causeway gate from the fish porters\' guild: the first of the catch, on ice,',
  'If they did not, it says: *for the ones who came.*',
  'If they did not, it says: *for the ones who came.* Either way it is signed *for Masa\'s hall*.');

// ================================================================ R2-8 · Pip's cold iron, in her words
swap(DEPTH, 'This one is afraid of it, like the rest of us, she says. What this one has not got is the other piece: the one in',
  'This one is afraid of it, like the rest of us, she says. What this one has not got is the other piece: the one in the head that keeps us polite.)',
  'This one fears it in the hands, like the rest of us, and nowhere else, she says. Nothing in the head holds this one back.)');

// ================================================================ R2-9, R2-10 · the elf and the banker
swap(DEPTH, '(And he knows the six are coming. He reads everything that crosses the island\'s desks,',
  'and he will not use his post to save his own Saturday nights. He plays anyway, because he wants to see what the six do when nobody tells them. If they bring the tip to him, it is he who withdraws it, and he remembers who brought it.)',
  'and he will not use his post to save his own evenings. He plays anyway, because he wants to see what the six do when nobody tells them. If the six tell him of the request, it is the elf, as the island\'s administrator, who withdraws it, and he remembers who brought it.)');
swap(DEPTH, 'who asks the exact questions is Abadar\'s banker: the church that banks the island at a price, that whatever is',
  'the church that banks the island at a price, that whatever is judged safe must be studied, and the knowledge released (Part One, section 4).',
  'the church that banks the island, at the price that whatever is judged safe is studied, and the knowledge released (Part One, section 4).');

// ================================================================ R2-11 · the choir alone
swap(DEPTH, 'Somebody at the front shouts it: *Heroes!* The line takes it up, and',
  'it becomes a chant. Under it, for the first time, the choir from the opening titles plays alone, and nobody on the quay can hear it but your table. Across the channel, faint over the water, the waterfront answers.',
  'it becomes a chant. Across the channel, faint over the water, the waterfront answers. Then the chant dies away, and for the first time the choir from the opening titles plays alone, which nobody on the quay can hear but your table.');

// ================================================================ R2-12, R2-13 · the form and the second ask
swap(DEPTH, '- **A recruit wrote something untrue on their Intake form.** As they reach the door,',
  'the doctor reads that line back to them from the form, and writes something beside it.',
  'the doctor reads that line back to them, quietly, so that only they hear it, and writes something beside it only if it is a line he can prove. He keeps a hidden recruit\'s secret as he promised: what he reads back is never what they are.');
swap(DEPTH, '- **A recruit lied on their Intake form.** Their family at the tea tent does not match it,',
  '**A recruit lied on their Intake form.**', '**A recruit lied on their Intake form about their family.**');
swap(DEPTH, '(If one of the six refused the needle at Intake Medicals. The doctor asks again here, as he promised, and only',
  'a nurse comes down the queue with a note in his left hand, asking whether they will give it now.',
  'the doctor comes down the queue himself, a note in his left hand, and asks whether they will give it now.');

// ================================================================ R2-14 · the second vigil
swap(DEPTH, '(Why anything rises there, and how Four gets there. The calendar on the booking office\'s wall has a second vigil',
  'twenty of the Faithful in a square two stops on, with lanterns filled from the same oil, and the six can read it there.',
  'twenty of the Faithful in a square two stops on, with lanterns filled from the same oil, and the six can read it there. It is the dawn circle\'s own: Doctor Hirata\'s dozen, and the families of Aoi\'s guests who live round that square, who will not bring their children into the crowd in Bell Street.');
swap(DEPTH, '- **Landings.** *The office:* **broken**, or **left standing**, by the broom\'s words above.',
  'Read, they have the date, and two words: *for A.*', 'Read, they have the date, and two words: *for A.*, and the second vigil under it.');

// ================================================================ R2-15 · hope and fear, with a place each
swap(DEPTH, '(Hope and fear, again. Ask each player once more, and write down what has changed since the Induction.)',
  'and write down what has changed since the Induction.)',
  'and write down what has changed since the Induction. Then choose, from the answer, one place in the fortnight to put it in front of them: the fish market is the natural one.)');
{
  const t = get(DEPTH);
  const lines = t.split('\n');
  const marks = [['4', 'the Works Yard'], ['5', 'Bell Street'], ['6', 'the opening of Book Two']];
  for (const [level, place] of marks) {
    const i = lines.findIndex((l) => l === `**The six reach level ${level}.**`);
    if (i < 0 || !lines[i + 2]?.startsWith('(Hope and fear, again')) { problems.push(`hope and fear at level ${level}: not found`); continue; }
    const want = level === '6'
      ? '(Hope and fear, again: ask each player, as the Induction promised, and keep the answers for Book Two.)'
      : '(Hope and fear, again: ask each player, as the Induction promised.)';
    if (lines[i + 2] !== want) { problems.push(`hope and fear at level ${level}: "${lines[i + 2]}"`); continue; }
    const text = level === '6'
      ? `(Hope and fear, again: ask each player, as the Induction promised, and keep the answers for Book Two. Choose, from each answer, one place to put it in front of them: ${place} is the natural one.)`
      : `(Hope and fear, again: ask each player, as the Induction promised. Then choose, from the answer, one place to put it in front of them: ${place} is the natural one.)`;
    lines.splice(i + 2, 1, ...wrap(text).split('\n'));
  }
  files.set(DEPTH, lines.join('\n'));
}

// ================================================================ R2-16 · the hurried card, and the show's day
swap(DEPTH, '**How to run it.** Kiri\'s card comes after the Blue Pigeon, or on the Monday if she was hurried in Chapter Two.',
  'or on the Monday if she was hurried in Chapter Two.', 'or on the Monday if she was hurried in Chapter Two; either way her show is on the Friday.');

// ================================================================ R2-17 · the okina mask, seen
swap(DEPTH, '- **The warehouse.** If nobody went, it is empty by morning.',
  'with Mr. Pell watching from a motor car with the hood up. Beside him in the back is a man in a smiling okina mask, who never speaks: the landlord, seen once by whoever holds the doors, and gone by the time they hold.',
  'with Mr. Pell watching from a motor car with its hood down. Beside him in the back is a man in a smiling okina mask, who never speaks: the landlord. A lamp from the loading door lights the back seat for a breath, and whoever is at the doors sees him once; by the time the doors are held, the motor car is gone.');

// ================================================================ R2-18 · the Charter's clause, as her question
swap(DEPTH, '- **The clause in the Charter, before Flashback 3.**',
  'and in Book Four the six are given the Directorate under it. What it must do can be fixed now: say who commands in the hour of the rift, in words that can reach six pilots who are not born yet, without naming them. Its wording stays your players\'.',
  'and in Book Four the Directorate passes under it. What it must do waits on a question for you: should the clause give command only for the hour of the rift, with the founders, won as allies, handing it over for good at the end? Its wording stays your players\'.');

// ================================================================ R2-19 · Saelith's husband
swap(DEPTH, 'widow from the Slope is still waiting, and the name she has read aloud every evening walks out to her.',
  'and the name she has read aloud every evening walks out to her.', 'and her husband walks out to her.');

// ================================================================ R2-20 · the Works Yard's fork, read at Founding Day
swap(DEPTH, 'who thanks the six warmly, by name, for whatever the record of Book One says they saved.',
  'as a man who has read everything about them, which is worse.',
  'as a man who has read everything about them, which is worse. If they fought at his broken wall, he thanks them for his drums. If they stood back and let the things drink, he knows exactly what they saw in his cold room, and thanks them all the more warmly.');

// ================================================================ R2-21 · the Point's deal, and the boats either way
swap(DEPTH, '- **They talk the boats down.** Ask the men whose men they are, and they say it.',
  'and no blow is struck.',
  'and no blow is struck. If the grey crate is already on the fitter\'s shelf, the deal is the two clean crates, and nothing more is on the shoal.');
swap(DEPTH, '**The men in the boats.** If the six lift a crate before the boats can, the boats come in.',
  'If the six lift a crate before the boats can, the boats come in.',
  'If the six lift a crate before the boats can, the boats come in. If they lift nothing, the boats come in for the crates all the same as the tide turns, and the fight comes to whoever stands in the way.');

// ================================================================ R2-22 · what is read, and what is marked
swap(DEPTH, '**Rule · Who reads their messages.** S-mail, written once so that every scene can name it.',
  'Whatever the six type to anybody, the old man included, the Directorate reads, under a clause none of them noticed signing, and so does the thing in the sky.',
  'Every message that crosses the island\'s desks, received or sent, by letter, telegram or telephone note, the Directorate reads, under a clause none of them noticed signing, and so does the thing in the sky.');
swap(DEPTH, '**Rule · Who reads their messages.** S-mail, written once so that every scene can name it.',
  'What is said aloud, in a room, is not counted: only what is typed.',
  'Only what the six send is marked, and what is said aloud, in a room, is not counted.');
swap(DEPTH, '(The Plot Room reads it, as it reads everything the six receive, and files it as an old man\'s kindness.',
  'as it reads everything the six receive,', 'as it reads every message that crosses the island\'s desks,');
swap(DEPTH, '- **Landings.** **Persuaded:** one of the six has said yes.', 'types a word of it', 'sends a word of it');
swap(DEPTH, '- **Landings.** **Persuaded:** one of the six has said yes.', 'anything they typed about it', 'anything they sent about it');
swap(DEPTH, 'better than either: the thing in the sky has opened a file on each of them, from everything they type.)',
  'from everything they type.)', 'from everything they send.)');

// ================================================================ R2-23 · the seven days
swap(DEPTH, '(The days. This page gives the days of the week by their Earth names.',
  'Moonday for Monday, and so on through the week.)',
  'Moonday, Toilday, Wealday, Oathday, Fireday, Starday and Sunday, for Monday to Sunday.)');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
