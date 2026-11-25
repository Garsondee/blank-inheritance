// The rewrite, part 27 (25 November; REWRITE.md, C106, part 6): the haunts of Kurose from the Tortoise Bath to what the
// city is saying, completed against every rewritten scene's landings. Written whole and fresh from their sources (the
// briefs of Granny Kame, Sergeant Banba, Advocate Kagami, the Soldier, Kiri, the Anchor, Mister Ota, Nozomi, Hanae,
// Brother Calder, the Young One, Maestro Teo, Bonfire Kessel, Taka and Manako, read whole; D162, D181, D182; S-manako,
// S-young-one, S-watcher held where their records time them; facts.md sections 2 and 8, the late bell after midnight;
// PAIZO-CONTENT-COMPLETE.md, GM-CORE.md and KINGMAKER.md, C114), in rewrite-part27.md. The night tram follows Nozomi
// through the Book; the provost's notice, as D181 has it; Calder's silences are three, as in Chapter 2. Every change or
// none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part27.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('### The Tortoise Bath\n')) throw new Error('rewrite-part27.md: not the Tortoise Bath');
edit('DEPTH.md', [
  { name: 'the haunts, the Tortoise Bath to what the city is saying, whole', between: ['### The Tortoise Bath', '## The record of Book One'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #25: the haunts\' last small fills',
    find: 'back room two doors down, or a\n   new counting house.',
    after: `
25. **The haunts' last small fills** (part 27). ◇ all, and none changes a secret. The Tortoise Bath follows Banba's
   slip, the fish market's dozen and Shinobu's hearing; Granny Kame serves a mitflit first. The back-street shows carry
   NO BELL RANG outside, and the Anchor's nod by the painter. The night tram follows Nozomi: a new conductor if she is
   in the cells; Hanae at the terminus; Reika's one ride if the letter was carried; her nod to whoever she promised;
   the provost's notice, unserved, after Bell Street; a night tram pass for whoever kept her secret. The Kinema's
   newsreel is the waterfront hit if they obeyed; the fish market, Sports Day, no film of Bell Street if it held; the
   organist stops laughing at the Dawnflower in Chapter Four. The tea house: pilots from the island drink at every tea
   house on the Slope, which is true. The city's rumours carry an obeyed variant, and the late bell after midnight.` },
]);
