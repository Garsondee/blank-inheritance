// C49, step 6: the run log. The newest entry goes on top as Latest, and the GM Core session's entry stops being
// Latest. Run: node tools/edition/c49-runlog.mjs
import { edit } from './edlib.mjs';

const entry = `## Latest: 22 November · Dry Jiro is canon: the cat on the coal hulk, and whose tug tipped the crates (C49, D132)

You made Dry Jiro's pass canon as proposed, with my recommendation on its one choice: he only fears what the crates
did, and does not know what the grey does.

**Your decision** is D132, locked. **The story** (\`DEPTH.md\`): at the tug yard the cat runs his yard from under an
umbrella when it rains, never within a stride of the edge, and the harbour's oldest joke is that the Salt Dogs answer
to a cat. A new bracket says who he is: he sells silence and never a secret, pays Whistle Sanza to be frightening,
teaches Nib the tide tables, buys his fish from Tama, brought in the catch that Okabe auctioned for twenty years,
and has Captain Momo for a rival, which is why he does not thank the six for the third answer. Whose tug tipped the
crates is laid where the plan already had its clues: the ferry in (the tug, and why it ran), the tug yard (know her
again, and press him), the Point (he admits it; report it, keep it, or use it) and the report (they may write it
in). The count book has a new night, *The long shot*, which pays out on the day the city empties, when the cat goes
into the water on purpose and Captain Momo pulls him out. Faces in the crowd and the record have a line or two each.

**The ledger first.** The Salt Dogs' voice (his code, the water, the choice about his tug), a new secret
(S-crates), D132. His card was left as it was: it is still true.

**Checked.** Every changed paragraph read back against \`archive/editions/DEPTH.eleventh-edition-before-C49.md\`.
Mended: "maker", which is the ancients' word in this plot, became a culprit; a yard that did not say whose; two
idioms ("squeezes a bar", "take a piece of it"); and Tama's line from C40, which could be read backwards. Six
sections stamped: Slack Water, the report and the city empties, each read in full; The world answers, every passage
on the crates and the tug; and Book Two's opening and the Works Yard, read in full, which C46 had left. The Road In,
the tug yard, the Point and the record also carry other sessions' changes, and wait. The check passes.

---

`;

edit('ledger/RUN-LOG.md', [
  {
    name: 'the GM Core entry stops being Latest',
    find: '## Latest: 22 November · The GM Core pass, step 4 of 9: campaigns, adventures and variant rules (C45)',
    to: '## 22 November · The GM Core pass, step 4 of 9: campaigns, adventures and variant rules (C45)',
  },
  {
    name: 'the new entry, on top',
    find: '## 22 November · The GM Core pass, step 4 of 9: campaigns, adventures and variant rules (C45)',
    before: entry,
  },
]);
