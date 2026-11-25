// The rewrite, part 34 (25 November; REWRITE.md, C106): Book Five · The Long Way Home, written whole and fresh, to its
// outline depth (D95), from its sources (S-azlant, S-weapons-hold, S-starstone, S-stray, S-gift and S-founders read
// whole for their times; C107, open while she reads the proposal; D18, D88, D136, D141, D142, D163, D171; facts.md
// section 9; Kept for later, what the taken see in the void; the records of the four Books), in rewrite-part34.md, for
// every one of her ways at the rift (C107) and by route (C110). And facts.md section 9 item 1, corrected: only D136 and
// D88 are hers; the tug's passengers were the old outline. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part34.md', [
  { name: 'who speaks for him', find: 'or he put it into the hand of one of the six on the quay before they sailed, and that one\n  carries it. Ask him which, on the quay.', to: 'or he put it into the hand of one of the six on the quay before they sailed, and that one\n  carries it. Which, is for whoever speaks for him on the quay: his old player, if the four chose, or you.' },
  { name: 'Bell Street, plainly', find: '(If Bell Street did not hold, at the end of Book One, the six know this street as the place where somebody fired, and\nshe knows it too. The true thing is harder to say, and she listens harder, because it is the one thing that ever\nsurprised her, or failed to.)', to: '(If Bell Street did not hold, at the end of Book One, she knows this street as the place where somebody fired, and so\ndo the six. The true thing is harder to say. She listens all the same.)' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part34.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# Book Five · The Long Way Home\n')) throw new Error('rewrite-part34.md: not Book Five');
edit('DEPTH.md', [
  { name: 'Book Five, whole', between: ['# Book Five · The Long Way Home', '# Part Three · Afterwards'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 9 item 1: what is hers, and what was the old outline',
    find: 'As Book Five stands, Hyuck goes to space,\n   so does Rand, in a locker, and Anabala rejoins the six for the Starstone (D136, D141, D142). The rewrite brings her\n   a proposal at Book Four, from the four founders\' whole stories.',
    to: 'Hers, and fixed: Anabala goes with the six to\n   Absalom for the Starstone, where Abraxas comes in (D136; D141 and D142 say how the demon plays), and the fitter takes\n   others but never Anabala (D88). Only the old outline, and not hers: Book Five once had "two founders at its edge",\n   and on the tug "a gnoll who is too large for the ship" and "a hand in a locker". Books Four and Five are now written\n   for every one of her ways, and the proposal is proposals/C107-the-rift.md (part 33).' },
  { name: 'section 8 #32: Book Five\'s small fills',
    find: 'The\n   very small mechanic is Pip, an old hand who stayed, or Bobbin.',
    after: `
32. **Book Five's small fills** (part 34). ◇ all, and none changes a secret. Whoever came down to the quay is on the
   tug; whoever stayed holds the rift. The bead goes with Hyuck if he sails; if he stays, he gives it up from Kurose's
   side, or hands it to one of the six on the quay, as whoever speaks for him chooses. Rand may be on the tug, at the
   rift with Shucks, or still inside. Without Manako, whoever stayed learns to steady the lighthouse. The six learn
   what the stray is in Chapter 17. A made recruit is tried by the Test as any pilgrim. The bead warms inside the dark.
   The world learns the weapons hold, the Starstone, Azlant and the gift at Bell Street again, and never the founders'
   faces.` },
]);
