// The rewrite, part 24 (25 November; REWRITE.md, C106): Bell Street and Out From Under, Book One's finale, written whole
// and fresh from their sources (S-unrung, S-bells-blind, S-envoy, S-watcher, S-manako and S-sap read whole for what is
// learned here and what waits; the briefs of the knight, Lucky Drago, Auntie Chalk, Dame Sabine, Sister Marit, Hori,
// Advocate Kagami, the Deputy Director, Vetch, Major Hesk, Sergeant Banba and the Anchor; D160, D181, D182; Getting
// there first's plan list; the broom; the gallery's Rule · Promotion, Rule · The allowance and Rule · Found and taken;
// FRAME-SCALE.md step 7; tools/card.mjs's rest, way out and net; facts.md sections 2 and 3; PAIZO-CONTENT-COMPLETE.md,
// GM-CORE.md and KINGMAKER.md, C114), in rewrite-part24.md, with every landing carried forward (C110), and the mark to
// level 6 carried as the others were. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

// (The draft's one fix, nothing mitflit-shaped to the four, was made in rewrite-part24.md before the first run.)
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part24.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Bell Street\n')) throw new Error('rewrite-part24.md: not Bell Street');
edit('DEPTH.md', [
  { name: 'Bell Street and Out From Under, whole', between: ['## Bell Street\n\n*One evening', '## Flashback 1 · The Proof'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #22: Bell Street\'s small fills',
    find: 'run out the week after the anniversary.',
    after: `
22. **Bell Street's small fills** (part 24). ◇ all, and none changes a secret. If Nozomi promised, the tram in the
   loop is hers and its doors are hers to keep shut; if she is held, a stranger opens them. Yuu on a roof, if freed;
   the little ones in the drains, if asked in. Sumida's constables armed or not by what he was shown. The street's
   fight is extreme, its way out to stop striking, its net Hori, the Soldier's squad and Wren; the warehouse is severe,
   its way out the rigs' hourly hire, its net hired men who stop for a fallen pilot. The rigs at the warehouse are the
   scrapyard's lost diggers if it was raided; Shimazu refused the hire if it was spared. If the six stayed on the
   island or went on foot, there is no hearing. The knight's sword-knot; the Slope's ward purse; Kagami's card;
   Vetch's last roster. At level 6: a memento from the Slope, or from a family whose child they brought out.` },
]);
