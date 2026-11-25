// The rewrite, part 32 (25 November; REWRITE.md, C106): Book Four's preamble, Chapter 13 and Chapter 14, written whole
// and fresh, to its outline depth (D95), from its sources (S-first-night, S-four-caused, S-weapons-hold, S-sleepers,
// S-starstone, S-benefactor, S-croglang, S-research, S-evangeline and S-founders read whole for their times; S-azlant
// held; D136, D141, D142, D167, D168, D170, D173; facts.md sections 2, 3 and 9, the Ban's count in 4922; Kept for later,
// the founders' secret research; the records of Books One to Three), in rewrite-part32.md, by route (C110). C107 is
// left open, and its proposal comes with Chapter 15. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part32.md', [
  { name: 'the founders\' faces stay unknown', find: 'The founders\' names are on it, and their faces, at last.)', to: 'The founders\' names are on every page of it.)' },
  { name: 'he does not say how', find: 'the research he never could have done himself, copied for him page by page.', to: 'the research he never could have done himself, which came to him page by page, and he does not say how.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part32.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# Book Four · The Promise Comes Due\n')) throw new Error('rewrite-part32.md: not Book Four');
edit('DEPTH.md', [
  { name: 'Book Four, its preamble to the ransom, whole', between: ['# Book Four · The Promise Comes Due', '## Chapter 15 · Second Impact'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #30: Book Four\'s first small fills',
    find: 'The cradle\'s seals were checked every day since the founders laid\n   it there.',
    after: `
30. **Book Four's first small fills** (part 32). ◇ all, and none changes a secret. Manako is at his window, in a cell,
   or at the island's bench, by whom the six told at the list, and the Waking needs him wherever he is. Mrs. Sen's
   households bring the six a crew list, or go to whoever asks. Flashback 7 is ten years (4798 to 4808), played by all
   six. Without Rand, the stone shows each of the six a different part of the night. The bead's morning follows
   Flashback 8, and why the four kept it is where their secret work began. The tall worker is known at the Waking for
   one of the crew's own. At the ransom Baldwin blackmails the four in private first (D173), and his notes came to him
   he does not say how. Sarenrae, without her arm, is as afraid as the rest. The Ban is a hundred and fourteen years
   back in the spring of 4922.` },
]);
