// The profiles (D188), fourth pass, 25 November 2026. A profile points to where Part One tells a person's history,
// by the card's `told:`, and nine cards did not list a section of Part One that tells their own deeds: Baldwin's in
// the old campaign, Whale Night and the Ban, the chemist's order, the fitter's finding and the still; Evangeline's
// people (section 4) and the drawings she copies; Hyuck's quay on Whale Night; Rupiah's question to the gods;
// Shucks's marker; Anabala's early life (section 5), her courtesy (section 9) and her machines; Manako's section 14;
// what Nobu saw at seventeen; the keeper calling on Baldwin in exile. A section that names them in passing is not
// added. And Shucks's "Who he is", whose last clause was rewrapped alone, is rewrapped whole.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const TOLD = [
  ['baldwin', 'P1.6, P1.13/the-exile, B4.C14/the-ransom, P1/william-charles-baldwin',
    'P1.6, P1.7, P1.12, P1.13/the-exile, P1.13/the-chemist, P1.13/the-fitter, P1.14, B4.C14/the-ransom, P1/william-charles-baldwin'],
  ['evangeline', 'P1.13/the-fitter, B1/the-gallery, B1.C2.E3.S4, P1/evangeline-bright',
    'P1.4, P1.13/the-fitter, P1.13/the-machines-nobody-could-wake, B1/the-gallery, B1.C2.E3.S4, P1/evangeline-bright'],
  ['hyuck', 'P1.7, P1.13/the-test-pilot, B1.C3/the-test-pilots-school, P1/hyuck-the-test-pilot',
    'P1.7, P1.12/what-the-night-left-behind, P1.13/the-test-pilot, B1.C3/the-test-pilots-school, P1/hyuck-the-test-pilot'],
  ['rupiah', 'P1.7, B1/the-people-of-book-one, B1.C3/the-people-who-pay, P1/rupiah-the-administrator',
    'P1.7, P1.9, B1/the-people-of-book-one, B1.C3/the-people-who-pay, P1/rupiah-the-administrator'],
  ['shucks', 'P1.7, B1/the-gallery, B1.C1.E1.S3, P1/shucks-doctor-mordant',
    'P1.7, P1.13/the-machines-nobody-could-wake, B1/the-gallery, B1.C1.E1.S3, P1/shucks-doctor-mordant'],
  ['anabala', 'P1.7, P1.13/the-machines-nobody-could-wake, B2.C6/the-gathering, P1/anabala',
    'P1.5, P1.7, P1.9, P1.11/the-machines, P1.13/the-machines-nobody-could-wake, B2.C6/the-gathering, P1/anabala'],
  ['manako', 'P1.13/the-chemist, B1/the-people-of-book-one, B1.C1.E1.S8, P1/manako',
    'P1.13/the-chemist, P1.14, B1/the-people-of-book-one, B1.C1.E1.S8, P1/manako'],
  ['nobu', 'B1/the-people-of-book-one, B1.C1.E1.S6, B1.C2.E3.S4, P1/nobu',
    'P1.13/the-chemist, B1/the-people-of-book-one, B1.C1.E1.S6, B1.C2.E3.S4, P1/nobu'],
  ['keeper', 'P1.6, B4.C13/the-stone, P1/the-keeper-of-the-stone',
    'P1.6, P1.13/the-exile, B4.C13/the-stone, P1/the-keeper-of-the-stone'],
];
const SHUCKS = '**Who he is.** A founder: a skeleton with a doctor\'s hands. On the island he is Doctor Mordant, head of Medical, under the name the island knows, and nobody on the island says so. He is a very honest man: what he may not say, he says he may not, and what the founders keep, he leaves unsaid. What the four share, their life and their secrets, is in the profile of the four founders, above.';

const problems = [];
let cards = lf(fs.readFileSync(`${ROOT}ledger/cards.md`, 'utf8'));
for (const [id, from, to] of TOLD) {
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?)told: ([^\\n]*)\\n`);
  const m = re.exec(cards);
  if (!m || m[2] !== from) { problems.push(`${id}: its told: is not "${from}"${m ? ` but "${m[2]}"` : ''}`); continue; }
  cards = cards.replace(re, (all, head) => `${head}told: ${to}\n`);
}
let depth = lf(fs.readFileSync(`${ROOT}DEPTH.md`, 'utf8'));
const hits = [...depth.matchAll(wordsRe(SHUCKS))];
if (hits.length !== 1) problems.push(`Shucks's paragraph found ${hits.length} times`);
else depth = depth.slice(0, hits[0].index) + wrap(SHUCKS) + depth.slice(hits[0].index + hits[0][0].length);
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(`${ROOT}ledger/cards.md`, cards);
writeSafe(`${ROOT}DEPTH.md`, depth);
console.log(`ledger/cards.md: ${TOLD.length} told: lines; DEPTH.md: Shucks's paragraph rewrapped. Now: node tools/plot.mjs profiles`);
