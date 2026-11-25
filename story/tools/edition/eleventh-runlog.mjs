// The eleventh edition, last step: the run log entry (PROTOCOL 6.4). Run: node tools/edition/eleventh-runlog.mjs
import { edit } from './edlib.mjs';

const ENTRY = `## Latest: 21 November · liberty and the haunts, the eleventh edition (C23)

### What you asked

Love and attention for the haunts, in Book One only: a part of each day that is the players' own, to split the
party up; nights that give a benefit to the dice or a better attitude, a little role-play, or a problem the player
invents and rolls for; seven in ten only the city, three in ten the plot in disguise, with your magic show as the
example; and everything written for however many come.

### What changed

- D118 to D121, locked. \`DEPTH.md\`, eleventh edition, about 103,000 words, Book One about 66,000. How Book One is
  built has a ninth part, Liberty, and the haunts. A new section, The haunts of Kurose, has ten places, home and the
  tea house, thirteen turns with their windows, and four sets of rumours. Liberty comes at the end of the first
  night, on the Night Off, and in Episodes Three and Four and Chapters 3 and 4; Kiri's card and the Counting House
  have a line each; Granny Kame is in the people; the record has sixteen new rows.
- 196 paragraphs read back from the file, after comparing the two editions paragraph by paragraph. The read-back
  caught four things, all fixed: Book One's length in the header, a paragraph of the show that repeated Part One,
  and two rumours that said more than the story does.
- The ledger: seven new cards, fifteen plan records, and the haunts added as roads to eight secrets.
- \`HOUSE-STYLE.md\` sections 1, 5 and 9; the Book One line of \`ONE-PAGE.md\`; your taste file.
- The tenth edition is in \`archive/editions/\`. The scripts and templates for this edition are in \`tools/edition/\`.

### What was opened from old material

At your invitation: the names of the old haunts, and your own words about the old night rests and haunts, in canon
decisions D050 to D052. Taken, and marked with an origin line on the plan record for Liberty, and the haunts: the
rumour rule, the sober hospital, attitude as a promise, riskier new places, and fights in the mind's eye. No old
wording was copied.

### What is not done

- 78 sections are unstamped: the 15 new ones, and 63 that went stale because their secrets gained roads or their
  words now match new cards. All of them were read today, but the permission check refused stamping them in one
  batch, so they wait for your word.
- No reaction pass: nothing new happened in the world. The turned nights are for the next pass, Chapter Three's.
- The check passes, with 89 warnings: the 25 old ones, and the stamps.

---

## 21 November · scene geometry joins the 2.0 process (C22)`;

edit('ledger/RUN-LOG.md', [
  { name: 'the latest entry', find: '## Latest: 21 November · scene geometry joins the 2.0 process (C22)', to: ENTRY },
]);
