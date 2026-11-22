// C64: her question whether the Mind's Eye can cut between its glimpses without the city map, and whether every
// other scene shows the way to the next scene's place. Appended; refuses a number already taken.
// Run once: node tools/edition/c64-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C64 = `## C64 · Can the Mind's Eye cut between its glimpses without the city map, and does every other scene show the way there?
when: 22 Nov 2026
where: the Plot Agent's conversation, a question after the Mind's Eye (C59) and D146
summary: She asked two questions about the system that shows the players travelling between scenes on the city map. Is there an exception for the Mind's Eye, the slideshow of glimpses at the start, so that it can cut from one glimpse to the next without cutting to the city map? And are all the other scenes set up, by default, to show how the players get from the current scene to the next scene's place?
words: 2026-11-22 · the Mind's Eye and the journeys between scenes
did: Answered from the module's code (foundry/book.mjs goLiveTo, core/travel-trigger.mjs needsTravel). The GM Book walks the party across the city map only when the next scene has a place and it differs from the current one; a scene with no place, or at the same place, is cut to straight. Today's opening, From Up Here, has no place, so it already cuts straight to The Road In; the Mind's Eye will do the same if its stages are built with no place, a rule given to the Stagecraft and Scene Agent for when it builds them. Every other scene shows the journey by default once it has its place, and the Map Agent has placed every scene of Book One. A Stagecraft introduction and its top-down fight (D146) should share one place, so that switching between them is a straight cut. One gap reported to her: a party that has split is walked as one marker, because the group-by-group journeys were built for the retired Scene Runner and nothing calls them from the Book.
status: done
`;

const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C64 /m.test(text)) throw new Error('C64 is already in ledger/notes.md: claim another number');
fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${C64}`);
console.log('ledger/notes.md: C64 appended');
