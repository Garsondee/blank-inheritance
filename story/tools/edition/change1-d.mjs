// Step 3's change 1 (D183), step D, 25 November 2026: the descriptions written for Ingram in the five live scenes'
// working files point to the scene in DEPTH.md, and keep only what DEPTH.md does not hold: how each stage changed
// the scene and why, how it is built, what it rests on, the verdict, what is still open, and where to look.
//
// Before anything went, every clause of every paragraph that goes was found in DEPTH.md (an audit by shared words,
// and every weak clause read by hand). The one clause DEPTH.md does not hold, that the Induction is played at a meta
// place, the landing, is kept. What stays is word for word as it was; the "Where it stands" tables, the seal
// records, the proofs and the live checks are not touched. Kamo-ya and the beetle races are dated records of how an
// idea was made, whose headers already point to DEPTH.md; Assembly has no description yet.
//
// Also: PROTOCOL section 15, step 5 says the same for every scene to come; and V-day-board's knows says what the
// hall knows only where it is true (C71, a correction, not a pass: as-of stays R3).
// Every change in a file or none.
import { edit, wrap } from './edlib.mjs';

const KEPT = 'What is kept here is only what `DEPTH.md` does not hold (thinned on 25 November, D183).';
const point = (text) => `${wrap(`${text} ${KEPT}`)}\n\n`;

edit('scenes/E0.md', [
  { name: 'E0: what the Induction is',
    between: ['**What the Induction is now.**', '**What changed, and why.**'],
    with: point('**What the Induction is:** in `DEPTH.md`, E0 · Episode 0 · Induction, with Book One\'s gallery for the page for the players, the letter and the house rules. It is played at a meta place: the landing, your From Up Here painting.') },
  { name: 'E0: the numbers',
    between: ['**The numbers.** 150 credits', '**In Foundry.**'],
    with: `${wrap('**The numbers:** in `DEPTH.md`, the gallery\'s house rules (Gear), Rule · Promotion (with Kit Issue) and Rule · The allowance.')}\n\n` },
  { name: 'E0: my small decisions, by name only',
    find: 'Which peoples count as made: built or grown rather than born (the android, the leshy, an automaton or a poppet if built); a people born and changed afterwards keeps its mother\'s line. Where recruits come from: Kurose and the country round it, or anywhere, as a resident. The letter\'s printed date: the 27th of Pharast, two weeks after Moonday next. And the letter\'s words, and the ten backgrounds.',
    to: wrap('**My small decisions, for you to strike.** Which peoples count as made; where recruits come from; the letter\'s printed date; and the letter\'s words, and the ten backgrounds. Each is in `DEPTH.md` as I decided it.').replace('**My small decisions, for you to strike.** ', '') },
]);

edit('scenes/B1.C1.E1-cold-open-first-light.md', [
  { name: 'Cold open: what the table sees, the rim, Steve\'s moment, what you know',
    between: ['**What the table sees and hears.** The first evening begins', '**What it pays later.**'],
    with: point('**The scene:** in `DEPTH.md`, Cold open · First light (B1.C1.E1/cold-open-first-light): what the table sees and hears, who stands on the rim, Steve\'s moment, and what you know and the table does not.') },
]);

edit('scenes/B1.C1.E1.S1.md', [
  { name: 'S1: what it is, the six glimpses, the people, your moments, the close, the count',
    between: ['**What it is.** About twenty minutes on the first evening', '**How it is built.** No stage picture'],
    with: point('**The scene:** in `DEPTH.md`, B1.C1.E1.S1 · Scene 1 · The Mind\'s Eye: what it is, the six glimpses, the people, your moments as GM, the close, what the table sees that the recruits don\'t, and the count (Rule · The count).') },
]);

edit('scenes/B1.C1.E1.S2.md', [
  { name: 'S2: what it is',
    between: ['**What it is.** About twenty minutes on the first morning', '**Choosing the road.**'],
    with: point('**The scene:** in `DEPTH.md`, B1.C1.E1.S2 · Scene 2 · The Road In: what it is, the five roads and who is on them, the causeway gate, what you know and the table does not, and what it pays later.') },
  { name: 'S2: the roads, the gate, what you know, what it pays',
    between: ['**The five roads, and who is on them.**', '**How it is built.** Every screen'],
    with: '' },
]);

edit('scenes/B1.C1.E1.S3.md', [
  { name: 'S3: what it is now, what it puts in front of them, what the GM knows',
    between: ['**What it is now.** The first morning, straight after the Road In.', '**What each stage changed, and why.**'],
    with: point('**The scene:** in `DEPTH.md`, B1.C1.E1.S3 · Scene 3 · Intake Medicals, with the gallery for Doctor Mordant and for the note on the desk: what it is now, what it puts in front of the players, and what the GM knows and the table does not.') },
]);

const STEP5 = '5. **The in-depth description.** A report written to be read on its own: what the scene is now, from the ground up (who is there, what they want, what they do, and what it puts in front of the players); what changed in each pass, and why; the checklist\'s verdict, question by question; the numbers for six; what it has in Foundry, and what is still asked of whom; what is still hers to decide, each with its brief; and where to look in the reader. It is kept in the scene\'s file too';
edit('ledger/PROTOCOL.md', [
  { name: 'Section 15, step 5: the description kept in the scene\'s file points to DEPTH.md',
    find: `${STEP5}.`,
    to: wrap(`${STEP5}, thinned (D183): there it points to the scene in \`DEPTH.md\` for what the scene is, and keeps only what \`DEPTH.md\` does not hold.`, '   ') },
]);

edit('ledger/voices.md', [
  { name: 'V-day-board knows: the charge, only where it is true (C71)',
    find: '*If they went:* That thirty of them charged one, and that it followed them into a crowd.',
    to: '*If they went:* That thirty of them charged one, and that it followed them into a crowd, unless the six were on the waterfront and the knight was their friend: then one shout hauled her company back, and it made a fence between the thing and the crowd.' },
]);
