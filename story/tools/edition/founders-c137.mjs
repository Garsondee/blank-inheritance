// C137, step 3b (26 November 2026): FOUNDERS.md, read line by line, merged into DEPTH.md where she decided, then to the
// attic (git mv, before this script).
//
// FOUNDERS.md (22 November) was a proposal, mostly mine. What she decided from it is already in DEPTH.md: the outside
// reader's four questions (D138), Rupiah's night music (D135), Abraxas (D136, D141, D142), who plays the founders
// (D137), the two who came back (D163, D164), the bead (D167); and later editions took several of its proposals with her
// yes (the hand leaving in 4879, the night ward, the fortnights, Rand's charades, "Look back"). What was hers and not yet
// in DEPTH.md goes into the founders' profiles now, in her words: C56's "Anabala has a lot on her shoulders", Hyuck's
// "crowd on his back and in his ears", Rupiah "of noble birth" who "went adventuring in Otari to avoid being dragged
// back into an official role", and the best ending she named, "turning all the Founders into allies that could unlock
// the best ending where the Founders put the players in charge of the Directorate"; and from her story talk, that they
// "exist to be eventually eclipsed by the players, but they turn up in the final fight with strong effect". D168 is
// now carried. What was mine and never decided (each founder's problem, the Charter's power, who holds the rift, the
// bead given up, and the second list's open fixes) stays in the attic, and goes to her as questions through the Boss.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const REPO = path.resolve(ROOT, '..');
const FOUNDERS = '../attic/story/FOUNDERS.md';
const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));

function para(file, anchor, make) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim()) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim()) b += 1;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  const now = make(old);
  if (now === null || now === old) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}": not changed`); return; }
  lines.splice(a, b - a, ...wrap(now).split('\n'));
  files.set(file, lines.join('\n'));
}
const swap = (file, anchor, from, to) => para(file, anchor, (old) => (old.split(from).length === 2 ? old.replace(from, to) : null));

if (!fs.existsSync(path.join(REPO, 'attic/story/FOUNDERS.md')) || fs.existsSync(`${ROOT}FOUNDERS.md`)) problems.push('git mv story/FOUNDERS.md attic/story/FOUNDERS.md first');

const DEPTH = `${ROOT}DEPTH.md`;
const POINTER = 'What the four share, their life and their secrets, is in the profile of the four founders, above.';
swap(DEPTH, '**Who they are.** Hyuck, Rupiah, Shucks and Anabala:', 'with what is theirs alone.',
  'with what is theirs alone. They are there to be eclipsed by the six in the end, and they turn up in the last fight with strong effect. Turned into allies, all four could unlock the best ending, in which they put the six in charge of the Directorate (C56).');
swap(DEPTH, '**Who he is.** A founder, though nobody says so: a gnoll, who talks to his ancestors.', `in the worst machine on the island. ${POINTER}`,
  `in the worst machine on the island. He has changed bodies so often, by his people's custom, that he has a crowd on his back and in his ears (C56). ${POINTER}`);
swap(DEPTH, '**Who he is.** A founder: a whisper elf and an oracle.', 'A founder: a whisper elf and an oracle.',
  'A founder: a whisper elf and an oracle, of noble birth, who went adventuring in Otari to avoid being dragged back into an official role, and in the end fell into one (C56, D135).');
swap(DEPTH, '**Who she is.** A founder: a mitflit, the Council\'s engineer, who designed the Frames.', `who designed the Frames. ${POINTER}`,
  `who designed the Frames. She has a lot on her shoulders: her scattered people, the secret of what they can make, which she keeps for them (D107), and a demon (Part One, section 5; C56). ${POINTER}`);

// D168, carried; its pointers into the attic
const DEC = `${ROOT}ledger/decisions.md`;
{
  const from = 'pending, P1.8, P1.9, P1.11, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8, doc:../attic/story/RIFTS.md, doc:FOUNDERS.md';
  const to = `P1.8, P1.9, P1.11, B3.C10/the-nine-doors, B3.C11/the-glass-shoal, B4.C14/the-ransom, F8, doc:../attic/story/RIFTS.md, doc:${FOUNDERS}`;
  const t = get(DEC);
  if (t.split(`in: ${from}\n`).length !== 2) problems.push('D168: its in: is not as read'); else files.set(DEC, t.replace(`in: ${from}\n`, `in: ${to}\n`));
}
// the pages that point at it
const repoint = (file, n) => { const t = get(file); const c = t.split('`FOUNDERS.md`').length - 1; if (c !== n) problems.push(`${path.basename(file)}: \`FOUNDERS.md\` ${c} times, wanted ${n}`); else files.set(file, t.split('`FOUNDERS.md`').join(`\`${FOUNDERS}\``)); };
repoint(`${ROOT}scenes/B1.C1.E1-cold-open-first-light.md`, 12);
swap(`${ROOT}ledger/PROTOCOL.md`, '(today, the additions to Book One in `FOUNDERS.md`)', '(today, the additions to Book One in `FOUNDERS.md`)', `(the founders' additions to Book One, still waiting for her, in \`${FOUNDERS}\`)`);
swap(`${ROOT}README.md`, '- `FOUNDERS.md` is a proposal for the four founders', '- `FOUNDERS.md` is a proposal', `- \`${FOUNDERS}\` (in the attic since C137) is a proposal`);
// the attic's index
const INDEX = path.join(REPO, 'attic/README.md');
{
  const t = get(INDEX);
  const row = '| `story/RIFTS.md` (first `reviews/plot-2.0/RIFTS.md`)';
  const at = t.indexOf(row);
  if (at < 0) problems.push('the attic index: RIFTS\'s row was not found');
  else {
    const end = t.indexOf('\n', at);
    files.set(INDEX, `${t.slice(0, end)}\n| \`story/FOUNDERS.md\` (first \`reviews/plot-2.0/FOUNDERS.md\`) | A proposal for the four founders (C56, C57; 22 November): how history treated them, what two hundred years did to each, a problem each carries for the six to help with, the best ending, and the outside reader's two lists | Merged: what she decided is in DEPTH.md (D135 to D138, D141, D142, D163, D164, D167, and her C56 words in the founders' profiles). Left here, waiting for her: each founder's problem, the Charter's power, who holds the rift, the bead given up, and the second list's open fixes (11.1, 11.2, the keeper's moves) |${t.slice(end)}`);
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-founders-c137.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(REPO, f)}`);
}
