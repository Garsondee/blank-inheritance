// C108 and D181 (25 November): Nozomi. Ingram left it to us ("You decide. I don't mind. Whatever seems sensible."), and
// the Boss chose a court martial on the island. Her words go to notes.md as C108, the decision to decisions.md as D181;
// the front page's Waiting for you loses its Nozomi question; facts.md moves it from section 9 (only she can settle) to
// section 6 (settled), with the places that change when the rewrite reaches them. Nothing else in DEPTH.md changes yet.
// Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
const decisions = path.join(ROOT, 'ledger/decisions.md');
if (/^## C108 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C108 taken');
if (/^## D181 /m.test(fs.readFileSync(decisions, 'utf8'))) throw new Error('D181 taken');

fs.appendFileSync(notes, `
## C108 · Nozomi: what she faces if taken is ours to decide
when: 25 Nov 2026
where: her answer, through the Boss Agent, to the front page's Waiting for you ("Nozomi, before the Canteen": a court martial or a charge of absence without leave, and before which court) and its brief
summary: She left it to us. The Boss chose a court martial on the island (D181).
words: 2026-11-25 · "You decide. I don't mind. Whatever seems sensible."
status: done
did: D181. The front page's Waiting for you loses the question, and facts.md section 6 holds the answer, with the places that change when the rewrite reaches them.
`);
console.log('ledger/notes.md: C108 appended');

fs.appendFileSync(decisions, `
## D181 · Nozomi, if taken, faces a court martial on the island
says: Nozomi walked out of a service she was already in, so if she is taken she faces a court martial on the island, before officers senior to her own, as Vetch's rule at Assembly says of disobeying a direct order. The provost has her name, and the notice and its small reward stay. The Harbour Court stays the city's court, where Shinobu is tried, and is no longer named for her. Why: it fits a service with a provost and officers; it is her own first instinct in N053 ("That's a court martial isn't it?"); and it gives weight to the six's choice whether to turn her in. The one who said no, the cells in Chapter 4 (if turned in, she is held on the island), the record of Book One and the Canteen (Taka can say what she faces) take it when the rewrite reaches them.
topic: kurose
from: C108
in: P0/the-whole-plot-on-one-page, B1.C2.E4.S3, B1.C4/the-cells, B1/the-record-of-book-one, B1.C1.E1.S10
status: fixed
`);
console.log('ledger/decisions.md: D181 appended');

edit('DEPTH.md', [
  { name: 'Waiting for you: the count', find: '**Waiting for you.** Three questions, each needed by a different time.', to: '**Waiting for you.** Two questions, each needed by a different time.' },
  { name: 'Waiting for you: Nozomi goes',
    between: ['- **Nozomi, before the Canteen.**', '- **Who stays at the rift, before Book Four is written in depth.**'], with: '' },
]);

edit('ledger/facts.md', [
  { name: 'section 6: Nozomi settled',
    find: '| The six are not chosen | Many carry the marker; six of them happened to walk through one door (D96) | her (D96) |',
    after: '\n| Nozomi, if taken | A court martial on the island, before officers senior to her own (Vetch\'s rule at Assembly). The provost has her name; the notice and its small reward stay. The Harbour Court is the city\'s court (Shinobu), not hers. Changes when the rewrite reaches them: The one who said no, its "Turned in" landing and the line "a matter for the Harbour Court" (L5262); the cells in Chapter 4 (held on the island); the record of Book One ("the cells"); the Canteen (Taka can say what she faces) | her word, the Boss\'s choice (C108, D181) |' },
  { name: 'section 9: Nozomi goes',
    between: ['1. **Nozomi.**', '2. **Who stays at the rift in Book Four**'], with: '' },
  { name: 'section 9: renumber rift', find: '2. **Who stays at the rift in Book Four**', to: '1. **Who stays at the rift in Book Four**' },
  { name: 'section 9: renumber dark', find: '3. **What time is like inside the dark**', to: '2. **What time is like inside the dark**' },
]);
