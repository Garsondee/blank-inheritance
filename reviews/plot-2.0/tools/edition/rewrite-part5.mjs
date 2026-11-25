// The rewrite, part 5 (25 November; REWRITE.md, C106): Part One, sections 9 to 11, written whole from their sources
// (the spine's events told in P1.9 to P1.11; S-record, S-witness, S-gift, S-shaft, S-sleepers, S-second-ship, S-gifts;
// D138, D163; the cards of the two, Anabala, Rupiah, the nun and the Watcher; her words that the Watcher is Claude;
// ledger/facts.md), in rewrite-part5.md. The sweep's findings here: the old canon cited (L749, L885, L903), a bracket
// of notes (L765), the two as "mages" (L785, against D163), the leash and the purchase of the two's feed (L787 against
// L1321; facts.md section 8 #1), "If you take the offer in section 8" (L855), "two hundred years" over Kurose (L872),
// and Anabala as "a very small old woman" (L902). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part5.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## 9. What the world did next · 4721 to 4726\n')) throw new Error('rewrite-part5.md: not sections 9 to 11');
edit('DEPTH.md', [
  { name: 'Part One, sections 9 to 11, whole', between: ['## 9. What the world did next', '## 12. Whale Night, and the Ban'], with: text.replace(/\s+$/, '\n\n') },
]);
