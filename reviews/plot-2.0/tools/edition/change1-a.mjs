// Step 3's change 1 (D183), step A, 25 November 2026: the table of facts and the run log retire to the archive, and
// the gallery's twelve Statblock lines lose the team's name (DEPTH.md names nobody on the team; the path stays).
//
// Every fact of ledger/facts.md was checked against DEPTH.md first and found there (the report to the Boss lists the
// fourteen found in other words); the files themselves are moved, not edited, by the round's own commands. This script
// changes only the words that pointed at them, and the Statblock lines. Every change or none.
import fs from 'node:fs';
import { edit, wrap, writeSafe, ROOT, lf } from './edlib.mjs';

// ---- DEPTH.md: the twelve Statblock lines, each list item rewrapped at the story's width
const IDS = ['saba', 'banba', 'bragga', 'seasick-knight', 'mordant', 'takamine', 'wren', 'vetch', 'brack', 'mitsu', 'ren', 'evangeline'];
const file = `${ROOT}DEPTH.md`;
const before = lf(fs.readFileSync(file, 'utf8'));
let after = before;
const problems = [];
for (const id of IDS) {
  const item = new RegExp(`^- \\*\\*Statblock\\.\\*\\* The NPC Agent's, (data/npcs/${id.replace(/-/g, '\\-')}\\.json[^\\n]*(?:\\n  [^\\n]*)*)`, 'gm');
  const hits = [...after.matchAll(item)];
  if (hits.length !== 1) { problems.push(`${id}: found ${hits.length} times, wanted once`); continue; }
  const rest = hits[0][1].replace(/\s+/g, ' ').trim();
  after = after.replace(hits[0][0], () => wrap(`- **Statblock.** ${rest}`, '  '));
}
const words = (s) => s.split(/\s+/).filter(Boolean);
const lost = words(before).length - words(after).length;
if (!problems.length && lost !== 3 * IDS.length) problems.push(`expected ${3 * IDS.length} words to go ("The NPC Agent's," twelve times), and ${lost} went`);
if (!problems.length && after.replace(/The NPC Agent's, /g, '').replace(/\s+/g, ' ') !== after.replace(/\s+/g, ' ')) problems.push('a Statblock line still names the team');
if (!problems.length && words(before.replace(/The NPC Agent's, data\/npcs\//g, 'data/npcs/')).join(' ') !== words(after).join(' ')) problems.push('more changed than the twelve names');
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, after);
console.log(`DEPTH.md: ${IDS.length} Statblock lines no longer name the team (${lost} words), each rewrapped.`);

// ---- the ledger and the front door: what pointed at the two retired files
edit('ledger/PROTOCOL.md', [
  { name: 'Section 1: the ledger holds no run log now',
    find: '(`ledger/places.md`, section 14), this protocol, the state, the run log | Claude |',
    to: '(`ledger/places.md`, section 14), this protocol, and the state | Claude |' },
  { name: 'Section 6, step 4: the record of a round is its commit',
    find: '4. `ledger/RUN-LOG.md` gets an entry: what she asked, what changed, what was opened from old material, what is not done.',
    // Given wrapped, so that nothing else in the list is reflowed.
    to: '4. The record of a round is its commit (D155): the report gives the Boss a draft commit message that says what she\n   asked, what changed, what was opened from old material, and what is not done. The run log until 25 November is\n   `archive/retired-2026-11-25/RUN-LOG.md` (D183).' },
]);
edit('README.md', [
  { name: 'The ledger: no run log',
    find: 'the rules I work by (`ledger/PROTOCOL.md`), where things stand (`ledger/STATE.md`) and the run log |',
    to: 'the rules I work by (`ledger/PROTOCOL.md`), and where things stand (`ledger/STATE.md`) |' },
  { name: 'The archive: the retired files',
    find: 'including the earlier Plot 2.0 set, the three retired files, and earlier editions of `DEPTH.md`.',
    to: 'including the earlier Plot 2.0 set, the files retired on 21 and 25 November, and earlier editions of `DEPTH.md`.' },
]);
edit('ledger/voices.md', [
  { name: 'R3: what it assumed, told in DEPTH.md',
    find: 'or obeyed and withdrew while the waterfront was hit (facts.md 8.11 to 8.14).',
    to: 'or obeyed and withdrew while the waterfront was hit (DEPTH.md, from First Contact to the end of Episode Three).' },
]);
edit('archive/README.md', [
  { name: 'The run log, itself retired',
    find: '| `RUN-LOG-to-15-November.md` | The run log of every earlier pass | `RUN-LOG.md` |',
    to: '| `RUN-LOG-to-15-November.md` | The run log of every earlier pass | `RUN-LOG.md`, itself retired on 25 November (`retired-2026-11-25/`) |' },
]);
