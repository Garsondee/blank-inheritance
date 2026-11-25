// The rewrite, part 22 (25 November; REWRITE.md, C106): Chapter 4's opening, the ready room, the discredited papers,
// the cells, the scrapyard and the reopening rally, written whole and fresh from their sources (the briefs of Nozomi,
// Hanae, the Young One, Kage, Kessel, Oshiro, Shimazu, Mrs. Sen, the mayor, Mr. Ibuki, Whistle Sanza, Yuu, Shinobu,
// Rand and Manako, read whole; D162, D181, D182; V-young-one, V-four, V-mayor, V-rand, V-manako, V-sumida; Episode
// One's Clue · What irregular means; the broom's table; the gallery's Rule · The allowance and Rule · Found and taken;
// facts.md, whose section 3 corrects Section Four's "two years"; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and
// KINGMAKER.md, C114), in rewrite-part22.md, with every landing carried forward (C110). The cells are now two, the
// city's and the island's, and Nozomi's place in them is D181's; the Young One's answer pays part 19's promise; Wren
// is Wren. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part22.md', [
  { name: 'the one who said no', find: 'Everything that turning her in would have cost (part of the one who said no) is paid now.', to: 'Everything that turning her in would have cost, in the one who said no, is paid now.' },
  { name: 'Ibuki, the works', find: 'Croglang Works. The same firm whose yard they cleared last week.', to: 'Croglang Works. The same firm whose workers they brought out last week.' },
  { name: 'the script, without its makers', find: 'A mitflit recruit (D182) can read the script, as Pip can, and need not\nsay so; what it says is a promise, and it is addressed to them.', to: 'A mitflit recruit (D182) can read the script, as Pip can, and need not\nsay so: it is a promise, made long ago to the people of a lord\'s workshop, that somebody would come back for them.\nIt does not say who made it.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part22.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 4 · Irregular\n')) throw new Error('rewrite-part22.md: not Chapter 4');
edit('DEPTH.md', [
  { name: 'Chapter 4, its opening to the reopening rally, whole', between: ['## Chapter 4 · Irregular', '### The booking office'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #20: Chapter 4\'s first small fills',
    find: 'day, the refits in the first days of Chapter 4.',
    after: `
20. **Chapter 4's first small fills** (part 22). ◇ all, and none changes a secret. Nozomi's court martial, if she was
   turned in, is set for the week after the anniversary; if not, the provost's notice is on the Duty Section's board,
   theirs to serve. The island's cells are behind the provost's office, and the visitors' book shows Hanae and Lance
   Six every evening. The Young One's question in the ready room, and his checkable lie, the hiring hall: the trail's
   sixth sign, paying part 19's promise. Kage's line is four weeks against a year and more. If the market ran, the
   mayor reopens it anyway. The Lance's maps and drill; the instrument makers' barometer and crystal set; Manako's
   signed offprint; Yuu's brush; Hirata's notebook; the city's bounty on rigs; Shimazu's rebuilt parts; the
   households' thanks; the mayor's gilt scissors. A mitflit recruit reads the old hands' script as a promise, without
   its makers' names, and is not in Mrs. Sen's book.` },
]);
