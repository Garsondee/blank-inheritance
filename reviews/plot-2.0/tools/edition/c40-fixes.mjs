// C40, step 4: what the read-back found. Whistle Sanza is an orc now, so he whistles through his tusks at the Lantern
// as in the drain; the drain's first fight is two people, not two weapons; and the instrument maker in Kiri's room has
// her name. Every change or none. Run: node tools/edition/c40-fixes.mjs
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Lantern: tusks', find: 'The one in front is whistling through his teeth.', to: 'The one in front is whistling through his tusks.' },
  { name: 'drain: two people, not two weapons', find: 'a club and a boat-hook, which run the moment they are losing.', to: 'an orc with a club and a boy with a boat-hook, who run the moment they are losing.' },
  { name: 'Kiri\'s room: Madam Plink', find: 'two schoolteachers, the woman from the instrument makers, Nurse Pomme,', to: 'two schoolteachers, Madam Plink from the instrument makers, Nurse Pomme,' },
]);
