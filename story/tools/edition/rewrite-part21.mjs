// The rewrite, part 21 (25 November; REWRITE.md, C106): Chapter 3's end, Sports Day and the Plot Room's call at the
// Works Yard, written whole and fresh from their sources (the briefs of Thunderclap Mitsu, Ren, Reika Asano, Taka,
// Captain Momo, Wren, Baldwin, the fitter and Captain Oshiro, read whole; V-four, V-hesk, V-lance, V-wren, V-momo;
// S-croglang, S-sap, S-benefactor, S-unrung; the gallery's Rule · Promotion, Rule · The allowance and Rule · Found and
// taken; FRAME-SCALE.md step 7, ab6b43d1; tools/card.mjs's rest before each peak, and the chapter's great fight
// extreme with its way out; facts.md; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114), in
// rewrite-part21.md, with every landing carried forward (C110). The mark to level 5 is carried as the fish market's
// was, one line each, never a scene. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part21.md', [
  { name: 'the cup, no echo of the first winter', find: 'a dented silver thing that the island has engraved\nevery year since the island\'s first winter.', to: 'a dented silver thing that has been engraved every\nyear for longer than anybody on the island has been alive.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part21.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Sports Day\n')) throw new Error('rewrite-part21.md: not Sports Day');
edit('DEPTH.md', [
  { name: 'Sports Day and the Works Yard, to Chapter 4, whole', between: ['### Sports Day', '## Chapter 4 · Irregular'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #19: Chapter 3\'s end, small fills',
    find: 'the hoist gate\'s emergency locker.',
    after: `
19. **Chapter 3's end, small fills** (part 21). ◇ all, and none changes a secret. The fitter's rulings for vehicles in
   the relay. Sports Day's cup; Taka's book pays; Ren's poem with one sum right; the freelances' tram-stop sign. A
   Saturday night and a Sunday morning between Sports Day and the call, the rest before the chapter's peak. Hesk calls
   Section Four by the book and Section Nine because Wren asks. A vehicle is hunted for its own trick. The Works Yard
   is the chapter's extreme fight: its way out is to let the things past to the shed, and its net is the Test Pilot,
   who carries and does not fight. The hamper is Mr. Croglang's second, after the delegation's. The works manager has
   never been inside the shed. The mill's thanks in a helmet; the crust of grey, which the Day Board's bounty still pays
   for. At level 5: the night shift's memento from the yard's steel, tactical armour, the brassard and a hundred a
   day, the refits in the first days of Chapter 4.` },
]);
