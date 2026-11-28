// Round 1c of the critique loop, part one (28 November 2026; C156): clarity, from the front pages to the end of
// Chapter 2, from reviews/improve/round-1/SYNTHESIS.md, each note answered where it stands.
//  The front pages: E-1 (the Charter's clause waits first), E-3 (the sizes as proportions, which do not age),
//    E-7 (what a table that asks Mr. Ibuki knows).
//  The Induction (SEALED: a note): A-5 (why a mitflit is called up), A-7 (the machines under the tarpaulin).
//  Episode One: A-8 (where an evening ends), A-9 (a man who can still be saved; the old joke said), A-10 and A-11
//    (Mr. Ibuki's tell, and Brother Nine coming home: the Mind's Eye, SEALED), A-12 (three callbacks cued),
//    A-13 and A-14 (the four at the temple stop; Nobu's forty-two years: the Road In, SEALED), A-15 (the name
//    Baldwin waits for Ota), A-16 (two calendars joined).
//  Episode Two: A-19 (the siren's tone), A-23 (Brack's "children"), A-24 and A-25 (Sumida's question; the waiting
//    room argues), E-11 (who knows the gnoll).
//  Chapter 2: B-3 (the hand's want), B-6 (how Hinata knows), B-9 (the dawn ring and the séance), B-11 (Kotone
//    lives), B-14 (the six stood back), B-16 (how Mr. Pell knows where the grey went in), B-21 (Hori's other half),
//    B-22 (Reika's letter), B-25 (the Young One at the fish market's doors), B-26 (the porter who dies, named).
// A-23 was searched for in her words first, and is not hers.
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

// ================================================================ the front pages
swap(DEPTH, '**It is long:** about a hundred and eighty thousand words, which is far more than anybody can hold.',
  'about a hundred and eighty thousand words, which is far more than anybody can hold.',
  'well over two hundred thousand words, which is far more than anybody can hold.');
swap(DEPTH, '**It is long:**', 'Part One, the history, is about twenty thousand words, and reads straight through.',
  'Part One, the history, with the profiles of its people, is about a sixth of it, and reads straight through.');
swap(DEPTH, '**It is long:**', 'The Induction and Book One are about a hundred and thirty thousand.',
  'The Induction and Book One are about seven tenths of it.');
swap(DEPTH, '**It is long:**', 'Books Two to Five and the closing pages are about twenty-five thousand, and are kept light on purpose.',
  'Books Two to Five and the closing pages are about an eighth, and are kept light on purpose.');
swap(DEPTH, '**Waiting for you.** Two questions, each needed by a different time.', 'Two questions,', 'Three questions,');
after(DEPTH, '**Waiting for you.** Three questions, each needed by a different time.',
  '- **The clause in the Charter, before Flashback 3.** Your players write it at Flashback 3, in Book Two\'s Chapter 7, and in Book Four the six are given the Directorate under it. What it must do can be fixed now: say who commands in the hour of the rift, in words that can reach six pilots who are not born yet, without naming them. Its wording stays your players\'.');
swap(DEPTH, 'Ibuki, asked straight out where his tips come from, tells the truth, because he has never thought it a secret:',
  'A table that asks him in Chapter Two knows by Chapter Three that it is being used, and not yet by whom or why.',
  'A table that asks him in Chapter Two knows by Chapter Three that the tips come from Mr. Pell of Croglang Works, and that it is being used, and not yet who stands behind him, or why.');

// ================================================================ the Induction (SEALED)
swap(DEPTH, '(What follows from each. The doctor tells a hidden recruit privately, at Intake Medicals,',
  '(What follows from each.',
  '(What follows from each. A mitflit recruit was never sent for, because the call-up has never sent for a mitflit. They walked into the Intake Office and asked to be called, and their letter came like everybody else\'s: the island answers to the Council\'s law, under which a mitflit is a person (the Sitting), so it could not refuse them. It turns Nozomi\'s question round for them: not why they stayed, but why they came.');
swap(DEPTH, '- **Kept back.** The marker, the screen and the machines: nothing on the page',
  'The marker, the screen and the machines:', 'The marker, the screen and the machines under the tarpaulin:');
swap(DEPTH, '- **On the page.** Nothing of the marker, the screen or the machines.',
  'Nothing of the marker, the screen or the machines.', 'Nothing of the marker, the screen or the machines under the tarpaulin.');

// ================================================================ Episode One
after(DEPTH, 'The first three days. The six arrive, are measured, and are sent to do what recruits are sent to do.',
  '(Where an evening can end. The first evening ends well on Vetch\'s docket, *quantity one*, or on the tea house\'s three bells. In Episode Two, the first evening ends on *The last float does not sink.*)');
swap(DEPTH, '- A moment later, the Dawnflower, which is not counted.',
  'with the one man in Kurose who can still be saved.)', 'with a man who can still be saved.)');
swap(DEPTH, 'Then a second bell starts, lighter, and half the room laughs.',
  'Somebody says the old joke about nineteen gods who understood the question.',
  'Somebody says the old joke: *Twenty gods were asked to warn us of danger, and nineteen understood the question.*');
after(DEPTH, 'Manako does not laugh. He has stopped pouring. "People laugh at that one," he says. "I never have."',
  '(As the room empties for the three, say back to each player what their recruit answered last night about the bells. It is the first time an answer of theirs comes back by name.)');
swap(DEPTH, 'He promises the market a new roof by summer, and pats his',
  'A fishwife asks the kitsune whether the mayor will keep his word. *The mayor always keeps his word,* he says, and for a breath there is a little blue fire at his ears.',
  'A fishwife asks the kitsune, and not the mayor, whether the roof will come, because the whole market prices a promise by his ears. *It is in the book,* he says, which is true. The mayor, laughing, makes him say *by summer*, and for a breath there is a little blue fire at his ears. The market roars, as it always does.');
swap(DEPTH, 'wages up a blackboard twenty feet long. Behind her, the ferry puts ashore twenty more swords for hire,',
  'and an automaton who asks for a receipt for its own luggage.',
  'and, home from a job across the water with a receipt book in its hand, an automaton who asks for a receipt for its own luggage.');
after(DEPTH, 'Two tables down sits Section Eight, the other first-years, pretending not to watch:',
  '(Mitsu\'s dare, from Assembly. If a recruit won it, the pudding is paid now, in front of Section Eight, by Mitsu herself. If she won, she comes to collect, loudly.)');
swap(DEPTH, 'Whoever looked the machines over last night chooses',
  'Whoever looked the machines over last night chooses first.',
  'Whoever looked the machines over last night chooses first, and so does whoever caught Brack\'s spanner one-handed at Assembly: she gives them the first look, before the row.');
swap(DEPTH, '(What is really going on. The first bell was for the six:',
  'because the quartermaster who signs it has been paying for a secret for forty-two years.',
  'because the quartermaster who signs it has spent forty-two years making up for something he saw at seventeen, and never understood.');
swap(DEPTH, '(What is really going on. The first bell was for the six:',
  '(What is really going on.',
  '(What is really going on. The four at the temple stop: the Dreamer has just rung, so the hill\'s people have stayed up the hill to listen, and nobody boards there; and four people from the city, who heard it too and have not slept, have come up to listen with them.');
swap(DEPTH, 'Then the Harbour Court, and Baldwin\'s Law again, because he likes it.',
  'and Baldwin\'s Law again,', 'and the law against counterfeiting the Event again,');
after(DEPTH, 'From here on there are no dates. It is the spring of 4921 when the letters go out,',
  '(The days. This page gives the days of the week by their Earth names. On the Directorate\'s printed paper they are Absalom\'s, as the letter has it: Moonday for Monday, and so on through the week.)');

// ================================================================ Episode Two
swap(DEPTH, 'A real siren starts. Then the duty officer in the Plot Room comes up on the net,',
  'A real siren starts.',
  'A real siren starts, on its third tone, for hostiles in the bay. It is not the fourth: Plot does not declare the Event, because the count is nought.');
swap(DEPTH, 'They go inside. And Brack says: you can have the children.', 'you can have the children.', 'you can have the pilots.');
swap(DEPTH, 'In the waiting room are a police inspector called Sumida, who wants to know what his constables were shot at this',
  'who wants to know what his constables were shot at this morning;',
  'who wants to know what his constables on the waterfront were facing this morning, and whether they were right to draw;');
swap(DEPTH, '- **The waterfront, and Hostile Eel.** In its way: the morning crowd, a tram on the quay, and thirty freelances',
  'In its way: the morning crowd, a tram on the quay, and thirty freelances',
  'In its way: the morning crowd, a tram on the quay, two constables holding the crowd back from it with their revolvers out, as a constable once did in Bell Street, and thirty freelances');
after(DEPTH, '(The lieutenant, and what comes of him. If a machine stood on the waterfront, and the six tell him so plainly,',
  '(Before the door opens, Arima and Sumida disagree, politely, in front of the six, over whose the quay was this morning: the treaty\'s, or the street\'s. Sister Marit\'s one question ends it. So the six\'s answers land in a room that is already arguing, and the standing leave born here has a witness.)');
swap(DEPTH, '- **Kept back.** Who the gnoll is: nobody names him; he is Hyuck, and the table learns it in Book Two, at the',
  'Who the gnoll is: nobody names him; he is Hyuck, and the table learns it in Book Two, at the challenge (S-hyuck).',
  'Who the gnoll is: nobody names him. Four of your players will know him on sight; the six learn it at the list, in Book Three; how he has lived two hundred years is told at the challenge, in Book Two (S-hyuck).');

// ================================================================ Chapter 2
swap(DEPTH, '- **The hand.** It cannot speak, and it writes very little. *Kept together. Kept in machines.*',
  '*Kept together. Kept in machines.*',
  '*Kept together. Kept in machines.* (It needs these six as pilots, together, for what it wants, and it fears that they will be split up, or kept safe.)');
swap(DEPTH, 'illusionist back* is a real choice. Hinata begs the six not to, in a whisper, without saying why at first.',
  'without saying why at first.',
  'without saying why at first. She knows the illusionist: she saw her walk into the shop to cast the song, knew her at once, and has not taken the costume off since. Ondine looked at a duck and saw a duck.');
after(DEPTH, '(The Readers will tell them, kindly, that the narrow column means nothing.',
  '(The dawn ring, and the séance, for you. At dawn after the night of nineteen the Dawnflower rang again, alone, for over an hour, still saying what it had said a minute before the shot: that someone could still be saved, and the someone was the widower. Nobody can tell the six that (S-nineteen). And the word séance is the Directorate\'s: its file, sent down within hours, said that a cult had raised a monster, and the Bell Office was told so, and wrote it down.)');
swap(DEPTH, 'One of them is from Kotone\'s grandfather, and it is not angry at all.', 'He says that she liked them.)', 'He says that she still likes them.)');
swap(DEPTH, '(If they obeyed, he asks a different question, because the island did not fire, and he has heard why.',
  'because the island did not fire, and he has heard why.', 'because the six stood back, and he has heard why.');
swap(DEPTH, '- **The landlord.** He does not speak, and Mr. Pell does. *Every court in the world will have read about the third',
  'Three crates, exactly where three things stood.',
  'Three crates, exactly where three things stood. (Mr. Pell has where the grey went in from the fitter, who walked the sea wall at Slack Water with her gauge while the six found the split crate, and reports to her patron (S-evangeline).)');
swap(DEPTH, 'yard? They are the Salt Dogs, whose stamp was on the crates in the drain.',
  'They are the Salt Dogs, whose stamp was on the crates in the drain.',
  'They are the Salt Dogs, whose stamp was on the crates in the drain, and the tip in the folder says that three crates went over the side off the range point on the morning the six arrived. A sharp table asks how a steelworks knew.');
after(DEPTH, 'asked him anything in a year. If the six ask him now, he gives them half of it.',
  '(The half he keeps. What the thing was doing when he fired: nothing at all. It was standing among Aoi\'s guests, looking, and doing no harm. He keeps it because it is the part he cannot say aloud, and it comes out only if somebody asks him more than he can bear.)');
swap(DEPTH, 'has said her name aloud since. Reika Asano will not, and then does: she wants a letter carried, and will not say',
  'what is in it.',
  'what is in it. (What it says, for you. She has led Nozomi\'s section since Nozomi walked out, she obeyed on the third, and she asks Nozomi what she saw at that show, because she cannot stop asking herself whether obeying was right.)');
swap(DEPTH, 'onto the quay, which are the only way a Frame can get so much as an arm inside.',
  'Its pilot has his hatch open.',
  'Its pilot has his hatch open. (It is the Young One. Hailed, he does whatever a recruit asks of him that is not firing: he stands his machine still at the doors, or turns his lamps on the quay to draw a thing out without striking it. Unasked, he watches the shrine corner, and when a sergeant wants the dozen arrested, something shows in his face for a breath.)');
swap(DEPTH, 'They go for whatever moves. A porter runs, and one of them has him.',
  'puts him down broken.', 'puts him down broken. He is Old Masa, who has carried fish in that hall for forty years, and he is dead.');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r1c.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
