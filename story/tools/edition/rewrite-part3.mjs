// The rewrite, part 3 (25 November; REWRITE.md, C106): Part One, sections 4 and 5, written whole from their sources
// (the spine's events told in P1.4 and P1.5, S-shaft, S-sleepers, S-door-keepers, S-starstone, S-gift, D79, D84, D136,
// D141, D142, the cards of Anabala, Abraxas and Mother, her words on mitflits as organic robots, ledger/facts.md), in
// rewrite-part3.md. The sweep's findings here: the old canon cited as authority (L377, L398, L457), a drafting note
// (L421), about 5,400 walkers unaccounted for (L364 to L436), and Anabala's young body (L482 to L486). Section 5's
// heading loses the "quiet" echo and takes the spine's own name for these years, The long silence. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part3.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## 4. The island, the long walk and the long dig · the year 1 to the year 309\n')) throw new Error('rewrite-part3.md: not sections 4 and 5');
edit('DEPTH.md', [
  { name: 'Part One, sections 4 and 5, whole', between: ['## 4. The island, the long walk and the long dig', '## 6. A lord with his hand on a stone'], with: text.replace(/\s+$/, '\n\n') },
]);
