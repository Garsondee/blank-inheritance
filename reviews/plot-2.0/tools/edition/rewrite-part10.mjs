// The rewrite, part 10 (25 November; REWRITE.md, C106): Scene 4, Assembly, written whole and fresh from its sources
// (its working file scenes/B1.C1.E1.S4.md, read whole: the reopened pass for her exposition objective, C101; the
// people pass of 25 November, under C104 to C106, with its one question and its ways out, which the edition had not
// yet carried; the Rules Agent's ruling "The numbers, one round", for the fitter's look; the voices of Takamine,
// Wren, the elf, Mordant and Vetch; D138, D160, D161, D166, D182; the sweep's L3283 and L3286), in rewrite-part10.md,
// with its routes thought through (C110) and its bends marked for the week after the Induction (C113).
// Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part10.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Scene 4 · Assembly\n')) throw new Error('rewrite-part10.md: not Assembly');
edit('DEPTH.md', [
  { name: 'Scene 4, Assembly, whole', between: ['### Scene 4 · Assembly', '### Scene 5 · First Period'], with: text.replace(/\s+$/, '\n\n') },
]);
