// The rewrite, part 8 (25 November; REWRITE.md, C106): The mayor's lifeboat, written whole and fresh from its sources
// (D130, the cards and voices of the mayor and Mr. Ibuki, S-ibuki-curse, the broom, scenes/B1-kamo-ya.md), in
// rewrite-part8-lifeboat.md, with every road the secret can take (C110). The people of Book One, Who is from here,
// Faces in the crowd, the gallery and How a scene is written here were read whole against every person's card and
// voice and the gallery's own decisions, and held; each change to them below is a finding of the sweep or of that
// reading. And C111 and D182, her answer on playing a mitflit, with its place in Episode 0's routes.
// Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
const decisions = path.join(ROOT, 'ledger/decisions.md');
if (/^## C111 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C111 taken');
if (/^## D182 /m.test(fs.readFileSync(decisions, 'utf8'))) throw new Error('D182 taken');
fs.appendFileSync(notes, `
## C111 · A player may play a mitflit, if they ask
when: 25 Nov 2026
where: her answer, through the Boss Agent, to "Can a player choose to play a mitflit?", raised by the rewrite of Episode 0 (part 7): D160's "any people in the books" does not settle it, since the books have no mitflit for players
summary: Yes, if they ask. It is not offered openly at the Induction, and it is not NPCs only.
words: 2026-11-25 · she pressed "Yes, if they ask" (the other choices shown: "offered openly at the Induction", "no, NPCs only")
status: done
did: D182, and a line in Episode 0's routes. The Boss filed bi-a67.66 for the ancestry, in case a player asks before the Induction.
`);
console.log('ledger/notes.md: C111 appended');

fs.appendFileSync(decisions, `
## D182 · A player may play a mitflit if they ask
says: A player may play a mitflit if they ask. It is not offered openly at the Induction, so the Induction does not single mitflits out. If one asks, the Rules Agent builds a mitflit ancestry for players within its ruling (Small, humanoid, darkvision, no fey or gremlin traits), and the Plot Agent bends the scenes that carry it: the marker in full, which wakes the Gen Two machines (D97); the city's treatment, served last and the saucer; Evangeline and Pip seeing one of their own in the intake; and the Starstone, made for its makers' children. Nothing is built unless a player asks.
topic: table
from: C111
in: E0, pending
status: fixed
`);
console.log('ledger/decisions.md: D182 appended');

const lifeboat = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part8-lifeboat.md'), 'utf8').replace(/\r\n/g, '\n');
if (!lifeboat.startsWith("### The mayor's lifeboat\n")) throw new Error('rewrite-part8-lifeboat.md: not the lifeboat');

edit('DEPTH.md', [
  { name: 'The mayor\'s lifeboat, whole', between: ["### The mayor's lifeboat", '### The people of Book One'], with: lifeboat.replace(/\s+$/, '\n\n') },

  // Episode 0's routes: D182.
  { name: 'Episode 0: a player asks to play a mitflit (D182)',
    find: '- **A player cannot come tonight.** Make their recruit with them before the first evening of play, and ask the four\n  questions then. Their letter is waiting for them.)',
    to: '- **A player cannot come tonight.** Make their recruit with them before the first evening of play, and ask the four\n  questions then. Their letter is waiting for them.\n- **A player asks to play a mitflit.** Yes (D182). Nothing on the page or in the terminal offers it, so ask nothing\n  of the others. The Rules Agent builds the ancestry, and the scenes that carry a mitflit in the intake bend for them:\n  the marker in full, the city\'s treatment, Evangeline and Pip seeing one of their own, and the Starstone. Write it in\n  the record of the six.)' },

  // The people of Book One.
  { name: 'L2136: Vetch wants the promotion too (As Discussed, L3897)',
    find: '| Section Officer Vetch | Petty, frightened, and never right on the merits | Two more years, and his pension |',
    to: '| Section Officer Vetch | Petty, frightened, and never right on the merits | Two more years, his pension, and the promotion he has waited for |' },

  // Faces in the crowd.
  { name: 'Faces: no edition language, and her note named once',
    find: 'The people in these chapters who had no names, and four who are new. Each has a people, a way of being, and a\nreason to be in a room with somebody else, because a crowd is remembered by its quarrels. They answer a note that\nasked for them (C40), and Dry Jiro\'s ties to Nib and to Tama come from D132.',
    to: 'The people in these chapters who would otherwise have no names. Each has a people, a way of being, and a reason to\nbe in a room with somebody else, because a crowd is remembered by its quarrels (C40). Dry Jiro\'s ties to Nib and to\nTama are D132.' },
  { name: 'L2242: Sachi seen by the doctor, not his screen (facts.md section 7, D161)',
    find: 'Doctor Mordant\'s screen\nfound her out in its first week, and he has said nothing, and will not.',
    to: 'Doctor Mordant saw\nwhat she is the first time she came to Medical, as he sees every hidden person, and he has said nothing, and will\nnot.' },
  { name: 'L2286: no edition language',
    find: '(New. The gap was the six\'s own year: nobody of their age who is neither on their side nor against them.',
    to: '(Why Section Eight. Without it the six would have nobody of their own year who is neither on their side nor\nagainst them.' },
  { name: 'L2332: no edition language',
    find: '(New. The Ninth Hour had no face, and it is one of the three companies in the side streets of Bell Street.',
    to: '(Why he has a face. The Ninth Hour is one of the three companies in the side streets of Bell Street.' },

  // The gallery.
  { name: 'Rule · Promotion: the Induction, not a session',
    find: '- **At Session 0.** Each recruit has 150 credits,',
    to: '- **At the Induction.** Each recruit has 150 credits,' },
  { name: 'Rule · A made recruit: the Induction, not a session',
    find: 'if the player asks the GM a week before Session 0.',
    to: 'if the player asks the GM a week before the Induction.' },
  { name: 'Rule · The record of the six: Episode 0\'s new landings (part 7, C110) and D182',
    find: '- **Their answers.** Road in; who is home; hope and fear; why they report on Moonday next.',
    to: '- **Their answers.** Road in; who is home; hope and fear; why they report on Moonday next. A question left blank\n  tonight is asked at their first liberty.\n- **Who they know.** Anybody in the city they already know, and any tie between two of the six.' },
  { name: 'Rule · The record of the six: who, with a mitflit',
    find: '- **Who.** Name; people, and whether hidden (with their tell) or made.',
    to: '- **Who.** Name; people, and whether hidden (with their tell), made, or a mitflit (D182).' },
  { name: 'L2490: an open proposal left inside a handout',
    find: ' (Waiting for you, in `FOUNDERS.md` section 11.6: *Look back*,\nwithout *at your friends*, so that whom he looks back at, the three or all five, is Steve\'s to choose.)',
    to: '' },
  { name: 'L2643: Brack, in her own voice ("never: take a side")',
    find: '**Person · Hulda Brack.** The minotaur woman who runs the machine shop, the one adult with no agenda. Starts\nindifferent.',
    to: '**Person · Hulda Brack.** The minotaur woman who runs the machine shop, who takes no side, and wants only\nmachines that come home. Starts indifferent.' },
  { name: 'The seasick knight: her card now exists',
    find: 'A freelance off the ferry, bound for the hiring hall. She has no card yet. Starts\nindifferent.',
    to: 'A freelance off the ferry, bound for the hiring hall (card `seasick-knight`). Starts\nindifferent.' },
]);

edit('ledger/cards.md', [
  { name: 'brack: in her own voice',
    find: 'is: The minotaur woman who runs the machine shop. The one adult with no agenda.',
    to: 'is: The minotaur woman who runs the machine shop. She takes no side, and wants only machines that come home.' },
  { name: 'the seasick knight\'s card (rule 8)',
    find: '## saba · Saba',
    before: '## seasick-knight · The seasick knight\nkind: person\nnames: the seasick knight\nis: A freelance knight off the ferry on the first morning, bound for the hiring hall, seasick at the rail, who asks which way the end of the world is. Not Dame Ottoline Marsh. Kindness to a seasick stranger makes her a face who nods to the six at the Day Board.\n\n' },
]);
