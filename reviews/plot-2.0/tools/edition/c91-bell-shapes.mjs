// C91 (24 November): her words to the Midjourney Agent, "The bells would be all sorts of shapes." and "Think if
// every nation that had a bell brought one." The hill's bells come in every people's shape; Bell Street keeps its name.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'The hill: every nation brought its bell',
    find: 'that no hand rings. The bells were cast in a short street at the foot of the hill, which is still called Bell\nStreet.',
    to: 'that no hand rings. The faiths came to Kurose from every nation that worships them, and each brought its bell in\nits own people\'s shape, so that no two on the hill are alike: a squat bronze temple bell hung under a roof, a tall\nchurch bell in an open tower, a bell shaped like a lantern, a ring of small bells on one frame. Some came across\nthe sea from home. The rest were cast in a short street at the foot of the hill, each to its own people\'s\npattern, and the street is still called Bell Street.' },
  { name: 'Bell Street: where most of the bells were cast',
    find: '(This is where Aoi died, and where the bells were cast.',
    to: '(This is where Aoi died, and where most of the bells were cast.' },
]);

const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C91 /m.test(text)) throw new Error('C91 taken');
fs.appendFileSync(file, `
## C91 · The bells are all sorts of shapes: every nation that had a bell brought one
when: 24 Nov 2026
where: her words to the Midjourney Agent, while it made the bell mask for the opening titles (the first renders came out as one Western church-bell shape), passed to the Plot Agent by the Boss
summary: The bells would be all sorts of shapes. Think if every nation that had a bell brought one.
words: 2026-11-24 · Midjourney Agent session
did: DEPTH.md section 11, The hill: the faiths came from every nation that worships them, and each brought its bell in its own people's shape, so no two on the hill are alike; some came across the sea from home, the rest were cast in Bell Street, each to its own people's pattern, so the street keeps its name. Episode One, Scene 8: Bell Street is where most of the bells were cast. Mine, small: the four example shapes. Ripples: none break. Bell Street's night and the Dawnflower say nothing of shape; each bell's own shape gives Stagecraft's plan for each god bell's own voice a body to match, and the opening's mask of many shapes is now right.
status: done
`);
console.log('ledger/notes.md: C91 appended');
