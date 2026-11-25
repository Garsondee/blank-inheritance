// The rewrite, part 11 (25 November; REWRITE.md, C106): Episode One, Scenes 5 to 11, from First Period to Flood Tunnel
// Clearance, written whole and fresh from their sources (D130, D132, D138, D140, D162, D163, D181, D182; the cards
// and voices of Ota, Nobu, the fitter, Vetch, Brack, Dame Ottoline, Miss Tanuma, Madam Plink, Manako, Taka, Section
// Four, Section Eight, Lady Ladle, the Lance, Mr. Kudo and Shinobu, Whistle Sanza and Nib; facts.md; and, from this
// part on (C114), PAIZO-CONTENT-COMPLETE.md's questions, GM-CORE.md and KINGMAKER.md), in rewrite-part11.md, with
// each scene's routes (C110), its bends for the week after the Induction (C113), what can be found, given or taken,
// and room to show off (C114). The finds were added to the working copy by rewrite-part11-finds.mjs before this
// sets it. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C114 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C114 taken');
fs.appendFileSync(notes, `
## C114 · Give the players a normal SF2E experience of loot, and look things up in the studies
when: 25 Nov 2026
where: her message to the Boss Agent, on the Quartermaster's findings
summary: Give the players loot, fun things, unique items we create, and flavour or RP items, as long as they could be useful in some future scene if used creatively; she is very generous with unusual uses. The Quartermaster's findings suggest that the research in GM-CORE.md, KINGMAKER.md and the rest is wasted if no agent looks things up in it while writing; had they, they would have read that scenes need things for players to claim as loot, and the same of credits. The same message set aside exact start dates, and kept the week after the Induction, so that every scene lets the players show off.
words: 2026-11-25 · "The Quartermaster: Sure, let's give the players a normal SF2E experience, give them loot, give them fun things, give them unique items we create, give them flavour or RP items as long as these are things which could possibly be useful in some future scene if used creatively. I'm very generous with allowing items to be used in unusual ways. Also, please note that the fact the quartermaster found so many issues suggests that all the GM-CORE.md research and KINGMAKER.md research and the other research about the SF2E adventure is potentially wasted effort if none of our bots are regularly looking things up in there. If they had would they not have read about how scenes need things for players to claim as loot? The same with credits."; "Do not worry about exactly when things will start any more"
status: open
did: REWRITE.md (the Boss): for every scene from part 11 on, read its questions in PAIZO-CONTENT-COMPLETE.md and what GM-CORE.md and KINGMAKER.md say to it, and name in each report what was applied; each scene says what can be found, given or taken, and why, the Quartermaster pricing it; and each scene gives the six room to show off. Part 11 is the first. Closed when the rewrite of Book One is done.
`);
console.log('ledger/notes.md: C114 appended');

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part11.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Scene 5 · First Period\n')) throw new Error('rewrite-part11.md: not Scenes 5 to 11');
edit('DEPTH.md', [
  { name: 'Episode One, Scenes 5 to 11, whole', between: ['### Scene 5 · First Period', '## Episode Two · Scheduled Exercise'], with: text.replace(/\s+$/, '\n\n') },
]);
