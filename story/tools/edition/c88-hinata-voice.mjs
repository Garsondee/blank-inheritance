// C88, a rider (24 November): Hinata whispers. Her words on the portrait she picked, copied from the rants archive.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const arch = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n').split('\n');
const her = arch.find((l) => l.startsWith('> The smile is subtly off'));
if (!her) throw new Error('her words not found');
const words = her.replace(/^>\s?/, '');

const vf = path.join(ROOT, 'ledger/voices.md');
const v = fs.readFileSync(vf, 'utf8');
if (/^## V-hinata /m.test(v)) throw new Error('V-hinata taken');
const nf = path.join(ROOT, 'ledger/notes.md');
const n = fs.readFileSync(nf, 'utf8');
const from = 'Mine, small: the rhyme with the taken in the rift, who do not age either, is noted and not built.';
if (n.split(from).length !== 2) throw new Error('C88 did line not found');

fs.writeFileSync(vf, v + `
## V-hinata · Hinata
speaks: Hinata, the gnome at Kamo-ya, in a whisper: "${words}" Every line of hers is whispered, held together, close to breaking.
wants: To stay hidden, and for the song to stop without anyone calling the Fey back.
fears: Ondine finding her. The Bleaching, in the monotony of the song.
never: Take off the duck costume in the street. Say her family's story to someone she does not trust.
knows: That her family ran from Ondine's household; that a young clerk lied for them six years ago, and not his name; that everyone they knew before is dead.
next: Keeps working, quietly, inside the costume, under the song, until somebody offers to stop it.
see: A worn duck costume, a soft smile that is subtly off, a voice the six have to lean in to hear; her fear the moment anyone mentions calling the Fey.
change: Whether Ondine is called back. Whether she trusts the six with her story.
sway: Gentleness, and being believed; she opens to people who keep her secret.
at: B3
as-of: R2
`);
fs.writeFileSync(nf, n.replace(from, () => from + ' Rider: Hinata whispers, from her words on the portrait she picked (V-hinata).'));
console.log('written: ledger/voices.md, ledger/notes.md');
