// N054, batch 5 of 6 (24 November): who wrote what, taken out of Books Two to Five and the closing pages. The labels
// go and the reasons stay; decision ids stay as citations; what people say is theirs. The red team's line under Still
// to build is changed in all four Books together. The closing section "Yours, and mine" is removed: every item in it
// is told in the story itself (checked: the camps' name for Anabala in Chapter 5, the Sprats' book of fish in
// Episode Three, the ten objections in ledger/RUN-LOG.md), and who decided what is kept in the ledger. Its last line,
// the story's own close, stays. Every change or none: worked out in memory, each anchor found exactly once, the
// sweep counted, the file written once. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import { ROOT, lf, wordsRe, writeSafe } from './edlib.mjs';

const file = `${ROOT}DEPTH.md`;
let text = lf(fs.readFileSync(file, 'utf8'));
const problems = [];

const pairs = [
  ["(Yours, D125: that it has gone rogue, that the doctor does not know where it is, and that the group has to discover it. Yours, D128: where. It lives under the roof of Sarenrae's temple on the hill, beside the temple line's last stop. Mine ◇: a loft full of paper among her one-armed images, with its kite tied off under the eaves, and the trail laid in Book One:",
    "(It has gone rogue, the doctor does not know where it is, and the group has to discover it (D125). Where: under the roof of Sarenrae's temple on the hill, beside the temple line's last stop (D128), in a loft full of paper among her one-armed images, with its kite tied off under the eaves. The trail is laid in Book One:"],
  ['(Yours: that the hand gives the six a quest by an elaborate game of charades.', '(The hand gives the six a quest by an elaborate game of charades.'],
  ['(Mine. Seventeen days of reading', '(Seventeen days of reading'],
  ["(Yours: Baldwin's way with mitflits, and the protection promised to the elders, which is what wins them. Mine: the Home, the lawyers, the register as the Home's list, and that the best of those it takes are moved on, quietly, to his workshops.",
    "(Baldwin's way with mitflits, and the protection promised to the elders, is what wins them. The Home keeps the register as its list, and the best of those it takes are moved on, quietly, to his workshops."],
  ['(Yours: the years, the bad feeling, that it cannot be proved, and how hard it is to hear. Mine: what else the six can get out of her here. Ask Anabala',
    '(The years, the bad feeling, that it cannot be proved, and how hard it is to hear. What else the six can get out of her here: ask Anabala'],
  ['(Mine: how she comes to be there. If she was freed', '(How she comes to be there: if she was freed'],
  ['(Yours: that the Starstone may suit this better than a lump in a museum. Mine: how the two are squared. The lump stays,',
    '(The Starstone may suit this better than a lump in a museum, and the two are squared: the lump stays,'],
  ['(Yours: that by now he carries it himself.', '(By now he carries it himself.'],
  ['Mine: why he still courts the six. A ship wants a crew,', 'Why he still courts the six: a ship wants a crew,'],
  ['(Mine: what the penny is. Every polite request', '(What the penny is: every polite request'],
  ['(Yours since 22 November (D130). The penny drops for Mr. Ibuki too,', '(The penny drops for Mr. Ibuki too (D130),'],
  ['(Yours: the nun who got away, and the day in court she was meant to have. Mine: that it comes here, behind closed doors, and that her sworn statement is sealed with everything else.',
    '(The nun who got away has the day in court she was meant to have here, behind closed doors, and her sworn statement is sealed with everything else.'],
  ['(Yours: the custom, and that there are quests in it. Mine: that one is played here, and how. It is the one evening',
    '(The custom has quests in it, and one is played here. It is the one evening'],
  ['and it is the one I would protect.', 'and it is the one to protect.'],
  ['(Mine: the choice in it. Shut the works,', '(The choice in it: shut the works,'],
  ['(Mine: the fitter. She is not shocked.', '(The fitter is not shocked.'],
  ["and then as Book One did. ◇ The mind's eye goes round a city that has two kinds", "and then as Book One did. The mind's eye goes round a city that has two kinds"],
  ["**Mr. Ibuki's curse** (yours, C83; the timing is open).", "**Mr. Ibuki's curse** (C83; the timing is open)."],
  ['(Yours since 22 November (D130). The paper that proves the broom is', '(The paper that proves the broom (D130) is'],
  ['(Yours since 22 November (D136): nothing gets out of Anabala here.', '(Nothing gets out of Anabala here (D136).'],
  ['(Mine ◇, for D127. His no is the truth, and it proves nothing.', '(His no is the truth (D127), and it proves nothing.'],
  ["As Book One did. ◇ The mind's eye goes round a city that knows there is a ship", "As Book One did. The mind's eye goes round a city that knows there is a ship"],
  ['(Yours: what he offers, what he wants, and what he threatens with. He thinks', '(What he offers, what he wants, and what he threatens with: he thinks'],
  ['(Mine: the four stages, and which threads close them. They are one way to make a single fight the end of many things, which is what you asked for. Change any of them.)',
    '(The four stages, and which threads close them, are one way to make a single fight the end of many things, as was asked for. Any of them can change.)'],
  ['(Mine: the Bargain. Minkai gave the Rock', '(The Bargain: Minkai gave the Rock'],
  ['(Yours since 22 November (D130): the mayor\'s plan is the lifeboat of Book One,', "(The mayor's plan is the lifeboat of Book One (D130),"],
  ['(Yours since 22 November (D132). The day the cat gets wet.', '(The day the cat gets wet (D132).'],
  ['(Yours: who goes with her, and what she tells them. Mine: that she saw the rift coming and kept quiet. It makes her', '(She saw the rift coming and kept quiet. It makes her'],
  ['This is the Book you have told me not to imagine too closely.', 'This is the Book that is not to be imagined too closely yet.'],
  ["As Book One did. ◇ The mind's eye goes round the city that held", "As Book One did. The mind's eye goes round the city that held"],
  ['(Yours: that the missing eyes cripple her and do not stop her, that she sets out at once to steal or cobble together a way to see, that it is a crime out there, and that this is what the six chase. And that there is no bargain to be had with her: the six could not sensibly trust her, and she would never put herself aboard their ship. Mine: the three kinds of theft, and that the six carry',
    '(The missing eyes cripple her and do not stop her: she sets out at once to steal or cobble together a way to see, it is a crime out there, and this is what the six chase. And there is no bargain to be had with her: the six could not sensibly trust her, and she would never put herself aboard their ship. There are three kinds of theft, and the six carry'],
  ["Where the makers' home is, and what is wrong there, is yours.", "Where the makers' home is, and what is wrong there, is still to be written."],
  ['One thing I would have them learn there,', 'One thing they should learn there,'],
  ['and both are yours. They are in outline,', 'and both are still to be written. They are in outline,'],
  ['(Yours: that the six collect the Starstone, by a Test that is our own.', "(The six collect the Starstone, by a Test that is the adventure's own."],
  ['Two things I would keep.', 'Two things to keep.'],
  ["and it is not mine to guess.)", "and it is the players' to make.)"],
  ['(Yours since 22 November (D136, D141, D142): Anabala goes with them,', '(Anabala goes with them (D136, D141, D142),'],
  ['(Yours: that the city was taken and not destroyed, that your six walk into a rift and find it, and that its people can tell them what they saw. Mine: where it falls. I have put it here because the Memory is what finds the place,',
    '(The city was taken and not destroyed, your six walk into a rift and find it, and its people can tell them what they saw. It falls here because the Memory is what finds the place,'],
  ['(Yours: a people pushed about', '(A people pushed about'],
];
pairs.forEach(([find, to], i) => {
  const hits = [...text.matchAll(wordsRe(find))];
  if (hits.length !== 1) { problems.push(`#${i + 1}: found ${hits.length} times: "${find.slice(0, 70)}"`); return; }
  text = text.slice(0, hits[0].index) + to + text.slice(hits[0].index + hits[0][0].length);
});

// The red team's line, in all four Books.
const red = wordsRe('(Mine: what the red team of 16 November found thin in this Book and is still open.');
const reds = (text.match(red) || []).length;
if (reds !== 4) problems.push(`the red team's line: found ${reds} times, wanted 4`);
text = text.replace(red, '(What the red team of 16 November found thin in this Book and is still open.');

// "Yours, and mine", removed; the story's last line stays.
const a = text.indexOf('## Yours, and mine\n');
const b = text.indexOf('Every date here is kept in `ledger/spine.md`, where it is checked. This was the story.', a);
if (a < 0 || b < 0 || text.indexOf('## ', a + 3) < b) problems.push('"Yours, and mine": the section, or its last line, was not found as expected');
else text = text.slice(0, a) + text.slice(b);

if (problems.length) { console.error(`STOPPED. DEPTH.md was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, text);
console.log(`DEPTH.md: ${pairs.length} changes, the red team's line four times, and "Yours, and mine" removed.`);
