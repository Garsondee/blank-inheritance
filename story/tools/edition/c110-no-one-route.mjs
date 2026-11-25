// C110 (25 November): no scene assumes one route. Her words, through the Boss Agent; REWRITE.md's entry (the Boss,
// f104b377) sets the standard for every scene from Book One on, and a separate pass after the rewrite.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C110 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C110 taken');
fs.appendFileSync(notes, `
## C110 · No scene assumes one route: every natural resolution is covered, and ripples forward
when: 25 Nov 2026
where: her message to the Boss Agent during the rewrite of DEPTH.md (REWRITE.md, C106), asking for a separate pass over the content
summary: The fear she names: a scene that has natural alternative ways to conclude, or to resolve its threads, but is written as if the players take only one route. Every scene should cover the range of ways the players might resolve it or its challenges, describe each outcome consistently, and let that decision ripple forward through the scene.
words: 2026-11-25 · "Also, a separate pass we might want to make over the content. "What assumptions are we making about the player's choices?" - I'll try and be clearer by naming the fear I want to avoid. What if a scene has natural alternative ways to conclude it or resolve threads within it but the scene is written to assume the players only take one route. Do we cover a range of ways in which the players might resolve a scene or resolve a challenge and do we describe the outcomes in a consistent way with that decision rippling forwards through the scene?"
status: open
did: REWRITE.md's "No scene assumes one route": for every scene from Book One on, list the natural ways its challenges and threads can be resolved, including ones the scene did not plan; make its landings cover them, told the same way everywhere; make each landing ripple forward, through the scene, into later scenes and into the record of Book One. Each part's report has a line on it. Closed after the separate pass that a fresh reader makes when the rewrite is done.
`);
console.log('ledger/notes.md: C110 appended');
