// C46, step 3: what the read-back found. The engine's two asides become one, and the fish market stops saying
// "twenty years" twice in two sentences. Every change or none. Run: node tools/edition/c46-fixes.mjs
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: 'the engine: one aside',
    find: 'The part called The landlord\'s broom says whose.) (And one of them is aimed, without anybody meaning it, at the mayor\'s own lifeboat: the part after the broom says how.)',
    to: 'The part called The landlord\'s broom says whose, and the part after it, The mayor\'s lifeboat, says why one of them is aimed, without anybody meaning it, at the mayor\'s own way out.)',
  },
  {
    name: 'fish market: not twenty years twice',
    find: 'he stops being a showman: they worked this hall together for twenty years.',
    to: 'he stops being a showman: they worked this hall together all that time.',
  },
]);
