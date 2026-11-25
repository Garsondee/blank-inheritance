// The rewrite, part 9 (25 November; REWRITE.md, C106): Chapter 1's opening, the cold open, and Scenes 1 to 3 of
// Episode One, written whole and fresh from their sources (D128, D130, D132, D135, D138, D140, D160 to D163, D165 to
// D167, D182, the scenes' working files, the voices, ledger/facts.md), in rewrite-part9.md, with every scene's routes
// thought through (C110). All four are live and sealed: their meaning is kept, and what is new is listed for her
// (her rule of 24 November, "Seals still guard meaning, not wording"). And C113, her plan for the week between the
// Induction and the first evening, with a line for it in Episode 0. Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C113 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C113 taken');
fs.appendFileSync(notes, `
## C113 · The Induction comes a week before the first evening, and the week is for bending the story to the six
when: 25 Nov 2026
where: her word to the Boss Agent, during the rewrite of Episode One
summary: The players do the Induction, the Session 0, a week before the adventure starts: they talk about their characters, ask about the set-up and put their characters into the system. That gives a full week to look at the characters and make the adventure work around the six who were made.
words: 2026-11-25 · "Something to bear in mind. The plan is to get players to do Induction a week before the adventure starts. It's the Session 0 - it gives players a chance to talk about their characters, ask questions about the setup and put their characters into the system. That means we have a full week to look at their characters and try to make the adventure work around the player characters we have. That's the plan."
status: open
did: Each scene is written for any six, and marks where it bends for the real ones (a background's payoff, a person they know, a made recruit, a mitflit) and how. The bending itself happens in the week after the Induction (bi-a67.67), from the record of the six, which Episode 0's landings keep complete. Episode 0 says so. Closed when that week's bending is done.
`);
console.log('ledger/notes.md: C113 appended');

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part9.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 1\n')) throw new Error('rewrite-part9.md: not Chapter 1\'s opening');

edit('DEPTH.md', [
  { name: 'Chapter 1\'s opening to Scene 3, whole', between: ['## Chapter 1\n\n## Episode One', '### Scene 4 · Assembly'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'Episode 0: the week after (C113)',
    find: 'Your\ntwo new players have your help at the terminal, and nobody needs to know the rules to finish a recruit.',
    to: 'Your\ntwo new players have your help at the terminal, and nobody needs to know the rules to finish a recruit.\n\n(The week after. The Induction comes a week before the first evening of play (C113). In that week you read the record\nof the six, and bend the opening scenes to the six who were made: their backgrounds\' payoffs, the people they\nalready know, a made recruit, a mitflit. Each scene of Book One marks where it bends, and how, so that the week is\nspent choosing, and not writing.)' },
]);
