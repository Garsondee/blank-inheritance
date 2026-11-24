// N054, batch 1's read-back (24 November): four faults the fold left, found by reading every changed paragraph
// back from the file. Wording only. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'what it costs a god', find: 'What it costs a god: A follower who breaks', to: 'As for what it costs a god: a follower who breaks' },
  { name: 'where the two are in 4921', find: 'Where they are in 4921: They are alive, and still kept.', to: 'Where they are in 4921: alive, and still kept.' },
  { name: 'how that squares with a spy', find: 'How that squares with a spy: She has no filter', to: 'How that squares with a spy: she has no filter' },
  { name: 'a stray space', find: 'Six of them happened to walk through one door on one morning. )', to: 'Six of them happened to walk through one door on one morning.)' },
]);
