// C49, step 2: two slips in step 1, before anything else is built on them. "Maker" is the ancients' word in this plot
// (the makers), so the culprit that naming the tug would give the official line is called a culprit. And the tug ran
// from "a patrol", as she approved it: the Harbour Office launch was my own detail, and it goes. The secret's roads
// gain Slack Water (the split crate) and The world answers (his men at the Point). Run: node tools/edition/c49-ledger-fix.mjs
import { edit } from './edlib.mjs';

edit('ledger/secrets.md', [
  {
    name: 'S-crates: a patrol, as approved',
    find: 'by the smugglers\' rule, because a Harbour Office launch was coming round it.',
    to: 'by the smugglers\' rule: when a patrol comes round, the cargo goes over the side.',
  },
  {
    name: 'S-crates: the roads',
    find: 'roads: B1.C1.E1.S2, B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8',
    to: 'roads: B1.C1.E1.S2, B1.C1.E2.S3, B1.C2/the-world-answers, B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8',
  },
  {
    name: 'S-crates: a culprit, not a maker',
    find: 'pays: Reported, it gives the Directorate its maker: the official line gets a villain, the city hunts the grey, which leads to the circle, and the police take his tugs, and the mayor\'s lifeboat with them.',
    to: 'pays: Reported, the official line gets its culprit, and persons unknown have a name: the police take his tugs, and the mayor\'s lifeboat with them, and the hunt for whoever filled the grey crate begins, on a road that runs to Cicada.',
  },
  {
    name: 'S-crates: all of it hers',
    find: 'mark: ◆ D132 · ◇ the Harbour Office launch',
    to: 'mark: ◆ D132',
  },
]);

edit('ledger/decisions.md', [
  {
    name: 'D132: a culprit, not a maker',
    find: 'it is the one fact that would give the Directorate its maker, and the six may report it, keep it, or use it.',
    to: 'it is the one fact that would give the official line its culprit, and the six may report it, keep it, or use it.',
  },
]);
