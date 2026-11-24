// C92 corrected by her (24 November): 'Heroes' is only the name of the opening's song. The city shouts that the six
// are heroes because they just saved the day, and she does not mind it. Her deeper note: people worn out by endless
// unsatisfying labour would welcome an end; for the young it is a chance to be remembered and make a difference,
// noble and heartbreaking. Scene 8's moment is rewritten whole, between its two anchors; the Boss's song reading
// and my Founding Day song are withdrawn.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const file = path.join(ROOT, 'DEPTH.md');
const d = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const A = "Then the ferry's people are walked up past the hangars";
const B = '**To run it.** About twenty minutes.';
const i = d.indexOf(A), j = d.indexOf(B, i);
if (i < 0 || j < 0 || d.indexOf(A, i + 1) >= 0) throw new Error('Scene 8 moment not found once');

const MOMENT = `Then the ferry's people are walked up past the hangars to the mess for blankets, two hundred of them in a long wet line, and they see the six machines going in. Somebody at the front shouts it: *Heroes!* The line takes it up, and it becomes a chant. Across the channel, faint over the water, the waterfront answers. They have just saved the day, and the city says so.

Out of the line comes a girl of about eight, wet to the knees and down to one shoe. An hour ago a tug's captain lifted her over a rail. She goes straight to the nearest of the six, out of breath, and asks: *Are you excited?*

If anybody asks her what for, she looks at them as if they were being slow. *It's starting. It's really starting, and it's here, and we're here.* She is not frightened. She is shining. *Grandad says if it goes, it goes everywhere, so you might as well have a good seat.*

Nobody hushes her. A woman with a blanket round her shoulders is laughing and crying at once. Two dockers shake hands as if a strike had ended. All down the wet line people wear the same smile, the one on a platform when a train that is very late comes in at last. A boy of sixteen in a fish-market apron pushes up behind the girl and asks the six, quite seriously, where you sign up. Then the chant comes round again and covers whatever the six say back. If they ask, her name is Kotone.

(What it is. Your note, and your moment: the strange heart of Kurose, shown once, early. A whole city came to live where the end of the world was foretold, and everybody in it was told so on the first day. The ones who stayed decided that if the rift opens here and spreads, it ends Golarion too, so there is no further away to run to. They have lived all their lives with a bag packed by the door, and many of them with work that never ends and never satisfies. This morning something came out of the sea, and what goes through the city is not fear. It is relief. The waiting is over, and so, perhaps, is everything else. They cheer the six for the fight, and they cheer because it has begun.)

(And the young. To the young of Kurose this is their chance: to be remembered, to be in the history books, to have made a difference. That is noble, and it is heartbreaking, because they would risk their lives to get it. The boy in the apron means it. The six will meet him again, and so will the recruiting office.)

(How to play them. She is not sad, and she is not wise beyond her years. Play a child on the morning of a festival, quick and loud, and keep your own voice bright. Play the boy straight. The weight lands on the players, never in them. Do not explain them, and let nobody near them explain them. The chant ends it.)

(What you know and they do not. The count was nought. This is not the rift. It is the Watcher, made to look by six guns that fired first. The things they cheered the six for beating were doing nothing wrong until they were struck. The six are heroes all the same: people were in the way, and they were saved. By evening the papers are saying what the girl said, in longer words.)

`;
fs.writeFileSync(file, d.slice(0, i) + MOMENT + d.slice(j));

const nf = path.join(ROOT, 'ledger/notes.md');
const n = fs.readFileSync(nf, 'utf8');
if (/^## C93 /m.test(n)) throw new Error('C93 taken');
fs.appendFileSync(nf, `
## C93 · 'Heroes' is only the song's name; the city shouts heroes because they saved the day; the young want to be remembered
when: 24 Nov 2026
where: her answer to the Plot Agent's write-up of C92
summary: Overall it is perfect, except that 'Heroes' is just the name of the song that will be used. She does not mind the six being lauded as heroes, or the city shouting that they are, because they did just save the day, even though they attacked things that were doing nothing wrong and were no threat until struck. She is channelling her own fear about the end of the world, the tumultuous state of things, and how many disaffected people would welcome an apocalypse because it would free them from endless unsatisfying capitalist labour. For the city's young it will be their chance to be remembered and make a difference: noble, and heartbreaking that young people should have to risk their lives for a place in the history books, or to feel that they made a difference.
words: 2026-11-24 · Plot Agent session
did: Episode One, Scene 8, the moment rewritten whole. Withdrawn: my Founding Day song for the four, and the rider reading the chant as the opening's Heroes choir (C92's rider stands corrected by this record). Now somebody shouts Heroes! and the line makes it a chant, because they saved the day. The note on the city gains the work that never ends and never satisfies, and that the end of the waiting may be the end of everything else too. New: a boy of sixteen in a fish-market apron asks the six where you sign up, and a note on the young, who want to be remembered and to have made a difference, noble and heartbreaking. The GM's note says plainly that the things were doing nothing wrong until struck, and that the six are heroes all the same. Mine, small: the boy, his age and apron, and that the six and the recruiting office will meet him again (not built: a face to recycle when a later scene needs a young volunteer).
status: done
`);
console.log('written: DEPTH.md, ledger/notes.md (C93)');
