// C71 and D157: her note to QA the prose and the narrative as the work goes (questions for good writing, a standing
// rule of awkward questions about plot holes, small holes fixed and told, big ones solved with her). Appended; refuses
// a number already taken. Run once: node tools/edition/c71-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C71 = `## C71 · QA the prose and the narrative as we go: questions for good writing, awkward questions about plot holes, small ones fixed and told, big ones solved together
when: 23 Nov 2026
where: a note to the Boss Agent while it waited for its scheduled start, passed to the Plot Agent
summary: Among the recommendations there should be, if there are not already, some questions to ask each scene to try and decide if it is good writing, and a standing rule about asking awkward questions about possible plot holes found in scenes. The goal is that a plot problem brought to her can be talked through and fixed together. A small thing may simply be fixed, so long as she is told what was detected and what changed. In short: QA the actual prose and narrative as we go, if possible, and work together on the solution.
words: 2026-11-23 · QA the prose and the narrative as we go: questions for good writing, awkward questions about plot holes, fix small things and tell her, bring big ones to her to solve together
did: D157. The Boss made it a team rule in TEAM.md (Plot holes, and the writing): every agent who reads a scene asks the awkward questions and writes a possible hole under Holes in the scene's working file; a small hole is fixed by the file's owner and reported to her; a big one is brought to her by the Boss, from the ground up, with the ways to mend it. PAIZO-CONTENT-COMPLETE.md has a new section, The writing: questions for every scene: seven on the writing (plain words; the why, for the GM; the subtext kept under; shown, not told; her words and the record; people, not absolutes; where is the conflict) and seven on holes (why would they; how could they know; where did that come from; who else could, and where are they; what stops the obvious way round; what if the players simply ask; does it fit the rest of the story), each drawn from her own notes and corrections, every quotation checked against her words. A scene with a hole still open is nearly, never complete. Her own first two holes are its examples: Nozomi leading a section while refusing the draft (N053), and the Duty Lance (C70). HOUSE-STYLE.md section 4 has the rule as a line.
status: done
`;

const D157 = `## D157 · The prose and the narrative are QA'd as the work goes, and plot holes are hunted
says: Every scene is asked questions "to try and decide if it's good writing", the ones in PAIZO-CONTENT-COMPLETE.md (The writing: questions for every scene), in its narrative pass and again, with fresh eyes, when QA proves it. Asking awkward questions about potential plot holes is a standing rule for every agent who reads a scene, and a possible hole is written under Holes in the scene's working file. "If it's a small thing you have permission to just fix it yourself as long as you inform me about what you detected and changed": a small hole is fixed by the owner of the file, and reported. A big one, which touches what a person is or wants, when a secret comes out, one of her decisions, or what the players can find out, is brought to her through the Boss, with its full context and the ways to mend it, so that "we can talk about fixing the plot problems together". A scene with a hole still open is not complete.
topic: method
from: C71
in: doc:PAIZO-CONTENT-COMPLETE.md, doc:TEAM.md
status: fixed
`;

function append(rel, id, record) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  if (new RegExp(`^## ${id} `, 'm').test(text)) throw new Error(`${id} is already in ${rel}: claim another number`);
  fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${record}`);
  console.log(`${rel}: ${id} appended`);
}

append('ledger/notes.md', 'C71', C71);
append('ledger/decisions.md', 'D157', D157);
