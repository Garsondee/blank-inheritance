// C49, step 5: D132 names only the parts of DEPTH.md that it changed. The mayor's lifeboat was left as it was:
// the twenty years on the waterfront are in the tug yard. Run: node tools/edition/c49-in.mjs
import { edit } from './edlib.mjs';

edit('ledger/decisions.md', [
  {
    name: 'D132: where it is written',
    find: 'in: B1.C1.E1.S2, B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8, B1/the-count-book, B1/faces-in-the-crowd, B1/the-mayors-lifeboat, B1/the-record-of-book-one, B4.C15/the-city-empties',
    to: 'in: B1.C1.E1.S2, B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8, B1/the-count-book, B1/faces-in-the-crowd, B1/the-record-of-book-one, B4.C15/the-city-empties, V-jiro, S-crates',
  },
]);
