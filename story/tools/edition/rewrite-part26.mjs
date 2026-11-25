// The rewrite, part 26 (25 November; REWRITE.md, C106, part 6): the haunts of Kurose, their opening and the first six,
// the Spoil Heap to the count book, completed against every rewritten scene's landings. Written whole and fresh from
// their sources (the briefs of Chief Marrow, Gribble, Nobu, Doctor Mordant, Rand, Saelith, Sergeant Orrin, O-Riku,
// Captain Momo, Mr. Zaa, Auntie Chalk, the knight, Lucky Drago, Brother Nine, Big Oto, Abacus and Mr. Nezu, read whole;
// D132, D161, D182; the gallery's Rule · The allowance and Rule · Found and taken; facts.md; PAIZO-CONTENT-COMPLETE.md,
// GM-CORE.md and KINGMAKER.md, C114), in rewrite-part26.md. Each haunt now says what the Book does to it, chapter by
// chapter. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part26.md', [
  { name: 'the saucer, not a mother\'s line', find: 'A\nSaucer Family recruit finds a name on the wall with the family\'s mother\'s line in it, and knows to say nothing about it\nat home.', to: 'A\nSaucer Family recruit leaves a saucer at the foot of the wall, as their family does on a step, and the sergeant lets it\nstay.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part26.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## The haunts of Kurose\n')) throw new Error('rewrite-part26.md: not the haunts');
edit('DEPTH.md', [
  { name: 'the haunts, their opening to the count book, whole', between: ['## The haunts of Kurose', '### The Tortoise Bath'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #24: the haunts\' first small fills',
    find: 'six\'s budget, at the four\'s level, in gold.',
    after: `
24. **The haunts' first small fills** (part 26). ◇ all, and none changes a secret. Each haunt says what the Book does
   to it. The Spoil Heap: bent machines and the kettle; the fitter's night-signed pilot gets the good chair; Big Oto
   stops coming if Section Four was left in the crane track. The night ward's bed beside yours follows the last fight; a
   made recruit is mended with Brack's help. The hall of names: Saelith's husband is one of the taken; new flowers if
   the waterfront was hit; a second name read if Bell Street did not hold. The Paper Lantern's collector is Sanza, a
   frightened younger Salt Dog, an agent's letter, or nobody, by the tug yard; the captain's laugh by the Harbour
   Office. The Day Board's hall by the drain, the third day, the quarrel and the fish market; Drago names the
   steelworks proudly. The count book's busiest weeks since the nought; after the fire, a back room two doors down, or a
   new counting house.` },
]);
