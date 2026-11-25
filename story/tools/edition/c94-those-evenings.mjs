// C94, a rider (24 November): the Boss's catch, through the Book Agent. On the page for the players, "How long",
// "them" reached back to "years" when read aloud. Wording only.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'How long: those evenings',
    find: 'Book One is twenty to forty of them.',
    to: 'Book One is twenty to forty of those evenings.' },
]);
const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8');
const from = 'From now on my read-aloud drafts pass through the Book Agent before the Book.';
const i = t.indexOf('## C94 ');
if (i < 0 || t.indexOf(from, i) < 0) throw new Error('C94 did line not found');
fs.writeFileSync(file, t.slice(0, i) + t.slice(i).replace(from, () => from + ' Rider, the Boss\'s catch: on the page for the players, "Book One is twenty to forty of them" became "of those evenings", because aloud "them" reached back to "years".'));
console.log('ledger/notes.md: C94 rider');
