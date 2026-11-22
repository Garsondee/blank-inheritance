// The eleventh edition, step 3: the story. Liberty and the haunts (C23, D118 to D121).
// Every change or none, by edlib. Afterwards: node tools/edition/rewrap.mjs, then read back every new paragraph.
// Run: node tools/edition/eleventh-depth.mjs
import fs from 'node:fs';
import { edit, ROOT, lf } from './edlib.mjs';

const tpl = (name) => lf(fs.readFileSync(`${ROOT}tools/edition/eleventh/${name}`, 'utf8')).trim();
const LIBERTY = tpl('liberty.md');
const HAUNTS = tpl('haunts.md');

const ENGINE_OLD = `- **Their own time.** A night off, a free afternoon, a walk up the hill. Write down where each of the six goes
  when nobody has sent them. The thing in the sky copies what they look at with love, and in Book Two small things
  begin to turn up in exactly those places.`;
const ENGINE_NEW = `- **Their own time.** Every day ends with an hour that is theirs, which the island calls liberty, and each of the six spends it where they like: a bath on the Slope, a back-street show, the last tram up the hill, a bar past a curtain. The part called Liberty, and the haunts, below, says how it runs, and The haunts of Kurose, near the end of this Book, has the places. Write down where each of them goes when nobody has sent them. The thing in the sky copies what they look at with love, and in Book Two small things begin to turn up in exactly those places.`;

const FIRST_NIGHT = `Then the first liberty, and it is a short one. On a three the trams stopped at dusk and the city went home, so the island is all there is: a bunk, the night ward, the hall of names, or the barracks roof, from which the whole lit city can be watched, waiting. (The haunts of Kurose has the places. Whoever is in the night ward tonight may see a hand at a desk.)`;

const RECORD_OLD = '| Where each of them goes when nobody has sent them | Every chapter | Close to home, in Chapter Seven |';
const RECORD_NEW = [
  '| Where each of them goes on liberty, and who they keep going back to | Every liberty | Close to home, in Chapter Seven |',
  '| Each regular\'s attitude, and why, in a few words | Every liberty | The scene each haunt names; Bell Street |',
  '| The trouble each of them invented, and how it went | Every liberty | Their next visit there; Book Two |',
  '| Who saw the hand at the desk | The night ward, on the first night | The Night Off, at muster |',
  '| Who watched the frame run back | The Harbour Kinema | The Lance wants a word; the ready room |',
  '| Who rode with the conductor, and who waited at the terminus | The night tram | The one who said no |',
  '| Who watched the clerk pay for grey | The Day Board after hours | The Day Board; the Counting House |',
  '| Who heard the quartermaster at the end of the bench, and the promise | The Spoil Heap | The discredited papers |',
  '| Who found the two smooth places | The hall of names | Flashback 1; the two-hundredth reading, in Book Two |',
  '| Who heard it louder | The Paper Lantern | The reopening rally; Book Two |',
  '| Who saw the boy with the brush | The night tram | The painter |',
  '| Who bathed with the man in the cold pool, and what he said | The Tortoise Bath | The ambush; Bell Street |',
  '| Who was inside when the count book burned | The count book | The Counting House |',
  '| Who looked through a lens at the basin, and whom they told | A back-street show | Bell Street; LOOK UP, in Book Two |',
  '| What came back from home | Home, and the tea house | Visiting Day; the Gathering, in Book Two |',
  '| Who heard the crew chief say live, and whether anybody checked | The Spoil Heap | Getting there first; Bell Street\'s last line |',
].join('\n');

edit('DEPTH.md', [
  { name: 'the header', find: 'tenth edition, 17 November 2026', to: 'eleventh edition, 21 November 2026' },
  { name: 'nine parts', find: 'Eight short parts follow.', to: 'Nine short parts follow.' },
  { name: 'the engine: their own time', find: ENGINE_OLD, to: ENGINE_NEW },
  { name: 'liberty, after standing', find: '### Machines, and when they may walk', before: `${LIBERTY}\n\n` },
  { name: 'the first night', find: 'Each player chooses where to spend the night.', to: FIRST_NIGHT },
  { name: 'the Night Off: liberty', find: 'He hates every word of it. Then the night is theirs.', to: 'He hates every word of it. Then the night is theirs: their second liberty, and the first off the island.' },
  { name: 'the Night Off: levers', find: '- **Levers.** Where to spend the night. At the Lantern:', to: '- **Levers.** Where to spend the night: any haunt they know, until last orders. At the Lantern:' },
  { name: 'Episode Three: liberty', find: 'One evening at your table is a day or two of the week.', after: ' Each evening ends with liberty. This week three nights can turn: the frame at the Harbour Kinema, the conductor on the night tram, and, after the stores audit, the end of the bench in the Spoil Heap. From the morning after the Point there is a fourth, the clerk who pays for grey at the Day Board after hours.' },
  { name: 'Episode Four: liberty', find: 'and the strips open Bell Street.', after: ' On liberty the night tram can open the one who said no and the painter as well, and the turns that can come this week are listed near the end of The haunts of Kurose.' },
  { name: 'Chapter 3: liberty', find: 'Pump watch comes only when Vetch has a reason.', after: ' Every evening still ends with liberty. This week a night at the Tortoise Bath can turn, and so can the evening\'s wager at the count book, on the night the Counting House burns. From the night after Kiri\'s card, a back-street show can turn as well.' },
  { name: 'Chapter 4: liberty', find: 'and the walls that a boy has been painting.', after: ' Liberty goes on every evening until the anniversary. This week a back-street show can still turn, if it has not already; home can, for anybody whose family is in the city; and the Spoil Heap can, on the night the fitter signs the walk.' },
  { name: 'Kiri\'s card: persuaded', find: 'Kiri counts that player as hers, and the Directorate, which reads their messages, counts it too.', after: ' The next one is the basin, at a back-street show.' },
  { name: 'the Counting House: from inside', find: 'The police mean to raid it at dawn. The night before, it burns.', after: ' (If one of the six is at the evening\'s wager upstairs, it begins with them inside: the count book, in The haunts of Kurose.)' },
  { name: 'the people: Granny Kame', find: '| Pip | A furious young mitflit | To be asked in |', after: '\n| Granny Kame ★ | The keeper of the Tortoise Bath | That nobody looks, in the second water |' },
  { name: 'the record: liberty rows', find: RECORD_OLD, to: RECORD_NEW },
  { name: 'the haunts of Kurose, before the record', find: '## The record of Book One', before: `${HAUNTS}\n\n` },
]);
