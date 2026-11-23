// C77, D167 to D169: her answer to the bead explanation (23 November). Q17 settled (the bead, and why the four kept
// it); the throughline that the four have secretly researched opening rifts to bring the taken home, and that their
// research enables Baldwin's Second Impact; the mad pilot at the range. D163 gains what the two remember; the ledger
// first: S-research (new), S-lid and E-lid-test. Every change found exactly once, or nothing is written. Run once.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C77 = `## C77 · The bead: the shape is liked; the founders secretly research opening rifts, and that research enables Baldwin's Second Impact; the mad pilot at the range
when: 23 Nov 2026
where: her answer, to the Boss Agent, to the Plot Agent's explanation of the bead (Q17), relayed whole
summary: She likes the overall shape of the bead, and asks whether the founders decided that the risk to the world was too great to close the rift gently: perhaps a minor plot hole, or something that needs better explaining. The founders knew that the taken were not dead, so the two new people must have enough memories to understand that they were suspended, not dying. The founders knowing that people can be saved has a nobility about it, because they could have been working on the solution to getting them back for just as long. Which means that Rupiah, Anabala, Shucks and even Hyuck could be the people doing a great deal of research on rifts, and creating new ones, which could give Baldwin the weapon he needs at the end. She asks whether she is repeating the plot already written or improving its throughline. She loves the inverted world in which the people most charged with preventing a second rift have been secretly doing dangerous research into opening more, only to rescue the people trapped by the first: it is the four founders who enable Baldwin to cause the real Second Impact, because they did the research that he never could. For the range: a skill test to see whether the six's new vehicles or Frames take damage on their very first outing; it is not their fault if a mad pilot does it, but people may still point and laugh, and they lose some Hit Points before the first fight at Frame scale.
words: 2026-11-23 · the mad pilot at the range costs the six their first HP; the bead: the shape is liked; the founders secretly research opening rifts, and that research enables Baldwin's Second Impact
did: D167 (Q17 settled: the bead, and why the four kept it); D168 (the throughline); D169 (the mad pilot at the range, pending its scene's pass, with the Rules Agent). D163 now says what the two remember: the inside, being held alive. The ledger first: S-research, the four's secret work, new; S-lid and E-lid-test, the Lid as their machine and its test as their first door. Her question answered from DEPTH.md: about half was there (the four caused the first rift and crushed it knowing; they kept the bead, three of the ship's guns and the second vial; the Directorate built the Lid from that vial and its test opened the Glass Shoal; Baldwin's Benefactor carries one of the founders' guns, loaded from the cradle), and the half that is new is the reason that joins them: the four's secret rescue, and that it is their own knowledge, not only their leftover weapons, that arms him. The full account, and one choice that is hers (how the research reaches Baldwin), are in RIFTS.md.
status: done
`;

const D167 = `## D167 · The cold open ends on the bead, which the four kept for the day the door could be opened
says: She likes the overall shape of the bead, and it stays as the cold open's discovery: the first rift, crushed and not destroyed, a door with everyone it took behind it, picked out of the crater by the gnoll and carried in his coat for two hundred years. The four kept it even from the council that had just chosen silence, for the day the door could be opened: that has a nobility about it, because they could have been working on the way to bring the taken back for just as long.
topic: flashbacks
from: C77
in: B1.C1.E1/cold-open-first-light, F8
status: fixed
`;

const D168 = `## D168 · The four have secretly researched opening rifts, to bring the taken home, and their research arms Baldwin
says: The founders knew that the people the first rift took were alive, and that people can be saved. So Rupiah, Anabala, Shucks and even Hyuck have spent the two hundred years since doing dangerous research on rifts in secret, creating new ones, to bring the taken home. It is a wonderfully inverted world: the people most charged with preventing a second rift have been secretly researching how to open more, only to rescue the people trapped by the first. And it is the four founders who enable Baldwin to cause the real Second Impact: they did the research that he never could.
topic: the-four
from: C77
in: pending, P1.8, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8, doc:RIFTS.md, doc:FOUNDERS.md
status: fixed
`;

const D169 = `## D169 · At the range, a mad pilot can cost the six their first Hit Points
says: The range is a skill test to see whether the six's new vehicles or Frames take damage on their very first outing. It is not their fault if a mad pilot does it, but people may still point and laugh, and the six lose some Hit Points before the first fight at Frame scale.
topic: table
from: C77
in: pending, B1.C1.E2.S6
status: fixed
`;

const S_RESEARCH = `## S-research · The four's secret work: a door for the taken
truth: For two hundred years the four have worked in secret to bring home everyone the first rift took. That needs a rift that is open and is closed gently, so they have been learning to open one on purpose. The people most charged with preventing a second rift have been learning how to make one. The Lid is that work made into a machine, built at the Council's order as a weapon; its test at sea in 4879 was their first door, and it opened onto the place where the taken are held, at the Glass Shoal. Their notes are the research that Baldwin never could have done himself, and with them he causes the real Second Impact.
cover: The founders guard the world against a second rift.
holders: the four · the two who came out · Rand, who kept the island's honest archive.
table: B3.C11/the-glass-shoal
six: B3.C11/the-glass-shoal
world: B4.C14/the-ransom
roads: B1.C1.E1/cold-open-first-light, F6, B2.C8/down, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8
pays: The inverted world: the guardians against a second rift caused the first, crushed it knowing who was inside, and have spent two hundred years learning to open the next one to undo it; and their own work is what the worst man uses to cause it.
rests: E-first-impact, E-breaking, E-lid-built, E-lid-test
mark: ◆ D168 · ◇ the Lid as its machine; the Glass Shoal as their first door; Rand's archive; when each learns it
`;

const SWAPS = [
  ['ledger/decisions.md',
    'She sees the amnesia as a seed: if rifts close later and people are brought out of them confused and amnesiac, they can be set up for misunderstandings or plot mysteries.',
    'She sees the amnesia as a seed: if rifts close later and people are brought out of them confused and amnesiac, they can be set up for misunderstandings or plot mysteries. Their amnesia is of who they were. What they remember is the inside: that they were held there, alive, among others, and not dying (C77), which is how the four learn that the taken live.'],
  ['ledger/secrets.md',
    'holders: the senior Directorate · the Council.',
    'holders: the senior Directorate · the Council · the four, who led its making, and know what they hoped it was (D168, S-research).'],
  ['ledger/spine.md',
    'Three technicians are taken. They are filed as dead in a boiler explosion. The scar never closes',
    'Three technicians are taken. They are filed as dead in a boiler explosion. The scar never closes. For the four it was their first door to the taken, and they could not close it gently (D168)'],
];

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C77'], ['ledger/decisions.md', 'D167'], ['ledger/decisions.md', 'D168'], ['ledger/decisions.md', 'D169'], ['ledger/secrets.md', 'S-research']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} is already in ${rel}: claim another number`);
}
for (const [rel, from, to] of SWAPS) {
  const text = load(rel);
  const count = text.split(from).length - 1;
  if (count !== 1) throw new Error(`${rel}: expected the text once, found it ${count} times: ${from.slice(0, 60)}...`);
  files[rel] = text.replace(from, () => to);
}
// Q17 settled by D167
{
  const rel = 'ledger/decisions.md';
  const lines = load(rel).split('\n');
  const at = lines.findIndex((l) => l.startsWith('## Q17 · '));
  let end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
  if (end < 0) end = lines.length;
  const status = lines.findIndex((l, i) => i > at && i < end && l.replace(/\r$/, '') === 'status: open');
  if (at < 0 || status < 0) throw new Error('Q17: not found open');
  lines.splice(status, 1, 'settled: D167 (C77)', 'status: settled');
  files[rel] = lines.join('\n');
}
// S-research goes after S-lid
{
  const rel = 'ledger/secrets.md';
  const text = load(rel);
  const at = text.indexOf('## S-lid ');
  const next = text.indexOf('\n## ', at + 5);
  if (at < 0 || next < 0) throw new Error('S-lid: not found, or it is the last record');
  files[rel] = `${text.slice(0, next + 1)}${S_RESEARCH}\n${text.slice(next + 1)}`;
}
const add = (rel, record) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${record}`; };
add('ledger/notes.md', C77);
add('ledger/decisions.md', D167);
add('ledger/decisions.md', D168);
add('ledger/decisions.md', D169);
for (const [rel, text] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), text); console.log(`written: ${rel}`); }
