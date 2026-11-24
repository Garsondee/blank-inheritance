// Assembly, stage 3: its edition (24 November), from scenes/B1.C1.E1.S4.md: the reopened pass (her objective, C101:
// the welcome in parts, with five breaks), H1 and H4 to H10, the Rules Agent's card, and the gallery's three rules
// and nine people. No ◇ and no labels of who wrote what (N054). The scene is written whole from assembly-texts.md,
// which keeps every paragraph of the old one that still stands, word for word, with H4's chairs and H6's sheet.
// Every change or none. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const src = fs.readFileSync(path.join(ROOT, 'tools/edition/assembly-texts.md'), 'utf8').replace(/\r\n/g, '\n');
const [, scene, card, gallery] = src.split(/^=== (?:SCENE|CARD|GALLERY)\n/m).map((s) => (s || '').replace(/\s+$/, ''));
if (!scene || !card || !gallery) throw new Error('assembly-texts.md: three blocks expected');
if (/◇|\(Mine|Yours:/.test(scene + card + gallery)) throw new Error('assembly-texts.md: a label of who wrote what');

edit('DEPTH.md', [
  { name: 'Scene 4, whole, with its card', between: ['### Scene 4 · Assembly', '### Scene 5 · First Period'], with: `${scene}\n\n${card}\n\n` },
  { name: 'the gallery: three rules and nine people', find: '### How a scene is written here', before: `${gallery}\n\n` },
]);
