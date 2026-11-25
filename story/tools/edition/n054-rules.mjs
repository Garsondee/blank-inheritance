// N054 (24 November): the rules, so that new writing stops adding who wrote what to DEPTH.md. ◇ and "mine" stay in
// the ledger and the scenes' working files; DEPTH.md tells the reason, and may cite a decision's id. Every change or
// none, in each file.
import { edit } from './edlib.mjs';

edit('ledger/PROTOCOL.md', [
  { name: 'section 2: a gap filled',
    find: 'A gap in `DEPTH.md` is filled by her, or by a proposal of mine marked ◇.',
    to: 'A gap in `DEPTH.md` is filled by her, or by a proposal of mine, recorded as mine in the ledger (◇ there, and never in `DEPTH.md`: N054).' },
  { name: 'section 2: what is taken from old material',
    find: 'It is marked ◇ and given an `origin:` line in the ledger,',
    to: 'It is given an `origin:` line in the ledger, and marked ◇ there,' },
  { name: 'section 4: develop it',
    find: 'What I add is marked ◇ and listed for her to strike.',
    to: 'What I add is recorded in the ledger as mine (◇ there), and `DEPTH.md` tells it plainly, with its reason (N054).' },
  { name: 'section 5: who wrote what',
    find: 'A new fact is hers (◆, with its D or N number) or mine (◇). Nothing is marked hers without a number.',
    to: 'A new fact is hers (with its D or N number) or mine, and the ledger says which (◆ or ◇). Nothing is marked hers without a number. `DEPTH.md` never says who wrote what (N054): no ◇ or ★, no bracket or sentence labelled Mine or Yours, no "I chose" or "my advice". It tells the reason plainly, and a decision\'s id may stand as a citation. `plot.mjs check` flags each mark (`attribution`, `tools/attribution.mjs`).' },
  { name: 'section 9: square the circle',
    find: 'Build the version in which both are true, mark it ◇, and\n   show it to her finished.',
    to: 'Build the version in which both are true, record it as mine in the ledger, and\n   show it to her finished.' },
]);

edit('HOUSE-STYLE.md', [
  { name: 'rule 20: who wrote it',
    find: 'What the world knows is said simply and openly, "Someone could be saved"; the why stays\n    in the brackets and the secrets (C48).',
    after: '\n20. **Who wrote it, in the story.** I labelled my brackets Mine, marked my guesses ◇ and starred my people: "We need\n    to get rid of the Claude attribution in this document... We can retain the reason for decisions but saying who\n    wrote what isn\'t really helpful. If I read plot I don\'t like I\'ll mark it regardless of who wrote it" (N054). So\n    `DEPTH.md` tells the reason plainly and cites a decision\'s id where it has one, and who wrote what stays in the\n    ledger.' },
]);
