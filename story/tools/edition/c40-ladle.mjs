// C40, step 5: the cook was called Mother Ladle, and Mother is already the first ship's reasoning mind, so the story
// linked the ship's Mother to the canteen and the second queue. She is Lady Ladle now, in the story and on her card.
// Every change or none, in each file. Run: node tools/edition/c40-ladle.mjs
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Faces in the crowd', find: '*Mother Ladle,* the cook, whose name is Fumi:', to: '*Lady Ladle,* the cook, whose name is Fumi:' },
  { name: 'Canteen', find: 'the cook, whom the whole hall calls Mother Ladle,', to: 'the cook, whom the whole hall calls Lady Ladle,' },
  { name: 'Canteen, the aside', find: 'the six\'s own year, and Mother Ladle. Faces in the crowd has them.', to: 'the six\'s own year, and Lady Ladle. Faces in the crowd has them.' },
  { name: 'second queue', find: 'They know some of the faces. Mother Ladle from the canteen,', to: 'They know some of the faces. Lady Ladle from the canteen,' },
]);
edit('ledger/cards.md', [
  { name: 'her card\'s title', find: '## fumi · Mother Ladle', to: '## fumi · Lady Ladle' },
  { name: 'her card\'s names', find: 'names: Mother Ladle | Fumi', to: 'names: Lady Ladle | Fumi' },
]);
