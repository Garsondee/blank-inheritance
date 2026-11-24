// C92, a rider (24 November): the chant's sound is the 'Heroes' choir, the opening's own music. The Boss's reading
// of her "the 'Heroes' songs" (her same-day words to the Video Director: "the modular song parts with the title
// 'Heroes' - it's the one with the choir"). A reading she may correct.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

if (!fs.readFileSync(path.join(ROOT, 'DEPTH.md'), 'utf8').includes('*Heroes* choir')) edit('DEPTH.md', [
  { name: 'Scene 8: the chant is the Heroes choir',
    find: 'and let nobody near her explain her. The chant ends it.)',
    to: 'and let nobody near her explain her. The chant ends it.)\n\n(The sound, for the Stagecraft and Scene Agent. The chant is the *Heroes* choir, the opening\'s own music. The table heard it under the titles; on the apron the city sings it for them. A reading of your words "the \'Heroes\' songs", which you may correct.)' },
]);

const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const from = 'The Hearing\'s Sister Marit and the papers\' "Heroes" row of the reaction table agree with it.';
const i = t.indexOf('## C92 ');
if (i < 0 || t.indexOf(from, i) < 0) throw new Error('C92 did line not found');
fs.writeFileSync(file, t.slice(0, i) + t.slice(i).replace(from, () => from + ' Rider, a reading she may correct (the Boss\'s, from her words to the Video Director the same day, "the modular song parts with the title \'Heroes\' - it\'s the one with the choir"): the chant\'s sound is the Heroes choir, the opening\'s own music, so the table hears the titles\' song sung for them on the apron. Noted in Scene 8 for the Stagecraft and Scene Agent.'));
console.log('ledger/notes.md: C92 rider');
