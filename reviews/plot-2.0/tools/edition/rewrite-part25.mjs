// The rewrite, part 25 (25 November; REWRITE.md, C106): Flashback 1 · The Proof, written whole and fresh from its
// sources (D137, D163, D164, D171, D75; the briefs of Rupiah, Hyuck, Anabala, Shucks and the two who came out, read
// whole; S-taken-live, S-arm, S-weapons-hold and S-azlant read whole for what is learned here and what waits; the spine
// from E-rift-crosses to E-breaking; GM-CORE.md directions 26 and 51; Kept for later, What the taken see in the void;
// PAIZO-CONTENT-COMPLETE.md and KINGMAKER.md, C114), in rewrite-part25.md, as a scene with its own ways (C110). The two
// are no longer fixed as mages, and come out with D163's amnesia (Q18 settled); the sheets follow D164 and direction
// 26. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part25.md', [
  { name: 'no new rule for the flower', find: 'The splinter is closed, and the next petal would leave the flower\n  too short to crush the rift tomorrow. Somebody says so, and it is the hardest sum of the evening.', to: 'The splinter is closed, and every petal spent tonight is one that the\n  flower will not have at the walls tomorrow. Somebody says so, and it is the hardest sum of the evening.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part25.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Flashback 1 · The Proof\n')) throw new Error('rewrite-part25.md: not the Proof');
edit('DEPTH.md', [
  { name: 'Flashback 1, whole', between: ['## Flashback 1 · The Proof', '## The haunts of Kurose'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #23: the Proof\'s small fills',
    find: 'or from a family whose child they brought out.',
    after: `
23. **The Proof's small fills** (part 25). ◇ all, and none changes a secret. The two's first memory of themselves is
   whether they were holding or running when it took them. In the void they could not move. The surveyors know only
   their instructions, and name the lord if pressed; their guard may fight for the notebooks, with a way out for both
   sides. Every petal spent at the Proof is one the flower lacks at the walls. The flashback's sheets are outside the
   six's budget, at the four's level, in gold.` },
]);
