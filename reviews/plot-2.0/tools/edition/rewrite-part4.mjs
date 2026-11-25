// The rewrite, part 4 (25 November; REWRITE.md, C106): Part One, sections 6 to 8, written whole from their sources
// (the spine's events told in P1.6 to P1.8; S-keeper, S-witness, S-taken-live, S-four-caused; D08, D36 to D42, D102,
// D108, D163; the cards of Baldwin, the four, the two, the nun, Regina Key, Peregrine and Inicrium; her words on
// Baldwin of 13 November; ledger/facts.md), in rewrite-part4.md. The sweep's findings here: the ore left as a maybe
// (L520), Baldwin's leap to whose ship it was (L553), twenty bells "silent" (L668), the two fixed as mages (L689,
// against D163), the reading of the names overstated (L716), "nobody now alive can say why" (L719), the old canon
// cited (L727), and source notes in the plot (L592 and the battery's bracket). "Probably the least redeemable" (L566)
// stays: it is her own phrase. Two small settlements go to facts.md section 8. Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part4.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## 6. A lord with his hand on a stone · 3850 to 4720\n')) throw new Error('rewrite-part4.md: not sections 6 to 8');
edit('DEPTH.md', [
  { name: 'Part One, sections 6 to 8, whole', between: ['## 6. A lord with his hand on a stone', '## 9. '], with: text.replace(/\s+$/, '\n\n') },
]);

edit('ledger/facts.md', [
  { name: 'section 8: the ore and the tale',
    find: 'every stop on her trail is a chance to meet her face to face, and the words "and bargain" go.',
    after: `
8. **What the ore is** (L520, "Most likely"). Inicrium grows in the ground near a buried ship: the dark metal that
   threads the Rock, and like the Rock it drinks magic. So the Baldwins' fortune was dug out of the first ship's roots.
   Told as fact in Part One, section 6.
9. **How Baldwin knew whose ship it was** (L553, a leap). The tablet showed only something from the stars. He joined it
   to three things he had grown up beside: the clan's gift, an ore no other hills held, and the tale that small blue
   people tell only among themselves, that their people came from the stars (Part One, section 4: telling it aloud
   got them hurt). He was the first with a reason to believe it ◇.` },
]);
