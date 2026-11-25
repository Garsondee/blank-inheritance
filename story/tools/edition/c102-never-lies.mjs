// C102 (24 November): what "never lies" means, in her words: "Saying someone never lies should just mean they are
// very honest. It means they can effectively choose not to share things they'd be forced to lie about." H8 of Intake
// Medicals took Doctor Mordant's "never lies" for an absolute, under rule 17, and wrote that he lies when he must,
// though nowhere in the plot does he lie (searched, Books One to Five; the four's code names in C80 are silence, not
// a lie). So her meaning is put back wherever H8 touched: the scene, the gallery, its Known by, the regulars, his
// card and his voice. Rule 17 gains her definition. Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

edit('ledger/cards.md', [
  { name: 'shucks', find: "He takes the six's blood, and tells them the truth about it, or that he may not say.", to: "He takes the six's blood, and never lies." },
]);
edit('ledger/voices.md', [
  { name: 'V-mordant: never', find: 'never: Lie to a patient about their own blood: what he may not say, he says he may not.', to: 'never: Lie: what he may not say, he says he may not, or leaves unsaid.' },
]);
edit('DEPTH.md', [
  { name: 'Scene 3: he never lies',
    find: "He does not lie to them about their blood: what he may not say, he says he may not. That is how he keeps a rule, and not a vow: he has kept the founders' secrets for two hundred years, and he lies, when he must, to keep them.",
    to: "He never lies: what he may not say, he says he may not, or leaves unsaid. That is how he has kept the founders' secrets for two hundred years." },
  { name: 'the gallery: who he is',
    find: 'a skeleton in a white coat, who tells a patient the truth about their blood, or says that he may not.',
    to: 'a skeleton in a white coat, who never lies: what he may not say, he says he may not.' },
  { name: 'the gallery: Known by',
    find: '(head of Medical, tells a patient the truth or that he may not say, does everything left-handed)',
    to: '(head of Medical, never lies, does everything left-handed)' },
  { name: 'the regulars',
    find: 'works one-handed, and tells a patient the truth, or that he may not say.',
    to: 'works one-handed, and never lies.' },
]);
edit('HOUSE-STYLE.md', [
  { name: 'rule 17: her definition',
    find: 'So I say the thing meant, in plain words, and read every scene that leaned on the absolute.',
    to: 'So I say the thing meant, in plain words, and read every scene that leaned on the absolute. But "never lies" is not wrong in itself: "Saying someone never lies should just mean they are very honest. It means they can effectively choose not to share things they\'d be forced to lie about." (C102.) It is right for anybody who truly does not lie, Doctor Mordant, Takamine and Evangeline among them, and wrong only for somebody who does, as Manako does. So before changing it, I search the plot for a place where the person lies outright, and change it only if there is one.' },
]);

const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8');
if (/^## C102 /m.test(t)) throw new Error('C102 taken');
fs.appendFileSync(file, `
## C102 · "Never lies" means very honest: free to leave unsaid what they would otherwise have to lie about
when: 24 Nov 2026
where: the Boss Agent's report that Takamine never lies anywhere in the plot (Assembly's H9), passed to the Plot Agent with the question whether Intake Medicals' H8 had gone the wrong way
summary: "Never lies" is right for anybody who truly does not lie: it means they are very honest, and can choose not to share what they would be forced to lie about. It is wrong only for somebody who does lie, as Manako does. Intake Medicals' H8 had changed Doctor Mordant's "never lies" to "he lies, when he must", under rule 17, with no place in the plot where he lies.
words: 2026-11-24 · "Saying someone never lies should just mean they are very honest. It means they can effectively choose not to share things they'd be forced to lie about."
did: Searched Books One to Five: Doctor Mordant never lies outright (the four's code names, C80, are silence, not a lie). Her meaning is put back wherever H8 touched: DEPTH.md's Scene 3 ("He never lies: what he may not say, he says he may not, or leaves unsaid. That is how he has kept the founders' secrets for two hundred years."), the gallery and its Known by, the regulars; his card (shucks) and his voice (V-mordant). HOUSE-STYLE.md rule 17 gains her definition, and the step of searching for an outright lie before changing it. Takamine (Assembly, H9) and Evangeline stand as they are. Scene 3 is sealed, and is re-validated with this note. Script: tools/edition/c102-never-lies.mjs.
status: done
`);
console.log('ledger/notes.md: C102 appended');
