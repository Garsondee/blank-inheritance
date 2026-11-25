// N054, batch 6's read-back (24 November): three folds in the sealed sections that read badly, found by reading
// every changed paragraph back from the file. Wording only. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'E0: who a recruit can be', find: '(Any people, a made one included (D160). The doctor tells', to: '(A recruit can be of any people, a made one included (D160). The doctor tells' },
  { name: 'cold open: Q17', find: '(Why the four kept it, even from the council, which is still open with Q17. That night', to: '(Why the four kept it, even from the council. Q17 is still open on it. That night' },
  { name: "Mind's Eye: what the scene is", find: '(A handful of scenes in place of one picture and a speech (D140);', to: '(What the scene is (D140): a handful of scenes in place of one picture and a speech;' },
]);
