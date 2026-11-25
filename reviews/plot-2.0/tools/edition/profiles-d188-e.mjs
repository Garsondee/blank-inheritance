// The profiles (D188), fifth pass, 25 November 2026. Read against the edition before them, one moved fact had been
// lost: the gallery said "He is the founder Shucks Mord, under the name the island knows", and his profile kept the
// name the island knows but not his own. It now has both.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const FIND = '**Who he is.** A founder: a skeleton with a doctor\'s hands. On the island he is Doctor Mordant, head of Medical, under the name the island knows, and nobody on the island says so. He is a very honest man: what he may not say, he says he may not, and what the founders keep, he leaves unsaid. What the four share, their life and their secrets, is in the profile of the four founders, above.';
const TO = FIND.replace('A founder: a skeleton', 'A founder, Shucks Mord: a skeleton');
let depth = lf(fs.readFileSync(`${ROOT}DEPTH.md`, 'utf8'));
const hits = [...depth.matchAll(wordsRe(FIND))];
if (hits.length !== 1) { console.error(`STOPPED. Nothing was changed: Shucks's paragraph found ${hits.length} times.`); process.exit(1); }
depth = depth.slice(0, hits[0].index) + wrap(TO) + depth.slice(hits[0].index + hits[0][0].length);
writeSafe(`${ROOT}DEPTH.md`, depth);
console.log('DEPTH.md: Shucks Mord\'s name is back in his profile.');
