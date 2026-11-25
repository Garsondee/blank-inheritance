// The rewrite, part 2 (25 November; REWRITE.md, C106): Part One, sections 1 to 3, written whole from their sources
// (the spine's events told in P1.1 to P1.3, N051 and N052, the cards of Amaznen and Acavna, S-first-night,
// S-weapons-hold, S-azlant, S-second-ship, ledger/facts.md), in rewrite-part2.md. The sweep's findings here: Amaznen's
// motive turned back on itself (L132 to L142), and a drafting note (L255 to L258). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part2.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## 1. The offer · the year −5293\n')) throw new Error('rewrite-part2.md: not sections 1 to 3');
edit('DEPTH.md', [
  { name: 'Part One, sections 1 to 3, whole', between: ['## 1. The offer · the year −5293', '## 4. The island, the long walk and the long dig'], with: text.replace(/\s+$/, '\n\n') },
]);
