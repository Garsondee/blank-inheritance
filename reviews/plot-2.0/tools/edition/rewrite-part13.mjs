// The rewrite, part 13 (25 November; REWRITE.md, C106, and its brief "Next, part 13", b598f970): Episode Two, Scenes 7
// to 10, First Contact to the Names, written whole and fresh from their sources (D151, D156, D148, D182; the voices of
// Wren, Sumida, Arima, Marit, Momo and the Young One; the cards of Kotone, Noboru, Saba and the Empress; facts.md
// sections 2, 4, 5 and 8; PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114; the gallery's Rule ·
// Found and taken), in rewrite-part13.md. The sweep's findings here: "Wren is Control" (L4060), "your Core's rule"
// (L4294), and the crates' "three days ago" (L4665, against the Road In). The late bell rings after midnight, so the
// third day closes at nought (the Boss's ruling, from facts.md section 2, for the bell-post); Episode Two's opening line
// says so. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part13.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### Scene 7 · First Contact\n')) throw new Error('rewrite-part13.md: not Scenes 7 to 10');
edit('DEPTH.md', [
  { name: 'Episode Two, Scenes 7 to 10, whole', between: ['### Scene 7 · First Contact', '## Chapter 2 · The Fortnight'], with: text.replace(/\s+$/, '\n\n') },
  { name: 'Episode Two\'s opening: the bell after midnight',
    find: '**The count, for you.** It is nought all through the second day, and all through the third until late that night.\nOn the third morning three things walk out of the sea in sunshine, in plain view of twenty silent towers, and one\nuncounted bell rings while it happens. Late that night one counted bell rings once, and nobody ever learns for\nwhom.',
    to: '**The count, for you.** It is nought on both days. On the third morning three things walk out of the sea in\nsunshine, in plain view of twenty silent towers, and one uncounted bell rings while it happens. Just after midnight\nthat night, when the third day has closed at nought, one counted bell rings once, and nobody ever learns for whom.' },
]);
