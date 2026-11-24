// C88 (24 November): Ondine, in her own voice. Her words copied from the rants archive, never retyped: V-ondine's
// "says", and DEPTH.md's Kept for later. S-hinata learns the family is centuries out of its time. Every change or none.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const arch = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
const her = arch.find((l) => l.startsWith('> "Stolen! Enslavement?'));
if (!her) throw new Error('her words not found');
const words = her.replace(/^>\s?/, '');                 // with her own quotation marks
const bare = words.replace(/^"|"$/g, '');               // the line itself, for "says"

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const swap = (rel, from, to) => {
  const t = load(rel);
  if (t.split(from).length !== 2) throw new Error(`${rel}: not found once: ${from.slice(0, 50)}`);
  files[rel] = t.replace(from, () => to);
};

swap('ledger/secrets.md',
  'She was fourteen when a young clerk lied for them; she never knew his name.',
  'She was fourteen when a young clerk lied for them; she never knew his name. Time barely passes in Ondine\'s part of the First World: the family served her there for centuries, ran, and came out unaged, to find everyone they had known long dead (C88). They are out of their time as well as on the run.');
swap('ledger/secrets.md', 'mark: ◆ C87 · ◇ the year, her age, the register, the costume as a hiding place',
  'mark: ◆ C87, C88 · ◇ the year, her age, the register, the costume as a hiding place');

if (/^## V-ondine /m.test(load('ledger/voices.md'))) throw new Error('V-ondine taken');
files['ledger/voices.md'] += `
## V-ondine · Ondine Ninebells
speaks: Ondine Ninebells, a Fey of great power, from her part of the First World
wants: Her gnomes back, and to be thanked for what she gave them.
fears: Being thought cruel. She does not believe she is.
never: Admit that keeping them was theft, or that the centuries cost them anything she owes.
knows: That a clerk lied to her six years ago, and she cursed him for it. That her family of gnomes is somewhere in Kurose. Not that the girl in the duck costume is one of them.
says: ${bare}
next: Watches the street through the lucky duck on Kamo-ya's counter, and waits. Called back by Fey custom, she comes, bargains, and looks harder.
see: Her song over Kamo-ya, her anchor on the counter, the foxfire at Mr. Ibuki's ears; and, if she is called, Ondine herself, charming and entirely sure she is the kind one.
change: Whether she is called back, and so whether she comes close to Hinata. Whether her anchor still watches the street.
sway: A Fey bargain, on her own terms; flattery of her generosity works better than any argument about freedom.
at: B3
as-of: R2
`;

if (/^## C88 /m.test(load('ledger/notes.md'))) throw new Error('C88 taken');
files['ledger/notes.md'] += `
## C88 · Ondine, in her own voice: the gnomes are her pet servants, and time barely passes where she lives
when: 24 Nov 2026
where: her message to the Plot Agent, written as Ondine speaking, after the kind lie (C87)
summary: Ondine does not think she stole anyone. The gnomes are her pet servants; in her part of the First World time barely passes, so they spend a few hundred years together, they come to know and love her, they escape at last, and when they come back to Golarion they have not aged a day. All their friends and family are dead, but they should be thanking her for several hundred years of extra living.
words: 2026-11-24 · Plot Agent session
did: V-ondine (new), with her line as what she says, word for word. S-hinata: the family served her for centuries, came out unaged six years ago, and everyone they knew was dead; they are out of their time as well as on the run. scenes/B1-kamo-ya.md. Her words in DEPTH.md's Kept for later. Mine, small: the rhyme with the taken in the rift, who do not age either, is noted and not built.
status: done
`;

const KEPT = `\n\n**Ondine, in her own voice** (24 November, C88). Under Kamo-ya: why she thinks she is the kind one.\n\n> ${words}`;
{ const p=path.join(ROOT,'DEPTH.md'); const d=fs.readFileSync(p,'utf8'); if(!d.includes('**Kamo-ya, the quacking shop**')||d.includes('**Ondine, in her own voice**')) throw new Error('Kept for later not as expected'); files['DEPTH.md']=d.replace(/\s+$/,'')+KEPT+'\n'; }

for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
