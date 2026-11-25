// The profiles (D188), sixth pass, 25 November 2026: each want read against the person's voice (ledger/voices.md).
// Evangeline's said "To be asked. And something else", her voice "To be asked. And the ship": with her secret told
// whole above it, the coyness hid nothing, and is the kind R29 calls a defect, so the profile has the voice's plain
// words (her standing licence: align to the newest and best, and say so). Manako's gave his own want, his voice his
// cause; they are two halves of one man, so the profile has both. The rest agree.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const CHANGES = [
  ['**What she wants.** To be asked. And something else.', '**What she wants.** To be asked. And the ship.'],
  ['**What he wants.** To be asked a real question.', '**What he wants.** To be asked a real question, and the city to see what is in its sky before the Directorate decides what to do about it.'],
];
let depth = lf(fs.readFileSync(`${ROOT}DEPTH.md`, 'utf8'));
const problems = [];
for (const [find, to] of CHANGES) {
  const hits = [...depth.matchAll(wordsRe(find))];
  if (hits.length !== 1) { problems.push(`"${find.slice(0, 50)}" found ${hits.length} times`); continue; }
  depth = depth.slice(0, hits[0].index) + wrap(to) + depth.slice(hits[0].index + hits[0][0].length);
}
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(`${ROOT}DEPTH.md`, depth);
console.log('DEPTH.md: Evangeline\'s and Manako\'s wants, as their voices have them.');
