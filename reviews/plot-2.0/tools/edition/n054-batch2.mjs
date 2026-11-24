// N054, batch 2 of 6 (24 November): who wrote what, taken out of How Book One is built (the shape, liberty, the
// broom, the lifeboat, the people of Book One and its stars, who is from here, faces in the crowd, the gallery).
// The labels go and the reasons stay; decision ids stay as citations. The page for the players' own "yours" (the
// player's recruit, their hour, their choice) is not attribution, and stays. E0's two marks wait for batch 6, with
// the sealed sections. Every change or none: all of it is worked out in memory, each anchor found exactly once and
// each sweep counted, and the file is written once. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import { ROOT, lf, wordsRe, writeSafe } from './edlib.mjs';

const file = `${ROOT}DEPTH.md`;
let text = lf(fs.readFileSync(file, 'utf8'));
const problems = [];

const pairs = [
  // The shape.
  ["Yours: the whole adventure should not run much past four to five years; your table misses about five weeks a year; it took about thirteen months over a published adventure of four levels; and you once guessed that an evening would get a third to two thirds of the way through Episode One. Mine: the arithmetic, and it is rough.",
    "The whole adventure should not run much past four to five years; your table misses about five weeks a year; it took about thirteen months over a published adventure of four levels; and by the table's own guess an evening gets a third to two thirds of the way through Episode One. The arithmetic is rough."],
  ['By your guess about Episode One,', 'By that guess about Episode One,'],
  // Liberty, and the haunts.
  ["(Yours: that a part of each day is the players' own, and that the party should split, so that each player has a little time alone; that it should feel less like a typical D&D adventure and more like people who are really trying to live in the city; that a night out can give a benefit to the dice, somebody's better opinion, a bit of role-play, or a problem that the player invents and then solves; that most nights are only the city, and about three in ten are the plot in disguise; and that it is written for however many come. Mine: the word liberty, the ten places in The haunts of Kurose, and how all of it is run.)",
    "(What it rests on: a part of each day is the players' own, and the party should split, so that each player has a little time alone; it should feel less like a typical D&D adventure and more like people who are really trying to live in the city; a night out can give a benefit to the dice, somebody's better opinion, a bit of role-play, or a problem that the player invents and then solves; most nights are only the city, and about three in ten are the plot in disguise; and it is written for however many come. The word liberty, the ten places in The haunts of Kurose, and how all of it is run are built on that.)"],
  ["(Yours, from your notes about the old night rests and the old haunts: the rumour rule;", '(From the old notes about the night rests and the haunts: the rumour rule;'],
  ['and fights in the mind\'s eye, in which an enemy may surrender. Mine: how each of them is used here.)', "and fights in the mind's eye, in which an enemy may surrender. Each of them is used here.)"],
  // The landlord's broom, and the mayor's lifeboat.
  ['(Yours: that Baldwin comes back to the world as a crime boss in Kurose, and that the six can be set up to do his work against Cicada. Mine: that the raids are how.',
    '(Baldwin comes back to the world as a crime boss in Kurose, and the six can be set up to do his work against Cicada. The raids are how.'],
  ["(Yours since 22 November (D130): the two of them, as a recurring pair, and the lifeboat, with the deal with the Salt Dogs. Mine, and new here: the half of the plan that waits on Vetch's desk in Book Four.",
    "(The two of them, as a recurring pair, and the lifeboat, with the deal with the Salt Dogs (D130). New here: the half of the plan that waits on Vetch's desk in Book Four."],
  // The people of Book One.
  ['The ones marked with a star, or with ◇, are mine. Most of them are not human,', 'Most of them are not human,'],
  // Who is from here, and who is hiding.
  ['(Yours: that the peoples of the Pathfinder books are of this world, that those of the Starfinder books are hiding who they are, and that your players can find them out; and that the cast should lean away from human, so that Kurose feels like a world of fantasy and science fiction (D126). Mine: everything else here, and every ancestry in these chapters that your notes did not give.)',
    '(The peoples of the Pathfinder books are of this world, those of the Starfinder books are hiding who they are, and your players can find them out; and the cast leans away from human, so that Kurose feels like a world of fantasy and science fiction (D126).)'],
  // Faces in the crowd.
  ["All of it is mine (◇), from your note asking for it (C40), and any of it can be struck. Dry Jiro's ties to Nib and to Tama are yours since 22 November (D132).",
    "They answer a note that asked for them (C40), and Dry Jiro's ties to Nib and to Tama come from D132."],
  ['(New, and mine. The gap was the six\'s own year:', "(New. The gap was the six's own year:"],
  ['Mine, as a seed for that Book, and nothing more.)', 'It is a seed for that Book, and nothing more.)'],
  ['(New, and mine. The Ninth Hour had no face,', '(New. The Ninth Hour had no face,'],
  // The gallery: the labels that are more than a mark.
  ["(Mine ◇, the way the mechanics are written (D139, D143): everything", '(The way the mechanics are written (D139, D143): everything'],
  ['(Mine ◇, all of its words: the narrative half by the Plot Agent, and how deadly, levels, talking, hero points, gear and the machine by the Paizo Rules and Mechanics Agent.)\n\n**Handout · The letter.**', '**Handout · The letter.**'],
  ["(◇ *Look back*, without *at your friends*, so that whom he looks back at, the three or all five, is Steve's to choose: waiting for you, `FOUNDERS.md` section 11.6.)",
    "(Waiting for you, in `FOUNDERS.md` section 11.6: *Look back*, without *at your friends*, so that whom he looks back at, the three or all five, is Steve's to choose.)"],
];
pairs.forEach(([find, to], i) => {
  const hits = [...text.matchAll(wordsRe(find))];
  if (hits.length !== 1) { problems.push(`#${i + 1}: found ${hits.length} times: "${find.slice(0, 70)}"`); return; }
  text = text.slice(0, hits[0].index) + to + text.slice(hits[0].index + hits[0][0].length);
});

// The stars and the diamonds that are only marks, swept section by section, each count checked.
const sweep = (from, to, rules) => {
  const a = text.indexOf(from), b = text.indexOf(to, a + 1);
  if (a < 0 || b < 0) { problems.push(`sweep: "${from}" to "${to}" not found`); return; }
  let block = text.slice(a, b);
  for (const [re, by, want] of rules) {
    const n = (block.match(re) || []).length;
    if (n !== want) problems.push(`sweep ${from}: ${re} found ${n} times, wanted ${want}`);
    block = block.replace(re, by);
  }
  text = text.slice(0, a) + block + text.slice(b);
};
sweep('### The people of Book One', '### Who is from here, and who is hiding', [
  [/ ★/g, '', 26],
  [/ ◇/g, '', 4],
]);
sweep('### The gallery', '### How a scene is written here', [
  [/, ◇\)/g, ')', 4],
  [/ \(◇\)/g, '', 9],
  [/◇ /g, '', 22],
]);

if (problems.length) { console.error(`STOPPED. DEPTH.md was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, text);
console.log(`DEPTH.md: ${pairs.length} changes and two sweeps made.`);
