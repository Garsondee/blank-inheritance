// The rewrite, part 29 (25 November; REWRITE.md, C106): Book Two's preamble, Chapter 5 and Chapter 6 to Flashback 2,
// written whole and fresh, to Book Two's outline depth (D95), from their sources (the record of Book One, by route;
// S-arm, S-gen-two, S-marker, S-manako, S-broom, S-young-one, S-sap, S-watcher and S-envoy read for their times; D18,
// D19, D110, D125, D128, D140, D160, D181, D182; scenes/beetle-races.md, read only; GM-CORE.md direction 13 as ruled;
// facts.md), in rewrite-part29.md, with no one route assumed (C110). Race two of the beetle races is written in as a
// scene (scenes/beetle-races.md, hers, B, C90), and the plan has its record. C107 is left open. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part29.md', [
  { name: 'the script and the promise', find: 'A mitflit recruit who read that script in\nBook One will hear their own words come back, said by people they have played.)', to: 'If a mitflit recruit read that script in\nBook One, it said that somebody would come back for them, so whatever words the four choose, they promise that: the\nwords are the players\', and the promise is the script\'s.)' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part29.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# Book Two · The Big Leagues\n')) throw new Error('rewrite-part29.md: not Book Two');
edit('DEPTH.md', [
  { name: 'Book Two, its preamble to Flashback 2, whole', between: ['# Book Two · The Big Leagues', '## Chapter 7 · The Test Pilot'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/plan.md', [
  { name: 'the second beetle race (C90)',
    find: '## B2.C6/two-small-things · Two small things\nkind: scene\n',
    after: `
## B2.C6/the-second-beetle-race · The second beetle race
kind: scene
beat: Race two, on the island, in the week of the sky full of eyes: bigger, with a rival section, an inspection, and a team of mitflits from the Gathering who are already the right size (scenes/beetle-races.md, C90).
` },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #27: Book Two\'s first small fills',
    find: 'The record is for the GM alone, and nothing on it is read\n   aloud.',
    after: `
27. **Book Two's first small fills** (part 29). ◇ all, and none changes a secret. Kamo is seen home, tanned, in the
   opening's mind's eye. Nozomi's court martial sits in Book Two's first week if she was taken; what it rules is the
   table's (dismissal, the island's prison, or a reprimand and a far posting), and she keeps the Young One's secret.
   Momo draws her part on a napkin, and it is nothing Golarion makes. The Young One walks the machine nobody woke once,
   at dusk, alone. The mitflits greet a made recruit politely, not as family, and fuss over a mitflit recruit. Race two
   is a scene of Chapter 6. Pip, or a child from the camps, tells Gauntlight. The four's promise at Gauntlight is, in
   the players' words, that somebody will come back for them, as the old hands' script says.` },
]);
