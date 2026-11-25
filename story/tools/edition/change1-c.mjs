// Step 3's change 1 (D183), step C, 25 November 2026: the voices keep what DEPTH.md cannot hold, what each force
// knows and will do next, between scenes. Their says: lines go: each force's words are in DEPTH.md's The world
// answers, where the passes wrote them, or in its scene. Before any went, every clause was found in DEPTH.md; five
// lines that only a voice held go into DEPTH.md first, in the same script: Taka's at the morning after, the school's
// at the Board, the administrator's at the report, and the knight's and Sister Marit's in The world answers.
// The knight's is said only where it is true: on the waterfront, if she is their friend. The voice had it on every
// road the six went by, but if they pulled rank on her she was at the front of the charge (B1.C1.E2.S7, the three
// roads).
//
// knows, next (with its If they went and If they obeyed), wants, fears, never, see, change, sway, at and as-of stay
// as they were. never: is change 4's. The passes (R1 to R3) are records, and stay. Every change or none.
import fs from 'node:fs';
import { edit, writeSafe, ROOT, lf } from './edlib.mjs';
import { parseRecords } from '../lib.mjs';

// ---- first, the lines that only a voice held
edit('DEPTH.md', [
  { name: 'The morning after: Taka on the mess (V-taka)',
    find: 'And Taka knows who asked for the duty: Section Four\'s own officer, before the things had finished draining. Ask him, and he says so, unhappily.)',
    to: 'And Taka knows who asked for the duty: Section Four\'s own officer, before the things had finished draining. Ask him, and he says so, unhappily. And he tells them, unasked, what the mess makes of them: half of it wants them shot and the other half wants to shake their hands, and it is the same half before and after supper.)' },
  { name: 'The Board: Dreng and Ota (V-school)',
    find: 'Dreng is not their enemy. She has to mark by the book until the book is changed, and she has been trying to change it since last spring.',
    to: 'Dreng is not their enemy. She taught them that rule to their faces, on the second day. She has to mark by the book until the book is changed, and she has been trying to change it since last spring. Mister Ota is no surer: his class asked him whether this is the prophecy, and he told them that the gods would have rung, and he is no longer sure what he told them.' },
  { name: 'The report: the elf and the people who pay (V-elf)',
    find: 'The pencil is the elf\'s. They meet him in Chapter Three, and by then he has read every word.)',
    to: 'The pencil is the elf\'s. The people who pay have asked him what it was that their money did not see coming, and he reads six files before he answers. They meet him in Chapter Three, and by then he has read every word.)' },
  { name: 'The world answers: the knight (V-day-board)',
    find: 'The knight tells anybody who asks what the six did for her, in the drain and on the waterfront, or did to her.',
    to: 'The knight tells anybody who asks what the six did for her, in the drain and on the waterfront, or did to her. If they were on the waterfront, and she is their friend, she says: *they told me to hold my company back, and nobody in it died.*' },
  { name: 'The world answers: Sister Marit (V-marit)',
    find: '*Nineteen temples can sign that their bells were silent on the third. Ours cannot. It rang. It is recorded, and not counted.*',
    to: '*Nineteen temples can sign that their bells were silent on the third. Ours cannot. It rang. It is recorded, and not counted, and I will write that on the form myself if I must.*' },
]);

// ---- the voices: every says: line goes, and the header says where the words are
const file = `${ROOT}ledger/voices.md`;
const before = lf(fs.readFileSync(file, 'utf8'));
const problems = [];
let gone = 0;
let current = null;
const kept = [];
for (const line of before.split('\n')) {
  const head = /^## (\S+) · /.exec(line);
  if (head) current = head[1];
  if (/^says: /.test(line) && current?.startsWith('V-')) { gone += 1; continue; }
  kept.push(line);
}
let after = kept.join('\n');
const HEADER = '`speaks` is whoever talks for it. `wants`, `fears` and `never` hardly ever change: `never` is what it would not\ndo, whatever the plot would like. `knows`, `says` and `next` are rewritten by every reaction pass (the protocol,\nsection 12), and `as-of` names the pass. `says` is the force in its own words.';
if (!after.includes(HEADER)) problems.push('the header\'s paragraph on the fields was not found');
after = after.replace(HEADER, '`speaks` is whoever talks for it. `wants`, `fears` and `never` hardly ever change: `never` is what it would not\ndo, whatever the plot would like. `knows` and `next` are rewritten by every reaction pass (the protocol, section\n12), and `as-of` names the pass. What the force says, in its own words, is in `DEPTH.md`, in The world answers or\nits scene, and not here (D183): a voice keeps what `DEPTH.md` cannot hold, what the force knows and will do next.');

// every other field of every record is as it was
const a = parseRecords(before, 'x');
const b = parseRecords(after, 'x');
if (a.length !== b.length) problems.push(`${a.length} records before, ${b.length} after`);
for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
  const keys = new Set([...Object.keys(a[i].fields), ...Object.keys(b[i].fields)]);
  for (const k of keys) {
    if (k === 'says' && a[i].id.startsWith('V-')) { if (b[i].fields.says) problems.push(`${a[i].id}: says is still there`); continue; }
    if (a[i].fields[k] !== b[i].fields[k]) problems.push(`${a[i].id}: ${k} changed`);
  }
}
const had = a.filter((r) => r.id.startsWith('V-') && r.fields.says).length;
if (gone !== had) problems.push(`${had} voices had says:, and ${gone} lines went`);
if (problems.length) { console.error(`STOPPED. The voices were not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, after);
console.log(`ledger/voices.md: says: gone from ${gone} voices; every other field as it was.`);

// ---- the protocol's reaction pass: the list of what a pass writes into a voice
edit('ledger/PROTOCOL.md', [
  { name: 'Section 12, step 7: what a pass writes into a voice, and where the words go',
    find: 'Each voice that moved gets a new `says`, `next`, `see`, `change`, `sway`, `at` and `as-of`.',
    to: 'Each voice that moved gets a new `knows`, `next`, `see`, `change`, `sway`, `at` and `as-of`; what it says, in its own words, goes into `DEPTH.md`, in The world answers or its scene (D183).' },
]);
