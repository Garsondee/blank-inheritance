// C49, step 1 (the ledger first): Dry Jiro is canon (D132). The Salt Dogs' voice learns his code, his fear of the
// water and the choice about his tug; a new secret holds whose tug tipped the crates. His card is left as it is: its
// line is still true. Every change or none, in each file. Run: node tools/edition/c49-ledger.mjs
import { edit } from './edlib.mjs';

edit('ledger/voices.md', [
  {
    name: 'the Salt Dogs: what he wants, fears and never does',
    find: `wants: The harbour left as it is, and his name on nobody's list.
fears: That the island will trace three crates to his tug.
never: Sell a tally that he does not mean to honour. Get into the water.
knows: That the things stood up exactly where one of his tugs tipped a load.`,
    to: `wants: The harbour left as it is, his tallies honoured on the day, and his name on nobody's list.
fears: That the island will trace three crates to his tug. The water.
never: Sell a tally that he does not mean to honour. Sell a secret: he sells silence, and never a secret. Get into the water, until the day.
knows: That the things stood up exactly where one of his tugs tipped a load. That City Hall pays for his tallies.`,
  },
  {
    name: 'the Salt Dogs: the windows',
    find: `see: From a deck chair on a coal hulk, if they go and look. His men are in sculling boats at the Point.
change: Raid, leave, or the third answer. At the Point: lift the other two crates, or let his men have them.
sway: The drain, and the Lantern.
at: B1.C2.E3.S7, B1.C2.E3.S8`,
    to: `see: From a deck chair on a coal hulk, if they go and look: under an umbrella when it rains, and never within a stride of the edge. His men are in sculling boats at the Point.
change: Raid, leave, or the third answer. At the Point: lift the other two crates, or let his men have them. Whose tug it was: reported, kept, or used.
sway: The drain, and the Lantern. Knowing whose tug it was: stop taking O-Riku's money.
at: B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8`,
  },
]);

edit('ledger/secrets.md', [
  {
    name: 'whose tug tipped the crates',
    find: 'strike: The mayor is only a showman, and the tugs are only a gang\'s.',
    after: `

## S-crates · Whose tug tipped the crates
truth: On the morning the six came in, one of Dry Jiro's tugs tipped three crates off the island's point, by the smugglers' rule, because a Harbour Office launch was coming round it. One held Sap. It leaked where the guns fired on the third day, and the things stood up there. Dry Jiro knows only that his crates went in where the things rose. He does not know what the grey does, and he fears that the island will trace the crates to his tug.
cover: Counterfeits, made by persons unknown.
holders: Dry Jiro, and the crew of that tug.
table: B1.C2.E3.S8
six: B1.C2.E3.S8
world: never
roads: B1.C1.E1.S2, B1.C2.E3.S7, B1.C2.E3.S8, B1.C2.E4.S8
pays: Reported, it gives the Directorate its maker: the official line gets a villain, the city hunts the grey, which leads to the circle, and the police take his tugs, and the mayor's lifeboat with them. Kept, the six shield a man who squeezes a bar they like. Used, it stops him squeezing it.
mark: ◆ D132 · ◇ the Harbour Office launch
strike: Nobody ever learns whose tug it was.`,
  },
]);
