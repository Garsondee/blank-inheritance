// Intake Medicals, H12's rider (24 November, the Book Agent's question): a made recruit who refuses. The form has
// already told the doctor, and a made recruit carries no marker, so he counts them as known: the made line shows,
// and no refusal is written. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the gallery: a made recruit who refuses',
    find: 'as in *T. Four of five. The fifth is made. One declined.* Read with no roll.',
    to: 'as in *T. Four of five. The fifth is made. One declined.* A made recruit who refuses has told him already, on the form, so the made line shows and no refusal is written: *T. Five of five. The sixth is made.* Read with no roll.' },
]);
