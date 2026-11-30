// The playability pass, batch four, the last (30 November 2026): the Mind's Eye and The Road In, under her word of 29
// November (C161), from the Paizo Rules and Mechanics Agent's files as updated against Kingmaker and Murder in Metal
// City (reviews/playability/E1/S1, S2), checked by the Boss. Both scenes are live and sealed, with the writer's
// read-aloud word for word: only their plan lines change (the brackets for the GM, Levers, Landings and the
// mechanics card), and no read-aloud line is touched. What it invents is D198, marked ◇ in the ledger and never here
// (N054). The cold open is not changed: the file's one idea for it, a gesture for each of the other old players,
// meets her D99 ("It is done entirely by the GM", with one old player prepared beforehand), so it goes to her first.
// And the Boss's open question, decided: Check · The screen at Intake Medicals is a true fourth road to what irregular
// means, since its success says only that the screen is no part of an ordinary medical, so the clue gains it.
// Checked first: Old Bragga's Will is +6 (DC 16), and he is met again on the causeway train, where he tells any
// carriage the same; the Induction is out of the story, so the gate queue is the six's first time together in it.
// Nothing kept back is let out.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let lines = lf(raw).split('\n');

// --- helpers (as in playability-e1-b1.mjs) ---------------------------------------------------------------------------
const X = (n) => 'X'.repeat(n);
const unitLines = (line) => {
  const m = /^(\s*)(- )?(.*)$/.exec(line);
  const ind = m[1].length;
  if (m[2]) return wrap(`${X(ind)}- ${m[3]}`, ' '.repeat(ind + 2)).replace(/^X+/, ' '.repeat(ind)).split('\n');
  return (ind ? wrap(`${X(ind)}${m[3]}`, ' '.repeat(ind)).replace(/^X+/, ' '.repeat(ind)) : wrap(m[3])).split('\n');
};
const render = (src) => src.replace(/^\n+/, '').trimEnd().split('\n').flatMap((l) => (l.trim() ? unitLines(l) : ['']));
const shape = (l) => { const m = /^(\s*)(- )?/.exec(l); return { ind: m[1].length, item: !!m[2] }; };
const sectionOf = (heading, next) => {
  const a = lines.indexOf(heading);
  const b = lines.indexOf(next, a + 1);
  if (a < 0 || b < a) { problems.push(`section not found: ${heading}`); return null; }
  return [a, b];
};
const unit = (sec, start) => {
  if (!sec) return null;
  const hits = [];
  for (let i = sec[0]; i < sec[1]; i += 1) if (lines[i].trimStart().startsWith(start.trimStart())) hits.push(i);
  if (hits.length !== 1) { problems.push(`not found once (${hits.length}): ${start}`); return null; }
  const i = hits[0];
  const { ind, item } = shape(lines[i]);
  let j = i + 1;
  let head = null;
  while (j < lines.length && lines[j].trim()) {
    const s = shape(lines[j]);
    if (s.item && s.ind <= ind) break;
    if (!item && s.item) break;
    if (item && !s.item && s.ind <= ind) break;
    if (s.item && head === null) head = j;
    j += 1;
  }
  return [i, head ?? j, j, ind, item];
};
const headText = (u) => lines.slice(u[0], u[1]).join(' ').replace(/\s+/g, ' ').trim();
const asSource = (u, text) => `${' '.repeat(u[3])}${text}`;
const swap = (secName, start, from, to) => {
  const u = unit(sections[secName](), start); if (!u) return;
  const t = headText(u);
  if (t.split(from).length !== 2) { problems.push(`not once in "${start}": ${from}`); return; }
  lines.splice(u[0], u[1] - u[0], ...render(asSource(u, t.replace(from, to))));
};
const after = (secName, start, src, { para = false } = {}) => {
  const u = unit(sections[secName](), start); if (!u) return;
  const rep = render(src);
  lines.splice(u[2], 0, ...(para ? ['', ...rep] : rep));
};
const replaceHead = (secName, start, src) => {
  const u = unit(sections[secName](), start); if (!u) return;
  lines.splice(u[0], u[1] - u[0], ...render(src));
};
const sections = {
  S1: () => sectionOf('### Scene 1 · The Mind\'s Eye', '### Scene 2 · The Road In'),
  S2: () => sectionOf('### Scene 2 · The Road In', '### Scene 3 · Intake Medicals'),
  S3: () => sectionOf('### Scene 3 · Intake Medicals', '### Scene 4 · Assembly'),
  G: () => sectionOf('### The gallery', '### How a scene is written here'),
};

// --- The Mind's Eye: plan lines only ---------------------------------------------------------------------------------
swap('S1', '- **A player says their recruit was in a glimpse:**', 'and no more (Rule · What the table saw). Write it down.',
  'and no more (Rule · What the table saw). Write it down. Offer it before the first glimpse, as an invitation: anybody may put their recruit in one of today\'s glimpses, as one of the crowd, by saying so when it comes.');

replaceHead('S1', '- **Levers.** None until the last.', `
- **Levers.** One at the start: anybody may put their recruit in one of today's glimpses, as one of the crowd. Then none until the last. Then each player says where their recruit is tonight, and answers one question, once round the table. And at the very end, ask the table: what did you notice that nobody explained?`);
swap('S1', '- **Landings.** Write down each answer about the bells.', 'and any glimpse a recruit was in.',
  'and any glimpse a recruit was in. *What each player noticed,* at the close: write every catch down, and read it whenever that thing comes back.');

swap('S1', '- **Knows · The rhyme.** A recruit raised in Kurose knows the rhyme,', 'and that answer is a landing: Bell Street reads it.',
  'and that answer is a landing: Bell Street reads it. A recruit from elsewhere may say who taught them the rhyme tonight, and know it, with no roll; one who says *nobody told me* keeps that landing.');
after('S1', '- **Knows · The letter.** Every recruit has their letter from the Induction,', `
- **Handout · What everybody in Kurose knows.** After the scene, a card for each player: the rhyme, and so the count (Rule · The count), that on a three you go home, and that the Dawnflower is recorded and not counted.
  - **What it does.** Common knowledge, held: the half hour of listening ends with something in the hand, and First Period's count game builds on it.`);
swap('S1', '- **Pays.** Nothing in the rules. The scene pays the city\'s common knowledge,', 'and faces before names (Rule · What the table saw).',
  'and faces before names (Rule · What the table saw). A hero point, if you give one, is for the table\'s best catch at the close (Player Core pg. 405). Nothing in the glimpses is the players\' to change, so no hero point is offered for something in the scene here.');

// --- The Road In: plan lines only ------------------------------------------------------------------------------------
after('S2', '(Why a recruit rides that lorry, and why nobody opens a crate.', `
(The gate queue. Every road ends at the causeway gate before eight, so the six are in one queue, in the order they arrived, each with something from their road: a seasick knight's thanks, a bell heard, a policeman's look. It is the first time the six are together in the story. Ask each player to say, in a line, what their recruit looks like to the others in the queue. No roll: it is where the section becomes six people.)`, { para: true });

replaceHead('S2', '- **Levers.** Each player takes one road,', `
- **Levers.** Each player takes one road, and may ask one question of whoever is beside them. Any number may share a road, and it is played once, for all of them. Each road has one thing to try: help the seasick knight, read the tug, read Banba's counterfoil, read the empty stop, warm Old Bragga, or leave home well. At the gate, each player says how their recruit looks to the others in the queue.`);
swap('S2', '- **Landings.** *Who heard which bell.*', 'and failing those whoever chooses to learn.',
  'and failing those whoever chooses to learn. *How each recruit looked to the others,* in the gate queue: write it down. *Who Bragga likes,* if anybody warmed him: read again whenever the six ride the causeway train, where he tells any carriage the same. *Who left home well:* that person writes to them in the first week.');

after('S2', '- **Knows · The ear for the bells.**', `
- **Check · Helping the knight.** Medicine, standard (15), or Sailing Lore, easy (13) · whoever helps the seasick knight at the rail · in the open. Eyes on the horizon, a dry biscuit, the rail on the lee side. Kindness with no roll is the scene's own lever: this is for a recruit who would help with a skill. Another may Aid: one holds her hat while the other finds her the lee rail (Player Core pg. 408). She gives no name on the ferry, however it goes (D186).
  - **Critical success.** As a success, and she salutes them, sick or not: one sentence from them at the tram stop takes the blade out of it, as a Hiring-Hall Runner's does.
  - **Success.** She can stand at the rail, and the recruit counts as kind: the first face she knows at the tram stop.
  - **Failure.** Kind all the same, and she is sick over the rail. It counts.
  - **Critical failure.** As a failure.
- **Check · Reading the tug.** Sailing Lore, easy (13), or Society, hard (17) · whoever saw the tug tip its crates · in the open. Seeing it needs no roll. A Tug-Yard Hand names the tug and its captain with no roll, as above.
  - **Critical success.** As a success.
  - **Success.** A tug that tips its cargo off the point and runs is keeping the smugglers' rule: lose the load when a patrol comes round. It names no tug and no gang (D132).
  - **Failure.** A tug, dumping rubbish, as the gate book will say.
  - **Critical failure.** As a failure.
- **Check · Banba's counterfoil.** Perception, standard (15) · whoever watches him keep it, if they are not a Constable's Child · in the open. It is Sense Motive (Player Core pg. 409). Telling him plainly what they saw needs no roll, and he remembers them by name.
  - **Critical success.** As a success, and he is the kind of policeman who writes everything down, and remembers who was in the cab.
  - **Success.** He has not finished with that slip.
  - **Failure.** A policeman doing his job.
  - **Critical failure.** As a failure.
- **Check · The empty stop.** Society, easy (13), or Temple Hill Lore, very easy (10) · whoever takes the tram, if they are not of a Tram Family · in the open. It is Recall Knowledge of what everybody on the line knows. What the four who got off were doing is not this scene's to say.
  - **Critical success.** As a success.
  - **Success.** The stop for the temples is never empty at that hour.
  - **Failure.** An empty stop.
  - **Critical failure.** As a failure.
- **Check · Warming Bragga.** Diplomacy, DC 16 · whoever listens to him, buys him a tea from the trolley, or asks about the garrison · in the open. It is Make an Impression, against his Will DC (Player Core pg. 199). Arguing never moves him today, as the scene says.
  - **Critical success.** As a success.
  - **Success.** He is a step warmer: he is wrong about Bell Street, and he likes the recruit anyway.
  - **Failure.** He talks on.
  - **Critical failure.** He says it louder, and the carriage takes sides.
- **Check · Leaving home.** Diplomacy, standard (15) · a player who would rather roll than say how their recruit leaves · in the open. The player says what the person at home thinks of the letter, and whether their recruit leaves on good terms: good RP is the roll.
  - **Critical success.** As a success.
  - **Success.** They leave on good terms, and that person writes to them in the first week.
  - **Failure.** They leave as they leave, and nobody writes yet.
  - **Critical failure.** They leave on bad terms, and nobody at home writes.`);
swap('S2', '- **Pays.** Nothing in the rules. The scene pays knowledge, and faces.', 'The scene pays knowledge, and faces.',
  'The scene pays knowledge, and faces. A hero point may also be offered for something in the scene (the page for the players, Hero points): they were on two roads, changing from the tram to the ferry at the terminal, and the second road\'s Knows is theirs too, with no roll.');

// --- Intake Medicals: the screen as the fourth road to what irregular means --------------------------------------------
swap('S3', '  - **Roads.** Three: the note on the desk; the six comparing their words,',
  'Three: the note on the desk; the six comparing their words, when one heard *clean*; and asking the doctor, who says plainly that he may not tell them.',
  'Four: the note on the desk; the six comparing their words, when one heard *clean*; asking the doctor, who says plainly that he may not tell them; and Check · The screen, whose success says that the screen is no part of an ordinary medical.');

// --- the gallery: the Mind's Eye's handout ---------------------------------------------------------------------------
after('G', '**Handout · Steve\'s five lines.** For Steve alone,', `
**Handout · What everybody in Kurose knows.** A card for each player, given at the close of the Mind's Eye. Its words: *The count is how many of the bells on the hill have rung, read on the wireless at dawn and whenever it changes. One for a bad day; three and run home; seven's the red count; twenty's the end. The Dawnflower is recorded, and not counted, so the count runs to nineteen.*`, { para: true });

// --- checks ---------------------------------------------------------------------------------------------------------
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  const long = lines.filter((l) => l.length > 114 && !before.has(l));
  if (long.length) problems.push(`a new line over 114 characters:\n    ${long.join('\n    ')}`);
}
if ((lines.join('\n').match(/◇/g) || []).length !== (lf(raw).match(/◇/g) || []).length) problems.push('a ◇ mark came in');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-playability-e1-b4.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
