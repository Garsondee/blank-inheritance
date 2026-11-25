// The rewrite, part 15 (25 November; REWRITE.md, C106): Episode Three's opening and Scenes 1 to 4, the morning after
// to the stores audit, written whole and fresh from their sources (D104, D125, D128, D156, D161, D182; S-bells-blind,
// S-nineteen; the voices and cards of Brack, Mordant, Tanuma, Marit, Calder, Sabine, Oshiro, Kessel, the Young One,
// the fitter, Nobu and Madam Asano; facts.md sections 2, 4, 5 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and
// KINGMAKER.md, C114), in rewrite-part15.md, with every route of the third day carried forward (C110). The bell-post
// stands on part 13's bell: the Empress rang after midnight, so her temple signs honestly. The sweep's findings here:
// Calder's "four" silences (L4729), a working note (L4647), and the photograph of "six old digging machines" (the
// Boss's brief). Scenes 5 to 8 are part 16. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part15.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Episode Three · Persons Unknown\n')) throw new Error('rewrite-part15.md: not Episode Three');
edit('DEPTH.md', [
  { name: 'Episode Three, opening to Scene 4, whole', between: ['## Episode Three · Persons Unknown', '### Scene 5 · The sack'], with: text.replace(/\s+$/, '\n\n') },
]);
