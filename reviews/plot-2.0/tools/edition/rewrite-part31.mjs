// The rewrite, part 31 (25 November; REWRITE.md, C106): Book Three · The Reel, written whole and fresh, to its outline
// depth (D95), from its sources (S-broom, S-sap, S-nobu, S-lid, S-research, S-watcher, S-envoy, S-mother, S-croglang,
// S-taken-live, S-arm, S-gifts, S-young-one, S-list, S-founders and S-sleepers read whole for their table and six
// times; S-evangeline, S-benefactor, S-weapons-hold and S-azlant held; S-ibuki-curse and S-ibuki-free, whose timing is
// hers and open; D81, D124, D127, D130, D136, D162, D168, D170, D172, D173; the Young One's whole record; the records of
// Books One and Two; facts.md and the spine), in rewrite-part31.md, by route (C110). C107 is left open. Every change or
// none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part31.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# Book Three · The Reel\n')) throw new Error('rewrite-part31.md: not Book Three');
edit('DEPTH.md', [
  { name: 'Book Three, whole', between: ['# Book Three · The Reel', '# Book Four · The Promise Comes Due'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #29: Book Three\'s small fills',
    find: 'At Down, more than a century of\n   blasting, and the six hear the Lid as a word only.',
    after: `
29. **Book Three's small fills** (part 31). ◇ all, and none changes a secret. Nozomi is found by her road: the night
   tram, the island's prison, or a far posting. The Young One's machine is the one nobody woke, or a seventh. The Lance
   is asked to fire in this Book. Ibuki's book of promises is honest unless his curse is already lifted, which only he
   knows. A mitflit recruit is asked by both sides of the strike. The fitter can be caught copying the four's notes,
   with an innocent reading; caught, the theft falls to Rand's archive (D170). If the six close the Glass Shoal on order,
   Rand stays inside until Book Four. Rand's archive holds the surveyors' notebooks, if the four took them. The six
   learn who the four founders are at the list. The Young One is sorry for the man, not for the cause. The mitflit in
   the vault is Pip, a mitflit recruit, or Anabala. The cradle's seals were checked every day since the founders laid
   it there.` },
]);
