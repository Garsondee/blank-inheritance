// N054, batch 6 of 6 (24 November): who wrote what, taken out of the four sealed sections: E0, the cold open, the
// Mind's Eye and the Road In. Wording only: no fact, name, secret or event changes, so the Boss re-validates each
// with --note N054, as in C94. The labels go and the reasons stay; decision ids stay as citations. Every change or
// none. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

const pairs = [
  // E0 · Induction.
  ["(Yours: no recruit dies unless the player chooses it (D148); levels by milestone only (D147); gear as promotion, with the quartermaster for what nobody stocks (D149); and the adventure's own backgrounds and Lore, picked at the Induction (D150). Mine ◇: that it is a page, read first, as GM Core's session zero",
    "(No recruit dies unless the player chooses it (D148); levels come by milestone only (D147); gear comes as promotion, with the quartermaster for what nobody stocks (D149); and the adventure's own backgrounds and Lore are picked at the Induction (D150). It is a page, read first, as GM Core's session zero"],
  ['(Yours: any people, a made one included (D160). That the doctor tells a hidden recruit privately, at Intake Medicals, that he has seen what they are and will keep it, and that their family knows only of the call (D161). And, from your answers of September, that a hidden player character comes out to the others only when their player chooses, as people coming out of their shells to their friends. Mine ◇: where recruits come from; and which peoples count as made:',
    '(Any people, a made one included (D160). The doctor tells a hidden recruit privately, at Intake Medicals, that he has seen what they are and will keep it, and their family knows only of the call (D161). A hidden player character comes out to the others only when their player chooses, as people coming out of their shells to their friends. Which peoples count as made:'],
  ["(Yours: unique backgrounds and Lore with fun payoffs in the plot, each explained in the terminal, with the adventure's own marked (D150). Mine ◇: which ten, and where each pays.)",
    "(The backgrounds and Lore are unique, with fun payoffs in the plot, each explained in the terminal, and the adventure's own are marked (D150).)"],
  ['(Mine ◇. Each answer is read again.', '(Each answer is read again.'],
  ["(Yours since 22 November (N053): that it is said plainly, and that she is not refusing a call-up, because she answered hers a year ago. She has walked out of a service she was already in. Yours since 23 November (D162): that the Young One took her to the show, which nobody tells the six. Mine ◇: why one pilot leaving brings a whole intake forward; and the counter's answer.)",
    '(It is said plainly (N053): she is not refusing a call-up, because she answered hers a year ago. She has walked out of a service she was already in. The Young One took her to the show, which nobody tells the six (D162).)'],
  // The cold open.
  ['It ends on the discovery of something crucial, and then the story moves to Kurose. Mine: which discovery. I chose this one for four reasons.',
    'It ends on the discovery of something crucial, and then the story moves to Kurose. This discovery is chosen for four reasons.'],
  ['(Yours: a cold open of pure mystery, told by you,', '(A cold open of pure mystery, told by you,'],
  ['(Why the four kept it, even from the council. Mine ◇, waiting for you with Q17. That night', '(Why the four kept it, even from the council, which is still open with Q17. That night'],
  ['the answer is: you will see. Mine ◇. And the opening titles, between this and Scene 1, are yours since 23 November (D165): kept, and made new; their place in the evening is mine.)',
    'the answer is: you will see. The opening titles come between this and Scene 1, kept, and made new (D165).)'],
  // The Mind's Eye.
  ['(Yours since 22 November (D140): a handful of scenes in place of one picture and a speech;', '(A handful of scenes in place of one picture and a speech (D140);'],
  ['and at the end it finds your players, and they begin to act. Mine ◇: which glimpses, in what order, and what each of them keeps back.)',
    'and at the end it finds your players, and they begin to act. Each glimpse below says what it keeps back.)'],
  ['(Yours since 23 November (D166): each glimpse is a full Stagecraft scene,', '(Each glimpse is a full Stagecraft scene (D166),'],
  ['The rhyme is mine, and it teaches the count.', 'The rhyme teaches the count.'],
  ['The catchphrase is yours: the six hear it again', 'The catchphrase comes back: the six hear it again'],
  ['and who the statue is. The word over the gate is mine.)', 'and who the statue is.)'],
  ["(Mine ◇: then the mind's eye rises back", "(Then the mind's eye rises back"],
  // The Road In.
  ['(Yours since 22 November (D132): whose tug. She is one', '(Whose tug (D132): she is one'],
  ['(Mine. The sergeant is called Banba,', '(The sergeant is called Banba,'],
  ['(Mine ◇, for a recruit who is hiding: their glamour', '(For a recruit who is hiding: their glamour'],
  ['and why nobody opens a crate. Mine ◇. The carriers', 'and why nobody opens a crate. The carriers'],
];
edit('DEPTH.md', pairs.map(([find, to], i) => ({ name: `#${i + 1}`, find, to })));
