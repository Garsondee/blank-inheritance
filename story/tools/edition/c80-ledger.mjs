// C79, C80, D171, D172 (23 November): her note that Stagecraft pictures need not be perfect; what the two see in the
// void; the founders' research hidden from the Council, with blackmail, Rupiah's augury and its blind spot, and code
// names. Appends the records and updates D163 and S-research. Every change found exactly once, or nothing written.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C79 = `## C79 · Stagecraft pictures need not be perfect
when: 23 Nov 2026
where: a note left for the Plot Agent, on its pass of Assembly, which asked for the four draped chairs to be added to the drill hall's picture
summary: Do not be a perfectionist with the Stagecraft pictures. They will come out incomplete, missing details that were wanted, and that is fine: the players use their theatre of the mind, and the cards moving on the stage take the eye from the background.
words: 2026-11-23 · Stagecraft pictures need not be perfect; the cards and theatre of the mind carry the rest
did: Assembly's finding 6 (the draped chairs) is withdrawn: the chairs are told, and at most a prop. Kept as a working rule: a picture is judged on whether it carries the scene, never on every detail. In the taste file.
status: done
`;

const C80 = `## C80 · What the two see in the void; the founders' research hidden from the Council, with augury, blackmail and code names
when: 23 Nov 2026
where: her note to the Boss Agent, relayed to the Plot Agent, on RIFTS.md
summary: In the void the two cannot move, but they can see: Azlant, the two gods frozen in time too, and things impossibly weird to explain that only make sense later. And the founders act outside the Council's knowledge: a huge, dangerous secret, and powerful blackmail over the founders and the Directorate, that they researched something so dangerous and risked causing the Second Impact themselves. They regularly used very high-powered magic to augur the future in case their own research caused it, to know to stop if it would end in disaster; they knew they were playing with fire and tried to cover themselves, but they did not account for Baldwin stealing from them. The research needs code names, hints and mysteries built around it, so the players slowly learn what is going on in Kurose: a fun reveal.
words: 2026-11-23 · slower: fewer agents at once, medium effort; what the two see in the void; the founders' research hidden from the Council, augury, blackmail, code names; the bracketed usage note is not malicious
did: D171 and D172. D163 gains what the two see; S-research gains the Council's ignorance, the augury and its blind spot, the code names and the blackmail. RIFTS.md has a new section with the breadcrumbs, scene by scene.
status: done
`;

const D171 = `## D171 · In the void the taken cannot move, but they can see
says: What the two experience in the void: they cannot move, but they can see. They see Azlant. They see the two gods, frozen in time too. They see things that will be impossibly weird to explain, which only make sense later. What they saw comes back slowly, with their memories, and it is a seed for much later; so is what the taken who walk out of the Glass Shoal remember.
topic: flashbacks
from: C80
in: pending, F1, B3.C11/the-glass-shoal, doc:RIFTS.md
status: fixed
`;

const D172 = `## D172 · The founders' research is hidden from the Council, augured by Rupiah, and learned slowly
says: The founders act outside the Council's knowledge. It is a huge, dangerous secret, and powerful blackmail over the founders and the Directorate: that they researched something so dangerous, and risked causing the Second Impact themselves. They knew they were playing with fire, so they regularly used very high-powered magic to augur the future, in case their own research would cause it, so as to stop if it would. They did not account for Baldwin stealing from them. The research has code names, hints and mysteries built around it, and the players learn slowly what is going on in Kurose: a fun reveal.
topic: the-four
from: C80
in: pending, B3.C11/the-glass-shoal, B4.C14/the-ransom, doc:RIFTS.md
status: fixed
`;

const SWAPS = [
  ['ledger/decisions.md',
    'which is how the four learn that the taken live.',
    'which is how the four learn that the taken live. In the void they could not move, but they could see: Azlant, the two gods frozen in time, and things that only make sense later (C80, D171).'],
  ['ledger/secrets.md',
    'cover: The founders guard the world against a second rift.',
    "cover: The founders guard the world against a second rift.\nhidden-from: The Council knows nothing of it (D172). To it the Lid is a weapon and its test a boiler explosion. Known, it is blackmail over the four and the Directorate: they risked the Second Impact themselves.\nguard: Rupiah augurs before every test, to stop if it would end in the Second Impact. ◇ The augury is divine sight, and like the bells it cannot see anything that runs through the makers' work: Baldwin lives on the makers' medicine, so he is its blind spot (S-bells-blind). That is why it never saw him coming.\nnames: ◇ Gently, the four's own word for the work; the Almanac, Rupiah's auguries, filed as long-range weather; boiler work, the cover for a test; the Lid, the machine's public name."],
];

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C79'], ['ledger/notes.md', 'C80'], ['ledger/decisions.md', 'D171'], ['ledger/decisions.md', 'D172']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} is already in ${rel}`);
}
for (const [rel, from, to] of SWAPS) {
  const text = load(rel);
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`${rel}: found ${n} times: ${from.slice(0, 50)}`);
  files[rel] = text.replace(from, () => to);
}
const add = (rel, r) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${r}`; };
add('ledger/notes.md', C79); add('ledger/notes.md', C80);
add('ledger/decisions.md', D171); add('ledger/decisions.md', D172);
for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
