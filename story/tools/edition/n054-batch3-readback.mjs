// N054, batch 3's read-back (24 November): three folds that read badly, found by reading every changed paragraph
// back from the file. Wording only. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the words for them', find: '(Hostiles, the Unrung, and a word of its own for every faction. "Guests" is', to: '(Every faction has its own word for them. "Guests" is' },
  { name: 'the second screen', find: '(More testing follows as soon as the six test positive, and it is the whole island, in one morning, and what the mess makes of it.)',
    to: '(More testing follows as soon as the six test positive. It is the whole island, in one morning, and this is what the mess makes of it.)' },
  { name: 'the kite', find: "(For D125 and D128: under the eaves of Sarenrae's temple", to: "(Under the eaves of Sarenrae's temple (D125, D128)" },
]);
