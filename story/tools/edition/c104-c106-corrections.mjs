// C104 to C106 (25 November): her words after C103, on the reverse error and the research failing, and her "Yes Make
// them" to the audit (reviews/people-and-research-audit-2026-11-25.md). D78 changes with them: a correction is applied
// wherever the same mistake actually is, accurately, and she is told where; it is never turned into a blanket rule,
// a required field or a check without asking her; an idea is still developed further than she suggested. PROTOCOL
// section 4 is aligned. Every change or none, in each file. Then: node tools/plot.mjs lock --because "C106: ...".
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

edit('ledger/decisions.md', [
  { name: 'D78',
    find: 'says: A rant is her saying how she feels when she reads something. Each one is applied across the whole of Plot 2.0, accurately, with its ripples, and developed in more depth than she suggested, to bring it to life for the players. Her feedback is tracked into a house style, which is required reading.\ntopic: method\nfrom: C8',
    to: 'says: A rant is her saying how she feels when she reads something. A correction is understood, and applied wherever the same mistake actually is, accurately, with its real ripples, and she is told where each was. It is never turned into a blanket rule, a required field or a check without asking her. An idea is still developed in more depth than she suggested, to bring it to life for the players. Her feedback is tracked into a house style, which is required reading.\ntopic: method\nfrom: C8, C106' },
]);

edit('ledger/PROTOCOL.md', [
  { name: 'section 4: the opening',
    find: 'A rant is her saying how she feels when she reads something. It is applied across all of Plot 2.0, with its ripples, and developed further than she suggested.',
    to: 'A rant is her saying how she feels when she reads something. A correction is applied wherever the same mistake actually is, and she is told where (D78, as changed by C106). It is never turned into a blanket rule, a required field or a check without asking her: a note about one person, or one scene, is a judgement about that case, and the same judgement applies only where the same mistake is. An idea is developed further than she suggested.' },
  { name: 'section 4: the ripples',
    find: 'Re-read each one and rewrite what no longer holds. Ask of each ripple: who else knows this, what did it cause, and what does it pay off later?',
    to: 'Re-read each one and rewrite what no longer holds. Ask of each ripple: who else knows this, what did it cause, and what does it pay off later? Look for the same mistake by reading, case by case, and fix it only where it truly is. Never make the fix the opposite rule for everybody (C105).' },
  { name: 'section 4: develop it',
    find: '6. **Develop it.** Ask what would bring it to life for the players at the table, and write that:',
    to: '6. **Develop it** (an idea, not a correction). Ask what would bring it to life for the players at the table, and write that:' },
]);

const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8');
if (/^## C10[456] /m.test(t)) throw new Error('C104 to C106: a number is taken');
fs.appendFileSync(file, `
## C104 · How do we stop it happening again, and is Assembly actually good?
when: 25 Nov 2026
where: the Boss Agent's answer that "never lies" had been read literally four times in four days, and the fixes under way (the sweep, the checks, "People are people")
summary: She asked how to prevent a key character being produced incorrectly again, whether the same fault makes badly written characters inside scenes, and whether Assembly is actually good.
words: 2026-11-25 · "How do we prevent this happening again? What's the point of using a swarm of agents to write a scene if a key character is produced incorrectly? Would this also create badly written characters within scenes? Is the assembly scene actually good or not?"
status: done
did: Answered by the audit (reviews/people-and-research-audit-2026-11-25.md) and its changes (C106); Assembly's people pass re-read under the corrected rules, and every scene made so far swept for the same blunders, person by person (scenes/*.md).

## C105 · The reverse error: one correction made into the opposite rule; and the research failing
when: 25 Nov 2026
where: the Boss Agent's timeline of the "never lies" failing, and its report that Assembly's people pass had every speaker want something from the morning; she asked the team to pause first
summary: Making every speaker want something, hide something and have a tell was the "never lies" mistake in reverse: one error turned into a ripple that made the opposite error across a scene. Rules and requirements in the approach are hampering normal adventure characters. Evangeline's statblock was a serious failure of research: her history says she is a spy. She asked for the protocols and memory to be searched for what lets rigid, badly researched work through.
words: 2026-11-25 · "Pause please after this. Pause everyone at a convenient time. I want to go through this recent failing."; "This might be the exact same problem in reverse, you turn one error into a ripple that implements the opposite error across the scene."; "There are rules and requirements in your current approach which are badly impacting your ability to write normal adventure characters."; "We need to look through your protocols and your memory and work out what might be causing rigid inflexible and badly researched things to get through?"; "If you had read Evangelines actual history before doing the stat block you'd know she was a spy. That's clearly an obvious failure of research and a big one."
status: done
did: The audit (reviews/people-and-research-audit-2026-11-25.md); TEAM.md's Research first and People are written from their own story; HOUSE-STYLE rule 17 rewritten; the unsaid: line and its check dropped; the honesty check made a warning (573281e0).

## C106 · "Yes Make them": the audit's changes, and every failing of production goes back to the first scene
when: 25 Nov 2026
where: the audit of what let rigid, badly researched characters through, and the question "Shall I make these changes, or would you rather talk it through first?"
summary: She approved the audit's changes, D78's among them. When a major failing of production is found, the work stops, the process is fixed, and every scene already made is scanned from the first for the same blunders and corrected. She reads Book One only once it is written in depth, so the scene process must be right first.
words: 2026-11-25 · "Yes Make them."; "When a problem like this happens I feel like we end up having to go right back to the very first scene again because what if this problem is already happening in the other scenes?"; "I can't judge the book for it's quality without it having a lot of written material and depth. So therefore we need to get the scene generation process perfect"; "Understand that each time we find a major failing of production we'll be forced to shut everything down and start again or at the very minimal we'll need to scan all previous scenes for the same blunders and correct them."
status: open
did: D78 changed by lock --because C106 (a correction fixes the mistake where it is; never a blanket rule, a required field or a check without asking her); PROTOCOL section 4 aligned; TEAM.md's A correction fixes the mistake where it is and A failing of production goes back to the first scene (573281e0). The sweep of every scene made so far is under way, scene by scene, with this record as the note that lets sealed scenes change.
`);
console.log('ledger/notes.md: C104 to C106 appended');
