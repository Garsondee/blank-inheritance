// C106's sweep (25 November), the cold open: every person in it, read against their story. Nobody is flattened: the
// four are shapes on a rim, one played by Steve, and the two are their players' own, explained by nothing (D163,
// D75). Two things contradicted the record, and are mended: Q17 and Q18, which the cold open and the front page still
// called open, were settled by D167 (the bead, and why the four kept it) and D163 (a sort of amnesia). The cold open
// is sealed; C106 is the note. Every change or none. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the cold open: Q17 settled',
    find: '(Why the four kept it, even from the council. Q17 is still open on it. That night',
    to: '(Why the four kept it, even from the council (D167). That night' },
  { name: 'the front page: the two questions settled',
    find: '**Waiting for you.** Two questions. Each is told in full where it sits, with the reasons for the advice.',
    to: '**Settled since.** The two questions this page once kept for you are answered, and each is told in full where it sits.' },
  { name: 'Q17',
    find: '- **Q17 · Which discovery the cold open ends on.** As written, it ends on the bead in the crater. The other ways are the brass crest unbolted on the morning after Whale Night, or the jar in a young chemist\'s laboratory, forty-two years ago. The advice is the bead. See the Cold open, in Episode One.',
    to: '- **Q17 · Which discovery the cold open ends on.** The bead in the crater, and why the four kept it (D167). See the Cold open, in Episode One.' },
  { name: 'Q18',
    find: '- **Q18 · Whether the two come out of the rift with their memories.** If they remember, their players build that past. If they remember nothing, on sheets that you make, who they were becomes a mystery of their own. The advice is to ask the two players, leaning to nothing. See Flashback 1, the Proof.',
    to: '- **Q18 · Whether the two come out of the rift with their memories.** With a sort of amnesia, and their memories come back slowly; their classes are their players\' choice (D163). See Flashback 1, the Proof.' },
]);
