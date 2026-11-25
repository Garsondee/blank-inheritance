// The rewrite, part 18 (25 November; REWRITE.md, C106): Episode Four, Scenes 5 to 8, the painter to the report,
// written whole and fresh from their sources (D132, D182; the voices and cards of the Anchor, Yuu, Dreng, Ota, the
// fitter, Hirata, Sumida, Banba, the mayor, Reika and the Young One; the gallery's Rule · Promotion and Rule · The
// allowance; facts.md sections 4, 5 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114), in
// rewrite-part18.md, with every landing carried forward (C110). The fish market is the mark to level 4: it pays off
// the fitter's stillness (part 13) as a real road, half true; it has a night's rest before it; and the mark carries the
// level's promotion, the allowance's rise and the guild's gift. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part18.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Scene 5 · The painter\n')) throw new Error('rewrite-part18.md: not Scenes 5 to 8');
edit('DEPTH.md', [
  { name: 'Episode Four, Scenes 5 to 8, whole', between: ['### Scene 5 · The painter', '## Chapter 3 · Retrofit'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #16: Episode Four\'s later small fills',
    find: 'Mr. Kudo\'s book of ferry tickets; Shinobu\'s paper cone.',
    after: `
16. **Episode Four's small fills, Scenes 5 to 8** (part 18). ◇ all, and none changes a secret. Yuu knows of Shinobu's
   freeing, and asks if it was them. The Anchor gives his name, Genta, if asked, and his word that the boy will not be
   hurt. Dreng writes *declined* for a recruit who will not answer; the fitter writes *better* on a kit card; Dreng's
   unread drill, dog-eared. A night's rest before the fish market, and the night ward for the hurt. Stillness saves only
   the still: the thing passes over them and takes whoever moves behind, so a hall must be held still while somebody
   moves on purpose to draw it. Nothing on wheels bigger than a motorcycle gets into the hall. The mayor gives them the
   auctioneer's bell; the guild a porter's ice hook. Nozomi, if turned in, hears the siren from the cells. The guild's
   box at level 4 holds a memento for each, the Quartermaster's to make.` },
]);
