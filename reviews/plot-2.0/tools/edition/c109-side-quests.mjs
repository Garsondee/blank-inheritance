// C109 (25 November): Kamo-ya and the beetle races are to be written into DEPTH.md as the rewrite reaches them, not
// left as stub ideas. Her words, through the Boss Agent; REWRITE.md's entry (the Boss, 14864875) says where each goes.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C109 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C109 taken');
fs.appendFileSync(notes, `
## C109 · Kamo-ya and the beetle races go into DEPTH.md as the rewrite reaches them
when: 25 Nov 2026
where: her question to the Boss Agent, during the rewrite of DEPTH.md (REWRITE.md, C106)
summary: Write the duck-themed shop (Kamo-ya, scenes/B1-kamo-ya.md, C84 to C88) and the beetle races (scenes/beetle-races.md, C89, C90) into DEPTH.md, not leave them as stub ideas.
words: 2026-11-25 · "Something to consider as you go through, have we added the scenes around Beetle Racing and the Duck Themed store to the DEPTH.md yet or not? Ideally we should add those in too instead of just leaving them as stub ideas."
status: open
did: REWRITE.md's "The parts, in order" says where each goes: Kamo-ya as a full liberty scene in Book One, Chapter 2, The Fortnight; race one there as a full scene, race two in Book Two, Chapter 6, the payoff at the end of the shaft arc. Their facts go to ledger/facts.md first, the Map Agent sites the shop, open questions go to Waiting for you, and Kept for later says where each went (D174). Closed when both are written in.
`);
console.log('ledger/notes.md: C109 appended');
