// C75, D163 to D165: her answers on the cold open (23 November). The bead is to be explained before she decides
// Q17; the two who came out have a slow amnesia and any class (Q18 settled); every flashback character is premade;
// the opening titles are made new. Appends the records, settles Q18, rewrites the two's card. Every change must find
// its text exactly once, or nothing is written. Run once: node tools/edition/c75-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C75 = `## C75 · The cold open's bead explained before she decides; the two who came out: a slow amnesia, any class, premade sheets for every flashback character; the opening titles made new
when: 23 Nov 2026
where: her answers, to the Boss Agent, to the three questions from the cold open's narrative pass (Q17, Q18, and whether the old opening titles survive into 2.0)
summary: On Q17 she asked for the bead to be explained properly and in depth; if she likes it, it stays. On Q18: she will organise with her two new players which classes they would like (any class; a non-magical one was there to protect, or as an adventurer), and will ask them only for a class and some basic details, so nothing can rest on knowing who the two are, or on their memories. They start with a sort of amnesia, and get their memories back slowly. That could be useful later, if rifts close and people are brought out of them confused and amnesiac: they could be set up for misunderstandings or mysteries. Nobody should have to create two characters in detail: the two get premade sheets, and so do all the flashback characters, the four founders included, each in the same class, made from scratch and handed over complete, so that the players have less to think about when a flashback happens unexpectedly. On the titles: keep the concept, but make something new, with different music from her library of modular music, without copying Neon Genesis Evangelion, shorter, with better art direction and editing and high production values. She loves the title font animation and the splash animation.
words: 2026-11-23 · the cold open's bead explained before she decides; the two flashback strangers: slow amnesia, premade sheets for every flashback character; the opening titles made new from scratch
did: Q17 stays open: the bead is explained for her in the cold open's working file (The bead, explained for Ingram), and the Boss puts it to her. Q18 settled by D163; D164, the premade sheets, with the list of sheets by flashback in the cold open's working file; D165, the titles, whose slot between the cold open and Scene 1 is ◇ mine. The two's card no longer fixes them as mages. The ripples (Part One's leash line, the Proof, the later flashbacks, the Glass Shoal as her seed) reach DEPTH.md at the editions of the sections the decisions name.
status: done
`;

const D163 = `## D163 · The two who came out have a sort of amnesia, and any class
says: The two who came out of the rift at the Proof start with a sort of amnesia, and get their memories back slowly. Their classes are their players' choice, any class: if non-magical, they were there to protect, or as adventurers, so they are no longer fixed as mages. She will ask the two players only for a class and some basic details, and until she has, nothing may rest on who they are, or on what they remember. She sees the amnesia as a seed: if rifts close later and people are brought out of them confused and amnesiac, they can be set up for misunderstandings or plot mysteries.
topic: flashbacks
from: C75
in: F1, P1.8, P1.9, F8, B3.C11/the-glass-shoal
status: fixed
`;

const D164 = `## D164 · Every flashback character is made from scratch and handed over complete
says: The players should have less to think about when a flashback happens unexpectedly, and neither of the two new players should have to create two characters in detail. So every flashback character gets a premade sheet, made from scratch and handed over complete: the two who came out, in the classes their players choose, from a class and some basic details; and the four founders alike, each in the same class as at her old table.
topic: flashbacks
from: C75
in: F1, F2, F3, F4, F5, F6, F7, F8
status: fixed
`;

const D165 = `## D165 · The opening titles are made new, from scratch
says: The concept of the opening titles is kept, but they are made new: different music, from her large library of modular music; nothing copied from Neon Genesis Evangelion ("not rip off NGE"); shorter than the original; better art direction and editing, and high production values. She loves the title font animation and the splash animation. ◇ On the first evening they play between the cold open and Scene 1, as a show's titles do. The making is a project of its own, on the board.
topic: table
from: C75
in: B1.C1.E1/cold-open-first-light, B1.C1.E1.S1
status: fixed
`;

const SWAPS = [
  ['ledger/cards.md',
    "is: Two of the finest mages of 4721, taken by the rift and brought out at the Proof. They are your two new players' flashback characters, and theirs entirely.",
    "is: Two of the people the council threw across the island to hold the rift in 4721: mages who held a splinter shut, or those who stayed to protect them, or adventurers who would not leave, as their players choose (any class, D163). Taken by the rift and brought out at the Proof, they come out with a sort of amnesia, and their memories come back slowly. They are your two new players' flashback characters, and theirs entirely: nothing rests on who they are until you have asked those players for a class and some basic details, and their sheets are made for them and handed over complete (D164)."],
];

const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C75'], ['ledger/decisions.md', 'D163'], ['ledger/decisions.md', 'D164'], ['ledger/decisions.md', 'D165']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} is already in ${rel}: claim another number`);
}
for (const [rel, from, to] of SWAPS) {
  const text = load(rel);
  const count = text.split(from).length - 1;
  if (count !== 1) throw new Error(`${rel}: expected the text once, found it ${count} times: ${from.slice(0, 60)}...`);
  files[rel] = text.replace(from, () => to);
}
{ // Q18 settled by D163
  const rel = 'ledger/decisions.md';
  const text = load(rel);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const at = lines.findIndex((l) => l.startsWith('## Q18 · '));
  if (at < 0) throw new Error('Q18 not found');
  let end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
  if (end < 0) end = lines.length;
  const status = lines.findIndex((l, i) => i > at && i < end && l === 'status: open');
  if (status < 0) throw new Error('Q18: no "status: open" line');
  if (lines.slice(at, end).some((l) => l.startsWith('settled:'))) throw new Error('Q18: already settled');
  lines.splice(status, 1, 'settled: D163 (C75)', 'status: settled');
  files[rel] = lines.join(eol);
}
const add = (rel, record) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${record}`; };
add('ledger/notes.md', C75);
add('ledger/decisions.md', D163);
add('ledger/decisions.md', D164);
add('ledger/decisions.md', D165);
for (const [rel, text] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), text); console.log(`written: ${rel}`); }
