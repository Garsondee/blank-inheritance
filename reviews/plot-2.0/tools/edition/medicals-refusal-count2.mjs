// Intake Medicals, H12's rider, a read-back fix (24 November): the made recruit's line follows the count tested
// ("the sixth", or "the fifth"). Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the made line follows the count',
    find: 'then *The sixth is made* for a made recruit and *One declined* for a refusal,',
    to: 'then a line for a made recruit (*The sixth is made*, or the fifth, by that count) and *One declined* for a refusal,' },
]);
