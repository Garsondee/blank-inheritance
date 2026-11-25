// The profiles (D188), second pass, 25 November 2026: what reading the first pass whole found.
//
// 1. The four founders' lives were one list printed four times: 27 of each one's 28 to 34 events, and all 14 of their
//    secrets, are the four's together, which hid the few that are each one's own. The four now have one profile
//    together, before theirs, with a group card like the six's and Cicada's (its names are the precise ones; the
//    marker adds "the four", to gather their life). Each founder's own profile keeps what names them alone, and
//    points to it. What the four want is S-research's: to bring home everyone the first rift took.
// 2. Anabala's want is in Part One, section 11 ("everything she does is aimed at giving her people the chance to go
//    home"), and is not "not decided yet".
// 3. Two secrets did not name the people who hold or are them, so the name test missed them: S-manako's holders are
//    "his four lieutenants", and S-young-one's "Manako's other lieutenants" (the four are now named in brackets, the
//    words kept); S-young-one's title, "Cicada's source on the island", did not name the Young One, as "Manako founded
//    Cicada" names Manako. Its title now does.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';
import { OPEN, CLOSE } from '../profiles.mjs';

const POINTER = 'What the four share, their life and their secrets, is in the profile of the four founders, above.';
const FOUNDERS = [
  '### The four founders', '',
  '<!-- profile founders · they · also: the four -->', '',
  OPEN('life'), CLOSE, '',
  OPEN('kept'), CLOSE, '',
  wrap('**Who they are.** Hyuck, Rupiah, Shucks and Anabala: a gnoll, an elf, a skeleton and a mitflit, the four adventurers of the old campaign, two hundred years on. In 4726 they signed the charter that made the Directorate. The world knows them by an approved picture of four tall, handsome humans. Each has a profile of their own below, with what is theirs alone.'), '',
  wrap('**What they want.** To bring home everyone the first rift took. They have worked at it in secret for two hundred years.'), '',
  OPEN('told'), CLOSE, '', '',
].join('\n');

const plan = {
  'DEPTH.md': [
    { name: 'the order', find: 'They come in this order: Baldwin, the fitter and the four founders; Cicada, and the people round it; the island; the city; Kamo-ya; and the keeper of the stone, in the deep.',
      to: wrap('They come in this order: Baldwin, the fitter, and the four founders, together and then each alone; Cicada, and the people round it; the island; the city; Kamo-ya; and the keeper of the stone, in the deep.') },
    { name: 'the four together', find: '### Hyuck, the Test Pilot', before: FOUNDERS },
    { name: 'Hyuck\'s marker', find: '<!-- profile hyuck · he · also: the four, the founders -->', to: '<!-- profile hyuck · he -->' },
    { name: 'Rupiah\'s marker', find: '<!-- profile rupiah · he · also: the four, the founders -->', to: '<!-- profile rupiah · he -->' },
    { name: 'Shucks\'s marker', find: '<!-- profile shucks · he · also: the four, the founders -->', to: '<!-- profile shucks · he -->' },
    { name: 'Anabala\'s marker', find: '<!-- profile anabala · she · also: the four, the founders -->', to: '<!-- profile anabala · she -->' },
    { name: 'Hyuck', find: '**Who he is.** A founder, though nobody says so: a gnoll, who talks to his ancestors. On the island he is the Test Pilot, in the worst machine on the island.',
      to: wrap(`**Who he is.** A founder, though nobody says so: a gnoll, who talks to his ancestors. On the island he is the Test Pilot, in the worst machine on the island. ${POINTER}`) },
    { name: 'Rupiah', find: '**Who he is.** A founder: a whisper elf and an oracle. On the island he is the administrator, the elf at the end of the platform, and the stern one. At night, incognito, he plays his instrument in the city.',
      to: wrap(`**Who he is.** A founder: a whisper elf and an oracle. On the island he is the administrator, the elf at the end of the platform, and the stern one. At night, incognito, he plays his instrument in the city. ${POINTER}`) },
    { name: 'Shucks', find: 'what the founders keep, he leaves unsaid.',
      to: wrap(`what the founders keep, he leaves unsaid. ${POINTER}`) },
    { name: 'Anabala', find: '**Who she is.** A founder: a mitflit, the Council\'s engineer, who designed the Frames.',
      to: wrap(`**Who she is.** A founder: a mitflit, the Council's engineer, who designed the Frames. ${POINTER}`) },
    { name: 'Anabala\'s want', find: '**What she wants.** *Not decided yet.*', to: '**What she wants.** To give her people the chance to go home.' },
  ],
  'ledger/secrets.md': [
    { name: 'S-manako\'s holders', find: 'holders: his four lieutenants · his circle ·', to: 'holders: his four lieutenants (Kiri, the Soldier, the Anchor and Mr. Nezu) · his circle ·' },
    { name: 'S-young-one\'s title', find: '## S-young-one · Cicada\'s source on the island', to: '## S-young-one · The Young One is Cicada\'s source on the island' },
    { name: 'S-young-one\'s holders', find: 'holders: Manako\'s other lieutenants · Nozomi,', to: 'holders: Manako\'s other lieutenants (Kiri, the Soldier, the Anchor and Mr. Nezu) · Nozomi,' },
  ],
  'ledger/cards.md': [
    { name: 'the four founders\' card', find: '## directorate · The Directorate', before: '## founders · The four founders\nkind: group\nnames: the four founders | the founders\nis: Hyuck, Rupiah, Shucks and Anabala: the four adventurers of the old campaign, whose charter made the Directorate in 4726.\ntold: P1.7, P1.8, P1.9, P1.11, P1.12, P1/the-four-founders\n\n' },
  ],
  'ledger/decisions.md': [
    { name: 'D188\'s count', find: 'Twenty-four at first: Baldwin, Evangeline and the four founders, and eighteen more by that test.',
      to: 'Twenty-four people at first: Baldwin, Evangeline and the four founders, and eighteen more by that test; and the four founders together, before their own, since their life and their secrets are mostly one.' },
  ],
  'ledger/notes.md': [
    { name: 'C125\'s did', find: 'D188: twenty-four profiles in DEPTH.md\'s The people, at the end of Part One.',
      to: 'D188: twenty-four profiles in DEPTH.md\'s The people, at the end of Part One, and one of the four founders together.' },
  ],
};

const out = {};
const problems = [];
for (const [rel, changes] of Object.entries(plan)) {
  let text = lf(fs.readFileSync(ROOT + rel, 'utf8'));
  for (const c of changes) {
    const hits = [...text.matchAll(wordsRe(c.find))];
    if (hits.length !== 1) { problems.push(`${rel}, ${c.name}: found ${hits.length} times`); continue; }
    const { index: at } = hits[0]; const len = hits[0][0].length;
    text = c.before !== undefined ? text.slice(0, at) + c.before + text.slice(at) : text.slice(0, at) + c.to + text.slice(at + len);
  }
  out[rel] = text;
}
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
for (const [rel, text] of Object.entries(out)) writeSafe(ROOT + rel, text);
console.log(Object.entries(plan).map(([rel, c]) => `${rel}: ${c.length} changes`).join('\n'));
console.log('Now: node tools/plot.mjs profiles');
