// The rewrite, part 14 (25 November; REWRITE.md, C106): Chapter 2's opening and The world answers, written whole and
// fresh, with every route of the third day carried forward (C110): the six went, obeyed, or some of each, and the
// drain's freelances brought out or hurt. And her two side quests written in as scenes, not stubs (C109): Kamo-ya
// (scenes/B1-kamo-ya.md, C84 to C88, S-hinata, S-ibuki-curse, V-ondine, V-hinata) and the first beetle race
// (scenes/beetle-races.md, C89, C90), both liberty scenes of the fortnight. Sources besides: D151, D156, D182; the
// voices; facts.md; the gallery's Rule · The allowance and Rule · Found and taken; PAIZO-CONTENT-COMPLETE.md,
// GM-CORE.md and KINGMAKER.md (C114). The sweep's findings here: the Watcher's lessons out of order (L4559), Dry
// Jiro's knot (L4580), and Calder's "four" silences (L4503). And, in part 12's range, Hangar Two's line on changing a
// machine, by the Rules Agent's ruling (bi-a67.36.18, FRAME-SCALE.md step 7, ff451b61). Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part14.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 2 · The Fortnight\n')) throw new Error('rewrite-part14.md: not Chapter 2\'s opening');

edit('tools/edition/rewrite-part14.md', [
  { name: 'a kabutomushi has the horn', find: 'Intimidation at a stag\nbeetle\'s horns.', to: 'Intimidation at a\nkabutomushi\'s horn.' },
]);
const fixed = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part14.md'), 'utf8').replace(/\r\n/g, '\n');

edit('DEPTH.md', [
  { name: 'Chapter 2\'s opening, with its two liberty scenes, whole', between: ['## Chapter 2 · The Fortnight', '## Episode Three · Persons Unknown'], with: fixed.replace(/\s+$/, '\n\n') },
  { name: 'Hangar Two: a Frame can be changed at a level mark (bi-a67.36.18)',
    find: '- **A recruit wants to change later.** A vehicle can be changed (D151). Either way it goes through Brack, who asks why,\n  and through the fitter\'s plate.)',
    to: '- **A recruit wants to change later.** A vehicle can be changed (D151), and a Frame can be changed too, at a level\n  mark, if one is free. Either way it goes through Brack, who asks why, and through the fitter\'s plate.)' },
]);

edit('ledger/facts.md', [
  { name: 'section 8 #11, wrapped', find: '   as the fitter is, stillness or not (the fitter\'s first reason, in First Contact: "An eye knows its makers"); in a machine, the eye looks at the machine. ', to: '   as the fitter is, stillness or not (the fitter\'s first reason, in First Contact: "An eye knows its makers"); in a\n   machine, the eye looks at the machine. ' },
  { name: 'section 8 #12: the fortnight\'s small fills',
    find: 'a walk-out at Assembly or a refused docket is ruled on there as the serious kind.',
    after: `
12. **The fortnight's small fills** (part 14). ◇ all, and none changes a secret. If they obeyed: Brack refits every
   machine on the island that week, theirs first, so Episode Three is on foot either way; Vetch is nearly pleased with
   them; the papers have no name for them; Drago says the island watched, and the hall has its own dead. The Navvies
   are the papers' name for six odd old works machines. At Kamo-ya: the petition at the Day Board, addressed to the
   Directorate "which has machines"; a Fey called by three knocks and a bowl of milk at midnight; the lucky duck sings
   wherever it is taken, and Ondine watches what it watches; Gon's coupons; a gnome hears the Bleaching in the song. At
   the race: two unnamed technicians from the labs keep the book; Tomo and Taka a side book; Nobu's tiny saddles; Wren
   calls it; a week's pay to enter; a mitflit needs half a capful.` },
]);

// The plan's records for the two new scenes (the check's plan-depth), added after the first run.
edit('ledger/plan.md', [
  { name: 'the two liberty scenes of the fortnight (C109)',
    find: 'Both episodes of the fortnight are built from the answers.\n',
    after: `
## B1.C2/liberty-in-the-fortnight-kamo-ya · Liberty in the fortnight: Kamo-ya
kind: scene
beat: A duck shop's song that will not stop, two employees at the end of their tether, and a letter that says the rich have started to leave. Under the costume, a girl in hiding from the Fey who sang it (C84 to C88).

## B1.C2/liberty-in-the-fortnight-the-beetle-race · Liberty in the fortnight: the beetle race
kind: scene
beat: The first of three illicit beetle races on a barrack floor, run by the labs, with a shrinking draught, very small saddles and foul play from all sides (C89, C90).
` },
]);
