// C46, step 1 (the ledger first): Mayor Okabe and Mr. Ibuki are canon (D130). City hall's voice learns the lifeboat,
// a new secret holds it, and the plan gets a record for the new part of How Book One is built. The cards are left as
// they are: both one-liners are still true. Every change or none, in each file. Run: node tools/edition/c46-ledger.mjs
import { edit } from './edlib.mjs';

edit('ledger/voices.md', [
  {
    name: 'city hall learns the lifeboat',
    find: `## V-mayor · City hall
speaks: Mayor Okabe, and Mr. Ibuki
wants: Kurose open for business.
fears: An empty harbour. Another sealing.
never: Close the fish market. Look closely at a tip.
knows: That the harbour was shut for six hours, and that half its lighters are matchwood.`,
    to: `## V-mayor · City hall
speaks: Mayor Okabe, and Mr. Ibuki
wants: Kurose open for business. And, in secret, a way out for everybody on the day: the mayor's lifeboat.
fears: An empty harbour. Another sealing. The city, or the Directorate, learning of the lifeboat before the day.
never: Close the fish market. Look closely at a tip, unless it is aimed at the Salt Dogs' tugs. Tell Mr. Ibuki what the tugs are for.
knows: That the harbour was shut for six hours, and that half its lighters are matchwood. That the end may come: the mayor stood at his box on the morning after the nineteen. That the Salt Dogs' tugs are the boats of his plan, and that City Hall pays for their tallies.`,
  },
  {
    name: 'what city hall does next, and the windows',
    find: `next: Announces that the harbour is open. Sends Mr. Ibuki to the island with the first request.
see: Mr. Ibuki, with a bow and a folder. The mayor himself at the fish market, with a photographer.
change: Each request in the folder has a third answer.
sway: Ask Mr. Ibuki where the tip came from.
at: B1.C2.E3.S7, B1.C2.E4.S7`,
    to: `next: Announces that the harbour is open. Sends Mr. Ibuki to the island with the first request. When he hears that it is aimed at the tug yard, adds a line to the folder in his own hand.
see: Mr. Ibuki, with a bow and a folder, and two hands in it. A City Hall stamp on the back of a brass tally. The mayor himself at the fish market, with a photographer, patting his belly when he bluffs.
change: Each request in the folder has a third answer. Whether the lifeboat survives the tug yard.
sway: Ask Mr. Ibuki where the tip came from. Ask the mayor why he wrote his line: a good speech, or a hard Perception check, and he admits that he needs those tugs.
at: B1.C2.E3.S7, B1.C2.E4.S7, B1.C4/the-reopening-rally`,
  },
]);

edit('ledger/secrets.md', [
  {
    name: 'the mayor\'s lifeboat',
    find: 'strike: The raids are what they seem, and the gangs stay as they are.',
    after: `

## S-lifeboat · The mayor's lifeboat
truth: Mayor Okabe is building, in secret, a way to empty Kurose on the day the end comes, against the Bargain, which seals the city, and the Calm Statute, under which telling the city to get ready would be raising a panic. Its boats are the Salt Dogs' tugs: City Hall quietly pays Dry Jiro to honour every brass tally, and buys tallies for families who cannot afford one, and in return looks away from the gang's smuggling. Every household from elsewhere in Mrs. Sen's book has a place in it. The half he could file, the trams and the roads, is the plan on Vetch's desk in Book Four. He has told nobody, least of all Mr. Ibuki, who cannot lie.
cover: A showman mayor, who says that Kurose is open for business.
holders: the mayor · Dry Jiro, who knows that City Hall pays for his tallies, and not what else is in the plan.
table: B1.C2.E3.S7
six: B1.C2.E3.S7
world: B4.C15/the-city-empties
roads: B1/the-mayors-lifeboat, B1.C2.E3.S7, B1.C4/the-reopening-rally, B2.C7/founding-day, B4.C15/the-city-empties
pays: What the six did at the tug yard decides whether the Salt Dogs' tugs are at the quay on the day the city empties. Telling Mr. Ibuki is the honest thing, and Mr. Pell hears it at his next lunch.
mark: ◆ D130 · ◇ the half of the plan on Vetch's desk
strike: The mayor is only a showman, and the tugs are only a gang's.`,
  },
]);

edit('ledger/plan.md', [
  {
    name: 'the new part',
    find: '## B1/the-people-of-book-one · The people of Book One',
    before: '## B1/the-mayors-lifeboat · The mayor\'s lifeboat\nkind: note\n\n',
  },
]);
