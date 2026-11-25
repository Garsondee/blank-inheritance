// The rewrite, part 16 (25 November; REWRITE.md, C106): Episode Three, Scenes 5 to 8, the sack to the Point, written
// whole and fresh from their sources (D127, D130, D132, D182; the briefs of Mr. Pell and Mr. Ibuki, read whole:
// S-broom, S-lifeboat, S-ibuki-curse, V-landlord, V-mayor; the voices and cards of Manako, Momo, Dry Jiro, Wren,
// Arima and the Young One; facts.md sections 4 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114),
// in rewrite-part16.md, with every route carried forward (C110), Kamo's letter among them. The sweep's findings here:
// which forty (L4926 against L2318: one circle) and "the grey crates" for one crate (L5021). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part16.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Scene 5 · The sack\n')) throw new Error('rewrite-part16.md: not Scenes 5 to 8');
edit('DEPTH.md', [
  { name: 'Episode Three, Scenes 5 to 8, whole', between: ['### Scene 5 · The sack', '## Episode Four · Recorded, and Not Counted'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #14: Episode Three\'s later small fills',
    find: 'and leaves a\n   fuller saucer for a mitflit recruit.',
    after: `
14. **Episode Three's small fills, Scenes 5 to 8** (part 16). ◇ all, and none changes a secret. If they obeyed, the
   sack has angrier letters from the families of the hurt, and one from Kotone's grandfather, who is not angry; Manako
   asks "You were there, and you stood back. Did it seem to you like something that meant us harm?" Mr. Ibuki names
   Mr. Pell, the company secretary, if asked where the tip came from: it is true, and Pell's own name leads only to a
   public-spirited firm. Kamo's letter, if it went to Ibuki, reached Pell at lunch as a curiosity. Manako gives a
   packet of his own tea. Momo's small want is the part her tug has needed for twelve years, which nobody on Golarion
   makes. The tug yard's word is broken, spared or third, as the broom's is. The Sprats turn only on the machine that
   struck, and look for a breath at whoever signals.` },
]);
