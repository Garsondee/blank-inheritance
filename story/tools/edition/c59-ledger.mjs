// C59, step 1: the ledger first, for D140 (the opening as the start of a show), D141 (only Pippa knew of Abraxas),
// D142 (the demon kept Anabala young until her serum took its power), and the first lines of D135 and D136.
// Every change or none, file by file. Run once: node tools/edition/c59-ledger.mjs
import { edit } from './edlib.mjs';

edit('ledger/plan.md', [
  {
    name: 'cold open: what the table hears next',
    find: 'Then the speech begins: four heroes closed it.',
    to: 'Then the city\'s own voice, on the morning wireless: four heroes closed it.',
  },
  {
    name: 'Scene 1: The Mind\'s Eye',
    find: '## B1.C1.E1.S1 · Scene 1 · From Up Here\nkind: scene\nkey: yes\nbeat: Before anyone plays, the table is told what every child in Kurose knows: a rift, four heroes, a goddess\'s arm, twenty bells, and last spring\'s nineteen.',
    to: '## B1.C1.E1.S1 · Scene 1 · The Mind\'s Eye\nkind: scene\nkey: yes\nbeat: Before anyone plays, the mind\'s eye goes round the city for a day, as a show begins: the count at dawn, the goddess\'s arm, the mayor\'s rally, the Day Board, the Harbour Gnoll, an open window. Then it finds the six.',
  },
]);

edit('ledger/spine.md', [
  {
    name: 'E-abraxas: what it leaves',
    find: 'what: Anabala becomes the host of Abraxas, a demon who feeds on knowledge. For about seventy years the demon is in control\nleaves: It is why she has lived so long',
    to: 'what: Anabala becomes the host of Abraxas, a demon who feeds on knowledge. For about seventy years the demon is in control, and it keeps her young\nleaves: Her youth, at first. Only Pippa knew of the demon at the old table, and it was never revealed there (D141)',
  },
  {
    name: 'E-anabala-turns-tables: the serum',
    find: 'what: Anabala turns the tables on the demon. They have had an uneasy alliance ever since\nmark: ◆ · ◇ the year',
    to: 'what: Anabala turns the tables on the demon: she works out how to make her people\'s life-elongation serum, which takes away its power over her. From then on she is young by her own hand. They have had an uneasy alliance ever since, and the demon is more desperate\nleaves: A demon with a reason to want the Starstone (D136)\nmark: ◆ · ◆ D142, the serum and the desperation · ◇ the year, and that the serum is how she turned the tables',
  },
]);

edit('ledger/cards.md', [
  {
    name: 'abraxas: young, then the serum',
    find: 'is: A demon that feeds on knowledge, carried by Anabala in an uneasy alliance since about 4235.',
    to: 'is: A demon that feeds on knowledge, carried by Anabala since about 4165, in an uneasy alliance since about 4235. It kept her young at first; since she learned to make her people\'s serum it has had no power over her, and it is desperate. Only Pippa knew of it at the old table. It comes out at the Starstone.',
  },
  {
    name: 'rupiah: his nights',
    find: 'He is the administrator, and the stern boss:',
    to: 'He is the administrator, and the stern boss, and at night, incognito, he plays his instrument in the city:',
  },
]);

edit('ledger/corrections.md', [
  {
    name: 'X-demon-life and X-demon-known',
    find: '## X-proof-minutes · The two at the Proof were strangers',
    before: '## X-demon-life · The demon kept Anabala young only until her serum\nbad: and Anabala has her demon | demon[^.]{0,80}why she has lived so long | price of her long life | free of the demon[^.]{0,40}and old\nwhy: D142. A demon does not age. It kept her young at first; then she worked out how to make her people\'s life-elongation serum, which took its power away, and made it more desperate.\n\n## X-demon-known · Only Pippa knew of Abraxas\nbad: (old players|four of your players) (know|knew|will know)[^.]{0,40}(demon|Abraxas) | (demon|Abraxas)[^.]{0,60}(your|her) (four )?old players (know|knew)\nwhy: D141. Abraxas was meant to be revealed in the original adventure and never was. Only Pippa knew.\n\n',
  },
]);
