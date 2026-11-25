// C94, a second rider (24 November): the Book Agent's read-aloud fix on the page for the players (bi-a67.37, at the
// Rules Agent's request). "Your machine": the three names the table hears in play (the plate, the mile, the door)
// come first, each in its own short sentence, since brackets cannot be read aloud; "that you play" is cut to keep
// the page under its 420-word cap. Wording only; the rule is the same three conditions.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Your machine: the plate, the mile, the door',
    find: 'It becomes a second character sheet that you play. A machine goes out only when three things are true: the island\'s fitter has signed it off, it stays where it has leave to go, and it fits where it is going.',
    to: 'It becomes a second character sheet. It goes out only when three things are true. The plate: the island\'s fitter has signed it off. The mile: it stays where it has leave to go. The door: it fits where it is going.' },
]);
const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8');
const from = 'because aloud "them" reached back to "years".';
const i = t.indexOf('## C94 ');
if (i < 0 || t.indexOf(from, i) < 0) throw new Error('C94 rider not found');
if (t.indexOf('The plate: the island', i) >= 0) { console.log('ledger/notes.md: already has the rider'); process.exit(0); }
fs.writeFileSync(file, t.slice(0, i) + t.slice(i).replace(from, () => from + ' A second rider (bi-a67.37, the Rules Agent\'s request, through the Book Agent): "Your machine" names its three conditions first, the plate, the mile and the door, each in its own sentence, since brackets cannot be read aloud, and drops "that you play" for the page\'s 420-word cap.'));
console.log('ledger/notes.md: C94 second rider');
