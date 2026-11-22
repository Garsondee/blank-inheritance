// The eleventh edition, step 2: the ledger's index, before the story changes (PROTOCOL 10a.2).
// New cards for the haunts, a plan record for every new heading, and the haunts added as roads to the secrets
// whose clues they carry. All or nothing, file by file. Run: node tools/edition/eleventh-ledger-index.mjs
import fs from 'node:fs';
import { edit, ROOT, lf } from './edlib.mjs';

const PERSON = `

## granny-kame · Granny Kame
kind: person
names: Granny Kame
is: The keeper of the Tortoise Bath, at the high desk between the two sides, who knows everybody's business and tells none of it, and keeps the second water after midnight.`;

const PLACES = `## spoil-heap · The Spoil Heap
kind: place
names: the Spoil Heap
is: The machine shop crews' own mess behind Hangar Two, named after the heap where the diggers tipped their spoil.

## hall-of-names · The hall of names
kind: place
names: the hall of names
is: The cold hall inside the island where the names of the lost are cut into stone. Two of them were cut out again, long ago.

## tortoise-bath · The Tortoise Bath
kind: place
names: the Tortoise Bath
is: A public bath on the Slope, where nobody wears rank in the water, and after midnight the glamours come off.

## night-tram · The night tram
kind: place
names: the night tram | the temple line
is: The last tram up the hill and down again until dawn, with the people who cannot sleep. Nozomi conducts it.

## harbour-kinema · The Harbour Kinema
kind: place
names: the Harbour Kinema | the Kinema
is: A picture house on the high street of the new town, with an organ, and the Navvies in the newsreel.

`;

const THING = `

## count-book · The count book
kind: thing
names: the count book
is: The Tally Men's wager, every evening, upstairs at the Counting House, on what tomorrow's count of the bells will be.`;

const PLAN_LIBERTY = `## B1/liberty-and-the-haunts · Liberty, and the haunts
kind: note
key: yes
beat: Every day ends with an hour that is the six's own. Each goes where they like, alone or together, and comes back with something small. About three nights in ten are the plot in disguise.
origin: her own words about the old night rests and haunts, in canon/decisions D050 to D052 of 29 September, read as wishes of hers: the rumour rule, the sober hospital, attitude as a promise, riskier new places, and fights in the mind's eye

`;

const haunt = (id, title, extra = '') => `## B1/${id} · ${title}\nkind: haunt\n${extra}\n`;
const PLAN_HAUNTS = [
  '## B1/the-haunts-of-kurose · The haunts of Kurose\nkind: note\n',
  haunt('the-spoil-heap', 'The Spoil Heap'),
  haunt('the-night-ward', 'The night ward'),
  haunt('the-hall-of-names', 'The hall of names'),
  haunt('the-paper-lantern', 'The Paper Lantern'),
  haunt('the-day-board-after-hours', 'The Day Board after hours'),
  haunt('the-count-book', 'The count book'),
  haunt('the-tortoise-bath', 'The Tortoise Bath'),
  haunt('a-back-street-show', 'A back-street show', 'key: yes\nbeat: The city\'s guilty pleasure, an illusion show that nobody admits to. One night it is Kiri\'s, a basin of lenses goes round, and one of the six looks up.\n'),
  haunt('the-night-tram', 'The night tram'),
  haunt('the-harbour-kinema', 'The Harbour Kinema'),
  haunt('home-and-the-tea-house', 'Home, and the tea house'),
  '## B1/the-turns-in-order · The turns, in order\nkind: note\n',
  '## B1/what-the-city-is-saying · What the city is saying\nkind: note\n',
].map((s) => s.replace(/\n+$/, '\n')).join('\n') + '\n';

edit('ledger/cards.md', [
  { name: 'Granny Kame, last of the city\'s people', find: 'is: A boy of sixteen who repaints the violet marks for two credits a wall, and thinks they advertise magic shows.', after: PERSON },
  { name: 'five places, before the things', find: '# Things', before: PLACES },
  { name: 'the count book, last of the things', find: 'is: The worst prototype on the island, which only the Test Pilot will sit in.', after: THING },
]);

edit('ledger/plan.md', [
  { name: 'liberty, after standing', find: '## B1/machines-and-when-they-may-walk · Machines, and when they may walk', before: PLAN_LIBERTY },
  { name: 'the haunts, before the record', find: '## B1/the-record-of-book-one · The record of Book One', before: PLAN_HAUNTS },
]);

// Secrets: append roads to a record's "roads:" field, which may run onto continuation lines.
const ROADS = {
  'S-watcher': ['B1/a-back-street-show'],
  'S-young-one': ['B1/the-night-tram', 'B1/the-harbour-kinema'],
  'S-call': ['B1/the-paper-lantern'],
  'S-nobu': ['B1/the-spoil-heap'],
  'S-broom': ['B1/the-count-book'],
  'S-evangeline': ['B1/the-spoil-heap'],
  'S-marker': ['B1/the-night-ward', 'B1/home-and-the-tea-house'],
  'S-taken-live': ['B1/the-hall-of-names'],
};
const file = `${ROOT}ledger/secrets.md`;
const lines = lf(fs.readFileSync(file, 'utf8')).split('\n');
const problems = [];
for (const [id, add] of Object.entries(ROADS)) {
  const head = lines.findIndex((l) => l.startsWith(`## ${id} · `));
  if (head < 0) { problems.push(`${id}: not found`); continue; }
  let r = -1;
  for (let i = head + 1; i < lines.length && !/^#{1,6} /.test(lines[i]); i += 1) if (lines[i].startsWith('roads:')) { r = i; break; }
  if (r < 0) { problems.push(`${id}: no roads field`); continue; }
  let last = r;
  while (last + 1 < lines.length && lines[last + 1].trim() !== '' && !/^[a-z][a-z-]*:/.test(lines[last + 1]) && !/^#{1,6} /.test(lines[last + 1])) last += 1;
  const have = lines.slice(r, last + 1).join(' ');
  for (const a of add) if (have.includes(a)) problems.push(`${id}: already has ${a}`);
  lines[last] = `${lines[last]}, ${add.join(', ')}`;
}
if (problems.length) { console.error(`STOPPED. ledger/secrets.md was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
fs.writeFileSync(file, lines.join('\n'));
console.log(`ledger/secrets.md: roads added to ${Object.keys(ROADS).length} secrets.`);
