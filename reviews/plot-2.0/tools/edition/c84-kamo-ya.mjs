// C84, C85 (24 November): her duck shop and Kamo's letter, recorded and not built. The notes, and her words in
// DEPTH.md's Kept for later (D174), copied from the rants archive. The working file is scenes/B1-kamo-ya.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const lines = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
const one = lines.find((l) => l.startsWith('> A fun location / two fun NPCs'));
const twoLine = lines.find((l) => l.includes('The players discover that all is not funny'));
if (!one || !twoLine) throw new Error('her words not found');
const two = twoLine.slice(twoLine.indexOf('The players discover that all is not funny'));

const notes = `
## C84 · A duck shop with a quacking song: a low-stakes errand
when: 24 Nov 2026
where: story talk with the Boss Agent, relayed to the Plot Agent
summary: A small duck-themed shop selling cheap meals, open on two sides to the street. The owner had a powerful Fey illusionist add an illusion to bring in more customers; it worked, but a duck shop got a duck song, just quacks at different pitches, playing every minute of the day and night. The owner left on safari to the other side of Golarion, the illusionist went back to the First World, and nobody knows how to undo it. Two non-human employees in worn duck costumes, at the edge of breakdown, ask the six for help. At least three fun, original ways to stop it, then rolls she makes up. Low stakes, low level, a chance for comedy: the neighbours must hate them.
words: 2026-11-24 · Boss Agent session
did: Recorded in scenes/B1-kamo-ya.md, with the Boss's draft made into a plan: Book One, a liberty errand in Chapter Two or Three; Gon and Hinata; six ways to stop it. Her words in DEPTH.md's Kept for later. The song exists (tools/audio-sketches/quack-song.mjs). The place is the Map Agent's to site.
status: done

## C85 · Kamo's letter: the rich leave first
when: 24 Nov 2026
where: story talk with the Boss Agent, on its draft of the duck shop
summary: All is not funny. In the office the six find a letter from Kamo to the branch manager: he went "on safari" because he had hints from on high that something bad was going to happen, and out of town is the best place to be if the city is destroyed; if it is not, he expects to be back within forty days. The rich being the first to flee is a theme: they have the means to prepare magical ways to escape in a hurry, and the less fortunate must take more ordinary means.
words: 2026-11-24 · Boss Agent session
did: The ripple worked out in scenes/B1-kamo-ya.md: the forty days run out near the end of Book One; the rich leave early by magic, the rest have the bag by the door and the mayor's lifeboat; what the six can see, change and sway. One question for her, through the Boss: where the hints came from (A, a priest on the hill who sells readings of the bells, recommended). Optional: whether Ondine is the Fey who cursed Mr. Ibuki.
status: open
`;
const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C8[45] /m.test(text)) throw new Error('C84 or C85 taken');

const KEPT = `\n\n**Kamo-ya, the quacking shop** (24 November). A low-stakes errand for Book One, on a liberty; the plan is in \`scenes/B1-kamo-ya.md\`, and the ledger holds C84 and C85.\n\n> ${one.replace(/^>\s?/, '')}\n\n> ${two}`;
edit('DEPTH.md', [{ name: 'Kept for later: Kamo-ya', find: 'This is a very very long term thing to think about, but I want it recorded so we don\'t forget it.', after: KEPT }]);
fs.appendFileSync(file, notes);
console.log('ledger/notes.md: C84, C85 appended');
