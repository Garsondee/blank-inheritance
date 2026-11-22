// C59, step 2: DEPTH.md for D140 (Scene 1 becomes The Mind's Eye, and each Book opens the same way), D141 and
// D142 (Abraxas: Pippa's secret; the demon kept Anabala young until her serum took its power), and the first lines
// of D135 (Rupiah's night music), D136 (Abraxas at the Starstone, nothing loose at the empty cradle) and D137 (who
// plays the founders). Long passages are in c59-texts.md. Every change or none.
// Run once: node tools/edition/c59-depth.mjs, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import { edit, ROOT } from './edlib.mjs';

const texts = {};
let at = null;
for (const line of fs.readFileSync(`${ROOT}tools/edition/c59-texts.md`, 'utf8').replace(/\r\n/g, '\n').split('\n')) {
  const m = /^=== (\S+)$/.exec(line);
  if (m) { at = m[1]; texts[at] = []; continue; }
  if (at) texts[at].push(line);
}
const T = (k) => { if (!texts[k]) throw new Error(`no text ${k}`); return texts[k].join('\n').trim(); };

edit('DEPTH.md', [
  // ------------------------------------------------------------------ Part One, section 5 (D141, D142)
  {
    name: 'P1.5: the demon kept her young, until the serum',
    find: 'Then she turned the tables, by making it understand that the only road to everything it wanted to know ran through her consent. They have had an uneasy alliance ever since. It is why she has lived so long, and why she carries more of her people\'s memory than anyone awake.',
    to: T('p15'),
  },
  // ------------------------------------------------------------------ Part One, section 13 (D142)
  {
    name: 'P1.13: how Anabala is still young',
    find: 'An elf lives for centuries, a skeleton does not age, and Anabala has her demon.',
    to: 'An elf lives for centuries, a skeleton does not age, and Anabala makes her own people\'s serum.',
  },
  // ------------------------------------------------------------------ Episode One (D140)
  {
    name: 'cold open: the first words of Scene 1',
    find: 'makes the speech in Scene 1 a cover story from its first sentence,',
    to: 'makes the first words of Scene 1 a cover story,',
  },
  {
    name: 'Scene 1: The Mind\'s Eye',
    between: ['### Scene 1 · From Up Here', '### Scene 2 · The Road In'],
    with: `${T('scene1')}\n\n`,
  },
  {
    name: 'the record: where the bells question is asked',
    find: '| What each of them was told to do when the bells ring three | From Up Here | The Errand; Bell Street |',
    to: '| What each of them was told to do when the bells ring three | The Mind\'s Eye | The Errand; Bell Street |',
  },
  // ------------------------------------------------------------------ The people of Book One (D135)
  {
    name: 'people: Rupiah at night',
    find: '| Rupiah | A founder: the elf at the end of the platform. The administrator, and the stern one |',
    to: '| Rupiah | A founder: the elf at the end of the platform. The administrator, and the stern one. At night, incognito, he plays his instrument in the city |',
  },
  // ------------------------------------------------------------------ Flashback 1 (D137)
  {
    name: 'F1: who plays the founders',
    find: '*One evening · the twentieth of Sarenith, 4721 · four of your players get their old characters back, and two get new ones*',
    after: '\n\n(Yours since 22 November (D137): your old players have the founders only in the flashbacks. In the present each of them plays one of the six, and you play the founders.)',
  },
  // ------------------------------------------------------------------ The later Books open the same way (D140)
  {
    name: 'Book Two: how it opens',
    find: 'From here on this is a plan and not a script: your Core says everything after Episode Two must be free to follow the players. Each chapter is given its scenes, and the reason each is there.',
    after: `\n\n${T('b2')}`,
  },
  {
    name: 'Book Three: how it opens',
    find: 'By the end of this Book it is playing your players\' own tactics back at them.)',
    after: `\n\n${T('b3')}`,
  },
  {
    name: 'Book Four: how it opens',
    find: 'The rift that opens over Kurose cannot be closed from Golarion, and the only thing that could have helped leaves without them.)',
    after: `\n\n${T('b4')}`,
  },
  {
    name: 'Book Five: how it opens',
    find: 'So here it is in outline only, with the few places where this edition\'s history changes its shape.',
    after: `\n\n${T('b5')}`,
  },
  // ------------------------------------------------------------------ Abraxas at the Starstone (D136)
  {
    name: 'the empty cradle: nothing gets out',
    find: 'Anabala comes running, and something that has lived in her for longer than the city has existed, a demon that feeds on knowledge, gets out.',
    to: 'Anabala comes running.',
  },
  {
    name: 'the empty cradle: why nothing gets out',
    find: '(Nothing in the scene says so. The only sign there will ever be is that the fitter is not surprised.)',
    after: '\n\n(Yours since 22 November (D136): nothing gets out of Anabala here. What she carries stays hidden until the Starstone, in Book Five.)',
  },
  {
    name: 'Book Three\'s list: the demon is no longer loose',
    find: 'two chapters later he is making Sap for the Directorate. - **The demon** that gets loose at the empty cradle is never mentioned again.',
    to: 'two chapters later he is making Sap for the Directorate.',
  },
  {
    name: 'the Test: Abraxas',
    find: 'To her it is the school that was stolen from every mitflit child for five thousand years. Remember that in the last scene.)',
    after: `\n\n${T('test')}`,
  },
]);
