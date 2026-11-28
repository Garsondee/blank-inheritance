// C144 step 7 (28 November 2026): Episode Eight deepened, and the Soldier's word written as its Scene 5 (D193).
// The Soldier's word: on the Sunday night before the anniversary the Soldier meets the six on a shuttered stair of
// the Slope, puts them on the ground, and tells them the one thing he will: the fourteenth, a year, and keep your
// guns off the Slope. His new trick is the stair itself, lent to him by the Slope, so nobody walks in by chance; the
// way to beat him has not changed. It is the floor under Getting there first, and it decides his trust in Bell Street.
// The rest of the episode, each scene given its cause from R5 and the holes found:
//  - What irregular means: why the doctor may speak now (the tarp is Sunday).
//  - The booking office: how the six find it. Its third road, "the calendar's own", led nowhere; it is now the stamp
//    on Kiri's permit at the reopening rally, which gains the find.
//  - Visiting Day: the Soldier's envelope among the parcels at the gate.
//  - The tarp: who takes them, and the Test Pilot at the door, as his voice has said since R5 (minor cast, twice met).
// Ripples: Getting there first's floor and prediction; Bell Street's Soldier; the world's answer; the ambush's last
// bracket ("for their guns"); Book Three's "the Soldier's word", which meant the ambush's word and now reads as the
// scene; pump watch's "black glass", left from before the Rock was marble (D33 as changed). No sealed section is touched.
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
function after(file, anchor, para) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
// a block of paragraphs and lists after the paragraph that holds the anchor
const md = (lines) => lines.flatMap((l) => {
  if (!l.trim() || /^(#|\|)/.test(l)) return [l];
  const item = /^(- |\d+\. )/.exec(l);
  return wrap(l, item ? ' '.repeat(item[1].length) : '').split('\n');
}).join('\n');
function afterBlock(file, anchor, lines) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...md(lines).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function rowAfter(file, first, row) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`));
  if (rows.length !== 1) { problems.push(`row "${first}" found ${rows.length} times`); return; }
  files.set(file, t.replace(`${rows[0]}\n`, `${rows[0]}\n${row}\n`));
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

// ================================================================ Episode Eight: its head
swap(DEPTH, 'The doctor says at last what his screen is for, and the six learn what their blood has in common with a cook\'s.',
  'wake for the six who carry the marker. Then',
  'wake for the six who carry the marker. That night a man in a mask puts them on the ground on a shuttered stair of the Slope, to tell them one thing. Then');
swap(DEPTH, '**How to run it.** What irregular means is the doctor\'s talk on Thursday, with the six first.',
  'or the calendar\'s own. Visiting Day is the last Sunday of term, and the tarp is that evening, once the families have gone home.',
  'or the stamp on the back of Kiri\'s permit at the rally. Visiting Day is the last Sunday of term, and the tarp is that evening, once the families have gone home. The Soldier\'s word is that night, at the end of liberty, and the envelope that asks for it comes to the gate with the families\' parcels.');
swap(DEPTH, '**How it is cut.** The week is two episodes, and it ends on a fixed evening, which is an anniversary:',
  'has Visiting Day on the last Sunday of term, and ends with Getting there first.',
  'has Visiting Day on the last Sunday of term and the Soldier\'s word that night, and ends with Getting there first.');
swap(DEPTH, '- the booking office is the bounty traced, or the boy with the brush, or the calendar\'s own trail;',
  'or the calendar\'s own trail;', 'or the stamp on Kiri\'s permit;');

// ================================================================ Scene 1 · What irregular means: why now
after(DEPTH, 'So why so many in one section? He has had four weeks to think about it, he says, and he has an answer.',
  '(Why now. The second queue\'s results reached the Deputy Director\'s desk on Wednesday, and the doctor\'s leave to speak came back with them. On Sunday the six are to be shown what is under the tarpaulin in the far hangar, and nobody is put in front of a machine that needs their blood without being told that it does. So he says that much, and no more, and he says it to the six first, because theirs was the first section through his door.)');

// ================================================================ Scene 2 · The booking office: how they find it
after(DEPTH, '(If any player was given a name beside a shrine on the first day, they are holding it now. Do not point at them.',
  '(How they find it. Three roads lead here, and any one of them is enough. The Day Board\'s bounty on grey, traced, is drawn on a booking office. The boy with the brush, given back or turned, can say where the man with the hook keeps his desk, if somebody asks him. And the permit that Kiri\'s Faithful held at the reopening rally was made by the Tally Men, but the square was booked, like every square Cicada has stood in this spring, by a theatrical office over a tram stop, and its stamp is on the back. A table that found none of the three never comes here, and the calendar is not read: Getting there first says what then.)');
swap(DEPTH, '**What can be found, given or taken.** *A household\'s thanks,* for each one they call on',
  '*A household\'s thanks,* for each one they call on',
  '*Kiri\'s permit,* if they clear the square, or ask to see it: forged by the Tally Men, and booked by a theatrical office over a tram stop, whose stamp is on the back (the booking office, in Episode Eight). *A household\'s thanks,* for each one they call on');

// ================================================================ Scene 3 · Visiting Day: the envelope
swap(DEPTH, '**What can be found, given or taken.** *Captain Momo\'s cake,* for the whole section.',
  '*Noboru\'s enlistment paper,* shown proudly.',
  '*Noboru\'s enlistment paper,* shown proudly. *An envelope for Section Nine,* among the parcels the families leave at the gate, in a square, careful hand (the Soldier\'s word, that night).');

// ================================================================ Scene 4 · The tarp: who takes them
after(DEPTH, 'They are shown what is under the tarpaulin in the far hangar: six machines of living flesh and metal, which',
  '(Who takes them, and why now. Doctor Mordant does, across the yard once the families have gone, with the Deputy Director\'s leave, which came with his leave to speak. He has the key: the engineer who built the machines gave it to him, and does not come. Hulda Brack comes, because she has wanted to see under that tarpaulin since the day she came to the island. And the Laughing Stock is parked by the hangar door, where it should not be, with the gnoll sitting on its track. Asked why, he laughs, and says nothing about the far hangar at all. For you: the doctor and the gnoll are two of the four founders, and each knows more about these machines than he says. The founder who built them stays away.)');

// ================================================================ Scene 5 · The Soldier's word (new; D193)
afterBlock(DEPTH, '- **Kept back.** Nobody walks one tonight: that is the first scene of Book Two.', [
  '### Scene 5 · The Soldier\'s word',
  '',
  'On Visiting Day, among the parcels that the families leave at the gate, there is an envelope addressed to Section Nine in a square, careful hand. Inside is one line: *Nine. The stair below the Tortoise Bath, at ten tonight, an hour before your late train. Come as you are.*',
  '',
  '(Who sent it, and why, for you. The Soldier: Cicada\'s armed wing, the man who put them on the ground in the lane behind the tram depot. He has asked the old man three times to call the memorial off, because there will be too many guns in that street, and on Sunday he stopped asking. The whole city knows by now that Section Nine is Duty Section, and from Cicada\'s source on the island he knows the standing order too: no Frame leaves the gate unarmed, and hostiles in a crowd are to be engaged. He cannot be seen by his own people to bargain with the Directorate, and he does not trust a promise he has not tested. So he tells them in the only way he knows. He puts them on the ground, and then he tells them.)',
  '',
  '**The stair.** Three flights of stone steps below the Tortoise Bath, between shops with their shutters down, too narrow for a handcart, with washing lines across them and a shrine lantern at each landing. No machine on the island could climb it, which is why he chose it. Every shutter on the stair is down, and every lamp behind them is out. The Slope has lent him the stair for an hour, as it would lend him anything.',
  '',
  'There are nine of them again, in pairs, with staves and weighted nets, and nobody speaks but him. He is on the top landing, masked. He says: good evening, Nine. Then his pairs come down the steps, and off the roof gardens on either side.',
  '',
  '(His new trick, and the way he is beaten. Each time he comes back he has one thing that the six have not seen, and this time it is the stair itself. The shutters are down because he asked, so there is no night-soil man and no child sent out for noodles, and nobody walks into this fight by chance. His pairs drop their nets off the washing lines from above. But the way to beat him has not changed: put a life in his way, and he stops. Tonight the six have to make one. They can knock on a shutter, call up to a window, or bring somebody with them. Whether a shutter opens depends on the Slope.)',
  '',
  '(What the Slope does, by its standing. *Friendly:* the first shutter they knock on goes up, and a grandmother in slippers comes out onto her step with a lamp, to see what the noise is. *Indifferent:* it takes three shutters, and a good reason shouted through them. *Unfriendly:* nobody on the stair opens a door to a uniform tonight, and the six must find their life somewhere else, or lose.)',
  '',
  '**What he says.** When one side is on the ground, his or theirs, he says it once, standing over whoever is nearest:',
  '',
  '*The fourteenth. A year. Keep your guns off the Slope.*',
  '',
  'He says nothing else about it. He does not name the street, and he does not say who will be there. He has told the Directorate\'s own Duty Section when and where his people will be, and he will tell neither the old man nor the other three lieutenants that he did. It is all that he will tell.',
  '',
  '(Why it is enough. Anybody in Kurose can tell them what happened a year ago at the foot of the Slope, and a table that stood in Bell Street by daylight knows already. The fourteenth, a year, and the Slope: a table that has nothing else can work out a street and a date. It is the floor under Getting there first.)',
  '',
  '(If they ask him why he is telling them. Because a year ago he stood in that street while a constable fired, and did nothing, and he has not stood still since. It is the most he has said about himself to anybody.)',
  '',
  '**How it ends.** He withdraws by the book, as he always does, and his pairs carry their own. Whoever went down wakes on a step with a coat folded under their head. Nobody dies on the stair, and nobody is robbed. He takes nothing tonight, because he came to give something.',
  '',
  '(How it is fought. It is severe for six, by GM Core\'s budget for six, on foot: nine trained people and their teacher, on ground they chose, with the roofs above. Every blow of theirs is struck to knock out, never to kill (Player Core, Nonlethal Attacks), so whoever drops is knocked out and not dying, and the six may fight the same way, or not. Its numbers come with the scene\'s mechanics card. Its way out is written into him: he stops for a life, and he withdraws by the book, so the worst that can happen is a cold step and a word heard from the ground. Its rest came before it: Visiting Day and the tarp, with no fight in either.)',
  '',
  '(What carries in.',
  '- **The ambush.** If they spoke for the dozen at the fish market, his pairs use the nets and not the staves, as before. If the evidence was kept from him by forethought, he says so, once, with something like approval. If his face was seen, he takes the mask off himself at the end, since they know it anyway.',
  '- **The word, noticed.** A table that noticed it in the lane knows how this ends, and knows that tonight it has to make the stranger itself.',
  '- **The cold pool.** Whoever met him at the Tortoise Bath knows the voice at once, and he knows that they know. The bath is at the top of this stair.',
  '- **The Test Pilot\'s school.** A trick from the gnoll works once, if it has not been used on him. If it has, he has been practising against it since, and says so.',
  '- **The booking office.** If they read the calendar, they have the date already. He says his word anyway, because the calendar does not say *guns*.',
  '- **The Slope.** Its standing, which decides the shutters: the boy with the brush given back, the twelve under the statute stood by, a tea house that likes them.)',
  '',
  '(Ways it can go, and what to do.',
  '- **They come as they are.** It is the fight above, and his word at the end of it.',
  '- **They come armed.** He sees it from the top landing, and it is exactly what he came about. The fight is the same. If anybody fires, his people go back up the stair by the book at once, and he says his word from the top landing over the noise, and then: *That. That is what I came to tell you about.* The Slope heard a gun fired on its steps.',
  '- **They bring the police.** A constable is a life too. He stops at the first uniform, says his word over the constable\'s head, and goes up the stair. Nobody can be arrested for talking, and a masked man on the Slope\'s steps outruns any constable in the city.',
  '- **They talk first.** He listens to one sentence and answers it honestly, as he did in the lane. Then he says: not yet. He speaks his word only when one side is on the ground.',
  '- **They put a life in his way.** He stops, and his nine stop with him, where they stand. Then he says his word standing, to all of them at once, which is how he would rather have said it. If they stopped him without hurting anybody of his, he takes off the mask.',
  '- **They win.** It can happen, by forethought and a door that opened. He says it from the ground, and is not ashamed of it.',
  '- **They ask him to keep his people still in Bell Street.** He says that it depends on what they bring. Whether he trusts them is the landing below.',
  '- **They do not come.** On Monday morning an unsigned card is in Section Nine\'s post, in the same hand: *The fourteenth. A year. Keep your guns off the Slope.* It is the only other way left to him, and he trusts them less for it.',
  '- **They tell Vetch.** He writes it in his book as an approach by a person unknown, and it changes nothing he does on Monday. If they tell Wren, she writes the date on the plan.)',
  '',
  '(Afterwards. He tells nobody what he said on the stair, and his nine say nothing, because nobody among them speaks but him. If a gun was fired, the old man has heard of it by the morning, and is sad rather than angry. The Slope tells itself whatever it saw from behind its shutters. Its standing rises a step if a shutter opened and nobody was badly hurt, and falls a step if a gun was fired on its stair.)',
  '',
  '(Where it bends for the six you have. A recruit with family on the Slope knows whose shutter will open for them, and whose never will. A Constable\'s Child knows when the night beat passes the foot of the stair, and can bring a constable there on purpose. A Temple-Hill Child knows the stair by heart, and which shrine lantern can be lit from below. A Night-Ward Orderly sees again that every blow is pulled, and that he has taught his nine to catch a falling head. A mitflit recruit (D182) can be between the walls and up on the roofs before his pairs, and he steps round them every time, as he would round a child.)',
  '',
  '**What can be found, given or taken.** *The envelope,* and its one line in a square instructor\'s hand. *A weighted net,* off a washing line. *His mask,* if he takes it off, or a hand gets on it. *His word,* which is the point of it.',
  '',
  '**Room to show off.** Finding a life to put in a good man\'s way, on a stair where every door is shut. A hero point, if you give one, is for whoever gets a shutter to open.',
  '',
  '**To run it.** About thirty minutes.',
  '',
  '- **Levers.** Go, or not. What to carry, and whom to bring. Which shutter to knock on. Fight, talk, or stand still.',
  '- **Landings.** *The word:* **heard**, on the stair or by the post. *How it ended:* **stopped by a life**, **won**, **lost**, or **not met**. *What they carried:* **as they were**, or **armed**, and whether anybody fired. *His trust:* **given**, if they came as they were or stopped him with a life, and nobody fired; **withheld**, otherwise. It is read again in Bell Street, where his squad waits in the alleys. *His face:* **seen**, if he took the mask off.',
  '- **Kept back.** He is not taken, and he does not say who sent him, or who told him the standing order (S-manako, S-young-one). He never names the street: the calendar does.',
]);

// ================================================================ ripples
swap(DEPTH, '(If they have none of the three. The night still finds them, by two roads that are already in the world.',
  'In the last week the Soldier comes for them once more, in the lanes of the Slope, and tells them in the only way he knows to keep their guns off the Slope on the fourteenth: the Soldier\'s word, in Episode Eight.',
  'On the Sunday night the Soldier comes for them once more, on a shuttered stair of the Slope, and tells them in the only way he knows: the fourteenth, a year, and keep your guns off the Slope (the Soldier\'s word, Scene 5).');
swap(DEPTH, '**The prediction, for you.** Three things point at the evening, and any two are enough.',
  'If the six have only one, Inspector Sumida has another, and will trade.',
  'If the six have only one, Inspector Sumida has another, and will trade. The Soldier\'s word is not one of the three: it gives a date and a district, and leaves the street to be worked out, and it is the floor under a table that has none of them.');
swap(DEPTH, '- **The Soldier.** If they spoke for the dozen at the fish market, he knows it, and he steps out first.',
  'A table that noticed his word in the lane knows how to stop him.',
  'A table that noticed his word in the lane knows how to stop him. And if he trusted them on the stair below the Tortoise Bath, his nine stay still on one word from any of the six; if he did not, they stay still only on his.');
swap(DEPTH, '- **The Soldier.** *There will be too many guns in that street, and I am not going to let a single one of them be',
  '**The six:** The Soldier\'s word, a new scene in Episode Eight.',
  '**The six:** The Soldier\'s word, a new scene in Episode Eight: an envelope at the gate on Visiting Day, and a shuttered stair that night.');
swap(DEPTH, '(He is an enemy who wins, leaves, and comes back, and is worth meeting again.',
  'The next time he comes is the last week of this Book, in the lanes of the Slope, for their guns.',
  'The next time he comes is the last week of this Book, on a stair of the Slope, about their guns.');
swap(DEPTH, '**The Soldier\'s word.** Anybody who noticed it in a lane behind the tram depot knows how he is stopped.',
  '**The Soldier\'s word.** Anybody who noticed it in a lane behind the tram depot knows how he is stopped.',
  '**The word that stops the Soldier.** Anybody who noticed it, in a lane behind the tram depot or on a stair of the Slope, knows how he is stopped.');
swap(DEPTH, 'It is the first time any of them has been inside the island, and three things are plain at once.',
  'a smooth bore in black glass, cut as cleanly as cheese,',
  'a smooth bore in the Rock\'s black marble, as glassy as obsidian, cut as cleanly as cheese,');
rowAfter(DEPTH, 'The tarp',
  '| The Soldier\'s word | *The word:* **heard**, on the stair or by the post; *how it ended:* **stopped by a life**, **won**, **lost**, or **not met**; *what they carried:* **as they were**, or **armed**, and whether anybody fired; *his trust:* **given**, or **withheld**; *his face* | Getting there first; Bell Street; Book Three |');

// ================================================================ the ledger
{
  const PLAN = `${ROOT}ledger/plan.md`;
  const t = get(PLAN);
  const at = '\n## B1.C4.E8.S6 · Scene 6 · Getting there first\n';
  if (t.split(at).length !== 2) problems.push('plan.md: Scene 6 of Episode Eight not found once');
  else files.set(PLAN, t.replace(at, `\n## B1.C4.E8.S5 · Scene 5 · The Soldier's word\nkind: scene\nkey: yes\nbeat: The Soldier puts them on the ground on a shuttered stair of the Slope, to tell them the one thing he will: the fourteenth, a year, and keep your guns off the Slope. A life put in his way stops him, as it always has.\n${at}`));
}
{
  const DEC = `${ROOT}ledger/decisions.md`;
  const t = get(DEC);
  const at = '\n## D194 · ';
  if (t.split(at).length !== 2 || t.includes('\n## D193 · ')) problems.push('decisions.md: D194 not found once, or D193 already written');
  else files.set(DEC, t.replace(at, `\n## D193 · The Soldier's word: the Soldier tells the six, on a stair of the Slope, to keep their guns off it\nsays: In Episode Eight, on the Sunday night before the anniversary, the Soldier sends Section Nine an envelope and meets the six on a shuttered stair below the Tortoise Bath, where no machine fits. He puts them on the ground, and tells them the one thing he will: the fourteenth, a year, and keep your guns off the Slope. A life put in his way stops him, as it always has. A new fight at level 5, severe and plot-critical: it is the floor under Getting there first for a table that found none of its three things, and it decides whether he trusts the six in Bell Street. Under her C144 ("Add a few, each plot-critical"); the Boss ruled that it stands, and she may strike it.\ntopic: kurose\nfrom: C144\nin: B1.C4.E8.S5, B1.C4.E8.S6, B1.C4/the-world-answers, B1.C4/bell-street\nstatus: fixed\n${at}`));
}
{
  const CARDS = `${ROOT}ledger/cards.md`;
  let t = get(CARDS);
  const add = (id, sec) => {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?told: )([^\\n]*)`);
    if (!re.test(t)) { problems.push(`cards: ${id} has no told`); return; }
    t = t.replace(re, (all, head, told) => (told.split(', ').includes(sec) ? all : `${head}${told}, ${sec}`));
  };
  add('shucks', 'B1.C4.E8.S1'); add('shucks', 'B1.C4.E8.S4');
  add('hyuck', 'B1.C4.E8.S4'); add('brack', 'B1.C4.E8.S4'); add('laughing-stock', 'B1.C4.E8.S4');
  add('soldier', 'B1.C4.E8.S5'); add('tortoise-bath', 'B1.C4.E8.S5');
  files.set(CARDS, t);
}
{
  const V = `${ROOT}ledger/voices.md`;
  const vfield = (id, name, from, to) => {
    const t = get(V);
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
    const m = re.exec(t);
    if (!m || m[2].split(from).length !== 2) { problems.push(`voices: ${id} ${name}: "${from.slice(0, 50)}" not found once`); return; }
    files.set(V, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
  };
  vfield('V-soldier', 'next', 'Comes for the six once more, in the last week, in the lanes of the Slope, to tell them',
    'On the Sunday of the last week, sends Section Nine an envelope and meets the six on a shuttered stair below the Tortoise Bath, to tell them');
  vfield('V-soldier', 'see', 'The Soldier\'s word.', 'An envelope at the gate on Visiting Day, and nine people on a shuttered stair that night (the Soldier\'s word).');
  vfield('V-soldier', 'sway', 'in the lane.', 'on the stair, and whether a door on the Slope will open for them.');
  vfield('V-soldier', 'at', 'B1.C4/the-world-answers, B1.C4.E8.S6', 'B1.C4/the-world-answers, B1.C4.E8.S5, B1.C4.E8.S6');
}
inRecord(`${ROOT}ledger/notes.md`, 'C144', 'In Chapters 1 and 2 each investigation scene is keyed by the line\'s narrative pass as it comes.',
  'In Chapters 1 and 2 each investigation scene is keyed by the line\'s narrative pass as it comes. Step 7 (tools/edition/c144-step7.mjs) deepened Episode Eight and wrote the Soldier\'s word as its Scene 5 (D193), the floor under Getting there first.');
{
  const F = `${ROOT}proposals/C144-chapters-3-and-4.md`;
  swap(F, '**Where I am.** Approved by the Boss', 'Step 7 then deepens Episode Eight and writes the Soldier\'s word.',
    'Step 7 deepened Episode Eight and wrote the Soldier\'s word (`tools/edition/c144-step7.mjs`), for the Boss\'s commit.');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c144-step7.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs lock --because "C144 step 7: D193"; node tools/plot.mjs profiles; node tools/plot.mjs check');
