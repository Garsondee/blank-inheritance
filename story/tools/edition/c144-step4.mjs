// C144 step 4 (28 November 2026): Episode Six deepened. Each scene gains its cause from R4; the minor cast met twice
// or more a moment of their own where they appear (bi-dkb: Dreng's drill on Thursday, Lark Ibuse at Sports Day, the
// Lance's four in the stand); the routes and holes found. Kiri's card goes first to whoever spoke for the dozen (R4),
// and its Kept back no longer reads against its own landing (arrests under the statute for a room that breaks no
// law). The Works Yard is written to the ground the Map Agent checked (the canal is the dock arm, 8ed0bdd3), and the
// Counting House's and the Works Yard's levers name their rooms; the rooms follow in a round of their own once their
// form is agreed (C145). No sealed section is touched.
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

// ================================================================ Episode Six's opening: Thursday's drill
after(DEPTH, '**How to run it.** Kiri\'s card comes after the Blue Pigeon. The Counting House burns on the night before',
  '**Thursday morning: the drill.** If most of the six gave Instructor Dreng the truth at the Board, or both, the island holds the drill she has asked for five times: a hundred people on the parade ground, practising how to stand still when the siren goes and every instinct says run.');
after(DEPTH, '**Thursday morning: the drill.** If most of the six gave Instructor Dreng the truth at the Board,',
  '(Her moment, from her own story. Since last spring she has marked her classes by a rule that she watched fail, and asked four times to be allowed to teach the other thing. She runs it in the rain with a stopwatch, and when the hundred stand still for a slow count of sixty with the siren going, she does not say anything for some time. If any of the six helped her run it, she hands that one the stopwatch for the second count. The drill is read again on Saturday, on the quay.)');

// ================================================================ Scene 1 · Kiri's card, and her show
after(DEPTH, 'A card arrives, inviting one of them to a show. In a back room there are forty kind, educated people',
  '(Why now. Since the fish market Kiri has stopped waiting for letters to be answered: twenty gods looked at a market, and not one bell rang. The old man lets her send her card. She wants the six to look, and she wants the one who spoke for the kneeling dozen most of all.)');
swap(DEPTH, '**Who gets the card.** If Madam Suzume is in their debt, she puts it into their hands',
  'If not, it comes in the post, to whichever of them Kiri has heard most about: the one the papers named, the one who stood in the fish market, or the one who wrote what they saw.',
  'If not, it comes in the post: to whichever of them spoke for the kneeling dozen at the fish market, if any of them did, and otherwise to whichever of them Kiri has heard most about: the one the papers named, the one who stood in the fish market, or the one who wrote what they saw.');
after(DEPTH, '**They report it afterwards, and not on the night.** The arrests come all the same.',
  '- **They report it, and Shinobu was in the room.** She is taken with the rest, a week after she was freed, and her father is at the causeway gate again with his hat in his hands. Advocate Kagami takes her case a second time, has her home within the week, and does not look at the six in the corridor.', '  ');
swap(DEPTH, '- **Kept back.** No crime: nothing in that room breaks a law. The old man\'s name: nobody says it,',
  'No crime: nothing in that room breaks a law.',
  'No crime: nothing in that room breaks a law. If it is reported, the arrests are made all the same, on suspicion of raising the things, under the statute that tried the old man\'s circle last summer, and the magistrate lets most of the forty go within the fortnight; one schoolteacher is still in the city\'s cells in Chapter Four.');

// ================================================================ Scene 2 · The Counting House
after(DEPTH, 'The permits in the Blue Pigeon\'s drawer were made somewhere. The trail of them runs to a narrow building',
  '(Why now. The permits in the drawer led Inspector Sumida here, and he set a raid for dawn. A raid would give the police the ledgers, and the ledgers lead upward, so on the night before, a gentleman in grey gloves sees to it that there is nothing left to raid. And Mr. Nezu, who keeps Cicada\'s accounts in this building, has come to take them out before the police can.)');
swap(DEPTH, '**Levers.** Three floors, a fire, and not enough hands. A kobold who will not leave his book.',
  'Three floors, a fire, and not enough hands. A kobold who will not leave his book. A clerk with the wrong box. A cellar, and a crest. A newspaper seller.',
  'Three floors, a fire, and not enough hands: the street door, the stair, the ledgers\' floor, the wager room at the top and the cellar, with the outside wall for whoever can climb it. A kobold who will not leave his book. A clerk with the wrong box on the stair. A cellar, and a crest. A newspaper seller at the paper stall on the corner.');

// ================================================================ Scene 3 · The ambush
after(DEPTH, 'Once the six are holding real evidence, a man comes to take it back. He was once a Directorate instructor.',
  '(Why now, and what he comes for. A dozen of his people knelt in a market against his word, and he will not leave anything in the six\'s hands that names them, or any of Cicada\'s people. So he comes once they hold it: the Blue Pigeon\'s booking list, or its drawer of permits; the Counting House\'s ledgers, or Mr. Nezu\'s box; or anything else they carry out of this week with Cicada\'s names in it. A table that holds none of those is not ambushed this week, and he waits.)');
swap(DEPTH, '(He is an enemy who wins, leaves, and comes back, and is worth meeting again.',
  'He has not stood still since.)',
  'He has not stood still since. The next time he comes is the last week of this Book, in the lanes of the Slope, for their guns.)');
after(DEPTH, '**They talk.** He listens to one sentence, and answers it honestly, and takes the evidence anyway.',
  '- **One of them met him in the cold pool at the Tortoise Bath.** That player knows the voice before the mask is off. He knows that they know, and says what he said as he went out of the bath: goodnight, Nine. The fight is no different.', '  ');

// ================================================================ Scene 4 · Pump watch
swap(DEPTH, '(Vetch\'s reason. Whatever is in his book by now:', 'If the book is empty, pump watch does not come this week.)',
  'If the book is empty, pump watch does not come this week. The exercise against the Lance is in it too, under *exercise, by order*, and that alone sends nobody down.)');

// ================================================================ Scene 5 · Sports Day
after(DEPTH, 'One bell rings: Old Salt. It rains on Sports Day, and the whole harbour groans.',
  '(Why now. It is the school\'s, as every Sports Day is, but this year it is run for the people who pay, and the Deputy Director needs it to go well. The thing in the sky is watching too: on the morning of the race the gulls leave the harbour wall, and a set in the stand hisses for no reason anybody can find.)');
after(DEPTH, '**Who else is in it.** Section Four are the favourites, and are perfect for five legs.',
  '*Lark Ibuse,* Kage\'s little cousin, is on Section Eight\'s team, and cheers for Section Nine from her own team\'s slipway. She has the Lance\'s cigarette cards in her pocket and the Navvies\' photographs from the papers, and she wants all six signed before the last leg. Across the quay she shouts "Cousin!" at Kage, who looks at the sea. If one of the six has a cigarette card that Thimble signed on Tuesday, she will trade anything she owns for it.');
after(DEPTH, '*Lark Ibuse,* Kage\'s little cousin, is on Section Eight\'s team,',
  '(The rest of the Duty Lance are in the stand, behind the seven good coats. Silver Heron fires the starting pistol on the second, as he has every year. Gale poses for every camera on the harbour wall, and today the cameras are there. Iron Plum has brought his tea bowls, and Thimble cheers once, out loud, and the whole stand turns to look.)');
swap(DEPTH, '**What goes wrong.** On the last corner a digger from Section Eight, with Ren in it, loses its footing',
  'One of the six is near enough to do something about it, if they have learned how to fall.',
  'One of the six is near enough to do something about it, if they have learned how to fall. If Dreng\'s drill was held on Thursday, the island\'s people on the quay stand still as they were drilled, and the crowd round them does the same, so nobody runs under it. Somebody still has to catch it.');
swap(DEPTH, '*The star:* who noticed that he lost on purpose, and whether they said so to his face.',
  'and whether they said so to his face.', 'and whether they said so to his face. *The quay:* whether it stood still, if Dreng\'s drill was held.');
rowSwap(DEPTH, 'Sports Day', '*the fall:* **caught**; *the star* |', '*the fall:* **caught**; *the star*; *the quay*, if Dreng\'s drill was held |');

// ================================================================ Scene 6 · The Works Yard
swap(DEPTH, '(What these are. The third kind of child, called here Breakers.', 'It learned it by watching your players.)',
  'It learned it by watching your players: on the range on Tuesday, when they played its children against the Lance, and at the harbour on Saturday.)');
after(DEPTH, '**The yard, for you.** Croglang Works stands on the canal behind the harbour, inside the mile.',
  '(The ground, by the canal. The canal is a straight quayed cut off the harbour basin, a quarter of a mile long, which runs along the works\' north-west side and stops in a dead end: it leads nowhere inland. The works\' long sheds stand on its bank, which is the canal wharf, where the slag lies in heaps, and a lane runs down the far bank, on the city side. Its head stops less than a hundred yards short of the works\' gate road, and a fence closes the gap: the way in on foot, and the way the Laughing Stock comes. The other way in is over the water, from the far bank.)');
swap(DEPTH, '**Levers.** Section Four, down in the track. The mill, and its two hundred.',
  'Section Four, down in the track. The mill, and its two hundred. Where to lead three things that want to be somewhere else. A locked shed, and a man with every right to keep it locked.',
  'The gatehouse, with its portraits and its photograph. The rolling mill, and its two hundred. Section Four, down in the crane track. The slag heaps on the canal wharf, the canal fence, and the far bank over the water. Where to lead three things that want to be somewhere else. The east shed, and a man with every right to keep it locked.');

// ================================================================ the ledger
{
  const CARDS = `${ROOT}ledger/cards.md`;
  let t = get(CARDS);
  const add = (id, sec) => {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?told: )([^\\n]*)`);
    if (!re.test(t)) { problems.push(`cards: ${id} has no told`); return; }
    t = t.replace(re, (all, head, told) => (told.split(', ').includes(sec) ? all : `${head}${told}, ${sec}`));
  };
  add('dreng', 'B1.C3.E6');
  for (const id of ['lark', 'kage', 'silver-heron', 'iron-plum', 'gale', 'thimble']) add(id, 'B1.C3.E6.S5');
  add('kagami', 'B1.C3.E6.S1');
  files.set(CARDS, t);
}
{
  const V = `${ROOT}ledger/voices.md`;
  let t = get(V);
  const re = /(\n## V-school · [^\n]*\n(?:[a-z-]+: [^\n]*\n)*?at: )([^\n]*)/;
  if (!re.test(t)) problems.push('voices: V-school has no at');
  else t = t.replace(re, (all, head, at) => (at.includes('B1.C3.E6,') || at.endsWith('B1.C3.E6') ? all : `${head}${at}, B1.C3.E6`));
  files.set(V, t);
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c144-step4.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
