// C76 and D166: her note that the Mind's Eye's glimpses are full Stagecraft scenes with the cards in them, not
// pictures alone; its follow-up, that the people are cards and never painted into a stage picture; and her
// "Moonday is fine" (23 November). Appended; refuses a number already taken. Run once.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C76 = `## C76 · The Mind's Eye's glimpses are full Stagecraft scenes with the cards in them; no person painted into a stage picture; Moonday is fine
when: 23 Nov 2026
where: to the Boss Agent, in place of answering its two questions (statblock timing under D145, and the promotion credits), relayed to the Plot Agent; and a button pressed on the Moonday question
summary: A small change of plans: the opening slide of scenes, the Mind's Eye's glimpses, should not be Midjourney pictures alone but full Stagecraft scenes with the cards in them. As a follow-up: the Midjourney bot might be making pictures that include the people who would be cards in the scene itself. And on the letter's day: Moonday is fine.
words: 2026-11-23 · the Mind's Eye's glimpses are full Stagecraft scenes with cards, not just pictures
did: D166. The Mind's Eye's working file answers the Scene and Stagecraft Agent's six questions on who is a card in each glimpse, and its edition gives each glimpse its cast for the stage: who stands there, what each is doing, and the one moment that sells it. H7 (Moonday next for Monday next) stands, and the Induction's edition already says Moonday.
status: done
`;

const D166 = `## D166 · The Mind's Eye's glimpses are full Stagecraft scenes, with their people as cards
says: The opening slide of scenes is not Midjourney pictures alone: each glimpse of the Mind's Eye is a full Stagecraft scene with the cards in it. The people who stand in a scene are cards on its stage, never painted into its picture.
topic: method
from: C76
in: B1.C1.E1.S1
status: fixed
`;

function append(rel, id, record) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  if (new RegExp(`^## ${id} `, 'm').test(text)) throw new Error(`${id} is already in ${rel}: claim another number`);
  fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${record}`);
  console.log(`${rel}: ${id} appended`);
}

append('ledger/notes.md', 'C76', C76);
append('ledger/decisions.md', 'D166', D166);
