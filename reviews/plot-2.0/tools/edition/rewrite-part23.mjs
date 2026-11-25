// The rewrite, part 23 (25 November; REWRITE.md, C106): Chapter 4 from the booking office to Getting there first,
// written whole and fresh from their sources (the briefs of the Anchor, Doctor Mordant, Lady Ladle, Mr. Seki, Taka,
// Mr. Kudo, Miss Tanuma, Lieutenant Arima, Nozomi and the fitter, read whole; S-gen-two, S-marker; D97, D106, D160,
// D162, D181, D182; E-gen-two; Episode One's Clue · What irregular means; part 17's tram-stop promise; Kamo's letter;
// the broom; facts.md; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114), in rewrite-part23.md, with every
// landing carried forward (C110). The tarp keeps D160's waking, by the Boss's ruling of 25 November: the machines
// wake for the six who carry the marker, or five if one was made; nothing says why; a mitflit recruit's wakes as the
// others' do, and only the fitter marks it. And the beetle race's bonus cites her race note, not Rule · Good RP is the
// roll (the Boss, 25 November). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part23.md', [
  { name: 'no edition jargon', find: 'Then Bell Street happens without them, as the\n  next part says,', to: 'Then Bell Street happens without them, as Bell\n  Street says,' },
  { name: 'Lance Six believes it', find: 'He says that the things have never hurt anybody who was not shooting\n  at them. It is true, and it is more than anybody else on the island has said aloud.', to: 'He says that the things have never gone for anybody who stood still.\n  It is what he believes, and it is more than anybody else on the island has said aloud.' },
  { name: 'mitflit at Bell Street', find: 'A mitflit recruit (D182) knows that the drains under Bell Street are full of small people tonight, who\nhave come to watch.)', to: 'A mitflit recruit (D182) knows the drains under Bell Street, and that they run down to the canal by the\nwarehouse.)' },
  { name: 'Kamo pointer', find: 'A rich man who\n  was warned does not come home early.)', to: 'A rich man who\n  was warned does not come home early (`Kept for later`: Kamo-ya, the quacking shop).)' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part23.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### The booking office\n')) throw new Error('rewrite-part23.md: not the booking office');
edit('DEPTH.md', [
  { name: 'the booking office to Getting there first, whole', between: ['### The booking office', '---\n\n## Bell Street'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'the beetle race: a bonus, by her race note', find: 'A good description of an edge, a trick or a beetle\'s quirk earns a bonus\n(Rule · Good RP is the roll).', to: 'A good description of an edge, a trick or a beetle\'s quirk earns a bonus,\nas her race note has it (`Kept for later`: Beetle racing on the island).' },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #21: Chapter 4\'s last small fills',
    find: 'its makers\' names, and is not in Mrs. Sen\'s book.',
    after: `
21. **Chapter 4's last small fills** (part 23). ◇ all, and none changes a secret. The Anchor's list is of the people
   who wronged the old man; he lets a copy of the calendar be made; the booking office lands broken or third, by the
   broom. Taka was tested and is not on the list. Lance Six believes the things never go for anybody who stands still.
   A made recruit's result was clean, and the doctor tells them first. Visiting Day: Mr. Kudo alone if Shinobu is
   held; Hanae's plate for Nozomi, carried in by Lance Six; Nozomi free on the causeway for an hour. The tarp, by the
   Boss's ruling on D160 and D182: the machines wake for those who carry the marker; nothing says why; the fitter
   marks a mitflit recruit's waking and says nothing; the machine left over goes to the Young One. Getting there first:
   going on foot needs no plate; Sumida's constables, unarmed if he was shown the truth; the plan carries the stewards,
   Shimazu, Mr. Nezu, Hirata's notebook, the tea house, Section Four, Nozomi's promise and Kamo's forty days, which
   run out the week after the anniversary.` },
]);
