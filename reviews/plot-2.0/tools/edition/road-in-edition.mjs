// The Road In, stage 3: its edition (23 November), from scenes/B1.C1.E1.S2.md: H1 to H5, the causeway, the cards
// (D166), its mechanics card, and four people in the gallery. Texts in road-in-texts.md. Every change or none.
// Archive DEPTH.md first. Run once, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const src = fs.readFileSync(path.join(ROOT, 'tools/edition/road-in-texts.md'), 'utf8').replace(/\r\n/g, '\n');
const [, stage, card, gallery] = src.split(/^=== (?:STAGE|CARD|GALLERY)\n/m).map((s) => (s || '').replace(/\s+$/, ''));
if (!stage || !card || !gallery) throw new Error('road-in-texts.md: three blocks expected');

edit('DEPTH.md', [
  { name: 'H1: one of five roads',
    find: 'Each of them comes into Kurose by a different road, and each road shows a different face of the place.',
    to: 'Each of them comes into Kurose by one of five roads (two may share one), and each road shows a different face of the place.' },
  { name: 'H2: the Dreamer, for those who carry the blood',
    find: "and six people with the makers' blood in them arriving at once is something arriving from far away.",
    to: "and the six, or as many of them as carry the makers' blood, arriving at once is something arriving from far away." },
  { name: 'the causeway, the lorry and the seal, and the stage',
    find: 'He is the hard voice inside the police, and he is a good policeman.)',
    after: `\n\n${stage}` },
  { name: 'H3: the ear for the bells, if nobody lives in Kurose',
    find: 'That player is the table\'s ear for the bells, all Book long.',
    to: "That player is the table's ear for the bells, all Book long. If no recruit lives there, it is whoever answered the Mind's Eye's question about the bells from a Kurose upbringing, or a Temple-Hill Child, and failing those whoever chooses to learn." },
  { name: 'the card',
    find: '- **Cannot happen.** Nobody learns what a bell was for. Nobody opens a crate.',
    after: `\n\n${card}` },
  { name: 'the gallery: four people',
    find: '### How a scene is written here',
    before: `${gallery}\n\n` },
]);
