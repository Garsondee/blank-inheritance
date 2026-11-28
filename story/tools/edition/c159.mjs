// Her second live test (28 November 2026; C159): three changes to DEPTH.md.
//  1. The page for the players tells too much at the wrong point. "No need to mention Frames, no real need to mention
//     Gear": the Gear and Your machine paragraphs go. Liberty and standing go with them, to the note in 2, because
//     "We can talk about what Liberty gets them BEFORE that moment". Hero points gain her house rule: "swap a hero
//     point for adding something to the scene to aid them ... always a negotiation between GM and player". The
//     Induction's bracket of the terms it settles says where gear and liberty are told now. (E0 and the page are
//     sealed and live: this opens the seal, and the Boss re-seals after the page follows.)
//  2. "a note for the players to happen just before the first free period": Handout · Liberty, for the players, read
//     before the first liberty (the first night, after the drain), with what the cut Gear paragraph told them that
//     they need by then: the kit money at the stores hatch, promotion, what is theirs to use.
//  3. "This Rift was big enough to damage a cathedral and wiped out whole villages that were in it's way." Facts only,
//     in Part One, section 8, and in brackets in the cold open and Flashback 1; the cold open's read-aloud, and the
//     Flashback's, are marked as waiting to be written to them (the read-aloud is not rewritten here). The cathedral
//     is Pharasma's, in the fields outside the walls: Part One's "temple of Pharasma", which the rift cut through.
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
function cut(file, anchor) {
  const p = find(file, anchor); if (!p) return;
  p.lines.splice(p.a, p.b - p.a);
  files.set(file, p.lines.join('\n'));
}
function after(file, anchor, para, hang = '') {
  const p = find(file, anchor); if (!p) return;
  if (hang) { p.lines.splice(p.b, 0, ...wrap(para, hang).split('\n')); files.set(file, p.lines.join('\n')); return; }
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function before(file, anchor, paras) {
  const p = find(file, anchor); if (!p) return;
  if (p.a === 0 || p.lines[p.a - 1] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" has no blank line before it`); return; }
  p.lines.splice(p.a, 0, ...paras.flatMap((x) => [...x.split('\n'), '']));
  files.set(file, p.lines.join('\n'));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ 1 · the page for the players
cut(DEPTH, '- **Gear.** You bring 150 credits of your own things. The Directorate issues the rest when you arrive,');
cut(DEPTH, '- **Your machine.** At the live-fire exercise you pick a Frame or a vehicle. It becomes a second character sheet.');
cut(DEPTH, '- **Liberty and standing.** An hour a day in the city is yours, and brings small boons.');
swap(DEPTH, '- **Hero points.** You get one at the start of every evening, and more for heroic moments, up to three.',
  'Spend one to reroll a check, or all of them to come back from the brink.',
  'Spend one to reroll a check, or all of them to come back from the brink. Or offer one in exchange for something in the scene that helps you: a rope where you need one, say, or a door that happens to be open. What it buys is always worked out between you and the GM.');
swap(DEPTH, '(The terms it settles. No recruit dies unless the player chooses it (D148).',
  'Gear comes as promotion, and the quartermaster makes what nobody stocks (D149).',
  'Gear comes as promotion, and the quartermaster makes what nobody stocks (D149); the page says nothing of gear or the machines, which are told when they arrive, and the players hear what liberty gets them, with the kit money and promotion, just before their first liberty, on the first night (Handout · Liberty, for the players; C159).');

// ================================================================ 2 · the note before the first liberty
{
  const t = get(DEPTH);
  const at = '\n> *for the Adjutant*\n';
  if (t.split(at).length !== 2) problems.push('the letter\'s last line not found once');
  else {
    const handout = [
      wrap('**Handout · Liberty, for the players.** Read aloud just before the first liberty, on the first night, before anybody chooses where to go, with a copy for each player. Its words:'),
      '',
      wrap('- **Liberty.** Every day ends with an hour that is yours: from the end of the day\'s duties until the wire shuts, at eleven. Each of you goes where you like, alone or together, and you will not all choose the same place.', '  '),
      wrap('- **What it gets you.** A night out can bring you something small: help with a roll, a better word from somebody, a regular who wants a word with you, or a problem of your own to solve. Most nights are only the city, and that is worth having too.', '  '),
      wrap('- **Kit money.** At the end of every day\'s duties, before liberty, the quartermaster pays you kit money at the stores hatch: 25 credits a day as a recruit, and more as you rise. It is yours to spend.', '  '),
      wrap('- **Promotion.** Each new level brings promotion, and credits to spend at the stores. What you find, win or are given in the story is yours to use, and for something nobody stocks, ask the quartermaster.', '  '),
      wrap('- **Standing.** What the city\'s groups think of Section Nine changes with what you do, on duty and off.', '  '),
      wrap('- **Charges.** A recruit on a charge has liberty on the island only, and one on defaulters\' parade has none.', '  '),
    ].join('\n');
    files.set(DEPTH, t.replace(at, `${at}\n${handout}\n`));
  }
}
before(DEPTH, 'Then the first liberty, and it is a short one. On a three the trams stopped at dusk and the city went home, so the', [
  wrap('**Before they choose.** Read the players Handout · Liberty, for the players, and give each of them a copy. It tells them what liberty is and what it gets them, the kit money at the stores hatch, and promotion, which comes in the morning with level 2. Then ask where each of them is going tonight.'),
]);
{
  const t = get(DEPTH);
  const lines = t.split('\n');
  const hits = lines.map((l, i) => (l.startsWith('- **Place · The drains under the old town.**') ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) problems.push(`the drain's Place piece found ${hits.length} times`);
  else {
    lines.splice(hits[0], 0,
      wrap('- **Handout · Liberty, for the players.** Read aloud before the first liberty, with a copy for each player.', '  '),
      wrap('XX- **What it does.** A manual: what liberty is and what it gets them, the kit money and promotion, told when they first need them.', '    ').replace(/^XX/, '  '));
    files.set(DEPTH, lines.join('\n'));
  }
}

// ================================================================ 3 · the rift's scale
swap(DEPTH, 'In that time the rift crossed Kortos. It moved in fits and starts, and changed direction without warning, and',
  'They tried to clear the country in its path.',
  'They tried to clear the country in its path, and mostly they did. It wiped out whole villages that were in its way, their houses, wells and orchards with them, and left bare earth where they had stood, but most of their people had gone before it came.');
swap(DEPTH, 'It cut through a temple of Pharasma without slowing. At dusk on the eighteenth it reached the holy ground of a',
  'It cut through a temple of Pharasma without slowing.',
  'It was big enough to damage a cathedral: it tore open the side of Pharasma\'s cathedral, in the fields outside the walls, without slowing.');
swap(DEPTH, '(Where and when, for you. It is the Isle of Kortos, on the twenty-first of Sarenith, 4721, and the city is',
  'and say nothing.)',
  'and say nothing. What it did, as fact: for seventeen days it crossed Kortos, big enough to damage a cathedral, Pharasma\'s, outside the walls, and it wiped out whole villages that were in its way, while the priests and wizards who tried to hold it were dragged in, one after another (Part One, section 8). The read-aloud above falls short of that scale, and is waiting to be written to it.)');
after(DEPTH, '**Then your four old players.** They are the four, two hundred years younger, half a day out of the last portal,',
  '(The road behind the rift, for you. For sixteen days it has crossed Kortos. It has wiped out whole villages that were in its way, though most of their people were cleared before it came, and near the walls it has torn open the side of Pharasma\'s cathedral without slowing (Part One, section 8). The four are walking that road tonight. The passage above is waiting to be written to that scale.)');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c159.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs check; node tools/plot.mjs card <section>');
