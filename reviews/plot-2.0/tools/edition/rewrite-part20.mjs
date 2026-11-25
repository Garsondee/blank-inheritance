// The rewrite, part 20 (25 November; REWRITE.md, C106): Chapter 3's deck from Kiri's card to pump watch, written whole
// and fresh from their sources (the briefs of Mr. Pell, Kiri, Pip, Mr. Nezu, Abacus, the Soldier, Doctor Hirata and
// Inspector Sumida, read whole; V-manako, V-kiri, V-little-ones, V-bookkeeper, V-soldier, V-dawn-circle, V-sumida,
// V-bell-street; D182; PEOPLE-NUMBERS.md on Mr. Pell, a2f6143c; The landlord's broom; the gallery's Rule · Found and
// taken; tools/card.mjs's rest before each peak; facts.md; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md,
// C114), in rewrite-part20.md, with every landing carried forward (C110). And one line of part 19's refit, by the
// Rules Agent's correction of FRAME-SCALE.md step 7 (ab6b43d1): a vehicle is swapped at a level mark, as a Frame is
// changed, and is not improved from promotion. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part20.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Kiri\'s card, and her show\n')) throw new Error('rewrite-part20.md: not Kiri\'s card');
edit('DEPTH.md', [
  { name: 'Kiri\'s card to pump watch, whole', between: ['### Kiri\'s card, and her show', '### Sports Day'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'the refit: a vehicle is swapped at a level mark (ab6b43d1)',
    find: 'A vehicle can be swapped for another vehicle\nat any time, and improved with promotion at any time.',
    to: 'A vehicle is swapped for another vehicle\nthe same way, at a level mark, and the island has so many that one is nearly always free.' },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #18: Chapter 3\'s deck, small fills',
    find: 'recruit walks into the back room unseen.',
    after: `
18. **Chapter 3's deck, small fills** (part 20). ◇ all, and none changes a secret. Kiri's card goes through Suzume if
   she is in their debt, or by post to the one Kiri has heard most of; if Manako's letter was answered in person, her
   slogan is on the Slope's walls only. Abacus has taken bets on what comes on a nought since the third day. The press
   was written off twelve years ago. The fire is run as a hazard with a clock. The newspaper seller: a note, no change,
   the evening paper every afternoon, a motor car from the steelworks; Mr. Pell can be met at the stall the next
   afternoon, with a gift for each. Abacus's thanks are the evening's pot; the brigade's axe and smoke hood. Hirata, if
   the dozen were taken, has been held since the market; her notepaper and her doctor's bag. The drain backs up because
   the little ones stopped coming after the third day; Pip went in alone; asked in, they come back. The Soldier taught
   the Young One's fall; he uses nets for a table that spoke for the dozen; a net and a stave left behind. Pump watch
   needs a line in Vetch's book; the logbook goes back to the island's first winter; the knock is work left half done;
   the hoist gate's emergency locker.` },
]);
