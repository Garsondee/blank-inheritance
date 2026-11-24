// C90 answered (24 November): she pressed "Spread into Book Two" (B). The plan file moves to scenes/beetle-races.md,
// its placement becomes B, and C89, C90 and DEPTH.md's Kept for later point at the new name. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const OLD = 'scenes/B1-beetle-races.md', NEW = 'scenes/beetle-races.md';
if (fs.existsSync(path.join(ROOT, NEW))) throw new Error(`${NEW} exists`);
const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'));
const swap = (rel, from, to) => {
  const t = load(rel);
  if (t.split(from).length !== 2) throw new Error(`${rel}: not found once: ${from.slice(0, 50)}`);
  files[rel] = t.replace(from, () => to);
};
const cut = (rel, a, b, to) => {
  const t = load(rel); const i = t.indexOf(a); const j = t.indexOf(b, i + 1);
  if (i < 0 || j < 0 || t.indexOf(a, i + 1) >= 0) throw new Error(`${rel}: span not found once: ${a.slice(0, 40)}`);
  files[rel] = t.slice(0, i) + to + t.slice(j);
};

swap(OLD, '# The beetle races (Book One, island liberties, and a payoff) · recorded, not built',
  '# The beetle races (Books One and Two: three races on the island, and a payoff) · recorded, not built');
cut(OLD, '## Where it goes ◇', '## Plot holes (C71) ◇', `## Where it goes: hers, B (24 November, C90)

She pressed *Spread into Book Two*, over the A that the Boss and I recommended (everything in Book One, with the
payoff at the warehouse on the night of Bell Street). Her pick wins, so the races run *twice, three times during
the whole adventure*, read wide, and "this arc" is the arc that ends at the bottom of the mine shaft, in Book Two.
Book One's warehouse is untouched: it needs nothing from the beetles.

- **Race one: Book One, Chapter 2, The Fortnight,** on an island liberty ◇. It is a night at one of the island's
  own haunts, so it is open even to a recruit on a charge, who has liberty on the island only; a recruit on
  defaulters' parade has none, and watches from the bunk. Somebody mentions it in the mess; the six are offered a
  beetle each. Low stakes: a week's pay, a regular's better opinion, a rematch offered. This is the one that is
  built with Book One, at Book One's depth.
- **Race two: Book Two, Chapter 6, The Show,** on the island, while the city has a sky full of eyes ◇. Bigger: more
  traps, a longer course, a rival section's team, and the inspection (the Boss's draft). ◇ The mitflits of the
  Gathering hear of it, and a team of them enters, with old Bobbin as their trainer: the only competitors who are
  already the right size, and who refuse the draught with great dignity.
- **Race three: Book Two, Chapter 7, the night of Founding Day,** after the ribbon, the anthem and the painting of
  the four founders as tall, handsome humans. The biggest, through the drill hall past the four draped chairs (the
  Boss's draft), with the Founders in the crowd under their island names, and the guards hiding their faces. The
  painting says the founders were tall; the crowd is watching very small people win.
- **The payoff: Book Two, Chapter 8, the grey building** ◇. The arms works that nobody can account for: no locks,
  good benches, small exact weapons, and frightened workers whose families are in the camps. Told now, the six
  break it open with the police. Shrunk and riding, two or three of them can cross it unseen first, among benches
  made for mitflit hands, and do the thing nobody has done for these people: ask them, one by one, what they would
  choose, before a single door is kicked in. Every race comes back: the course is the works floor, the sabotage is
  the firm's alarms and its men, and the edge is a good word in the right ear. The people they raced with are
  there: Bobbin, who knows what four people once asked his own workshop, and the lab people, who bring the
  draught. And at the end of the floor is the one worker who is not like the others.
  - Why it fits: being small is the best answer to the scene's own problem. Police and machines frighten the
    workers into refusing; riders the size of a beetle can reach them as equals. It is Gauntlight again, as the
    scene already says, and done the way the four once did it.
- **Recorded, not built** (D95). Only race one is built with Book One. Races two and three and the payoff stay
  here, light, until Book Two's scenes come down the line.
- **The numbers scale by level.** Race one is for level 3 or so; race two is at level 7, race three at 8 and the
  payoff at 9. When the Rules Agent builds them, every DC, hazard and beetle grows with the six, from GM Core's
  tables, so the joke never gets easy and the payoff is a real level 9 scene.

`);
swap(OLD, `6. **The payoff needs the draught in the city.** Bell Street night has no liberty, and the draught lives on the
   island. **Fixed:** the people from the labs bring it, which is the "these characters" of her message.`,
  `6. **The payoff needs the draught off the island.** The grey building is in the city, and the draught is made on
   the Rock. **Fixed:** the people from the labs bring it, with Bobbin, which is the "these characters" of her
   message. Off the Rock it works the same.`);
swap(OLD, `   the races a fall is a laugh, and nobody dies without the player's choice.`,
  `   the races a fall is a laugh, and nobody dies without the player's choice.
8. **The Founders, by Book Two.** By Founding Day the players may know who the four really are. **Holds:** then
   race three is funnier, not weaker. The guards hide their faces from the Directors in the crowd, and the Directors
   pretend not to have seen the guards.
9. **The Show is Kiri's, in the city.** Race two is on the island, the same week, not at her show. **Fixed** by
   saying so.`);

swap('ledger/notes.md', 'did: Recorded, not built. The plan is scenes/B1-beetle-races.md: race one on an island liberty in the Fortnight, race two in Retrofit, race three in Irregular, with the Founders under their island names.',
  'did: Recorded, not built. The plan is scenes/beetle-races.md: by her pick (C90, B), race one on an island liberty in the Fortnight; race two in Book Two, Chapter 6; race three on Founding Day night, Chapter 7, with the Founders under their island names.');
swap('ledger/notes.md', 'One question for her, in C90.\nstatus: done', 'Her answer is in C90.\nstatus: done');
swap('ledger/notes.md', 'did: Proposed in scenes/B1-beetle-races.md: the payoff is the warehouse on the night of Bell Street, where riders can get in unseen without a single machine walking outside the mile. One question for her, through the Boss: whether "this arc" is Book One (A, recommended), or the races spread over Books One and Two (B).',
  'did: Asked through the Boss whether "this arc" is Book One (A: the payoff at the warehouse on the night of Bell Street, recommended) or the races spread over Books One and Two (B). She pressed "Spread into Book Two" (24 Nov): B. So in scenes/beetle-races.md race one is Book One, Chapter 2; race two Book Two, Chapter 6; race three Founding Day night, Chapter 7; the payoff the grey building, Chapter 8, where riders cross unseen and ask the workers one by one. Book Two stays recorded, not built (D95); the race numbers scale by level when the Rules Agent builds them. Book One\'s warehouse is untouched.');
{
  const t = load('ledger/notes.md'); const i = t.indexOf('## C90 '); const j = t.indexOf('status: open', i);
  const next = t.indexOf('\n## ', i + 5);
  if (i < 0 || j < 0 || (next >= 0 && j > next)) throw new Error('C90 status not found');
  files['ledger/notes.md'] = t.slice(0, j) + 'status: done' + t.slice(j + 'status: open'.length);
}
swap('DEPTH.md', 'the plan is in `scenes/B1-beetle-races.md`', 'the plan is in `scenes/beetle-races.md`');

for (const [rel, t] of Object.entries(files)) fs.writeFileSync(path.join(ROOT, rel === OLD ? NEW : rel), t);
fs.unlinkSync(path.join(ROOT, OLD));
console.log('written:', Object.keys(files).map((r) => (r === OLD ? NEW : r)).join(', '), `· removed ${OLD}`);
