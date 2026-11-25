// C68: her standing instruction that every plot decision, change or ripple is told to her as if she were new to the
// campaign. Appended; refuses a number already taken. Run once: node tools/edition/c68-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C68 = `## C68 · Every plot decision, change or ripple is told to her as if she were new to the campaign
when: 22 Nov 2026
where: the Plot Agent's conversation, once the Boss Agent was up and working: a standing instruction
summary: She asked the Plot Agent to remember, for itself, that when it brings her a plot decision or something it has changed, she is likely to be unaware of the full plot ramifications and the setup: outside the two episodes she understands personally, it is likely to be new information to her. Each time it makes a ripple of plot changes or updates the plot line, it is to describe things as if she were unfamiliar with the campaign; and it is to be more verbose when working with the Boss Agent, always giving it and her the context she needs to make informed plot decisions.
words: 2026-11-22 · explain every plot change as if she were new to the campaign
did: Kept as a standing rule: her words in the archive, a line in the taste file, the Plot Agent's memory (feedback_explain_plot_as_new), and the Boss Agent told in full. The Boss made it a team rule in TEAM.md ("Talking to Ingram: Plot is told from the ground up"): every plot decision, change or ripple put to her carries where it sits, who is in it and what they want, what was true before and after, the ripples, and what the players can see, change and sway; and the Boss passes that context through whole when it batches her questions.
status: done
`;

const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C68 /m.test(text)) throw new Error('C68 is already in ledger/notes.md: claim another number');
fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${C68}`);
console.log('ledger/notes.md: C68 appended');
