// N054, batch 4's read-back (24 November): two folds that read badly, found by reading every changed paragraph
// back from the file. Wording only. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the Soldier', find: '(The shape: an enemy who wins, leaves, and comes back, and is worth meeting again.', to: '(He is an enemy who wins, leaves, and comes back, and is worth meeting again.' },
  { name: 'the two emptied', find: 'What it does to the story, if you take it: they come out emptied:', to: 'What it does to the story, if you take it, is that they come out emptied:' },
]);
