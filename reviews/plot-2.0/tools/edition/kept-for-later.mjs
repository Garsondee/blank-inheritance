// C82, D174 (23 November): a section at the end of DEPTH.md that keeps her ideas which arrive long before their
// scenes, in her own words, copied from the rants archive by this script (never retyped), for later inclusion.
// First entries: the founders' secret research, the void, the Council secret, and her two choices. Every change or none.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const archive = fs.readFileSync(path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'), 'utf8').replace(/\r\n/g, '\n');
/** The blockquoted paragraph of hers that starts with these words, word for word from the archive. */
function hers(start) {
  const paras = archive.split(/\n>\s*\n|\n\n/).map((p) => p.trim()).filter((p) => p.startsWith('> ') && p.replace(/^>\s*/, '').startsWith(start));
  if (paras.length < 1) throw new Error(`not found in the archive: ${start}`);
  return paras[0].split('\n').map((l) => l.replace(/^>\s?/, '')).join(' ').trim();
}
const q = (t) => `> ${t}`;

const SECTION = [
  '## Kept for later: your words, waiting for their scenes',
  '',
  "(Yours since 23 November (D174): your ideas that come long before the part of the story they belong to, kept here in your own words, copied from your notes and never retyped, so that none is forgotten before its scene is written. Each says where it will go, and what the ledger already holds of it. When its scene is written, the entry says so, and stays as the record of where the idea came from.)",
  '',
  "**The founders' secret research** (23 November). For Part One, the Glass Shoal in Book Three, the ransom in Book Four, and Flashback 8. The ledger holds it: D168, D170, D172, D173, S-research, and `RIFTS.md`.",
  '',
  q(hers('Okay. So the Founders decided that the risk of the world was too great')),
  '',
  q(hers('Also we have to make it so that the Founders are acting outside of The Council')),
  '',
  "Your choices: the four's notes reach Baldwin through the fitter, and if the six catch her, his people take Rand's archive (D170). At the ransom he blackmails the four in private first, and exposes them when they refuse (D173).",
  '',
  '**What the taken see in the void** (23 November). For the Proof, the Glass Shoal, and the last Book. The ledger holds it: D163, D171.',
  '',
  q(hers('"What the two remember (the other mend).')),
].join('\n');

edit('DEPTH.md', [
  { name: 'kept for later, at the end', find: 'Every date here is kept in `ledger/spine.md`, where it is checked. This was the story.', after: `\n\n${SECTION}\n` },
]);
