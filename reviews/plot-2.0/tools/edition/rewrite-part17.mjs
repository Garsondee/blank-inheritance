// The rewrite, part 17 (25 November; REWRITE.md, C106): Episode Four's opening and Scenes 1 to 4, the Day Board to a
// hearing for Shinobu, written whole and fresh from their sources (D162, D181, D182; Nozomi's and Shinobu's briefs,
// read whole; the cards and voices of Auntie Chalk, Drago, Brother Nine, Sumida, Banba, Hori, Taka, Reika, Hanae, the
// Young One, Mr. Kudo, Kagami and Dreng; facts.md sections 4 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and
// KINGMAKER.md, C114), in rewrite-part17.md, with every earlier landing carried forward (C110). D181 lands at the one
// who said no. The sweep's findings here: Nozomi's court (L5262), the Ninth Hour's forty (L5194), and Shinobu's
// charge (L3670 against L5303; facts.md section 8 #4), which also fixes the Canteen's radio line. Scenes 5 to 8 are
// part 18. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part17.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Episode Four · Recorded, and Not Counted\n')) throw new Error('rewrite-part17.md: not Episode Four');
edit('DEPTH.md', [
  { name: 'Episode Four, opening to Scene 4, whole', between: ['## Episode Four · Recorded, and Not Counted', '### Scene 5 · The painter'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'the Canteen\'s radio: held without a hearing (facts.md section 8 #4)',
    find: 'a father trying not to shout about a daughter who has been held for three weeks\nwithout a charge.',
    to: 'a father trying not to shout about a daughter who has been held for three weeks\nwithout a hearing.' },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #15: Episode Four\'s first small fills',
    find: 'The Sprats turn only on the machine that\n   struck, and look for a breath at whoever signals.',
    after: `
15. **Episode Four's small fills, Scenes 1 to 4** (part 17). ◇ all, and none changes a secret. Drago's side bet, a
   week's pay, that something comes on the next nought and the island fires first. Auntie Chalk's favour, a job card
   with no tenth taken. The lighterman's tiller. Taken in, Nozomi stops the tram, hands the ticket punch to the
   driver and walks; she will not come back of her own accord ("I would have to say that I was wrong, and I was not");
   she gave the lens back; her night tram pass. Shinobu was held three weeks without a hearing, then charged. A
   mitflit may not attest in the Harbour Court, having no standing there. Dreng sounds the first tone in court if
   asked. Mr. Kudo's book of ferry tickets; Shinobu's paper cone.` },
]);
