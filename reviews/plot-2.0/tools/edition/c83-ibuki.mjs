// C83 (23 November): her idea about Mr. Ibuki's curse, recorded and not built. The ledger first: two secrets and a
// line on his card. Then DEPTH.md: a seed in Book Three's Still to build, with the timing left open, and her words in
// Kept for later (D174), copied from the rants archive. Every change found exactly once, or nothing is written.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const archive = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n');
const line = archive.split('\n').find((l) => l.startsWith('> I want to talk about the Secretary to the Mayor.'));
if (!line) throw new Error('her words not found in the archive');
const hers = line.replace(/^>\s?/, '');

const C83 = `## C83 · Mr. Ibuki's curse, and the side quest that frees him to lie
when: 23 Nov 2026
where: story talk with the Boss Agent, relayed to the Plot Agent
summary: The mayor's secretary was cursed: a Fey quarrel, ordinary for a kitsune. It was meant to break him, to make him unemployable in politics, and instead he was clever and turned it to his advantage. A small side quest for the future: the players help him track down the Fey who cursed him and turn the tables, or force them to undo it. The players get a good reward; the unseen effect is that he can now lie to everyone without being detected, and he does not make it known that this has changed. It could matter greatly if he later comes into conflict with the group. Very long term, recorded so as not to be forgotten.
words: 2026-11-23 · story talk: Mr. Ibuki's curse
did: Recorded, not built. S-ibuki-curse (why he cannot lie) and S-ibuki-free (the unseen cost, so that no later card lets it slip); a line on his card; a seed in Book Three's Still to build, with the timing left open; her words in DEPTH.md's Kept for later (D174).
status: done
`;

const SECRETS = `## S-ibuki-curse · Why Mr. Ibuki cannot lie
truth: The foxfire at his ears when he says anything untrue is a curse, laid on him by a Fey in a quarrel of the ordinary kitsune kind, meant to break him and make him unemployable in politics. He was clever enough to make it his fortune: the one honest man in City Hall, the keeper of the mayor's book of promises.
cover: All of City Hall knows that he cannot lie. Nobody asks why.
holders: Mr. Ibuki · the Fey who cursed him.
table: pending
six: pending
world: never
roads: B1.C1.E1.S1
pays: A side quest, much later: the six help him find the Fey and undo the curse (S-ibuki-free).
mark: ◆ C83 · ◇ the quarrel's details, and who the Fey is

## S-ibuki-free · Mr. Ibuki can lie, once the curse is lifted
truth: If the six help Mr. Ibuki undo his curse, he can lie to everyone without being detected, and he tells nobody that this has changed. City Hall, the mayor and the six go on trusting the foxfire that is no longer there.
cover: He is still the man who cannot lie.
holders: Mr. Ibuki, once it happens.
table: never
six: never
world: never
roads: pending
pays: If he ever comes into conflict with the group, the one man everybody believes can deceive them all.
mark: ◆ C83 · ◇ that no card may let a check find it
`;

const SEED = `- **Mr. Ibuki's curse** (yours, C83; the timing is open). A side quest: the six help him track down the Fey who cursed him, and turn the tables or force the curse undone. They get a good reward; unseen, he can now lie without the foxfire, and tells nobody (S-ibuki-free). When it happens changes what his honesty means elsewhere, and is not decided: before Founding Day (Book Two), his falling out with the mayor there could rest on a lie; between Founding Day and the audit (Book Three), the book of promises that proves the broom could be one he has doctored; after the audit and before the day (Book Four), the city empties on the word of a man who no longer has to tell the truth; or after Book Four, it waits for Book Five, or for never.`;

const KEPT = `\n\n**Mr. Ibuki's curse** (23 November). For a side quest, its timing open (Book Three's Still to build). The ledger holds it: C83, S-ibuki-curse, S-ibuki-free.\n\n> ${hers}`;

// the ledger first
const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
if (/^## C83 /m.test(load('ledger/notes.md'))) throw new Error('C83 taken');
if (/^## S-ibuki-/m.test(load('ledger/secrets.md'))) throw new Error('S-ibuki taken');
const cardFrom = 'is: The tidy young kitsune from the Mayor\'s Liaison Office, who brings the city\'s polite requests. He does not know where his tips come from.';
if (load('ledger/cards.md').split(cardFrom).length !== 2) throw new Error('ibuki card not found once');
files['ledger/cards.md'] = files['ledger/cards.md'].replace(cardFrom, () => `${cardFrom} Why he cannot lie is a Fey's curse he turned to his advantage (S-ibuki-curse, C83).`);
const add = (rel, rec) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${rec}`; };
add('ledger/notes.md', C83);
add('ledger/secrets.md', SECRETS);

// the story: every change or none (edlib stops before writing)
edit('DEPTH.md', [
  { name: "Book Three's Still to build: Ibuki's curse", find: '- **Manako, once he is named.** Nothing follows yet, and two chapters later he is making Sap for the Directorate.', after: `\n${SEED}` },
  { name: 'Kept for later: her words', find: 'They see things that will be impossibly weird to explain and which will only make sense later.', after: KEPT },
]);
for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
