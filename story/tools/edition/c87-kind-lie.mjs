// C87 (24 November): why Ondine cursed Mr. Ibuki, her pick, "the kind lie". The ledger: S-ibuki-curse's truth,
// S-hinata (new); DEPTH.md: Book Three's seed. The plan file gets its section by hand. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const swap = (rel, from, to) => {
  const t = load(rel);
  if (t.split(from).length !== 2) throw new Error(`${rel}: not found once: ${from.slice(0, 50)}`);
  files[rel] = t.replace(from, () => to);
};

swap('ledger/secrets.md',
  'truth: The foxfire at his ears when he says anything untrue is a curse, laid on him by a Fey in a quarrel of the ordinary kitsune kind, meant to break him and make him unemployable in politics.',
  "truth: The foxfire at his ears when he says anything untrue is a curse. Six years ago (4915) Ondine Ninebells, a Fey of great power, came to Kurose hunting servants who had run from her household in the First World: a gnome family. Ibuki, then a junior clerk at City Hall's register of residents, looked her in the eye, lied beautifully, and sent her the wrong way. When she found out she cursed him, so that no lie of his would ever pass unseen again, meaning to break him and make him unemployable in politics (C87). He has never told anyone why. So the most honest man in City Hall is honest because he once told the bravest lie in the city.");
swap('ledger/secrets.md', 'holders: Mr. Ibuki · Ondine Ninebells, the Fey who cursed him (C86); why she did is hers to choose.',
  'holders: Mr. Ibuki · Ondine Ninebells, the Fey who cursed him (C86, C87) · the gnome family he saved, who never learned his name.');

if (/^## S-hinata /m.test(load('ledger/secrets.md'))) throw new Error('S-hinata taken');
files['ledger/secrets.md'] += `
## S-hinata · Who Hinata is, and why the shop sings
truth: Hinata, the gnome at Kamo-ya, is the youngest of the family that ran from Ondine Ninebells's household in the First World. She was fourteen when a young clerk lied for them; she never knew his name. Ondine took Mr. Kamo's petty commission because she was still looking: the quacking song is her cover, and its anchor, the lucky duck on the counter, is her way of watching the street. She has not recognised Hinata, who has spent every day since inside a duck costume, under a noise nobody can think through.
cover: A Fey illusionist did a silly job for a duck shop, and went home.
holders: Hinata · her family · Ondine, in part: she is watching, and has not found her.
table: never
six: never
world: never
roads: B1
pays: In the errand, "call the Fey back" stops being a joke: Hinata begs the six not to. Later, lifting Mr. Ibuki's curse means facing Ondine for both of them, the clerk who lied and the girl he lied for, who have never met.
mark: ◆ C87 · ◇ the year, her age, the register, the costume as a hiding place
`;

if (/^## C87 /m.test(load('ledger/notes.md'))) throw new Error('C87 taken');
files['ledger/notes.md'] += `
## C87 · Why Ondine cursed Mr. Ibuki: the kind lie
when: 24 Nov 2026
where: her pick, without changes, of the Boss Agent's option 1
summary: Long ago Ondine came to Kurose hunting runaway servants of her household in the First World, a gnome family (gnomes first came out of the First World, and a few still slip out). The young kitsune clerk Ibuki looked her in the eye, lied beautifully, and sent her the wrong way; when she found out, she cursed him so that no lie of his would pass unseen again, and he has never told anyone why. The most honest man in City Hall is honest because he once told the bravest lie in the city. The runaway family's youngest is Hinata, Kamo-ya's gnome; that is why a powerful Fey took a petty commission from a duck shop: she was looking, and the song is her way of watching. So calling the Fey back becomes a real choice, and Hinata begs the six not to; lifting Ibuki's curse later means facing Ondine for both of them.
words: 2026-11-24 · Boss Agent session
did: S-ibuki-curse's truth, and S-hinata (new); Book Three's seed; scenes/B1-kamo-ya.md. Decided small (mine): six years ago, 4915; Hinata was fourteen; Ibuki was a junior clerk at City Hall's register of residents, which is where a hiding family comes for papers; she never learned his name; the duck costume is her hiding place, and Ondine, watching, has not recognised her.
status: done
`;

edit('DEPTH.md', [{ name: "Book Three's seed: facing Ondine for both",
  find: 'They get a good reward; unseen, he can now lie without the foxfire, and tells nobody (S-ibuki-free).',
  to: "They get a good reward; unseen, he can now lie without the foxfire, and tells nobody (S-ibuki-free). The Fey is Ondine Ninebells, who cursed him because he once lied to save a family of runaway gnomes, and whose song still plays over Kamo-ya: lifting his curse means facing her for him and for Hinata, the girl he lied for, who never knew his name (C87)." }]);
for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
