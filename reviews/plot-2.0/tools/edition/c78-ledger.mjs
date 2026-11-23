// C78 and D170: her choice in RIFTS.md (23 November): the four's research reaches Baldwin through the fitter, with
// Rand's archive as the fallback if the six catch her. The ledger first: S-research's holders and roads. RIFTS.md
// records the choice. Every change found exactly once, or nothing is written. Run once.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C78 = `## C78 · The founders' research reaches Baldwin through the fitter
when: 23 Nov 2026
where: the choice in RIFTS.md, relayed by the Boss Agent: how the four's secret rift research reaches Baldwin
summary: She pressed "A: The fitter (Recommended)": Evangeline copies the four's notes as she once copied the Gen Two drawings, and takes them to the steelworks; if the six catch her at it, the theft falls back to Rand's archive. Everything else in RIFTS.md that is marked as mine she did not strike, so it stands as my proposal until each scene's pass reads it.
words: 2026-11-23 · the founders' research reaches Baldwin through the fitter
did: D170. The ledger first: S-research gains the fitter as a holder, Rand's archive as the fallback, and the fitter's audit, where she keeps her count in two books, as a road. RIFTS.md records the choice. The ripples reach DEPTH.md at the editions D170 names.
status: done
`;

const D170 = `## D170 · The four's research reaches Baldwin through the fitter
says: Evangeline, the Certifying Fitter, copies the four's notes on their secret rift research as she once copied every drawing of the Gen Two machines, and takes them to Baldwin's steelworks. She was Anabala's junior assistant for years, and she certifies every machine on the island, the Lid included. If the six catch her at it, the theft falls back to Rand's archive: Baldwin's people find where Rand lives, and take it, and the six's search for Rand becomes a race.
topic: baldwin
from: C78
in: pending, B4.C14/the-ransom, doc:RIFTS.md
status: fixed
`;

const SWAPS = [
  ['ledger/secrets.md',
    'holders: the four · the two who came out · Rand, who kept the island\'s honest archive.',
    'holders: the four · the two who came out · Rand, who kept the island\'s honest archive · the fitter, who copies the notes for her patron (D170; if the six catch her, his people take Rand\'s archive instead).'],
  ['ledger/secrets.md',
    'roads: B1.C1.E1/cold-open-first-light, F6, B2.C8/down, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8',
    'roads: B1.C1.E1/cold-open-first-light, B1.C2.E3.S4, F6, B2.C8/down, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8'],
  ['RIFTS.md',
    '**My recommendation: A.** It needs nothing new, and it says something about the fitter that is already true.',
    '**She chose A** (23 November, C78, D170). **My recommendation was A.** It needs nothing new, and it says something about the fitter that is already true.'],
];

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C78'], ['ledger/decisions.md', 'D170']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} is already in ${rel}: claim another number`);
}
for (const [rel, from, to] of SWAPS) {
  const text = load(rel);
  const count = text.split(from).length - 1;
  if (count !== 1) throw new Error(`${rel}: expected the text once, found it ${count} times: ${from.slice(0, 60)}...`);
  files[rel] = text.replace(from, () => to);
}
const add = (rel, record) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${record}`; };
add('ledger/notes.md', C78);
add('ledger/decisions.md', D170);
for (const [rel, text] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), text); console.log(`written: ${rel}`); }
