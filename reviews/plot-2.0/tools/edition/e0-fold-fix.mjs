// E0's edition, a repair: the old rewrap folded the card's nested "What it does" line into the line above it. The
// fixed rewrap (tools/edition/rewrap.mjs) keeps nested items; this puts the folded one back on its own line. Every
// change or none. Run once: node tools/edition/e0-fold-fix.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: "E0's card: the page's What it does, back on its own line",
    find: 'kept by each player. - **What it does.** A manual: the terms of the game, settled before anybody makes a recruit.',
    to: 'kept by each player.\n  - **What it does.** A manual: the terms of the game, settled before anybody makes a recruit.',
  },
]);
