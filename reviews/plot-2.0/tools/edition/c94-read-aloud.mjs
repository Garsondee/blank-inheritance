// C94 (24 November): the Book Agent's read-aloud pass (READ-ALOUD.md, her standing job for it) mirrored into
// DEPTH.md. The pairs in c94-read-aloud.json were taken from `git diff -- canon/book/e0 canon/book/b1c1e1`: each old
// line found once in DEPTH.md, and replaced by the Book's new line. The page for the players keeps its bold labels.
// Three are fitted by hand: the cold open's cut ("He closes his hand on it.", which told Steve what his gnoll does);
// the lorry, which DEPTH tells in the third person; and the ferry's breakwater, which DEPTH tells as "they".
// Not mirrored: the Mind's Eye close, the five roads' opening and the train, which DEPTH words for the GM, not
// aloud. No fact, name, secret or event changes.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const pairs = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/edition/c94-read-aloud.json'), 'utf8'));
edit('DEPTH.md', pairs.map((p, i) => ({ name: `${p.from} #${i + 1}`, find: p.find, to: p.to })));

const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C94 /m.test(text)) throw new Error('C94 taken');
fs.appendFileSync(file, `
## C94 · The Book Agent's read-aloud pass, mirrored into DEPTH.md
when: 24 Nov 2026
where: the Book Agent's first pass under her standing job (reviews/plot-2.0/READ-ALOUD.md), on the 15 live Book pages of the induction, the cold open, the Mind's Eye and the Road In, passed to the Plot Agent to mirror
summary: Prose and spoken-word changes to what she reads aloud: shorter sentences, the subject first, nothing that reads wrong spoken. No fact, name, secret or event changed. One cut touches a beat: the cold open loses "He closes his hand on it.", which told Steve what his gnoll does at the moment the page leaves it to him.
words: none of hers: the Book Agent's pass, under her standing job
did: DEPTH.md, ${pairs.length} lines: the page for the players (ten items, labels kept), the cold open's cut, the Mind's Eye (dawn, morning, late morning, afternoon, evening, night), the lorry (fitted to the third person), the tram and the ferry's breakwater. Not mirrored, because DEPTH words them for the GM and the Book turned them into read-aloud: the Mind's Eye close, the five roads' opening, the ferry's and the train's first lines, the train's told line, and the round-the-table questions. The pairs are kept in tools/edition/c94-read-aloud.json. From now on my read-aloud drafts pass through the Book Agent before the Book.
status: done
`);
console.log('ledger/notes.md: C94 appended');
