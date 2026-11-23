// E0's edition, a repair found in the read-back: the Saucer Family's payoff said that Visiting Day's question about
// a great-grandmother was "theirs to answer", which would hand one recruit the marker's road before Book Two
// (S-marker: the table learns it at the Gathering; at Home, nothing more is said). It is theirs to ask. Every change
// or none. Run once: node tools/edition/e0-saucer-fix.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: "the Saucer Family's payoff: the question is theirs to ask, never to answer",
    find: "at Home, Visiting Day's question about a great-grandmother is theirs to answer |",
    to: "at Home, Visiting Day's question about a great-grandmother is theirs to ask, at a table that has always left a saucer out |",
  },
]);
