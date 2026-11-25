// C128 (25 November 2026): every profile gets an "Also known as" line, built from its card's names, so that a search for
// any name or description a person goes by lands on the one profile. Her words: "You could always include as part of a
// profile a 'AKA' or (Also Known As) so that you can use multiple names or even multiple descriptions for characters if
// you want to make them mysterious or hard to pin down but create a single place that comes up in any search for a
// character by that name or description."
//
// 1. Each profile gains an empty built block, `names`, before its life; `plot.mjs profiles` fills it.
// 2. The cards gain the descriptions DEPTH.md already uses for one person and no one else, as names (one name, one
//    card): read in DEPTH.md, and none another card's name. Not added, as not unique: "the hand" (handwriting too),
//    "the constable" (another constable), "the duck" (the Duck, a jeep), "the doctor", "the Fey", "the lord".
import fs from 'node:fs';
import { writeSafe, ROOT, lf } from './edlib.mjs';
import { OPEN, CLOSE } from '../profiles.mjs';

const ADD = {
  marsh: ['the knight'],
  baldwin: ['the landlord'],
  rupiah: ['the administrator', 'the elf at the end of the platform'],
  manako: ['the chemist'],
  nozomi: ['the pilot who said no'],
  nobu: ['the quartermaster'],
  hori: ['the night watchman'],
  ondine: ['the illusionist'],
  kiri: ['the Magician'],
  anabala: ['the engineer'],
  pell: ['the company secretary'],
};

const problems = [];
let cards = lf(fs.readFileSync(`${ROOT}ledger/cards.md`, 'utf8'));
const taken = new Map();
for (const m of cards.matchAll(/^## ([\w-]+) · [^\n]*\n(?:[a-z-]+: [^\n]*\n)*?names: ([^\n]*)$/gm)) {
  for (const n of m[2].split('|').map((s) => s.trim().toLowerCase())) taken.set(n, m[1]);
}
for (const [id, names] of Object.entries(ADD)) {
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?)names: ([^\\n]*)\\n`);
  const m = re.exec(cards);
  if (!m) { problems.push(`${id}: no names: line`); continue; }
  for (const n of names) if (taken.has(n.toLowerCase())) problems.push(`${id}: "${n}" is already a name of ${taken.get(n.toLowerCase())}`);
  cards = cards.replace(re, (all, head, was) => `${head}names: ${was} | ${names.join(' | ')}\n`);
}

let depth = lf(fs.readFileSync(`${ROOT}DEPTH.md`, 'utf8'));
const life = OPEN('life');
const count = depth.split(`\n${life}\n`).length - 1;
if (depth.includes(OPEN('names'))) problems.push('DEPTH.md already has names blocks');
if (count < 25) problems.push(`only ${count} profiles found`);
depth = depth.split(`\n${life}\n`).join(`\n${OPEN('names')}\n${CLOSE}\n\n${life}\n`);

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(`${ROOT}ledger/cards.md`, cards);
writeSafe(`${ROOT}DEPTH.md`, depth);
console.log(`cards: ${Object.keys(ADD).length} cards gain ${Object.values(ADD).flat().length} names. DEPTH.md: ${count} profiles gain an Also known as block. Now: node tools/plot.mjs profiles`);
