// C49, step 3: Dry Jiro into DEPTH.md (D132), from the proposal she made canon on 22 November. Whose tug tipped the
// crates goes where the plan already lays its clues: the ferry in, the tug yard, the Point, and the report. His
// look, his code and his people go into the tug yard. The long shot goes into the count book, and pays out on the
// day the city empties. Every change or none. Run: node tools/edition/c49-depth.mjs, then rewrap.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  // ------------------------------------------------------------------ The Road In
  {
    name: 'Road In: whose tug, and why it ran',
    find: 'and on the third day that is exactly where three things will stand up.)',
    after: '\n\n(Yours since 22 November (D132): whose tug. She is one of the Salt Dogs\' four, and she ran by the smugglers\' rule: when a patrol comes round, the cargo goes over the side. Whoever sees her from the ferry will know her again, tied up at their yard. Dry Jiro was carrying all three crates, and he has never known what was in the grey one. From the third day on, he is afraid that somebody will trace them to his tug.)',
  },
  {
    name: 'Road In: where the tug matters',
    find: '*Who saw the tug.* It matters at Slack Water, on the third day and at the Point.',
    to: '*Who saw the tug.* It matters at Slack Water, on the third day, at the Salt Dogs\' yard and at the Point.',
  },
  // ------------------------------------------------------------------ The tug yard
  {
    name: 'tug yard: the umbrella, and the oldest joke',
    find: 'Dry Jiro, a catfolk, runs it from a deck chair on the hulk.',
    to: 'Dry Jiro, a catfolk, runs it from a deck chair on the hulk, under an umbrella when it rains, and never within a stride of the edge. The harbour\'s oldest joke is that the Salt Dogs answer to a cat.',
  },
  {
    name: 'tug yard: who he is',
    find: 'He wants all three crates gone.)',
    after: '\n\n(Yours since 22 November (D132): who he is. His rule is that he sells silence, and never a secret. So he takes O-Riku\'s money every week to keep her curtain quiet, and he has never told anybody that Tama the fishmonger is not catfolk. He pays Whistle Sanza to be frightening, so that he never has to be. He is teaching Nib the tide tables. He buys his fish from Tama every morning, and she is the one person on the waterfront he is gentle with. For twenty years his tugs brought in the catch, and Mayor Okabe sold it. And his rival is Captain Momo, who is always in the water, where he has never once been.)',
  },
  {
    name: 'tug yard: why he does not thank them',
    find: 'He does not thank them. He sends six brass tallies to the island, numbered one to six.',
    to: 'He does not thank them, because for a fortnight Captain Momo has his trade. But he sends six brass tallies to the island, numbered one to six.',
  },
  {
    name: 'tug yard: a lever, the tug known again',
    find: 'why he wrote it. Turn a tally over.',
    to: 'why he wrote it. Turn a tally over. Know his tug again, if they saw her on the way in, and press him with it.',
  },
  {
    name: 'tug yard: a landing, the tug',
    find: 'he says that he needs those tugs for something, and asks them to leave the yard standing.',
    after: ' *His tug:* **known again** and pressed, or not. Pressed, he admits that she is his. The Point has the rest.',
  },
  // ------------------------------------------------------------------ The Point
  {
    name: 'the Point: whose tug it was, and the choice',
    find: 'and a kind old man learns that somebody tipped his chemical into the sea.',
    after: '\n\n(Yours since 22 November (D132): whose tug it was. Ask the men in the boats, and they say whose they are. Press Dry Jiro, out here or at his yard, and he admits that the tug was his. The crates went over the side by the smugglers\' rule: when a patrol comes round, the cargo goes over. He fears what it did, and he does not know what the grey does. It is the one fact that would give the official line its culprit. *Persons unknown* would have a name, and it would be half true: the crates went in off his tug, but nothing that stood up was his doing. So the six have something to decide. **Report it,** and the official line has its villain. The police take his tugs, the mayor\'s lifeboat goes with them, and the hunt for whoever filled the grey crate begins, on a road that runs to Cicada. **Keep it,** and they are shielding a man who squeezes a bar they like. Or **use it**: *we know whose tug it was, so stop taking O-Riku\'s money.* That one works.)',
  },
  {
    name: 'the Point: a lever',
    find: 'and men in boats who can. Where the grey crate goes.',
    to: 'and men in boats who can. Ask the men in the boats whose tug it was. Where the grey crate goes.',
  },
  {
    name: 'the Point: a landing',
    find: 'If the Sprats were left alone, it says so, and the mile is renewed without a question.',
    after: ' *Whose tug:* **learned**, or not. Learned, it is **reported**, **kept**, or **used**.',
  },
  // ------------------------------------------------------------------ The report
  {
    name: 'the report: the tug may be named',
    find: 'That sentence is the first thing the six know that the Directorate does not.',
    after: '\n\n(Yours since 22 November (D132). If they learned at the Point whose tug it was, they can name it too. It is the line the Deputy Director would most like to read, because it gives *persons unknown* a name. The Point says what that costs.)',
  },
  {
    name: 'the report: the lever',
    find: '- **Levers.** Three ways to write it, and a fourth line.',
    to: '- **Levers.** Three ways to write it, a fourth line, and whose tug it was.',
  },
  {
    name: 'the report: the landing',
    find: 'And **the fourth line**, or not. All of it is read again the morning after Bell Street.',
    to: 'And **the fourth line**, or not, and **the tug**, named or not. All of it is read again the morning after Bell Street.',
  },
  // ------------------------------------------------------------------ The count book
  {
    name: 'count book: the long shot',
    find: 'bets the player a week\'s pay that a thing which comes apart can be killed, the next time one stands up.',
    after: '\n- *The long shot.* For thirty years Abacus has kept a side book on the day that Dry Jiro falls in. It is the city\'s favourite long shot, and any player may take a piece of it. (Yours since 22 November (D132): it pays out in Book Four, on the day the city empties.)',
  },
  {
    name: 'count book: who holds a piece',
    find: '*The night it burns:* who was inside, and what they carried out.',
    after: ' *The long shot:* who holds a piece of it.',
  },
  // ------------------------------------------------------------------ Faces in the crowd
  {
    name: 'faces: Nib and the tide tables',
    find: 'a Salt Dog, and Auntie Chalk\'s nephew, though at the Day Board she will swear she has never seen him.',
    after: ' Dry Jiro is teaching him the tide tables.',
  },
  {
    name: 'faces: Tama and the fish',
    find: '*Tama,* the fishmonger in the laundress\'s book, who passes for one of Kurose\'s catfolk.',
    to: '*Tama,* the fishmonger in the laundress\'s book, who passes for one of Kurose\'s catfolk. Dry Jiro buys his fish from her every morning, and she is the one person on the waterfront he is gentle with.',
  },
  {
    name: 'faces: whose those two lines are',
    find: 'from your note asking for it (C40), and any of it can be struck.',
    to: 'from your note asking for it (C40), and any of it can be struck. Dry Jiro\'s ties to Nib and to Tama are yours since 22 November (D132).',
  },
  // ------------------------------------------------------------------ The record
  {
    name: 'record: whose tug, and the long shot',
    find: '| The mayor\'s secret: kept, reported, or told to Mr. Ibuki | Wherever the six learn it | Founding Day; the audit, in Book Three; the city empties |',
    after: '\n| Whose tug tipped the crates: learned, and then reported, kept, or used | The Point; the tug yard | The report; Out From Under; the city empties, in Book Four |\n| Who holds a piece of the long shot on Dry Jiro | The count book | The city empties, in Book Four |',
  },
  // ------------------------------------------------------------------ Book Four
  {
    name: 'the city empties: the day the cat gets wet',
    find: 'On the day Mr. Ibuki does something wise, he grows his second tail.)',
    after: '\n\n(Yours since 22 November (D132). The day the cat gets wet. With tugs or without them, Dry Jiro is at his yard on the day, calling tally numbers. A child with a tally goes into the water, or Nib does, and for the first time in his life the cat goes in on purpose. He still cannot swim. Captain Momo pulls them both out with six arms, and every bet in Abacus\'s side book pays out.)',
  },
]);
