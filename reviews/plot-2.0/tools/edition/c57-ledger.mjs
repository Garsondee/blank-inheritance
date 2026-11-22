// C57, step 1: the ledger first, for D138 (the outside reader's four questions, answered as proposed in
// FOUNDERS.md section 8). Four dated events, three cards, three secrets and one place. Every change or none, file
// by file. Run once: node tools/edition/c57-ledger.mjs
import { edit } from './edlib.mjs';

edit('ledger/spine.md', [
  {
    name: 'E-picture, the approved picture of 4726',
    find: '## E-anabala-engineer · Anabala becomes the Council\'s engineer',
    before: '## E-picture · The approved picture of the four\nwhen: 4726 | 4726\nwhat: **The approved picture.** Painted in Absalom to fit the Council\'s account: four tall, handsome humans in old coats. It is four courtesies, agreed in one room. Anabala asked not to be painted as she is. The churches would not raise an undead to a hero. In the law of 4726 a gnoll was an animal. And Rupiah\'s house asked that their son\'s face be kept out of a story they knew had been sealed. All four agreed: history keeps their names, and changes their faces\nleaves: The Absalom picture: in every schoolbook, on Founding Day, and as four tall portraits down a corridor on the island\nmark: ◆ D138 · ◆ D109, Anabala\'s own wish\ntold: P1.9, B1.C1.E1.S5\nline: The Council\'s picture of the four is painted: four humans, by four courtesies.\n\n',
  },
  {
    name: 'E-statue, the Harbour Gnoll',
    find: '## E-case-ordered · The Council orders the case',
    before: '## E-statue · The Harbour Gnoll\nwhen: 4798 | 4798\nwhat: The town raises a statue by subscription to the pilot it saw hold the quay on Whale Night: a gnoll in a long coat, in bronze, looking out to sea. The Directorate gives no name, because the pilot asks it not to. The city calls him the Harbour Gnoll, and connects no gnoll with four humans in a picture\nleaves: The Harbour Gnoll, in the harbour square. Children rub the toe of his boot for luck before an examination\nmark: ◆ D138\ntold: P1.12/what-the-night-left-behind\n\n',
  },
  {
    name: 'E-commander, the Council\'s Commander after the Ban',
    find: '## E-exile · Baldwin in Cheliax',
    before: '## E-commander · The Council puts a Commander over the island\nwhen: 4808 | 4808\nwhat: After the Ban the Council, which does not trust four people who might want the world told, puts the fortress and its weapons under a Commander of its own appointing. The four stay the Charter\'s Directors on paper, and do not sit again. Their four chairs are draped, and the island takes them for a memorial\nleaves: The Commander\'s chair. A Deputy Director who deputises for four Directors who never sit. Four draped chairs on the drill-hall platform\nmark: ◆ D138\ntold: P1.12/the-ban\nline: The Council puts a Commander of its own over the island, and the four stop sitting.\n\n',
  },
  {
    name: 'E-sorn, Commander Sorn appointed',
    find: '## E-manako-aoi · Manako meets Aoi',
    before: '## E-sorn · Commander Sorn\nwhen: 4911 | 4911\nwhat: The Council appoints Sorn, a dwarf of Absalom, to command the fortress and its weapons. The island comes to know her mostly by her signature\nleaves: The standing orders of Book One, over the Commander\'s signature\nmark: ◆ D138\ntold: B1/the-people-of-book-one\n\n',
  },
]);

edit('ledger/cards.md', [
  {
    name: 'hyuck: the Harbour Gnoll',
    find: 'names: Hyuck | the Test Pilot',
    to: 'names: Hyuck | the Test Pilot | the Harbour Gnoll',
  },
  {
    name: 'hyuck: what the city takes the statue for',
    find: 'He is also the hero of the harbour statue, which shows a body he no longer wears.',
    to: 'He is also the hero of the harbour statue, which the city calls the Harbour Gnoll and takes for an unknown pilot of Whale Night: it shows a body he no longer wears.',
  },
  {
    name: 'takamine: deputy to the four Directors',
    find: 'is: A fair and careful man, running an institution that is very good at not talking.',
    to: 'is: A fair and careful man, running an institution that is very good at not talking. He is deputy to the four Directors of the Charter, who have not sat since 4808.',
  },
  {
    name: 'commander: Commander Sorn',
    find: '## commander · The Commander\nkind: person\nnames: the Commander\nis: The Directorate\'s commander, on notice since the false alarm of 4920.',
    to: '## commander · Commander Sorn\nkind: person\nnames: Commander Sorn | Sorn | the Commander\nis: A dwarf of Absalom, and since 4911 the Council\'s Commander of the fortress and its weapons: since the Ban the Council has put a Commander of its own over the island. On notice since the false alarm of 4920. The island knows her mostly by her signature. She asks for the nine in Book Three, and is the first to resign at the hearing in Book Four.',
  },
]);

edit('ledger/secrets.md', [
  {
    name: 'S-founders: the cover',
    find: 'cover: The approved picture shows four tall, handsome humans.',
    to: 'cover: The approved picture shows four tall, handsome humans. Four draped chairs on the drill-hall platform are taken for their memorial, and the harbour statue for an unknown gnoll pilot of Whale Night.',
  },
  {
    name: 'S-founders: the roads',
    find: 'roads: B1.C1.E1.S3, B1.C1.E1.S5, B1.C1.E1.S11,',
    to: 'roads: B1.C1.E1.S3, B1.C1.E1.S4, B1.C1.E1.S5, B1.C1.E1.S11,',
  },
  {
    name: 'S-founders: what it pays',
    find: 'pays: It is a hundred and fifty years of politeness, and not a cover-up. At the end the picture can be painted again, with a mitflit in it.',
    to: 'pays: It is four courtesies agreed in 4726, kept by a city\'s politeness, and on the island the four use other names. At the end the picture can be painted again, with a mitflit in it.',
  },
  {
    name: 'S-founders: what rests on it, and whose',
    find: 'rests: E-otari, E-charter\nmark: ● the four · ◇ the painting',
    to: 'rests: E-otari, E-charter, E-picture, E-commander, E-statue\nmark: ● the four · ◆ D138: the four courtesies, the draped chairs, and the Harbour Gnoll',
  },
  {
    name: 'S-manako: the doctor knows from Chapter Four',
    find: 'holders: his four lieutenants · his circle. The Directorate has never linked him to the cult.',
    to: 'holders: his four lieutenants · his circle · the doctor, from Chapter Four, who tells nobody. The Directorate has never linked him to the cult.',
  },
  {
    name: 'S-nobu: what the slip is',
    find: 'He has been making up for it ever since: by being kind to recruits, and by quietly paying for the still.',
    to: 'He has been making up for it ever since: by being kind to recruits, and by quietly paying for the still. Once a month he signs a slip that lets its sealed crates cross the checkpoints as island stores, and his runner pays the Salt Dogs to carry them. Nothing in them ever came from the stores.',
  },
  {
    name: 'S-nobu: who else holds it',
    find: 'holders: Nobu · Manako.',
    to: 'holders: Nobu · Manako · the doctor, from Chapter Four.',
  },
  {
    name: 'S-nobu: whose the slip is',
    find: 'mark: ● the lab boy · ◇ that he pays for the still',
    to: 'mark: ● the lab boy · ◇ that he pays for the still · ◆ D138: the slip, and that nothing came from the stores',
  },
]);

edit('ledger/places.md', [
  {
    name: 'the harbour square: its name',
    find: '## at-harbour-square · The harbour square, and the founder\'s statue',
    to: '## at-harbour-square · The harbour square, and the Harbour Gnoll',
  },
  {
    name: 'the harbour square: what the city thinks the statue is',
    find: 'meant: Mine (◇), for a statue that DEPTH.md puts in the harbour square: a gnoll founder in bronze, in the body he wore on Whale Night,',
    to: 'meant: Mine (◇), for a statue that DEPTH.md puts in the harbour square: the Harbour Gnoll (D138), whom the city takes for an unknown pilot of Whale Night, and who is a founder in bronze, in the body he wore that night,',
  },
  {
    name: 'Sports Day: the finish',
    find: 'down the harbour road to the finish under the founder\'s statue.',
    to: 'down the harbour road to the finish under the Harbour Gnoll.',
  },
]);
