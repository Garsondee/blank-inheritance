// The rewrite, part 30 (25 November; REWRITE.md, C106): Book Two, Chapters 7 and 8, written whole and fresh, to Book
// Two's outline depth (D95), from their sources (S-manako, S-broom, S-croglang, S-hyuck, S-four-caused, S-sleepers,
// S-second-ship, S-shaft, S-call, S-lid and S-mail read whole for their table and six times; S-young-one and S-sap
// held; D81, D114, D130, D138, D163; V-landlord; the record of Book One; scenes/beetle-races.md, read only; facts.md),
// in rewrite-part30.md, with every route by the record (C110). Race three is written in as a scene, and the beetle
// payoff at the grey building. C107 is left open. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part30.md', [
  { name: 'nothing that leans on C107', find: ' The founders who watch it are the ones who come to the six later, because they saw what the six did with very\nlittle.)', to: ')' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part30.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 7 · The Test Pilot\n')) throw new Error('rewrite-part30.md: not Chapter 7');
edit('DEPTH.md', [
  { name: 'Book Two, Chapters 7 and 8, whole', between: ['## Chapter 7 · The Test Pilot', '# Book Three · The Reel'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/plan.md', [
  { name: 'the third beetle race (C90)',
    find: '## F3 · Flashback 3 · The Charter',
    before: `## B2.C7/the-third-beetle-race · The third beetle race
kind: scene
beat: Race three, the night of Founding Day, through the drill hall past the four draped chairs, with the founders in the crowd under their island names (scenes/beetle-races.md, C90).

` },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #28: Book Two\'s last small fills',
    find: 'the players\' words, that somebody will come back for them, as the old hands\' script says.',
    after: `
28. **Book Two's last small fills** (part 30). ◇ all, and none changes a secret. At Founding Day the penny drops for
   the table, and the six can only suspect until the audit. Mr. Pell's new trick is the Home: its lawyers, its register
   and the camps' letters cross his desk. Race three is a scene on Founding Day's night. At the Charter the two are
   beside the four. The young gnoll is told a pilot who used his trick on the Soldier is his best pupil in a century.
   The corner table gathers Book One's six roads to Manako, and he still does not say whether a pilot sits there.
   Close to home uses Visiting Day's names. The grey building's trail runs from Shimazu's cart, the broken scrapyard's
   agent, or Mr. Nezu. The beetle payoff is an infiltration at the grey building. At Down, more than a century of
   blasting, and the six hear the Lid as a word only.` },
]);
