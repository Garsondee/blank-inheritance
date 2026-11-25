// Intake Medicals, H12's rider (24 November, the QA Agent's carry): the gallery's handout and the card's handout
// named only the two fixed notes. With a refusal the count can be any number, so both state the scene's rule.
// Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the gallery: the note, by its rule',
    find: 'or, if one recruit is made, *T. Five of six. The sixth is made. Keep them together. Talk to me before anyone talks to them. S.* Read with no roll.',
    to: 'or, if one recruit is made, *T. Five of six. The sixth is made. Keep them together. Talk to me before anyone talks to them. S.* Any other count follows the scene\'s rule: how many came back irregular, of how many he tested, then *The sixth is made* for a made recruit and *One declined* for a refusal, as in *T. Four of five. The fifth is made. One declined.* Read with no roll.' },
  { name: 'the card: what the note does',
    find: 'A mystery: who T. and S. are, and what six of six (or five of six) means.',
    to: 'A mystery: who T. and S. are, and what its count (six of six, or another) means.' },
]);
