// C89, C90 (24 November): her beetle races on the island, and their payoff. Recorded, not built. Her words copied
// from the rants archive, never retyped, into DEPTH.md's Kept for later. The plan is scenes/B1-beetle-races.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const lines = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
const one = lines.find((l) => l.startsWith('> NEW FUN IDEA!'));
const two = lines.find((l) => l.startsWith('> SHIT! YES!'));
const three = lines.find((l) => l.startsWith('> One beetle per volunteer'));
if (!one || !two || !three) throw new Error('her words not found');

const notesFile = path.join(ROOT, 'ledger/notes.md');
const notes = fs.readFileSync(notesFile, 'utf8');
if (/^## C(89|90) /m.test(notes)) throw new Error('C89 or C90 taken');
const depthFile = path.join(ROOT, 'DEPTH.md');
const depth = fs.readFileSync(depthFile, 'utf8');
if (!depth.includes('**Ondine, in her own voice**') || depth.includes('**Beetle racing on the island**')) throw new Error('Kept for later not as expected');

const NOTES = `
## C89 · Beetle racing on the island: a rowdy, low-stakes race on a barrack floor
when: 24 Nov 2026
where: a new story idea, unprompted, to the Boss Agent
summary: Somebody on the island talks about beetle racing. It is partly run by people from the island's chemistry and science labs, because it needs some very fast beetles and the chemicals for a shrinking potion. The six are encouraged to enter, and are offered a beetle. The track is very small: an obstacle course across a barrack floor, of crates and soldiers' odds and ends. Every beetle gets a rider, who drinks the potion and shrinks to ride it. The gag: the group is handed a very small saddle; the other competitors laugh, drink, shrink, and saddle up that way. It is extremely rowdy, and sabotage and foul play from all sides are encouraged; the players who are not riding help or hinder from outside, and the riders use a variety of skills. A good role-play description of something that gives a beetle an edge earns a bonus. If the players enjoy it, even losing is winning, because a rematch can come later, with more traps and dangers and everything bigger. By the third race the Founders are in the crowd, and the island's guards are afraid to be found there, because they love it and should be shutting it down and sending everyone to bed.
words: 2026-11-24 · Boss Agent session
did: Recorded, not built. The plan is scenes/B1-beetle-races.md: race one on an island liberty in the Fortnight, race two in Retrofit, race three in Irregular, with the Founders under their island names. Her words in DEPTH.md's Kept for later. The draught is the labs' chemistry, not a spell, because the Rock drinks magic: that is why the labs run it. One question for her, in C90.
status: done

## C90 · The beetle races' payoff: shrink and ride, once, for real
when: 24 Nov 2026
where: her answer to the Boss Agent's idea of a later mission that needs someone the size of a beetle, and its question about one beetle or one for the group
summary: The races run two or three times in the whole adventure, each bigger than the last. Then, towards the end of this arc, the six are with these same people in a more dangerous situation, where the best answer is to shrink and ride the beetles: to go inside something very small, or cross a space unseen, or something else where being very small helps. All the race's challenges come back once more, with much higher stakes and an objective that moves the plot forward. One beetle per volunteer: lots of players controlling one vehicle does not tend to work, and she wants to avoid it. The mechanics stay simple and fun, never SF2E's vehicle rules.
words: 2026-11-24 · Boss Agent session
did: Proposed in scenes/B1-beetle-races.md: the payoff is the warehouse on the night of Bell Street, where riders can get in unseen without a single machine walking outside the mile. One question for her, through the Boss: whether "this arc" is Book One (A, recommended), or the races spread over Books One and Two (B). Decided small (mine): one beetle per volunteer wins over the first message's one beetle for the group, being the newer.
status: open
`;

const KEPT = `\n\n**Beetle racing on the island** (24 November). Races on a barrack floor, and their payoff; the plan is in \`scenes/B1-beetle-races.md\`, and the ledger holds C89 and C90.\n\n> ${one.replace(/^>\s?/, '')}\n\n> ${two.replace(/^>\s?/, '')}\n>\n> ${three.replace(/^>\s?/, '')}`;
fs.writeFileSync(depthFile, depth.replace(/\s+$/, '') + KEPT + '\n');
fs.writeFileSync(notesFile, notes + NOTES);
console.log('written: DEPTH.md, ledger/notes.md');
