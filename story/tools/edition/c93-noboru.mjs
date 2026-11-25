// C93, a second rider (24 November), from the Boss's review: "Isamu" is an old-plot NPC whose portrait and token
// are still wired to the id, so the boy is renamed Noboru (in no file anywhere in the repo). The fish market is
// Episode Four, Scene 7. "Sent home for being sixteen" fixed a minimum age that nothing else in the plot sets, so he
// is sent home as too young. And neither child is human (her taste leans away from an all-human cast): Kotone is a
// ratfolk girl, Noboru a tengu boy. Matching ignores line wrapping.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const swap = (rel, from, to, times = 1) => {
  const re = new RegExp(esc(from), 'g');
  const n = (load(rel).match(re) || []).length;
  if (n !== times) throw new Error(`${rel}: found ${n} times, wanted ${times}: ${from.slice(0, 60)}`);
  files[rel] = files[rel].replace(re, () => to);
};

swap('DEPTH.md', 'Out of the line comes a girl of about eight,', 'Out of the line comes a ratfolk girl of about eight,');
swap('DEPTH.md', 'A boy of sixteen in a fish-market apron', 'A tengu boy of sixteen in a fish-market apron');
swap('DEPTH.md', 'was sent home for being sixteen, and his name is down for next year\'s intake',
  'was sent home as too young and told to come back next year, and his name is down for next year\'s intake');
swap('DEPTH.md', 'Isamu', 'Noboru', 5);
swap('ledger/notes.md', 'Isamu', 'Noboru');
swap('ledger/notes.md', '(Episode Three, Scene 7)', '(Episode Four, Scene 7)');
swap('ledger/notes.md', 'he was sent home for being sixteen and is down for next year\'s intake',
  'he was sent home as too young, told to come back next year, and is down for next year\'s intake');
{
  const t = load('ledger/notes.md');
  const from = 'Mine, small: his name and the ice, the intake, both returns.';
  if (t.split(from).length !== 2) throw new Error('rider end not found');
  files['ledger/notes.md'] = t.replace(from, () => from + ' Second rider, from the Boss\'s review: renamed Noboru, because Isamu is an old-plot NPC whose portrait and token are still wired to that id (D76); no minimum recruit age is set (sent home as too young); and neither child is human, by her taste for a cast that is not all human: Kotone is a ratfolk girl, Noboru a tengu boy. Mine, small: both ancestries.');
}
for (const [rel, t] of Object.entries(files)) fs.writeFileSync(path.join(ROOT, rel), t);
console.log('written:', Object.keys(files).join(', '));
