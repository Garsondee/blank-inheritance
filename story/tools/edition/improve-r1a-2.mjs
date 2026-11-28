// Round 1a of the critique loop, part two (28 November 2026; C156): reader D's holes, in Chapter 4, Bell Street, Out
// From Under and the Proof, with E-9.
//  E-9, D-1   the Lance stays on the Rock: it sends its one watching machine, as to every call; Lance Six's fault
//             sends Captain Oshiro herself, so Playing the enemy's notebook still pays; it stops at the mile's edge,
//             and only an unfriendly island has Hesk send it on. D192 changed to match.
//  D-2        two roads to the warehouse; what the old man does not know of his landlord.
//  D-3        why anything rises in the small square, and how Section Four comes to be there.
//  D-5        who filled the lanterns, what each lieutenant hoped, and why the old man both warns and hopes.
//  D-7        why obeying Vetch keeps the Duty Section home, and what that table can still do.
//  D-10       Out From Under tries the refused order; Hesk and Wren give evidence.
//  D-13       the second queue's one ask of a recruit who refused the needle, and what follows from it.
//  D-15       which rule the Commander signed.
//  D-18       where the rift stood on the last morning: at the walls, by the temple of Sarenrae in the fields under
//             them, so that the cold open (sealed, live) stands; Part One and the Proof aligned to it.
//  D-19       why a petal cannot be spent on the second splinter.
//  D-21       the Proof's door is the hill's, and a player may take it first (D75).
//  D-11       the Soldier's word: one count (eight and him, as in the ambush), what "as you are" means, three knots.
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
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2].split(from).length !== 2) { problems.push(`${path.basename(file)}: ${id} ${name}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ E-9, D-1 · the Lance at Bell Street
swap(DEPTH, 'Everyone in Kurose with a weapon is within a hundred yards.',
  'And the Duty Lance is on the island with its engines warm, waiting to be told whether tonight, for the first time in its history, it walks into the city to fight. If it does, it walks one machine short. Lance Six has reported a fault, and afterwards no fitter can find it.',
  'And the Duty Lance is on the island with its engines warm, at five minutes for the Rock, as the order of the day keeps it. To this call, as to every call, it sends one machine to watch, and tonight that should be Lance Six\'s. Lance Six has reported a fault, and afterwards no fitter can find it. So Captain Oshiro takes the watching machine herself, with her notebook on her knee, and stops at the edge of the harbour mile, which is as far as any machine of the island has leave to go.');
swap(DEPTH, '(A crumb, for later. One pilot of the Duty Lance would not walk into this street tonight, and found a way not to.)',
  '(A crumb, for later. One pilot of the Duty Lance would not walk into this street tonight, and found a way not to.)',
  '(A crumb, for later. One pilot of the Duty Lance would not be the one sent to this street tonight, and found a way not to be.)');
swap(DEPTH, '- **The island,** across the water: the Duty Lance with its engines warm, and Major Hesk on the net.',
  '- **The island,** across the water: the Duty Lance with its engines warm, and Major Hesk on the net. *Friendly:* Wren says that she believes them, and Captain Oshiro holds her Lance on the island on a recruit\'s word. *Indifferent:* the Major asks twice, and somebody has to tell him the truth in ten words. *Unfriendly:* the Lance walks.',
  '- **The island,** across the water: Major Hesk on the net, and Captain Oshiro in the Lance\'s one watching machine at the edge of the mile. *Friendly:* Wren says that she believes them, and Oshiro keeps her guns housed at the mile\'s edge on a recruit\'s word. *Indifferent:* the Major asks twice, and somebody has to tell him the truth in ten words. *Unfriendly:* Hesk orders the watching machine on, past the mile, and it comes to the end of the street with its guns out: one more party in the street that can fire. It is the only machine the order lets him send, and he sends it further than the order meant.');
swap(DEPTH, 'If somebody says the true thing out loud, that nothing in this street is attacking anyone, let it work without a',
  'Countermand Vetch, and accept the hearing that follows.', 'Refuse the order to fire, and accept the hearing that follows.');
swap(DEPTH, 'If somebody says the true thing out loud, that nothing in this street is attacking anyone, let it work without a',
  'Keep the Duty Lance on the island by telling Wren the truth.', 'Keep the Lance\'s watching machine at the edge of the mile by telling Wren the truth.');
swap(DEPTH, '- **The Lance walks.** It arrives one machine short, and Captain Oshiro asks on the net, once,',
  '- **The Lance walks.** It arrives one machine short, and Captain Oshiro asks on the net, once, whether anybody in the street is in danger. A true answer from the six stops her at the end of the street. If they played the enemy as the things really are, she has asked before the Lance is in sight of the street. If they played monsters, she does not ask, and the Lance comes in with its guns out.',
  '- **The watching machine is sent on.** Captain Oshiro asks on the net, once, whether anybody in the street is in danger. A true answer from the six stops her at the end of the street. If they played the enemy as the things really are, she has asked before she is in sight of the street. If they played monsters, she does not ask, and comes in with her guns out.');
swap(DEPTH, '(What Oshiro takes away, and where it is read again. It is what the Lance does when it walks at Bell Street.',
  'It is what the Lance does when it walks at Bell Street.', 'It is what she does at Bell Street, in the one machine the Lance sends to watch.');
swap(DEPTH, '(What Oshiro takes away, and where it is read again.', 'before her Lance is in sight of it.', 'before she is in sight of it.');
swap(DEPTH, '(What Oshiro takes away, and where it is read again.', 'and the Lance comes into the street with its guns out.)',
  'and if she is sent on, she comes into the street with her guns out.)');
swap(DEPTH, '- **Landings.** *The exercise:* **won**, **lost with honour**, or **no contact**, as Hesk writes it up.',
  'which is read again at Bell Street when the Lance walks.', 'which is read again at Bell Street, where she watches.');
rowSwap(DEPTH, 'The ready room', 'Bell Street, when the Lance walks;', 'Bell Street, where Oshiro watches;');
field(`${ROOT}ledger/decisions.md`, 'D192', 'says', 'What the Captain writes down is how the Lance behaves when it walks at Bell Street.',
  'What the Captain writes down is how she behaves at Bell Street, in the one machine the Lance sends to watch.');

// ================================================================ D-7 · why obeying keeps them home, and what that table does
swap(DEPTH, '- **They obeyed Vetch, and stayed on the island.** It is a lawful order. They hear it on the net:',
  'Hesk\'s order, and the Lance walking one short.',
  'Hesk\'s order, and Captain Oshiro at the edge of the mile. They are not idle: the net reaches Wren and Oshiro, the ready room\'s telephone reaches Inspector Sumida and Miss Tanuma, and somebody on the island has to keep the island from firing, which can be one of them.');
swap(DEPTH, '- **They obey Vetch, and stay on the island.** It is a lawful order.',
  'It is a lawful order.',
  'It is a lawful order, and the Plot Room cannot send them over his head tonight: Bell Street is outside the mile, Hesk asks the fort for the Duty Section\'s leave when the call comes, and it does not come in time. So the Duty Section stands at the causeway with its engines warm.');

// ================================================================ D-2 · the warehouse's roads
swap(DEPTH, '- **The warehouse,** across the city, by the canal. Mr. Pell\'s hired rigs empty it',
  'and the old man never has to buy from his landlord.',
  'and the old man never has to buy from his landlord. (How the six can know of it. Two roads, both already in the world. On a liberty night of the last week, by the South Grid pier, carts unload drums after dark and a small grey clerk counts them in, and whoever met him on the Counting House\'s stair knows him. And if Mr. Nezu was helped out of the Counting House and not searched, the six are the first people he telephones, at dusk on the day. Shimazu\'s letter at the scrapyard names the canal.)');
swap(DEPTH, 'a letter that she has not answered, with a drum of oil beside it: four rigs and their drivers wanted for one night',
  'four rigs and their drivers wanted for one night next week, signed for a steelworks by a Mr. Pell.',
  'four rigs and their drivers wanted for one night next week, at a warehouse on the canal, signed for a steelworks by a Mr. Pell.');
swap(DEPTH, '- **The warehouse.** If nobody went, it is empty by morning.',
  'and does not yet know that he has one.', 'and does not yet know who his landlord is.');

// ================================================================ D-3 · the small square
swap(DEPTH, '- **The small square,** two stops on. Another section will be sent, and it is Section Four.',
  'Another section will be sent, and it is Section Four.',
  'Another section will be sent, and it is Section Four. (Why anything rises there, and how Four gets there. The calendar on the booking office\'s wall has a second vigil under the first, at the same hour: twenty of the Faithful in a square two stops on, with lanterns filled from the same oil, and the six can read it there. Hulda Brack signs Four\'s two mended machines back on the morning of the fourteenth, and Reika says so at breakfast, so the six know who will be sent. When the second call comes, Hesk sends Section Four to it by the book.)');
swap(DEPTH, 'On the wall is a calendar of the squares to come. One entry, in a careful hand: Bell Street, a date, and two words:',
  '*for A.*', '*for A.* Under it, smaller, the same date and hour again, in a square two tram stops on.');

// ================================================================ D-5 · the lanterns
after(DEPTH, 'The lamp oil is Manako\'s chemical. As the lanterns catch, four things rise among the kneeling people.',
  '(Who filled the lanterns, and what each of them hoped. The circle filled them, as it fills every lantern it lights for Aoi: with the grey, burned as a prayer, as it has been all year with nothing rising. Kiri chose the street, the crowd and the children, and she means the whole city to look: she believes, as the old man taught her, that what comes means no harm, and she wants it seen. The Soldier forbade the grey near a crowd after the third day, begged three times for the night to be called off, and was not heard. The Anchor wanted only one man there. And the old man warns the one friend who answered his question honestly to keep away, because he is fond of them, and still hopes that the six will come, because of what they told the Young One over Kessel\'s round: if they said that they would stand still in front of a thing that was doing nothing, he hopes, and if they did not, he only warns. None of them chose a massacre. Each of them made one possible.)');
swap(DEPTH, '- **They warn the old man.** He thanks them, and says that it is a memorial, and that it will not be cancelled,',
  'and that he hopes they will come.)', 'and that he hopes they will come. Why he hopes it is in Bell Street, beside the lamp oil.)');

// ================================================================ D-15 · the Commander's rule
swap(DEPTH, '- **Major Hesk, who is Plot.** *I asked for the rule in writing, and I have it.*',
  'his request quoted them, and the Commander signed the other rule.',
  'his request quoted them word for word, and the Commander signed the engage rule all the same.');

// ================================================================ D-10 · Out From Under
swap(DEPTH, 'There is a hearing first, because the six walked machines out of the gate against their officer\'s refusal, and',
  'outside the mile.',
  'outside the mile, and because, in the street, they refused Plot\'s order to open fire. Major Hesk gives evidence first: the times of his orders, and nothing else.');
swap(DEPTH, 'There is a hearing first, because the six walked machines out of the gate against their officer\'s refusal, and',
  'because every word of his complaint is correct.',
  'because every word of his complaint is correct. Wren\'s plan, in her own hand, is among the papers on the table, and she says, before anybody asks her, that she wrote it.');
swap(DEPTH, '**If Bell Street held.** He reads their report, and changes the Directorate\'s line in front of them.',
  'He reads their report, and changes the Directorate\'s line in front of them.',
  'He reads their report, and rules on the refused order first: it was lawful, and refusing it was right, and that is why he changes the Directorate\'s line in front of them. Major Hesk, whose order was refused, is not the man who got it wrong twice after all, and he knows whom to thank.');
swap(DEPTH, '**If it did not hold.** He reads their report, and it is a list of the hurt.',
  'Nobody on the island believes it, and it is filed.',
  'Nobody on the island believes it, and it is filed, and so is the refused order, where there was one.');

// ================================================================ D-13 · the recruit who refused the needle
after(DEPTH, 'Taka is not in the queue. He has walked past it four times.',
  '(If one of the six refused the needle at Intake Medicals. The doctor asks again here, as he promised, and only once: a nurse comes down the queue with a note in his left hand, asking whether they will give it now. Write down the answer. *Yes:* their blood is in the second count, and on Thursday they hear what the others hear. *No:* he writes *declined* again, and asks nothing more.)');
after(DEPTH, '(If one of the six was made. Their result was clean, and the doctor says so to them first, and kindly:',
  '(If one of the six still declined at the second queue. He has nothing of their blood, and says so, plainly and without reproach. The note on his desk still says *One declined*. Whatever he tells the others is true of them too, or not, and he cannot say which.)');
after(DEPTH, '(If one of the six was made. No machine wakes for them, and nothing is wrong with them for it:',
  '(If one of the six declined both needles. They walk into the far hangar not knowing, and they are the one player for whom a waking machine is news. Whether one wakes for them is a fact about their recruit\'s mother\'s line, and that is the player\'s to say, as their recruit\'s story is (D75).)');
rowSwap(DEPTH, 'The second queue', '*Taka* |', '*Taka*; *the refused needle:* **given**, or **declined again** |');

// ================================================================ D-18 · where the rift stood on the last morning
swap(DEPTH, 'taken about three thousand nine hundred people, and it was inside the walls of Absalom.',
  'and it was inside the walls of Absalom.', 'and it was at the walls of Absalom.');
swap(DEPTH, 'It cut through a temple of Pharasma without slowing. At dusk on the eighteenth it reached the holy ground of a',
  'it reached the holy ground of a temple of Sarenrae,',
  'it reached the holy ground of a temple of Sarenrae that stands in the fields under the city\'s walls,');
swap(DEPTH, '(Why they crushed it, and did not close it gently.',
  'by that morning it was inside Absalom, where Sarenrae held it', 'by that morning it was at the walls of Absalom, where Sarenrae held it');
swap(DEPTH, 'They are the four, two hundred years younger, half a day out of the last portal,',
  'after a rift that is nearly at the walls of Absalom.', 'after a rift that stands at the walls of Absalom, where a goddess is holding it.');

// ================================================================ D-19 · the second splinter
swap(DEPTH, 'Further down the road they pass another splinter, and somebody has got there before them.',
  'Further down the road they pass another splinter, and somebody has got there before them.',
  'Further down the road they pass another splinter, and somebody has got there before them. It is no small tear: it has been growing all day, and the instruments on their tripods say so.');
swap(DEPTH, '- **They try to pull out more.** Nobody else comes.',
  '- **They try to pull out more.** Nobody else comes. The splinter is closed, and every petal spent tonight is one that the flower will not have at the walls tomorrow.',
  '- **They try to pull out more.** Nobody else comes out of the first splinter, which is closed. The second is no small tear, and one petal closes only a small one: laid against the second, a petal would be lost, and every petal spent tonight is one that the flower will not have at the walls tomorrow.');

// ================================================================ D-21 · the Proof's door
swap(DEPTH, 'A few days after Bell Street, the hill asks to see the six. Sister Marit walks them through Sarenrae\'s temple.',
  'A few days after Bell Street, the hill asks to see the six. Sister Marit walks them through Sarenrae\'s temple. Somebody stops at the window of two figures in violet light, and asks who they were.',
  'A few days after Bell Street, the hill asks to see the six. If the street held, it is because the Dawnflower stopped, and the hill would like to thank whoever stopped it. If it did not, it is because the bell rang all night, and Sister Marit would like to ask the people who were closest what it was asking for. She walks them through Sarenrae\'s temple, and stops at the window of two figures in violet light. A player may ask first who they were. If nobody does, a child on the temple\'s tour asks it, and she answers.');

// ================================================================ D-11 · the Soldier's word, and the ambush's count
swap(DEPTH, '**Where, and how.** He chooses the ground, and has had a day to walk it:',
  'There are nine of them.', 'There are nine of them: eight in four pairs, and him.');
swap(DEPTH, 'There are nine of them again, in pairs, with staves and weighted nets, and nobody speaks but him.',
  'There are nine of them again, in pairs, with staves and weighted nets, and nobody speaks but him.',
  'There are nine of them again: eight in four pairs, with staves and weighted nets, and him, and nobody speaks but him.');
after(DEPTH, 'There are nine of them again: eight in four pairs, with staves and weighted nets, and him',
  '(What *as you are* means. On liberty a recruit carries nothing from the armoury unless it is signed out, so the six as they are have their hands and whatever is their own. A table that signs weapons out, or brings its own, has come armed. That is the test.)');
swap(DEPTH, '(Who sent it, and why, for you. The Soldier: Cicada\'s armed wing,',
  'He cannot be seen by his own people to bargain with the Directorate,',
  'He cannot let the old man or the other three lieutenants see him bargain with the Directorate (his eight are his own, and say nothing),');
swap(DEPTH, 'He says nothing else about it. He does not name the street, and he does not say who will be there.',
  'when and where his people will be,', 'when his people will be on the Slope,');
swap(DEPTH, '(How it is fought. It is severe for six, by GM Core\'s budget for six, on foot:',
  'nine trained people and their teacher,', 'eight trained people and their teacher,');
swap(DEPTH, '- **They put a life in his way.** He stops, and his nine stop with him, where they stand.',
  'his nine stop with him,', 'his eight stop with him,');
swap(DEPTH, '(Afterwards. He tells nobody what he said on the stair, and his nine say nothing,',
  'and his nine say nothing,', 'and his eight say nothing,');
swap(DEPTH, 'A Night-Ward Orderly sees again that every blow is pulled, and that he has taught his nine to catch a',
  'he has taught his nine to catch a', 'he has taught his eight to catch a');
swap(DEPTH, 'And if he trusted them on the stair below the Tortoise Bath, his nine stay still on one',
  'his nine stay still on one', 'his eight stay still on one');
swap(DEPTH, '- **Kept back.** He is not taken, and he does not say who sent him, or who told him the standing order',
  'he does not say who sent him,', 'he does not say whom he answers to,');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r1a-2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs lock --because "C156 round 1a: D192"; node tools/plot.mjs profiles; node tools/plot.mjs check');
