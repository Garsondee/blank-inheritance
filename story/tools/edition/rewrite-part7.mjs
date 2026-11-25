// The rewrite, part 7 (25 November; REWRITE.md, C106): Part Two's opening, Episode 0, Book One's opening and How Book
// One is built as far as The mayor's lifeboat, written whole and fresh from their sources (D95, D96, D98, D118 to
// D120, D147 to D151, D156, D160 to D162, N053, FRAME-SCALE.md, the gallery's page for the players, Bell Street's
// warehouse and its landing, ledger/facts.md), in rewrite-part7.md, with every scene's routes thought through (C110).
// The sweep's findings here: "Twelve short parts" (L1741), two brackets of notes and a source note (L1858, L1952),
// and the warehouse's third answer (L2052). Also: the machines are a Frame or a vehicle (D151, D156), which the old
// text never said; and Part One, section 11's "six of the old diggers", and the spine's E-gen-one, which said the
// same. Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part7.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# Part Two · The story\n')) throw new Error('rewrite-part7.md: not Part Two\'s opening');
edit('DEPTH.md', [
  { name: 'Part Two\'s opening to the broom, whole', between: ['# Part Two · The story', '### The mayor\'s lifeboat'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'Part One, section 11: what the six are given (D151, D156)',
    find: 'What your six are given in Episode Two is not that. It is six of the old diggers, with a gun bolted where the boom used to be and more tools on them than weapons, and a promise that better will follow.',
    to: 'What your six are given in Episode Two is not that. Section Nine chooses last, so each of them gets what is left: an old utility Frame with a gun bolted where the boom used to be and more tools on it than weapons, or an old vehicle, and a promise that better will follow (D151, D156).' },
]);
edit('ledger/spine.md', [
  { name: 'E-gen-one: the recruits\' machines',
    find: 'leaves: The recruits\' machines in 4921 are these diggers, with guns bolted where the booms were',
    to: 'leaves: The recruits\' Frames in 4921 are the leftovers of this line, with guns bolted where the booms were, beside old vehicles (D156)' },
]);
