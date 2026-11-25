// D174 and REWRITE.md: when an idea in Kept for later is written as a scene, its entry says where, and stays as the
// record of the idea. Her words in both entries are untouched. Kamo-ya and the first beetle race were written in at
// part 14 (C109). Every change or none.
import { edit } from './edlib.mjs';
edit('DEPTH.md', [
  { name: 'Kamo-ya: where its scene is',
    find: '`scenes/B1-kamo-ya.md`, and the ledger holds C84 and C85.',
    to: '`scenes/B1-kamo-ya.md`, and the ledger holds C84 and C85. Its scene is now in Book One, Chapter 2: Liberty in the\nfortnight: Kamo-ya.' },
  { name: 'Beetle racing: where its scene is',
    find: '`scenes/beetle-races.md`, and the ledger holds C89 and C90.',
    to: '`scenes/beetle-races.md`, and the ledger holds C89 and C90. Race one is now in Book One, Chapter 2: Liberty in the\nfortnight: the beetle race. Races two and three, and the payoff, wait for Book Two.' },
]);
