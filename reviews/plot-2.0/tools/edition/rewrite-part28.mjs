// The rewrite, part 28 (25 November; REWRITE.md, C106, part 6's last piece): the record of Book One, completed against
// every scene's landings. Its rows were listed by a pass over DEPTH.md (every "- **Landings.**" line from Book One's
// heading to the record: seventy-seven, and Episode 0's record of the six, seventy-eight), each in the scene's own
// words, with where it is read again. Then the threads that run through more than one, Nozomi by route (D181, D162,
// D181's last place), and what Book One leaves open. Sources besides: D160, D182; S-young-one; the Kept for later
// entries for Kamo-ya, beetle racing and the void; facts.md. Book Two's opening, which follows the record's rule, is
// left for the Books Two to Five parts. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part28.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## The record of Book One\n')) throw new Error('rewrite-part28.md: not the record');
edit('DEPTH.md', [
  { name: 'the record of Book One, whole', between: ['## The record of Book One', '# Book Two · The Big Leagues'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #26: the record\'s small fills',
    find: 'The city\'s rumours carry an obeyed variant, and the late bell after midnight.',
    after: `
26. **The record's small fills** (part 28). ◇ all, and none changes a secret. Nozomi's court martial, if she was
   turned in, has no outcome in Book One: it waits for Book Two, where the six's word to its officers is read. The
   Young One's six signs are listed as the trail to him. The record is for the GM alone, and nothing on it is read
   aloud.` },
]);
