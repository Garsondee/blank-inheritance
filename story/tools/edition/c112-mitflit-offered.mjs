// C112 (25 November): she widened D182. The Induction offers mitflit openly, like any people. D182 is changed in
// place and re-locked (PROTOCOL: the only way through is lock --because), as D78 was at C106. Episode 0 carries it in
// its list of peoples, not as an unplanned route, and the page for the players names it. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C112 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C112 taken');
fs.appendFileSync(notes, `
## C112 · The Induction offers mitflit openly, like any people
when: 25 Nov 2026
where: her word to the Boss Agent after her answer in C111 ("Yes, if they ask")
summary: She has no problem with the Induction offering mitflit as a choice. D182 is widened: mitflit is offered like any other people.
words: 2026-11-25 · "I have no problem with the induction offering Mitflit as a choice."
status: done
did: D182 changed and re-locked. Episode 0 names mitflit among the peoples a recruit can be, and the page for the players says so. The ancestry must now exist before the Induction (bi-a67.66, the Rules Agent's).
`);
console.log('ledger/notes.md: C112 appended');

edit('ledger/decisions.md', [
  { name: 'D182, widened by C112',
    find: '## D182 · A player may play a mitflit if they ask\nsays: A player may play a mitflit if they ask. It is not offered openly at the Induction, so the Induction does not single mitflits out. If one asks,',
    to: '## D182 · A player may play a mitflit, offered at the Induction like any people\nsays: A player may play a mitflit, and the Induction offers it openly, like any other people (C112, widening her first answer, "Yes, if they ask"). If one chooses it,' },
  { name: 'D182: nothing built unless chosen; from C111 and C112',
    find: 'and the Starstone, made for its makers\' children. Nothing is built unless a player asks.\ntopic: table\nfrom: C111',
    to: 'and the Starstone, made for its makers\' children. The ancestry must exist before the Induction; the scenes bend only if a player chooses it.\ntopic: table\nfrom: C111, C112' },
]);

edit('DEPTH.md', [
  { name: 'Episode 0: mitflit among the peoples',
    find: 'A recruit may also be of a made people (Rule · A made recruit).',
    to: 'A recruit may also be of a made people (Rule · A made recruit), or a mitflit, which the terminal offers like any\nother people (D182).' },
  { name: 'Episode 0: what follows for a mitflit',
    find: 'A people that was born and changed afterwards keeps the mother\'s\nline it was born with.)',
    to: 'A people that was born and changed afterwards keeps the mother\'s\nline it was born with. A mitflit recruit is built from the Rules Agent\'s ancestry, and the scenes that carry one in\nthe intake bend for them: the marker in full, the city\'s treatment, Evangeline and Pip seeing one of their own, and\nthe Starstone (D182).)' },
  { name: 'Episode 0: no longer an unplanned route',
    find: '\n- **A player asks to play a mitflit.** Yes (D182). Nothing on the page or in the terminal offers it, so ask nothing\n  of the others. The Rules Agent builds the ancestry, and the scenes that carry a mitflit in the intake bend for them:\n  the marker in full, the city\'s treatment, Evangeline and Pip seeing one of their own, and the Starstone. Write it in\n  the record of the six.)',
    to: ')' },
  { name: 'The page for the players: mitflits',
    find: '- **Who you can be.** Any people in the books, the made peoples too, like the android.',
    to: '- **Who you can be.** Any people in the books, the made peoples too, like the android, and the mitflits of Kurose\'s\n  hills.' },
]);

// The bracket's closing mark, left on a line of its own by the removal above.
edit('DEPTH.md', [{ name: 'the bracket closes on its last line', find: 'questions then. Their letter is waiting for them.\n)', to: 'questions then. Their letter is waiting for them.)' }]);
