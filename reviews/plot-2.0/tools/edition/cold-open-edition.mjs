// The cold open, stage 3: its edition (23 November), from scenes/B1.C1.E1-cold-open-first-light.md. The order of
// the first evening (D159, D165), the two wording fixes (H1, H2), Steve's fallback (H3), the landing read again
// (H4), the reason the four kept the bead (finding 6, mine, waiting for her with Q17), the names at the table
// (finding 7), the two's amnesia (D163), and the mechanics card, with Steve's lines in the gallery. Q17 stays open,
// so the bead and its two alternatives stay as written. Every change or none. Archive DEPTH.md first.
// Run once: node tools/edition/cold-open-edition.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: 'the order of the first evening, and before anybody plays their recruit (D159, H1)',
    find: 'Before anybody has met their recruit, the table is shown one picture. Nobody is told where it is, or when.',
    to: 'The first evening begins on the From Up Here painting: the bay, the city under its mountains, and the island on its causeway, on the screen while the table gathers, and nobody is told that it is part of the story. When everybody is in, the screen leaves Kurose. Before anybody plays their recruit, the table is shown one picture. Nobody is told where it is, or when.',
  },
  {
    name: 'the two, and their amnesia (D163)',
    find: 'The other two stand a little apart, in borrowed coats, and keep looking at their own hands.',
    after: '\n\n(The two came out of the rift at noon the day before, with a sort of amnesia (D163): it is why they keep looking at their own hands. Nothing about them rests on who they are until you have asked their players.)',
  },
  {
    name: "Steve's five lines, a handout, and if he is not there (H3)",
    find: 'He may do it however he likes, and he may add one thing of his own.',
    to: "He may do it however he likes, and he may add one thing of his own (Handout · Steve's five lines). If Steve is not at the table, you tell the gnoll yourself, and nobody adds a thing.",
  },
  {
    name: 'into the titles and Scene 1, whose first words are the wireless (D159, D165, H2)',
    find: 'Then you begin Scene 1, and its first words are that a rift opened two hundred years ago on the far side of the world, and four heroes closed it.',
    to: 'Then the opening titles play, and Scene 1 begins: the mind\'s eye comes back to the From Up Here painting, and the first words anybody says in it come from every kitchen wireless: two hundred years since a rift opened on the far side of the world, and four heroes closed it.',
  },
  {
    name: 'why the four kept the bead, waiting for her (finding 6)',
    find: 'The worst test pilot on the island has it sewn into the lining of his coat.)',
    after: "\n\n(Why the four kept it, even from the council. Mine ◇, waiting for you with Q17. That night the council decided to tell nobody that the taken were alive, because nobody else could ever be reached. A door to thousands of living people is the one thing that silence could not survive: the council, or the church, would have had it destroyed, because Pharasma's highest clergy believe that a rift unmakes souls. So the four kept it, and said nothing, for the day the door could be opened. It is the first secret they keep from the people who keep secrets.)",
  },
  {
    name: 'the landing, read again (H4), and the names at the table (finding 7)',
    find: '- **Landings.** *What he added.* Write it down. It is true from now on.',
    to: '- **Landings.** *What he added.* Write it down. It is true from now on, and it is read again in Flashback 8, and wherever the bead is next seen.',
  },
  {
    name: 'the names at the table, the opening titles, and the card',
    find: '- **Cannot happen.** Nobody is named. Nobody says what the bead is, or where this is. The two who stand apart are not explained.',
    after: "\n\n(Four of your players will know their old characters by their shapes, and one of them may say a name aloud. It costs little: the founders are famous, and the mind's eye keeps their names back for effect, not as a secret. Ask your old players beforehand to keep the names to themselves if they can, and let it go if they cannot. If a new player asks who they are, the answer is: you will see. Mine ◇. And the opening titles, between this and Scene 1, are yours since 23 November (D165): kept, and made new; their place in the evening is mine.)\n\n**The mechanics.** An arrival, told by the GM · level 8 · PF2E · six players\n\n- **Handout · Steve's five lines.** Before the evening, to Steve alone, on a private screen.\n  - **What it does.** A key: the gnoll's few moments, which Steve plays, and what he adds is true from then on.\n- **Knows · The old players.** The four old players know their own characters on the rim by their shapes, with no roll; they keep the names to themselves if they can.\n- **Pays.** Nothing in the rules. The cold open pays wonder, and one old player's moment.",
  },
  {
    name: "the gallery: Steve's five lines",
    find: '### How a scene is written here',
    before: "**Handout · Steve's five lines.** For Steve alone, before the first evening: in Foundry a journal page that only his user can see, or a whisper, never the shared screen. Its words: *Go down. Find what is left of it. Pick it up. Look back at your friends. Put it in your coat.* (◇ *Look back*, without *at your friends*, so that whom he looks back at, the three or all five, is Steve's to choose: waiting for you, `FOUNDERS.md` section 11.6.)\n\n",
  },
]);
