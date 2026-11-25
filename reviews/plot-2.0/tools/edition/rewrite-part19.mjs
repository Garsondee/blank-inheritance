// The rewrite, part 19 (25 November; REWRITE.md, C106): Chapter 3's opening, the refit, the test pilot's school, the
// people who pay and the Blue Pigeon, written whole and fresh from their sources (the briefs of Rupiah, Hyuck, Suzume
// and Kiri, read whole; D135, D181, D182; the voices of the third day; FRAME-SCALE.md step 7, the Rules Agent's
// ruling on changing a Frame at a level mark, bi-a67.36.18; the gallery's Rule · The allowance, Rule · Found and taken
// and Rule · A made recruit; The landlord's broom; facts.md sections 2, 3 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md
// and KINGMAKER.md, C114), in rewrite-part19.md, with every landing carried forward (C110). The refit is the level
// mark's; a Frame can be changed there; the school answers whichever machines the six took and whichever way the
// third day went; the Blue Pigeon's landings are the broom's three words. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part19.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 3 · Retrofit\n')) throw new Error('rewrite-part19.md: not Chapter 3\'s opening');
edit('DEPTH.md', [
  { name: 'Chapter 3, its opening to the Blue Pigeon, whole', between: ['## Chapter 3 · Retrofit', '### Kiri\'s card, and her show'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #17: Chapter 3\'s first small fills',
    find: 'box at level 4 holds a memento for each, the Quartermaster\'s to make.',
    after: `
17. **Chapter 3's first small fills** (part 19). ◇ all, and none changes a secret. The trail's fifth sign: the Young
   One knows the six's names and streets, from Cicada, and blames the cigarette cards. If they obeyed, this week is
   the island-wide refit Brack promised, and Section Four's diggers are in the next bay. Gifts in the shop: a load of
   munitions, a crew chief's gift, the fitter's tool roll for whoever she signs at night, a Lance pilot's signed
   gloves. The Test Pilot's falls for vehicles and the helicopter; he knows a hidden recruit by smell, never gets a
   mitflit's name wrong, and gives a dented flight helmet, a bottle that mends and a tin of paint. The benefactors
   have paid since the island was poured; the third day was not three weeks before; the delegation meets the six in
   the officers' mess; Mr. Croglang's hamper holds one thing that one recruit needed; the exact questioner gives a
   card. The elf plays his instrument in the Blue Pigeon's band at night (D135), the instrument yours to choose, and
   Suzume knows and never sells it. The third answer takes the crates as well, and one holds a lens; a raid's
   strongbox brings the city's reward; Suzume's card; the Pigeons keep a cloakroom for hidden people; a mitflit
   recruit walks into the back room unseen.` },
]);
