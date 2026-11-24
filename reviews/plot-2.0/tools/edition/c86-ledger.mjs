// C86 (24 November): her answers on Kamo-ya. Ondine is Ibuki's curser; the hints are texture; her rule that what the
// players lean into becomes the next plot goes into HOUSE-STYLE.md. Every change found exactly once, or nothing.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const swap = (rel, from, to) => {
  const t = load(rel);
  if (t.split(from).length !== 2) throw new Error(`${rel}: not found once: ${from.slice(0, 50)}`);
  files[rel] = t.replace(from, () => to);
};

swap('HOUSE-STYLE.md',
  'things they grow attached to" (C13). So after every evening the world is asked again, beginning with what your\n  players did.',
  'things they grow attached to" (C13). So after every evening the world is asked again, beginning with what your\n  players did.\n- **What the players lean into becomes the next plot.** "If the players decide to really lean into any aspect of it we\n  build that into the next bit of plot"; "if the players like it we\'ll try and include more of it. If I think the\n  players didn\'t get on with something we\'ll try to avoid doing it again" (C86). So a side errand is written as\n  texture, not as a quest to take somebody down, and it grows only if the table grows it.');
swap('ledger/secrets.md', 'holders: Mr. Ibuki · the Fey who cursed him.',
  'holders: Mr. Ibuki · Ondine Ninebells, the Fey who cursed him (C86); why she did is hers to choose.');
swap('ledger/notes.md', 'did: The ripple worked out in scenes/B1-kamo-ya.md: the forty days',
  'did: Answered in C86. The ripple worked out in scenes/B1-kamo-ya.md: the forty days');
{
  const t = load('ledger/notes.md');
  const i = t.indexOf('## C85 ');
  const j = t.indexOf('status: open', i);
  const next = t.indexOf('\n## ', i + 5);
  if (i < 0 || j < 0 || (next >= 0 && j > next)) throw new Error('C85 status not found');
  files['ledger/notes.md'] = t.slice(0, j) + 'status: done' + t.slice(j + 'status: open'.length);
}
if (/^## C86 /m.test(load('ledger/notes.md'))) throw new Error('C86 taken');
files['ledger/notes.md'] += `
## C86 · Kamo's hints are all of the above, as texture; Ondine cursed Mr. Ibuki; what the players lean into becomes the next plot
when: 24 Nov 2026
where: her answers to the Boss Agent on the two Kamo-ya questions
summary: The hints are all of the above: Kamo is connected to priests and powerful people, as rich people are, and here a connection to a priest gives augury, warnings and forebodings worth more because priests have real, powerful gods behind them. It is not meant to become a quest to take Kamo down, but something for the players to think about while they help two people; it is partly based on a real food brand whose small shops play a persistent theme tune. If the players lean into any part of it, it is built into the next bit of plot: that is her general approach, more of what the players like and less of what they did not. Ondine as the Fey who cursed Mr. Ibuki is perfect, exactly the narrative construction she hoped for, because a cast that is too large has characters who are less loved, seen only once; and the reason Ondine wanted to punish him can be much more serious: what were the city, or this kitsune, doing to upset another Fey so badly?
words: 2026-11-24 · Boss Agent session
did: The hints are texture in scenes/B1-kamo-ya.md, and the letter stays vague, with no secret in what the players can read. Ondine Ninebells is the Fey who cursed Mr. Ibuki (S-ibuki-curse; C83 tied to C84). Her rule, that what the players lean into becomes the next plot, is in HOUSE-STYLE.md section 9. The reason for the curse waits for her pick, through the Boss.
status: done
`;
for (const [rel, t] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), t); console.log(`written: ${rel}`); }
