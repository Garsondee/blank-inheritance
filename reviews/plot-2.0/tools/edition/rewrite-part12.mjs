// The rewrite, part 12 (25 November; REWRITE.md, C106): Episode Two's opening and Scenes 1 to 6, As Discussed to the
// Range, written whole and fresh from their sources (D96, D151, D156, D166, D182; FRAME-SCALE.md's step 5 and its
// note that Hangar Two as a choice from the leftovers is the Plot Agent's to write; the cards and voices of Vetch,
// Ota, Dreng, Kagami, Mordant, the fitter, Sanza, O-Riku, Momo, Brack, Marrow, Kanbara, Kage, Wren, Grell and the
// Young One; facts.md sections 4, 5 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114), in
// rewrite-part12.md (with the small fixes of rewrite-part12-fixes.mjs, applied to the working copy first). The
// sweep's findings here: the siren on Whale Night (L3837), when the crates were tipped (L3882), and the late bell
// against "nought on both days" (L3797). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part12.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Episode Two · Scheduled Exercise\n')) throw new Error('rewrite-part12.md: not Episode Two\'s opening');
edit('DEPTH.md', [
  { name: 'Episode Two, opening to Scene 6, whole', between: ['## Episode Two · Scheduled Exercise', '### Scene 7 · First Contact'], with: text.replace(/\s+$/, '\n\n') },
]);
