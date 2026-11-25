// C49, step 4: what the read-back found. Plain words where step 3 left idioms ("squeezes a bar", "take a piece of
// it"), a yard that said whose, a tug that was carrying the crates (Jiro was not aboard), the men in the boats saying
// whose men they are, and Tama's line from C40, which could be read backwards. Every change or none.
// Run: node tools/edition/c49-fixes.mjs, then rewrap.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: 'Road In: why she ran, plainly, and whose yard',
    find: 'She is one of the Salt Dogs\' four, and she ran by the smugglers\' rule: when a patrol comes round, the cargo goes over the side. Whoever sees her from the ferry will know her again, tied up at their yard. Dry Jiro was carrying all three crates, and he has never known what was in the grey one.',
    to: 'She is one of the Salt Dogs\' four, and a patrol was coming round the point. The smugglers\' rule is that when a patrol comes round, the cargo goes over the side, and then you run. Whoever sees her from the ferry will know her again at the tug yard. She was carrying all three crates for Dry Jiro, and he has never known what was in the grey one.',
  },
  {
    name: 'tug yard: Okabe was an auctioneer then',
    find: 'For twenty years his tugs brought in the catch, and Mayor Okabe sold it.',
    to: 'For twenty years his tugs brought in the catch, and Okabe auctioned it, before anybody made him mayor.',
  },
  {
    name: 'the Point: whose men they are',
    find: 'Ask the men in the boats, and they say whose they are.',
    to: 'Ask the men in the boats, and they say whose men they are.',
  },
  {
    name: 'the Point: the patrol, once',
    find: 'The crates went over the side by the smugglers\' rule: when a patrol comes round, the cargo goes over.',
    to: 'A patrol was coming round the point that morning, and by the smugglers\' rule the cargo went over the side.',
  },
  {
    name: 'the Point: plain words for keeping it, and why using it works',
    find: '**Keep it,** and they are shielding a man who squeezes a bar they like. Or **use it**: *we know whose tug it was, so stop taking O-Riku\'s money.* That one works.)',
    to: '**Keep it,** and they are shielding a man who takes money every week from a bar they like. Or **use it**: *we know whose tug it was, so stop taking O-Riku\'s money.* That one works. It is his own trade, silence for silence, and he respects it.)',
  },
  {
    name: 'the report: write it in',
    find: 'If they learned at the Point whose tug it was, they can name it too.',
    to: 'If they learned at the Point whose tug it was, they can write that in too.',
  },
  {
    name: 'count book: put money on it',
    find: 'It is the city\'s favourite long shot, and any player may take a piece of it.',
    to: 'It is the city\'s favourite long shot, and any player may put money on it.',
  },
  {
    name: 'count book: the landing, plainly',
    find: '*The long shot:* who holds a piece of it.',
    to: '*The long shot:* who has money on it.',
  },
  {
    name: 'record: the long shot, plainly',
    find: '| Who holds a piece of the long shot on Dry Jiro | The count book |',
    to: '| Who bet on the day Dry Jiro falls in | The count book |',
  },
  {
    name: 'faces: Tama, the right way round',
    find: 'Dry Jiro, who is catfolk, has never believed it, because she does not purr right. It is the one thing he has never sold.)',
    to: 'Dry Jiro, who is catfolk, has never believed that she is one, because she does not purr right. It is the one secret he has never sold.)',
  },
  {
    name: 'Book Four: why he calls numbers with no tugs',
    find: 'With tugs or without them, Dry Jiro is at his yard on the day, calling tally numbers.',
    to: 'With tugs or without them, Dry Jiro is at his yard on the day, calling tally numbers: he sold them, and he means to honour every one.',
  },
]);
