// Abraxas is female (her words, 13 November; facts.md section 6). Part 3 called the demon "it" in Part One, section 5,
// and so did her card and two spine events. A correction fixes the mistake where it is (D78): her name where "she"
// would be unclear beside Anabala, "she" or "her" where it is clear. The rewrite's source text, DEPTH.md, cards.md and
// spine.md. Every change or none, in each file.
import { edit } from './edlib.mjs';

const changes = [
  { name: 'section 5: kept her young', find: 'At first it kept her young. Then she turned the tables.', to: 'At first Abraxas kept her young. Then Anabala turned the tables.' },
  { name: 'section 5: the bracket',
    find: 'Abraxas is a demon, and age means little to it. It kept her young at first; the serum she learned to make, about 4235, took its power away, and made it more desperate. She makes the serum herself, so nobody holds her leash,',
    to: 'Abraxas is a demon, and age means little to her. She kept Anabala young at first; the serum Anabala learned to make, about 4235, took the demon\'s power away, and made Abraxas more desperate. Anabala makes the serum herself, so nobody holds her leash,' },
];
edit('tools/edition/rewrite-part3.md', changes);
edit('DEPTH.md', changes);

edit('ledger/cards.md', [
  { name: 'abraxas card',
    find: 'It kept her young at first; since she learned to make her people\'s serum it has had no power over her, and it is desperate. Only Pippa knew of it at the old table. It comes out at the Starstone.',
    to: 'Abraxas is female. She kept Anabala young at first; since Anabala learned to make her people\'s serum, Abraxas has had no power over her, and is desperate. Only Pippa knew of her at the old table. She comes out at the Starstone.' },
]);

edit('ledger/spine.md', [
  { name: 'E-abraxas', find: 'For about seventy years the demon is in control, and it keeps her young', to: 'For about seventy years the demon is in control, and Abraxas keeps Anabala young' },
  { name: 'E-anabala-turns-tables', find: 'which takes away its power over her.', to: 'which takes away the demon\'s power over her.' },
]);
