// C81 and D173: her choice C at the ransom (23 November). Appended; RIFTS.md records it. Run once.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C81 = `## C81 · At the ransom Baldwin blackmails the four, then exposes them
when: 23 Nov 2026
where: the second choice in RIFTS.md, relayed by the Boss Agent
summary: She chose C: at the ransom Baldwin first blackmails the four in private with their secret research, and when they refuse, exposes it. The rest of RIFTS.md's added section, marked as mine, stands as my proposal.
words: 2026-11-23 · at the ransom Baldwin blackmails the four, then exposes them
did: D173. RIFTS.md records the choice. It reaches DEPTH.md at the ransom's edition.
status: done
`;
const D173 = `## D173 · At the ransom, blackmail first, then exposure
says: At the ransom Baldwin uses the four's secret research in two steps: first as blackmail, in private, to the four alone; and when they refuse, as exposure, to the gods and the city. The four get a choice of their own to make, and the six a window between the two to act in. If the six have told the Council first, the blackmail has nothing to hold, and he goes straight to his gun.
topic: baldwin
from: C81
in: pending, B4.C14/the-ransom, doc:RIFTS.md
status: fixed
`;
const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C81'], ['ledger/decisions.md', 'D173']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} taken`);
}
const from = '**My recommendation: C.** It gives the four a choice of their own to make on the page';
const r = load('RIFTS.md');
if (r.split(from).length !== 2) throw new Error('RIFTS.md anchor not found once');
files['RIFTS.md'] = r.replace(from, () => `**She chose C** (23 November, C81, D173). ${from}`);
const add = (rel, rec) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${rec}`; };
add('ledger/notes.md', C81); add('ledger/decisions.md', D173);
for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
