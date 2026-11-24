// N054, batch 5's read-back (24 November): five folds that read badly, found by reading every changed paragraph
// back from the file. Wording only. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Anabala and the fitter', find: '(The years, the bad feeling, that it cannot be proved, and how hard it is to hear. What else', to: '(The years together and the bad feeling are real, it cannot be proved, and it is hard to hear. What else' },
  { name: 'the observation ward', find: '(How she comes to be there: if she was freed', to: '(How she comes to be there. If she was freed' },
  { name: 'Baldwin at the ransom', find: '(What he offers, what he wants, and what he threatens with: he thinks', to: '(He thinks' },
  { name: 'the Bargain', find: '(The Bargain: Minkai gave the Rock on one condition:', to: '(The Bargain. Minkai gave the Rock on one condition:' },
  { name: "the mayor's plan", find: "(The mayor's plan is the lifeboat of Book One (D130), The mayor's lifeboat.", to: "(The mayor's plan is the lifeboat of Book One, The mayor's lifeboat (D130)." },
]);
