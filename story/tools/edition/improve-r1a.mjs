// Round 1a of the critique loop (28 November 2026; C156): the holes that break a scene at the table, or break her
// rules, from reviews/improve/round-1/SYNTHESIS.md, each answered where it stands, with its ripples.
//  A-1, A-18, A-20  the Hearing's missing half and Wren's log; the withdraw order's reason (her "second standby
//                   team", 23 November: Section Four, walked dry); the Lance's leave for its road; the Young One runs
//                   for the Lance's sheds, not the causeway; Section Eight at lessons.
//  A-26             the Empress rings once.
//  A-2              the doctor's note: when it is written, and why it lies face up (Intake Medicals: SEALED, C121).
//  A-17             the paper at the ladder named, its empty branch, Vetch told that night; the hand's want moved to
//                   the Night Off.
//  B-24             the fish market keeps its own rule: things form hours after the grey is let go, never as it is.
//  B-10             a grey crate sent to the stores from Slack Water is found by the audit.
//  B-1              a fair fight at the Point: the men in the sculling boats.
//  B-17             whose order holds at the Point, and what leaving the Sprats costs.
//  B-15             the tug yard's third answer gets the step that ends the raid.
//  B-23             the Board's stake made true; "both" passes.
//  B-4              what hurrying Kiri changes.
//  C-6              what the delegation's money comes to, with the race.
//  C-3              Episode Six's default week, said to bend.
//  C-4              the Counting House's second road, and a way to be there.
//  C-1              what a fed thing does, so that the way out is not the doubling.
//  C-9              the Lance's watching machine at the Works Yard.
//  C-14             the ambush's crumb, how he knew their road, and its Kept back.
//  E-12, E-13       the Watcher's lessons in the record; the doctor's questions answered in Book Two.
//  B-5, E-8         "for you alone" where the six can learn it: Mr. Ibuki's curse, the lifeboat.
//  E-14, E-6        Book Two's "your Core" (old material, D76); How Book One is built's opening; Episode Nine.
// The record's rows follow each landing that changed. Its count of rows goes: a count goes stale.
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
function rowAfter(file, first, row) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`));
  if (rows.length !== 1) { problems.push(`row "${first}" found ${rows.length} times`); return; }
  files.set(file, t.replace(`${rows[0]}\n`, `${rows[0]}\n${row}\n`));
}
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2] !== from) { problems.push(`${path.basename(file)}: ${id} ${name}: is not "${from}"`); return; }
  files.set(file, t.replace(re, (all, head) => `${head}${to}\n`));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ A-1 · The Hearing
swap(DEPTH, 'Then the door opens, and the Deputy Director hears every one of them out.',
  'Then he rules on the morning, in three sentences. You were wrong. I would give the same order again. And I am glad you are alive.',
  'Before he rules, he asks Wren for the net log, and she reads it aloud as she reads everything: the times, the roads, who stood where, and who did not fire. Facts only. Then he rules on the morning, in three sentences. You were wrong to disobey, and right about what was in front of you. I would give the same order again, because on a nought the island comes first, and nothing of ours walks off it without the garrison\'s leave. And I am glad you are alive.');
swap(DEPTH, 'The lieutenant is called Arima. He is twenty-six and very correct',
  'and he watched it from the garrison\'s steps.',
  'and he watched it from the garrison\'s steps. If anybody answers that the Lance went through the city this morning, he has that answer ready: the Lance had leave for its road this morning. Your machines had none.');

// ================================================================ A-18, A-20 · First Contact
swap(DEPTH, 'Vetch orders the six to withdraw. The Duty Lance is stood down, because it is a nought,',
  'at dawn it walked out to an exercise in the mountains behind the city,',
  'at dawn it walked out, on the garrison\'s leave for its road, to an exercise in the mountains behind the city,');
after(DEPTH, 'Then you ask for initiative.',
  '(Why the order is to withdraw. Plot\'s book has one line for this morning, and Vetch reads it out: on a nought, with the Lance away, every section on the range falls back to its hangar, and no machine of the Directorate goes into the channel or the city without the garrison\'s leave, which by the Bargain it must have. They are recruits on their third day, in digging machines, and the island comes first. Section Four, on the range, is the second standby, and it walked dry this morning, with no rounds drawn, so Kanbara takes her section back by that line. Section Eight is at lessons, and hears the whole morning on the classroom wireless. It is a sound order, and it is wrong about what is in front of them. The Hearing says both.)');
swap(DEPTH, 'One of them left before it began. The pilot who was looking at the gulls was already running for the causeway when',
  'was already running for the causeway when they lifted', 'was already running for the Lance\'s sheds across the yard when they lifted');
swap(DEPTH, '(*The frame.* A player who asks to see the newsreel again, slowly, can have it for a coin',
  'somebody on the range road is already running for the causeway.', 'somebody on the range road is already running for the Lance\'s sheds.');

// ================================================================ A-26 · The Names Are Still Up
swap(DEPTH, 'Wren comes to the door with a flask and seven cups.',
  'As she pours, a bell begins to ring, far away across the water. One stroke, then another, for about a minute. Everybody in the hangar stops and counts. One. Somebody names it: the Empress.',
  'As she pours, a bell rings once, far away across the water: one stroke, which hangs in the air for a long time. Everybody in the hangar stops, and waits for a second. None comes. One bell. Somebody names it: the Empress.');

// ================================================================ A-2 · Intake Medicals (SEALED: a note to the Boss)
swap(DEPTH, '(Who he is. One of the four founders, and the only one your players meet at once.',
  'get the ordinary medical: the scales, a chest, a light in the eyes.',
  'get the ordinary medical: the scales, a chest, a light in the eyes. He writes the note at his desk after the sixth needle, while the six roll their sleeves down together, so that is the moment it can be read. He leaves it there unsent, and face up: he will not send a count that he does not trust yet, and his rule forbids him to say what irregular means, not to leave a note on his own desk. He keeps a stupid rule to its letter, and no further.');

// ================================================================ A-17 · the paper at the ladder
swap(DEPTH, 'At the top of the ladder Vetch is holding their paperwork.',
  'At the top of the ladder Vetch is holding their paperwork.',
  'At the top of the ladder Vetch is holding their requisition for the vial, if they filed one.');
swap(DEPTH, '(If your players noticed the doctor\'s empty right cuff at Intake Medicals',
  'The hand has just kept six carriers together, and made the rules bite the officer who hazed them, which it enjoys.',
  'The hand has just made the rules bite the officer who hazed them, which it enjoys. What it wants with six carriers shows tomorrow, in the order for their night off.');
after(DEPTH, '(If your players noticed the doctor\'s empty right cuff at Intake Medicals',
  '(If they handed nothing in. There is no paper at the ladder, and no green ink tonight. The first the six see of the hand is the order for their night off.)');
swap(DEPTH, '- **Landings.** **Filed quietly:** it reaches the desk above Vetch\'s with nobody the wiser,',
  'and he is told at breakfast.', 'and it is back in his hands, countersigned, before the night is out.');
swap(DEPTH, '- **They hand it to Vetch, not to the hatch.**',
  'and he is told at breakfast anyway.', 'and it is back in his hands, countersigned, before the night is out.');
swap(DEPTH, '(The order is Rand\'s. A medical department may order fitness familiarisation',
  'because the doctor would not.)',
  'because the doctor would not. It keeps six carriers together, and puts them in machines, which is what the hand wants of them (Part One, Rand\'s profile).)');

// ================================================================ B-24 · the fish market's own rule
swap(DEPTH, 'A dawn auction: three or four hundred people in a market hall',
  'where they held a small demonstration yesterday.', 'where they knelt yesterday and let a little grey go.');
swap(DEPTH, '(Why here, and why at dawn. In Book One the children can only form where Sap has been spilt.',
  'That is why the children always form hours after the Faithful have gone, and never while they are there. It is the first thing that should make a careful investigator doubt the word "summoned".',
  'That is why the children always form hours after the grey is let go, and never as it is let go. This morning the dozen came back at dawn to pray, as the circle does, and they were on their knees as the things rose, which is exactly why it looks like summoning. That the things came a day after the grey, and not while it was let go, is the first thing that should make a careful investigator doubt the word "summoned".');
swap(DEPTH, '**Two things at the edge of the week.**',
  'And on the day before the Plot Room calls, whatever else they are doing, their way home passes the fish market:',
  'And at dawn on the day before the Plot Room calls, whatever else they are doing, their first job of the morning takes them past the fish market:');

// ================================================================ B-10 · the grey crate on the stores' shelf
swap(DEPTH, 'This is the water where three things stood up. Three crates lie in the mud:',
  '(If the six sent the split one to the stores at Slack Water, there are two, and a stave of the third lies between them, broken off on the rocks.)',
  '(If the six sent the split one to the stores at Slack Water, there are two, both clean, and the slick round them is the Sap that leaked from the third on its way in. The grey crate is already on the island, and the stores audit found it: where it went was decided at the fitter\'s shelf, and nothing in the grab today needs her signature.)');
after(DEPTH, '(One line in the audit: the books are forty-one short on small ceramic cradle seals.',
  '(If the six sent the split crate to the stores from Slack Water. It is on a shelf by the door, with its job sheet, and the audit reaches it. She stops, looks at the grey stain in its seams, and says: I am not signing that. Then it goes where the six send it from her shelf, as it would have gone from the Point: to Medical, and back as *Known. R.*; to the police, with the sergeant who brought the counterfoil; or to the Day Board, where an unnamed client pays three times what it is worth.)');
swap(DEPTH, '- **Landings.** *The chandler\'s:* **stood up for her**, or **said nothing**.',
  '*The tongs:* **asked about**, or not.',
  '*The tongs:* **asked about**, or not. *The split crate,* if it was on her shelf: **to Medical**, **to the Board**, or **to the police**.');
swap(DEPTH, '(Who is buying. The money is drawn on a booking office that fronts for Cicada.',
  'If they sold the grey crate here from the Point,', 'If they sold the grey crate here, from the Point or from the fitter\'s shelf,');
rowSwap(DEPTH, 'The stores audit', '*the tongs:* **asked about**, or not |',
  '*the tongs:* **asked about**, or not; *the split crate:* **to Medical**, **to the Board**, or **to the police**, if it was on her shelf |');

// ================================================================ B-1 · a fair fight at the Point, and B-17 · whose order
after(DEPTH, 'Four things press on the hour. **The tide:** a Frame that stops in that mud begins to sink,',
  '**The men in the boats.** If the six lift a crate before the boats can, the boats come in. There are eight Salt Dogs in them, with boat-hooks and gaffs, paid to fetch a crate and not to ask what is in it, and they try to take it by force from recruits who are down in the mud beside their machines, or out on the shoal with a line. It is a fair fight, on foot, in mud to the knee, and nobody will regret it.');
after(DEPTH, '**The men in the boats.** If the six lift a crate before the boats can, the boats come in.',
  '(Why it is worth having. It is the fortnight\'s one fight that the six should win, and it matters to the plot: whoever holds the crates at the end holds the question of whose tug it was, and a Salt Dog pulled out of the mud will say whose man he is. The danger is the dozen Sprats watching. One stray blow on a Sprat, a gaff swung wide or a shot that misses, and that Sprat turns on whoever struck it, and the shoal has two fights at once. Its numbers come with the scene\'s mechanics card, by GM Core\'s budget for six at level 3. Its way out: the men are paid by the crate and not by the blow, and they row for the tug as soon as the first of them goes into the water hard, or as soon as somebody says Dry Jiro\'s name to them and means it. Nobody drowns, because the tide is still out.)');
after(DEPTH, 'Wren reads the book on the net. Plot has no fish that small, so they are Sprats.',
  '(Whose order it is. The order the six were given for this tide is the green ink\'s, and it says no heroics. The standing order that Wren reads is the book\'s, for hostiles, and she reads it because she reads everything. Left alone, the Sprats go into her log as *did not engage; no harm*, against the book. Vetch reads the log, and writes it in his own book without a word: one more line towards pump watch in Chapter Three. The choice stays free, and its price is one the table can see.)');
after(DEPTH, '- **They hail the Lance machine.** Its pilot stands where he is told, again, and still does not fire.',
  '- **They talk the boats down.** Ask the men whose men they are, and they say it. A recruit who offers them the two clean crates and keeps the grey one gets the deal, and no blow is struck.', '  ');
swap(DEPTH, '- **Landings.** *The Sprats:* **left**, or **struck**. Left, Wren writes *did not engage; no harm*',
  '*The other two crates:* **lifted**, or **let go** to the men in the boats.',
  '*The other two crates:* **lifted**, or **let go** to the men in the boats. *The men in the boats:* **fought off**, **talked down**, or **let take the crates**.');
rowSwap(DEPTH, 'The Point', '*The other two crates:* **lifted**, or **let go**.',
  '*The other two crates:* **lifted**, or **let go**. *The men in the boats:* **fought off**, **talked down**, or **let take the crates**.');
swap(DEPTH, '(Vetch\'s reason. Whatever is in his book by now:', 'a defiance at the school,',
  'a log at the Point that says *did not engage*, a defiance at the school,');

// ================================================================ B-15 · the tug yard's third answer
swap(DEPTH, '**Three ways it goes.** If the six **raid** it,',
  'The **third answer** is the captain\'s. She carries the fish, the raid has no reason left, and somebody walks out',
  'The **third answer** is the captain\'s. She carries the fish, so a raid would cost the city nothing, and the six take her answer back to Mr. Ibuki: the catch is safe, so the yard can wait until the fortnight is out. He agrees, with relief, and by then the request has gone quiet in a drawer. His Worship is relieved too, and does not say why. And somebody walks out');

// ================================================================ B-23 · the Board's stake
swap(DEPTH, 'On the last school day of the fortnight every first-year stands in front of the Board',
  'Pass, or do the fortnight again on defaulters\' parade.',
  'Pass, or fail: a black mark against their officer, and a night on defaulters\' parade.');
swap(DEPTH, 'They can give the book\'s answer, and pass.',
  'That is the answer she cannot mark at all.', 'That is the answer she cannot mark at all, so it passes, as a refusal does.');
rowSwap(DEPTH, 'The Board', '| The drill, in Chapter Three; the small square |', '| The drill, and pump watch, in Chapter Three; the small square |');

// ================================================================ B-4 · Kiri, hurried
swap(DEPTH, '- **Kiri.** *No bell rang. Twenty gods looked at that harbour, and not one of them was afraid.',
  'Burning the letter hurries her.',
  'Burning the letter hurries her, and so does nobody going to the tea house. Hurried, she does not wait for the end of the week: NO BELL RANG goes up the next morning, and in Chapter Three her card comes on the Monday of the refit week instead of after the Blue Pigeon, for the same show.');
swap(DEPTH, '(What can be done with it. **Carried up,** it reaches the Deputy Director,',
  'and he lets Kiri have her walls a week sooner.', 'and he lets Kiri hurry (her answer, in The world answers, says what that changes).');

// ================================================================ C-3 · Episode Six's week, and C-4 · the Counting House
swap(DEPTH, '**How to run it.** Kiri\'s card comes after the Blue Pigeon. The Counting House burns',
  'Kiri\'s card comes after the Blue Pigeon.',
  'Kiri\'s card comes after the Blue Pigeon, or on the Monday if she was hurried in Chapter Two.');
after(DEPTH, '**How to run it.** Kiri\'s card comes after the Blue Pigeon',
  '**A default week, which bends.** *Thursday:* the drill at dawn. Whatever names Cicada that the six hold, the permits above all, reaches Inspector Sumida that day or has already, and he sets his raid on the Counting House for Saturday\'s dawn. Kiri\'s card comes, unless it came sooner. If Vetch\'s book gives him a reason, pump watch is Thursday night, the first night that the refits, the exercise and the Blue Pigeon leave him; he would never send them down the night before the race. *Friday:* the ambush at the evening shift change, if the six still hold something worth taking back; Kiri\'s show at seven, because on Thursdays her forty are the old man\'s circle; and the Counting House burns before midnight, with the evening\'s wager still running upstairs. *Saturday:* Sports Day, and liberty. *Sunday:* the Plot Room\'s call. A table whose only evidence comes out of the fire is not ambushed this week: the race and the call fill what is left of it, and the Soldier waits.');
after(DEPTH, '(Why now. The permits in the drawer led Inspector Sumida here, and he set a raid for dawn.',
  '(How they come to it, whatever they did at the Blue Pigeon. Two roads lead to the Tally Men. The drawer of permits, if the six took it or reported it, leads Sumida here. And if nobody took the drawer, a constable pulls a forged permit off a tram shelter beside a violet mark, and the inspector knows the Tally Men\'s work by its seal. Either way he has the building by Thursday, and sets his raid for Saturday\'s dawn. And the six are there, one way or another. If one of them is at the evening\'s wager upstairs, it begins with them inside. Otherwise Sumida, if they have been plain with him, asks them to watch the door from the corner on the night before his raid, because he trusts them more than his own station, and they see the smoke before anybody else. If he has no reason to trust them, the brigade\'s engines going down the old waterfront bring them, with half the city.)');
swap(DEPTH, 'A Constable\'s Child knows that a dawn raid is planned the night before, and who in the station knew.',
  'and who in the station knew.', 'and who in the station knew: one of them told a gentleman in grey gloves.');

// ================================================================ C-1 · what a fed thing does, and C-9 · the Lance at the Works Yard
swap(DEPTH, '(The choice in it: if the six hold the things off the shed,',
  'Then the thing is feeding, and growing, and the fight is twice as hard.',
  'Then the thing is feeding. While it feeds it grows, and a table that goes on fighting it at the broken wall finds the fight twice as hard. A table that stands back watches it drink from the drums for a slow count of sixty. Then it goes out through the far wall of the shed into the canal, as a slick, and the other two go with it, every drop the same way, and the fight is over.');
swap(DEPTH, '(This is the chapter\'s great fight, and it is meant to be extreme.',
  'can let the fight go past.',
  'can let the fight go past: the things reach the shed, drink, and go into the canal, and the price is the picture in their heads.');
swap(DEPTH, '- **They let the things into the shed.**',
  'The fight is twice as hard, the shape under the tarpaulin is seen for a breath,',
  'The shape under the tarpaulin is seen for a breath. Fought at the broken wall, the fight is twice as hard; let alone, the things drink and go into the canal,');
rowSwap(DEPTH, 'The Works Yard', '*the shed:* **held**, or **breached**;', '*the shed:* **held**, or **breached**, and then **fought at the wall** or **let drink**;');
swap(DEPTH, '**Who is there first.** The Duty Section.',
  'and their rivals to get clear.',
  'and their rivals to get clear. And at the head of the gate road, inside the mile, a machine of the Duty Lance stands with its guns housed and its hatch open. On the net Captain Oshiro asks Major Hesk for leave to bring it in, and is refused: the Lance stays at five minutes for the Rock.');

// ================================================================ C-14 · the ambush
swap(DEPTH, '(A crumb. One of the six is put down by the very fall they were shown in the shop earlier this week.',
  'One of the six is put down by the very fall they were shown in the shop earlier this week.',
  'His pairs go down and come up exactly as the Lance\'s youngest pilot showed the six in the shop this week: the same fall, how to go down without breaking yourself.');
swap(DEPTH, '**How he is beaten.** Once, and the same way every time.', 'Once, and the same way every time.', 'The same way, every time.');
swap(DEPTH, '**Where, and how.** He chooses the ground, and has had a day to walk it:',
  'when the six are carrying what they found.',
  'when the six are carrying what they found. He knows their road because the boy with the brush has seen them on it all week, and the man with the hook told him.');
swap(DEPTH, '- **Kept back.** He is not caught tonight, and does not say who sent him: who he is waits for Book Three',
  'and does not say who sent him: who he is waits for Book Three (S-young-one).',
  'and does not say who sent him (S-manako). The Lance\'s youngest pilot is not among the nine: he would rather not hurt the six, and what he is waits for Book Three (S-young-one).');

// ================================================================ C-6 · what the delegation's money comes to
after(DEPTH, '**The delegation.** A quarter of an hour in the officers\' mess, with tea that nobody drinks.',
  '(What it decides, for you. The seven decide on two things together: what the six tell them here, and what they see on Saturday at Sports Day. *The clean account, and the race won:* the island is paid for another year. *The clean account, and a wreck:* the budget is cut all the same, a little. *The true account, and the race won:* it is cut, but the school is kept whole, because the seven saw it worth keeping. *The true account, and a wreck:* it is cut hard. *Split, or let him speak:* it is cut, unless the race is won. Wherever it is cut, the cut falls first on Hulda Brack\'s shop, which loses a third of its crews before Book Two, so every refit waits a little longer. The letter that says so is on the Deputy Director\'s desk in Chapter 4.)');
swap(DEPTH, '- **Landings.** **The clean account:** the delegation goes home content,',
  'the island is paid for, and the elf owes', 'the island is paid for unless the race is a wreck, and the elf owes');
swap(DEPTH, '- **Landings.** **The clean account:** the delegation goes home content,',
  'and the budget is cut again before Book Two.', 'and the budget is cut before Book Two, by as much as the race decides.');
swap(DEPTH, '- **The people who pay.** *If the six gave the true account,* a letter:',
  '*If the six gave the true account,* a letter: the budget is cut before Book Two. *If the clean one,* the island is paid for another year.',
  'A letter, with the delegation\'s verdict on the account the six gave and the race they ran (Episode Five, The people who pay): the island is paid for another year, or it is cut, and the cut falls first on Hulda Brack\'s crews.');
swap(DEPTH, '- **The Deputy Director.** *Three things came out of nothing inside my own mile',
  '*If the six gave the delegation the true account,* the budget is cut before Book Two, and he has the letter on his desk.',
  '*If the delegation cut the budget* (Episode Five, The people who pay), he has the letter on his desk.');
rowSwap(DEPTH, 'The people who pay', '| Sports Day; Book Two\'s budget', '| Sports Day; the letter on the Deputy Director\'s desk, in Chapter 4; Book Two\'s budget');
rowSwap(DEPTH, 'Sports Day', '| The ready room; the Kinema |', '| The ready room; the Kinema; the delegation\'s verdict, in Chapter 4 |');

// ================================================================ E-12, E-13
rowAfter(DEPTH, 'The eight standings: the Day Board, the police, the hill, the garrison, the harbour, the island, the Slope and the little ones',
  '| What the thing in the sky learned: at each fight with the things, what the six did most (from a distance, by voice, by standing still, by striking first, or by never striking), and which kind came next | First Contact; the Point; the fish market; the Works Yard; Bell Street | Every call in Book Two; the mirror, in Book Three |');
after(DEPTH, '(That is how your table learns what irregular means. Nobody tells them. A crowd of small blue strangers is glad to',
  '(And the doctor keeps his word. Within the week he sends for the six, and reads back, in order, every question they asked him at What irregular means that he could not answer then, with the answers he may give now. His own name he still keeps.)');
after(DEPTH, '- **The new machines** are the new thing to play with, for whoever took one at the tarp.',
  '- **The doctor\'s questions,** written down at What irregular means: he answers every one of them, in order, after the Gathering.', '  ');

// ================================================================ B-5, E-8 · "for you alone"
swap(DEPTH, '- **Kept back.** That Ondine cursed Mr. Ibuki, and why: nobody learns it here; it is for you alone',
  'nobody learns it here; it is for you alone (S-ibuki-curse).',
  'nobody learns it here; the six learn it on his side quest in Book Three, whose timing is open (S-ibuki-curse).');
field(`${ROOT}ledger/secrets.md`, 'S-ibuki-curse', 'table', 'never', 'B3');
field(`${ROOT}ledger/secrets.md`, 'S-ibuki-curse', 'six', 'never', 'B3');
swap(DEPTH, 'For you alone, until the day the city empties.', 'For you alone, until the day the city empties.',
  'For you alone, until the six find it out at the tug yard, or the mayor tells them; the city learns it on the day it empties.');

// ================================================================ E-14, E-6 · old wording
swap(DEPTH, 'From here on this is a plan and not a script: your Core says everything after Episode Two must be free to follow',
  'From here on this is a plan and not a script: your Core says everything after Episode Two must be free to follow the players.',
  'From here on this is a plan and not a script, because the later Books follow what your players did (D95).');
swap(DEPTH, '**How it opens** (D140). As Book One did: before the six are seen, the mind\'s eye goes round the city on the',
  'on the morning after the evening of the Proof,', 'on the morning after the six\'s visit to Sarenrae\'s temple, a few days after Bell Street,');
swap(DEPTH, 'This is the Book your table plays first, so it is written to be run, and not only to be read.',
  'Episodes One to Four, and Bell Street, are scenes with an order to them. Chapters 3 and 4 are still decks: scenes that can be dealt in any order, a few to an evening, with one fixed scene at the end of each. They are cut into episodes once the world has answered what comes before them, as Chapter 2 was. Every scene ends with a short card that says what your players can do in it, how it can end, and what it must never be allowed to break.',
  'All four chapters are cut into episodes, each with an order to its scenes or a way to deal them, and Bell Street follows. Every scene ends with a short card that says what your players can do in it, how it can end, and, where it has one, what it keeps back.');
rowSwap(DEPTH, 'Episode Nine: Bell Street, and the Proof', '| Episode Nine: Bell Street, and the Proof |', '| Bell Street, and the Proof |');
swap(DEPTH, 'Everything this Book writes down, and where it is read again. If a landing is not on this page, nothing later',
  'in the scene\'s own words: seventy-eight of them, from the Induction', 'in the scene\'s own words, from the Induction');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r1a.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
