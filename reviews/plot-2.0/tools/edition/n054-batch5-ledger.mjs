// N054, batch 5's ledger rider (24 November): D127 named "Yours, and mine" among the sections that carry it. That
// section is gone (its "When Manako lies, and for whom" was a list of who wrote what); the scenes that carry D127
// are still named. Every change or none.
import { edit } from './edlib.mjs';

edit('ledger/decisions.md', [
  { name: 'D127: in', find: 'B2.C7/the-corner-table, B3.C12/the-empty-cradle, P3/yours-and-mine', to: 'B2.C7/the-corner-table, B3.C12/the-empty-cradle' },
]);
