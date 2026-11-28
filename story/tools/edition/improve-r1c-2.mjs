// Round 1c of the critique loop, part two (28 November 2026; C156): clarity, from Chapter 3 to Bell Street, from
// reviews/improve/round-1/SYNTHESIS.md, each note answered where it stands.
//  C-5 (the elf read the raid's request), C-12 (who saw Lance Six never fire), C-13 (three sides; no contact after a
//  shot; Thimble on the soldiers' road), C-15 (a recruit from abroad), C-16 (the cold iron "in the head"), C-17 (the
//  little ones at pump watch; the notice and the sack), C-19 (painted boards, not brass plates), C-20 (whose N),
//  C-21 (what Mr. Ibuki was told), C-22 (the clock on what they type, as a rule), C-23 (how the cult knows them),
//  C-24 (conditions kept where they stand), C-25 (small anchors);
//  D-8 (who signs what walks), D-9 (the old man's message, in his words), D-16 (what dies on each road), D-22 (five
//  slips of fact), D-23 (the three things named one way; the knight named once).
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
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ Chapter 3's head (C-23)
swap(DEPTH, '(The answer, for you. Three ways at once. The best young pilot on the island is Cicada\'s source inside it:',
  'Three ways at once.', 'Two ways at once, and a third that is not the cult\'s.');
swap(DEPTH, '(The answer, for you. Two ways at once, and a third',
  'One of the six may have been writing to a kind old man with a telephone. And the thing in the sky has opened a file on each of them, from everything they type.)',
  'One of the six may have been talking to a kind old man, on the number he gave them at the Errand. And something else knows them better than either: the thing in the sky has opened a file on each of them, from everything they type.)');
swap(DEPTH, 'uses it. What matters at the table is the trail: one small thing in each chapter that a sharp player can notice.',
  'This chapter\'s is in the machine shop. The rest are marked as they come.)',
  'In this chapter the trail thickens: the machine shop, the exercise, the list of falls and the race. The rest are marked as they come.)');

// ================================================================ Episode Five
swap(DEPTH, 'names already, and the street that each of them grew up in, and laughs it off: the cigarette cards, he says, have',
  'and the street that each of them grew up in,',
  'and the street that each of them grew up in, or, for a recruit from abroad, where they slept on their first night in Kurose,');
swap(DEPTH, '(This is the place in Book One where your loose way of running a table has most room.',
  'If you are impressed, she is.', 'If you are impressed, the fitter is.');
swap(DEPTH, 'A drain on the waterfront has backed up, and the harbour patrol is sent to find out why.',
  'and the harbour patrol is sent to find out why.', 'and the six, who have the drains, are sent to find out why.');
swap(DEPTH, 'says: you are the ones who left the... and names it, whatever it was. Pip\'s family keeps that panel running.',
  'Pip\'s family keeps that panel running.', 'Pip\'s family keeps the old control panel in the flood tunnel running.');
swap(DEPTH, 'Most of them carry a piece of it in',
  'This one has none in the head, she says. Only in the hands.)',
  'This one is afraid of it, like the rest of us, she says. What this one has not got is the other piece: the one in the head that keeps us polite.)');
swap(DEPTH, '- **They report it.** There is a notice by the Harbour Office door. The Office sends a man with a sack.',
  'The Office sends a man with a sack.',
  'The Office sends a man with a sack. (The notice asks the public to report a nuisance. The man with the sack takes a reported mitflit up into the hills and lets it go, on complaint, which is how a city that has never hunted them treats them.)');
swap(DEPTH, '(And the tools. The hill people still keep these pumps, as they have kept every pump on this coast since they were',
  'and the knock is the work they left half done.',
  'and the knock is the work they left half done. If the little ones were asked in after the wall trap, there is no knock tonight: at three in the morning the tools on the sill are in use, by small hands, which stop, and look.');
swap(DEPTH, 'nothing at all. Silver Heron fires on the whistle, because he always does.',
  'Whatever he struck turns on him, and only on him, and the rest of the six stand still, and he is painted from three sides',
  'His burst catches three of them, and those three turn on him, and only on him, while the rest of the six stand still, and he is painted from three sides');
swap(DEPTH, 'ever heard: *Captain, they are not doing anything. Do we have to?*',
  'If they are fighting as soldiers, it is asked of somebody who is shooting at him, and he gets no answer.',
  'If they are fighting as soldiers, Thimble says nothing on the net, and asks it afterwards, over Iron Plum\'s tea.');
swap(DEPTH, '(The third is the one that matters, and nobody tells the six to play it.',
  'If nobody fires for a slow count of sixty, Hesk ends the exercise, and writes in his book that there was no contact.',
  'If nobody fires for a slow count of sixty after the last shot, Hesk ends the exercise, and writes in his book *no contact*, or, if Silver Heron fired, *one contact, answered; then none*.');
swap(DEPTH, '- *The Young One* never fires. Not once, on any road.',
  'which is true of the calls and was not true today.',
  'which is true of the calls and was not true today. Three careful people see it all the same. Kanbara\'s slip has a blank line for Lance Six. Hesk\'s write-up says *Lance Six: no engagement*. And Oshiro asks him in private, writes down what he answers, and tells the six nothing.');
swap(DEPTH, '(Why now. Over lunch a gentleman from the steelworks mentioned a jazz club to the mayor\'s secretary,',
  'mentioned a jazz club to the mayor\'s secretary, and a singer who cannot be bought.',
  'mentioned a jazz club to the mayor\'s secretary, and some heavy cases.');
after(DEPTH, '(Who is in the band. At the back of it, most nights, a tall player in a hat and dark glasses:',
  '(And he knows the six are coming. He reads everything that crosses the island\'s desks, the city\'s request among it, and he will not use his post to save his own Saturday nights. He plays anyway, because he wants to see what the six do when nobody tells them. If they bring the tip to him, it is he who withdraws it, and he remembers who brought it.)');
swap(DEPTH, 'Kiri is not there tonight: she is met at her own show. The elf in the crowd:',
  'The elf in the crowd:', 'The elf in the band:');

// ================================================================ Episode Six
swap(DEPTH, '(The answer, for you. Mr. Pell, who burns a building rather than let the police read its ledgers.',
  'Only the first of them knows what he is hiding.)', 'Only the first of them knows what is really under it.)');
swap(DEPTH, '(Her moment, from her own story. Since last spring she has marked her classes by a rule that she watched fail, and',
  'asked four times to be allowed to teach the other thing.', 'asked five times to be allowed to teach the other thing.');
swap(DEPTH, 'Her argument is chalked on walls all over the city by now, beside the violet marks, in a tidy hand: NO BELL RANG.',
  'Her argument is chalked on walls all over the city by now,',
  'Her argument is chalked on walls all over the city by now (or on the Slope\'s walls only, if one of the six answered the old man in person),');
swap(DEPTH, 'The permits in the Blue Pigeon\'s drawer were made somewhere. The trail of them runs to a narrow building on the',
  'with three brass plates on one door:', 'with three painted boards on one door:');
swap(DEPTH, '(What is in the building. The Tally Men forge Cicada\'s permits,',
  'on a slip initialled N.',
  'on a slip initialled N. The N is Nobu\'s: he wrote the condemned press off honestly, as scrap, and it went to the scrap auction with everything else, and was bought there for a few coins by a man nobody asked the name of. It never came off a stores slip, and he has no idea where it went.');
swap(DEPTH, '- **Landings.** **Persuaded:** one of the six has said yes. Kiri counts that player as hers, and the Directorate,',
  'Kiri counts that player as hers, and the Directorate, which reads their messages, counts it too.',
  'Kiri counts that player as hers, and if that player types a word of it to the old man afterwards, the Directorate counts it too (Rule · Who reads their messages).');
swap(DEPTH, '- **Landings.** **Persuaded:** one of the six has said yes.',
  'anything they typed about it is on the clock that your table cannot see.',
  'anything they typed about it is on the clock that your table cannot see (Rule · Who reads their messages).');
after(DEPTH, '**Rule · Vetch\'s book.** The thin officer writes in his little book the name of every recruit he catches at an',
  '**Rule · Who reads their messages.** S-mail, written once so that every scene can name it. Whatever the six type to anybody, the old man included, the Directorate reads, under a clause none of them noticed signing, and so does the thing in the sky. Each message to the old man is a mark on that recruit\'s file in the Plot Room, and in the thing in the sky\'s file of them. What is said aloud, in a room, is not counted: only what is typed. Nothing comes of the marks in Book One. In Book Two, at Down, the file is opened (S-mail). That is the clock your table cannot see.');
swap(DEPTH, 'standard. Captain Momo runs the refreshments with six hands.', 'Captain Momo runs the refreshments with six hands.',
  'If the six spoke for her, Captain Momo runs the refreshments with six hands.');
swap(DEPTH, 'slipway. She has the Lance\'s cigarette cards in her pocket and the Navvies\' photographs from the papers, and she',
  'and the Navvies\' photographs from the papers,', 'and, if the papers named them, the Navvies\' photographs,');
swap(DEPTH, 'And *the straight,* along the quay to the stand, against the Lance\'s youngest pilot, who has never lost it.',
  'against the Lance\'s youngest pilot, who has never lost it.',
  'which the Lance\'s youngest pilot runs every year against whoever leads, and has never lost.');
swap(DEPTH, '- **If they obeyed on the third day.** Section Four were in the next bay all week, and know every one of the six\'s',
  'So does the crowd, which has read nothing about them, and cheers the favourites.',
  'The crowd has read nothing about them, and cheers the favourites.');
swap(DEPTH, 'A Saucer Family recruit knows that the children in the photograph are hill people, and that none of',
  'and that none of their families leaves a saucer for them now.',
  'little ones of the kind their own family leaves a saucer for, and that nobody leaves one for these now.');
swap(DEPTH, 'little ones of the kind their own family leaves a saucer for',
  'are hill people, little ones', 'are hill people: little ones');

// ================================================================ Chapter 4, Episode Seven (D-22, D-23)
swap(DEPTH, 'Pleased with how the rally went, the mayor\'s office hires three companies of freelances as street stewards for the',
  'Pleased with how the rally went,', 'However the rally went,');
swap(DEPTH, 'Episode Eight, Thursday to the fourteenth, has Visiting Day on the last Sunday of term',
  'and the walls that a boy has been painting.', 'and the walls that a boy has been painting, or the old man\'s kind message.');

// ================================================================ Episode Eight (D-22)
swap(DEPTH, '(Why now. The second queue\'s results reached the Deputy Director\'s desk on Wednesday, and the doctor\'s leave to',
  'The second queue\'s results reached the Deputy Director\'s desk on Wednesday, and the doctor\'s leave to speak came back with them.',
  'The doctor was given leave to speak at the start of the week, and spent it finding out, at the second queue, how many on the island carry what the six carry.');
swap(DEPTH, '(The landing, by the broom. This office is Cicada\'s own, and nobody gets it in the end.',
  'Cicada\'s street crews are leaderless for a week before Bell Street: **broken**.',
  'Cicada\'s street crews are leaderless for the days that are left before Bell Street, and on the night nobody tells them where to stand: **broken**.');
swap(DEPTH, '- **Landings.** *The office:* **broken**, or **left standing**, by the broom\'s words above.',
  'Read, they have the date, and two letters.', 'Read, they have the date, and two words: *for A.*');
swap(DEPTH, '(Who is next. The Young One carries the marker too.',
  'The six are offered them first because they are the only carriers on the island who have fought.',
  'The six are offered them first because the screen found them first, and the Deputy Director would rather try the machines on six recruits than on his best pilots.');

// ================================================================ Getting there first (D-8, D-9, D-23)
swap(DEPTH, 'Whoever has Manako\'s number gets one message this week, and it is a kind one: keep away from a certain street on a',
  'Whoever has Manako\'s number gets one message this week, and it is a kind one: keep away from a certain street on a certain evening.',
  'Whoever answered his question honestly at the tea house, and has his number, gets one message this week, and it is a kind one: *Come and see me on the fifteenth, not the fourteenth. The streets at the foot of the hill will be very crowded that evening, and an old man would sleep better if you kept away from them.*');
after(DEPTH, 'Whoever answered his question honestly at the tea house, and has his number, gets one message this week,',
  '(The Plot Room reads it, as it reads everything the six receive, and files it as an old man\'s kindness. It is coy enough to pass a switchboard and plain enough for a friend, which is why it is written so. A table that knows who he is, and says nothing, is on the clock in Rule · Who reads their messages.)');
after(DEPTH, 'The fitter reads their plan, looks at each of them, and signs six machines out for a training walk.',
  '(Who signs what walks. Vetch\'s initials order a walk; the fitter\'s signature passes a machine and its load through the gate. A training walk needs only hers, which is the gap the six walk through, and walking it against his refusal is what the hearing tries. She signs on the night the plan reaches her bench, which can be any night of that week, so the Spoil Heap can turn before the fourteenth. On the evening, before dusk, Vetch orders them back on the section\'s own channel, and they choose again.)');
swap(DEPTH, '**The prediction, for you.** Three things point at the evening, and any two are enough.',
  'And a boy with paint on his hands, or a doorman, or a kind message, gives a place where crowds wait and the hill can be seen.',
  'And the walls that a boy has been painting, or the old man\'s kind message, give a place where crowds wait and the hill can be seen.');
swap(DEPTH, '- **Levers.** Two roads to a date. Three places. Vetch\'s refusal. A plan, laid on the fitter\'s bench.',
  'Two roads to a date.', 'Three things to plan from, and two roads to the date for a table that has none.');

// ================================================================ Bell Street (D-16, D-22, D-23)
swap(DEPTH, 'Either way, the official lie dies in public, in the street where it was first told.',
  'Either way, the official lie dies in public, in the street where it was first told.',
  'If it held, two lies die in public, in the street where they were first told: the séance, and the island\'s word on the form. If it did not, the séance still dies in the papers, because sixty people lit lanterns and nobody summoned anything, while the island keeps its word on the form, and the city sees the gap.');
swap(DEPTH, '(The window. Nothing in the street says whose it is. But a table may be holding four things by now:',
  'two letters in a calendar;', 'two words in a calendar;');
swap(DEPTH, '- **The tea house.** The lit window is up the Slope.', 'two letters in a calendar', 'two words in a calendar');
swap(DEPTH, '(What Book One has already laid on this table. The name given beside a shrine on the first day;',
  'the two letters in a calendar;', 'the two words in a calendar;');
swap(DEPTH, '- **The freelances,** in three side streets, as stewards: the Second Dawn, the Red Sashes and the Ninth Hour.',
  '*Friendly:* the knight does what is written below,',
  '*Friendly:* Dame Ottoline Marsh, the knight from the tram stop, does what is written below, if they showed her at the fish market how stillness works,');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r1c-2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
