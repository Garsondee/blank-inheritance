// The second sweep's fix round, part 2 (25 November; reviews/depth-sweep-2.md, 0f6775c7, by the QA Agent): its lows,
// in sections 3 and 4, and the two in section 6 marked "not counted again" (Brack's knowing, L2790; the Mind's Eye's
// night painting, L3091). Each change is made where the mistake is, and names its finding's line in the sweep's copy.
// Section 7's three are left untouched until she answers (L1750 to L1752; L1668, except the Rules Agent named at
// L1677; L1814 to L1821 with the players' page's twenty to forty). Every change or none.
import { edit, wrap } from './edlib.mjs';

const STILL_TO_BUILD = '**Still to build, before your table is here.** (What the red team of 16 November found thin in this Book and is still open. It is a work list, and none of it is story yet.)';
const stillToBuild = (book, next) => ({
  name: `F3: ${book}'s Still to build`,
  find: `${STILL_TO_BUILD}\n\n- ${next}`,
  to: `**Still to build, before your table is here.** (What is still thin in this Book. It is a work list, and none of\nit is story yet.)\n\n- ${next}`,
});

edit('DEPTH.md', [
  // L12 to L17 (A3): the page's first fact, counted on the text after every other fix in this script (178,493 words:
  // Part One 21,312; the Induction and Book One 130,678; Books Two to Five 22,431, and Part Three 2,593).
  { name: 'L12: the word counts',
    find: 'more than a hundred thousand words, which is far more than anybody can hold.',
    to: 'about a hundred and eighty thousand words, which is far more than anybody can hold.' },
  { name: 'L15: the Induction and Book One',
    find: 'The Induction and Book One are about eighty-five thousand.',
    to: 'The Induction and Book One are about a hundred and thirty thousand.' },
  { name: 'L16: Books Two to Five',
    find: 'Books Two to Five and the closing pages are about twenty thousand, and are kept light on purpose.',
    to: 'Books Two to Five and the closing pages are about twenty-five thousand, and are kept light on purpose.' },
  // L80 to L81 (A7): status belongs on the state board.
  { name: 'L80: the status line points at the state board',
    find: "Five are there: the Induction, the cold open, the Mind's Eye, the Road In and Intake Medicals. Assembly is next.",
    to: 'Which scenes are there today is kept on the state board, `ledger/STATE.md`.' },
  // L442 to L453 (A3): the walkers' count closes.
  { name: "L444: the dig's dead",
    find: 'about five and a half thousand died in the shaft or at its mouth',
    to: 'about five thousand four hundred died in the shaft or at its mouth' },
  // L912 (D1) and L914 to L915 (D7): what the Watcher wants; the note on who plays it moves to the Book's rules.
  { name: 'L912: what it wants, and the note moved',
    find: `It means no harm, and it wants nothing from anybody.

(Claude plays the Watcher. The part fits: it observes everything, and understands little until somebody guides
it.)`,
    to: 'It means no harm. It wants one thing, which is its ship, and from the people of Kurose it wants nothing at all.' },
  { name: 'L914: who plays the Watcher, in How Book One is built',
    find: 'answer, they are describing themselves.',
    to: `answer, they are describing themselves.

(Who plays it. At your table Claude plays the Watcher, and the part fits: it observes everything, and understands
little until somebody guides it.)` },
  // L987 to L988 (A3, E1): every great faith.
  { name: 'L989: every great faith',
    find: 'every faith built a temple at Kurose: twenty of them,',
    to: 'every great faith built a temple at Kurose: twenty of them,' },
  // L818 against L1360 (A1): the feed changes hands about 4884, and the doctor's order starts then too.
  { name: 'L819: about 4884',
    find: 'Where the feed comes from changes in 4884,',
    to: 'Where the feed comes from changes about 4884,' },
  { name: "L1362: the doctor's order, the same year",
    find: 'There has been a second standing order for almost as long.',
    to: 'There has been a second standing order since about the same year.' },
  // L1467 (D8): the guess is Hyuck's own.
  { name: "L1469: Hyuck's count",
    find: 'He is in his sixth or seventh body.',
    to: 'He has lost count of his bodies: this is his sixth, he says, or his seventh.' },
  // L1565 (D5): the landlord, glossed at first use.
  { name: 'L1567: who the landlord is',
    find: '(His landlord is young for the first time in two centuries, which is why he can step out.',
    to: "(Baldwin owns the roofs that Cicada meets under, so he is Manako's landlord, and the landlord is young for the first time in two centuries, which is why he can step out." },
  // Episode 0. L1671 to L1672 (H1): a hidden recruit born in the city.
  { name: 'L1674: a hidden recruit born in Kurose',
    find: 'Their family knows only that they came to Kurose because they heard a call (D161).',
    to: 'Their family knows only that they came to Kurose because they heard a call (D161). A hidden recruit born in Kurose, to a hidden family, has a family who know what they are, because they are the same; of the call, and where it comes from, they know no more than anybody.' },
  // L1677 (D7): the ancestry by its file, not its maker. The rest of the mitflit recruit is hers (section 7).
  { name: "L1679: the mitflit ancestry's file",
    find: "A mitflit recruit is built from the Rules Agent's ancestry,",
    to: 'A mitflit recruit is built from the ancestry in `MITFLIT-ANCESTRY.md`,' },
  // L1708 (H1): the recruit who wanted this.
  { name: 'L1714: the eager recruit',
    find: 'And why they stayed, on the night they meet the one who walked out: Nozomi, on the night tram.)',
    to: 'And why they stayed, on the night they meet the one who walked out: Nozomi, on the night tram. A recruit who never thought of running, and wanted this from the start, says so, and Nozomi asks them the same question turned round: what they wanted it for.)' },
  // L1733 against L1772 (A4): the rumour is allowed; nobody official explains.
  { name: "L1774: what nobody is told",
    find: 'Nobody is told why the date was brought forward.',
    to: 'Nobody official says why the date was brought forward, and the rumour says only that a pilot walked out, never who.' },
  // L1847 against L9414 to L9419 (H3): the word is struck only if Bell Street held.
  { name: 'L1849: the mark to level 6',
    find: "They are moved onto the Plot Room's own roster, and a word is struck from a form.",
    to: "They are moved onto the Plot Room's own roster, and, if Bell Street held, a word is struck from a form." },
  // Across Chapters 2 to 4, and L4239 (A1): a great deed may move a standing further, and the scene says where.
  { name: 'L1900: a great deed',
    find: 'It moves by one step, and only because of something the six did that the group would remember.',
    to: 'It moves by one step, and only because of something the six did that the group would remember. A few deeds are bigger than that, and a group talks of them for years: the scene that has one says where the standing lands, and it may move further.' },
  // L1911 (D7): the reason kept, the attribution gone.
  { name: 'L1913: why this is not a points system',
    find: 'Your own complaint about published adventures is that their conversations are counted like fights, and that what a player actually says does not matter.',
    to: 'Published adventures count their conversations like fights, so that what a player actually says does not matter.' },
  // L1936 (A3): six short visits.
  { name: "L1938: a liberty's length",
    find: 'and it takes about a quarter of an hour for all six.',
    to: 'and it takes about half an hour for all six, or less when some of them go together.' },
  // L3446 to L3448, L2052 and L4983 (A1): the harbour mile is an old name; the leave is born within the week.
  { name: 'L2054: the harbour mile',
    find: 'Since the third day there is a standing leave for **the harbour mile:** the quays, the yards and the first street back from the water.',
    to: 'Within a week of the third day there is a standing leave for **the harbour mile**, as the island has always called the quays, the yards and the first street back from the water.' },
  // L2163 and L2186 (C2, D1): Mr. Ibuki can lie; his lies show.
  { name: 'L2165: his lies show',
    find: 'He cannot lie: when he says anything untrue, foxfire flickers at the tips of his ears, and all of City Hall knows it. He is clever',
    to: 'His lies show: when he says anything untrue, foxfire flickers at the tips of his ears, and all of City Hall knows it. He is clever' },
  { name: 'L2188: a man whose lies show',
    find: 'A man who cannot lie can still refuse to answer,',
    to: 'A man whose lies show can still refuse to answer,' },
  { name: 'L6180: his lies show, at the tug yard',
    find: '(Mr. Ibuki, for you. He cannot lie: when',
    to: '(Mr. Ibuki, for you. His lies show: when' },
  { name: 'L11409: his lies show, in Book Three',
    find: 'and he cannot lie about having it, unless his curse has already been lifted,',
    to: 'and he cannot lie about having it without his ears showing it, unless his curse has already been lifted,' },
  // L2316 to L2318 against L2561 to L2564 (A1, G1): one wording of the tell's check.
  { name: "L2320: the tell's check",
    find: 'A hard Perception check catches it at once, and plain attention catches it in time.',
    to: "Somebody with a reason to look rolls Perception against the hidden person's Deception: a success sees that something is not as it seems, a critical success knows what, and plain attention catches it in time." },
  // L4637 against L2360 (A1): the oldest in the Lance; the gnoll is older.
  { name: 'L2362: Silver Heron',
    find: 'an elf of a hundred and ninety: the oldest pilot on the island,',
    to: 'an elf of a hundred and ninety: the oldest pilot in the Duty Lance,' },
  // L2769, L3708 and L2240 (C2): Vetch is a person who could, once, be right.
  { name: "L2242: Vetch's row",
    find: '| Section Officer Vetch | Petty, frightened, and never right on the merits |',
    to: '| Section Officer Vetch | Petty, frightened, and hardly ever right on the merits |' },
  { name: "L2771: Vetch's card",
    find: 'petty, frightened of his superiors, and never once right on the merits. Starts unfriendly to Section Nine.',
    to: 'petty, frightened of his superiors, and hardly ever right on the merits. Starts unfriendly to Section Nine.' },
  { name: 'L3714: Vetch at First Period',
    find: 'He is Vetch: petty, frightened of his superiors, and never once right on the merits.',
    to: 'He is Vetch: petty, frightened of his superiors, and hardly ever right on the merits.' },
  // L2775 (H2): Vetch, won to friendly.
  { name: "L2779: Vetch's friendly step",
    find: 'Indifferent: he writes less in his book. Unfriendly: he writes everything.',
    to: 'Friendly: he tells them of an inspection the night before, and their forms come back first. Indifferent: he writes less in his book. Unfriendly: he writes everything.' },
  // Section 6, L2790 (G1): what Brack keeps back, not what she does not know.
  { name: 'L2792: what Brack keeps for Hangar Two',
    find: 'Never: what the machines are, before the third morning.',
    to: 'Never, before the third morning: which machines will be theirs, and what each one is like. She keeps that for Hangar Two.' },
  // L2581 to L2582 (H4): the machines wake for every carrier.
  { name: 'L2589: the machines wake for every carrier',
    find: "At Book One's end five of the six machines wake (D160).",
    to: "At Book One's end the machines wake for every recruit who carries the marker, so that with one made recruit five of the six wake (D160)." },
  // L2835 (F1) and L3619 (A3, G2): the fitter's sheet is made; her Perception is the ruled +25.
  { name: "L2836: the fitter's sheet",
    find: "NPC Core's Gadgeteer, reworded for Kurose, for the fitter's look (her Perception); its level is to be ruled (provisional).",
    to: "NPC Core's Gadgeteer, level 12, reworded for Kurose, for talk, all Book One. Her Perception is +25, for the fitter's look (`scenes/B1.C1.E1.S4.md`, The numbers)." },
  // L2854 (F2): Chapter 1 opens with its shape, as Chapters 2 to 4 do.
  { name: 'L2856: Chapter 1 has a body',
    find: "## Chapter 1\n\n## Episode One · Mother's Maiden Name",
    to: `## Chapter 1

*Two episodes, up to six evenings · levels 1 and 2 · they decide*

The first three days. The six arrive, are measured, and are sent to do what recruits are sent to do. On the third
morning something walks out of the sea, the island's sections are ordered back, and the six decide for the first
time whether to obey.

## Episode One · Mother's Maiden Name` },
  // L2868 and L3932 (H3): the Dawnflower does not need all six at the table.
  { name: "L2870: the Dawnflower's reason",
    find: '(It rang because six young soldiers had just sat down at a table with the one man in Kurose who can still be saved.)',
    to: '(It rang because young soldiers of the island, the six or as many of them as got there, had just sat down at a table with the one man in Kurose who can still be saved.)' },
  // Section 6, L3091 (D7): the night painting exists.
  { name: "L3093: the Mind's Eye's night painting",
    find: 'by night if a night version can be made,',
    to: 'by night (`ART.md`: From Up Here at night),' },
  // L3215 and L3140 (H1): any number may share a road.
  { name: 'L3142: any number on a road',
    find: 'Each of them comes into Kurose by one of five roads, and two may share one.',
    to: 'Each of them comes into Kurose by one of five roads, and any number may share one.' },
  { name: "L3221: the Road In's lever",
    find: 'Two players may share a road.',
    to: 'Any number may share a road, and it is played once, for all of them.' },
  // L3400 (A1): the names are read on the island.
  { name: 'L3406: where the names are read',
    find: 'Their names are read on the hill every summer,',
    to: 'Their names are read every summer, here on the island,' },
  // L3506 against L4474 (A2): the tarpaulin is in the far hangar.
  { name: "L3512: the tarpaulin's hangar",
    find: 'What is under the tarpaulin in Hangar Two?',
    to: 'What is under the tarpaulin in the far hangar?' },
  // L4182 to L4183 (D1): nobody in the story.
  { name: 'L4192: nobody in the story',
    find: 'That leaves the first bell and the fourth, and nobody will ever explain either.)',
    to: 'That leaves the first bell and the fourth, and nobody in the story will ever explain either, though your players may work them out.)' },
  // L4188 (F3): no scene shows a charter's signatures; Intake Medicals shows the cuff.
  { name: "L4197: the doctor's cuff",
    find: "(If your players noticed an empty cuff, and a two-hundred-year-old signature on a charter that looked like a doctor's scrawl, they already know who signs as Rand.",
    to: "(If your players noticed the doctor's empty right cuff at Intake Medicals, they already know who signs as Rand." },
  // L4267 to L4268 against L4294 (H3): the vial only if it was filed.
  { name: 'L4277: the vial, if filed',
    find: 'He ignores whatever they handed in. The vial sits in its padded case on his desk and he never once looks at it.',
    to: 'He ignores whatever they handed in. If they filed the requisition, the vial sits in its padded case on his desk, and he never once looks at it.' },
  // L4449 to L4450 (H1): if none of them chose the Lantern.
  { name: 'L4458: the Lantern at closing',
    find: 'Whoever went elsewhere comes to the Lantern at closing, to collect the others before the wire shuts.',
    to: 'Whoever went elsewhere comes to the Lantern at closing, to collect the others before the wire shuts. If none of them chose it, it is the bar by the wire, and all six stop there on the way back.' },
  // L4612 to L4614 (H3): Section Four's resentment, if the six go.
  { name: "L4626: Section Four, if the six go",
    find: 'So the best pilots of their year obey, and watch six recruits become heroes for refusing.',
    to: 'So the best pilots of their year obey, and if the six go, they watch six recruits become heroes for refusing.' },
  // L4687, L4899, L5006, L1911, L7084, and the same in L3928, L9555, L12040, L12178 (D7): reasons kept, the "your" gone.
  { name: 'L4700: why hostiles',
    find: '(Why hostiles. Your word, and the right one. A city',
    to: '(Why hostiles. It is the right word. A city' },
  { name: 'L4912: what the Apron is',
    find: '(What it is. Your note, and your moment: the strange heart of Kurose',
    to: '(What it is. The strange heart of Kurose' },
  { name: "L5023: the Hearing's rule",
    find: 'It is your own wish of September, played by a man worth disobeying:',
    to: 'It is the rule that Vetch read out at Assembly, played by a man worth disobeying:' },
  { name: 'L7101: who the Young One is',
    find: '(Who the Young One is. Your ruling: he is not Taka,',
    to: '(Who the Young One is. He is not Taka,' },
  { name: 'L3928: the shrine',
    find: '(Your ruling on the shrine. He says her name',
    to: '(The shrine, and what he says of it. He says her name' },
  { name: 'L9555: what the taken see',
    find: 'The rest of what they saw is your note of 23 November (`Kept for later`: What the taken see in the void).)',
    to: 'The rest of what they saw waits in `Kept for later`: What the taken see in the void.)' },
  { name: "L12040: Baldwin's end",
    find: 'You have said that you cannot predict his end, and this plan does not try to.',
    to: 'His end cannot be predicted, and this plan does not try to.' },
  { name: 'L12178: the fitter never takes Anabala',
    find: '(Your ruling: the fitter may take others with her, and never Anabala.',
    to: '(The fitter may take others with her, and never Anabala (D88).' },
  // L5547 and L5548 (D7), and L5550 (A1): the race note, the course's file, and a week's allowance.
  { name: 'L5564: the race note and the course',
    find: "as her race note has it (`Kept for later`: Beetle racing on the island). The course and its numbers are built by the Rules Agent from GM Core's chases,",
    to: "as the race note in `Kept for later` has it (Beetle racing on the island). The course and its numbers are in `scenes/beetle-races.md`, built from GM Core's chases," },
  { name: "L5567: a week's allowance",
    find: "A week's pay to enter (Rule · The allowance),",
    to: "A week's allowance to enter (Rule · The allowance)," },
  // L5340 to L5343 and L6174 to L6175 (A4): Mr. Pell knows where the grey went, not why it matters.
  { name: 'L5359: what Mr. Pell can see',
    find: 'He knows what the grey is, so he knows why they stood up where they did. He has told nobody.',
    to: 'He knows what the grey is, and where it went into the water, so he can see that three things stood up exactly where it lay. Why, he does not know. He has told nobody.' },
  { name: 'L6191: what Mr. Pell can see, at the tug yard',
    find: 'and he knows exactly why three things stood up where they did, because he knows what the grey is.',
    to: 'and because he knows what the grey is, he knows that three things stood up exactly where it went into the water, though not why.' },
  // L6172 (D5): the missing word.
  { name: 'L6189: his rule',
    find: 'His never is to leave a trail',
    to: 'His rule is never to leave a trail' },
  // L6301 to L6302 against L4401 to L4402 (H3): the split crate, if it went to the stores.
  { name: 'L6318: the split crate, if taken away',
    find: 'the split one that was in the rocks by the sea wall, which a week of tides has carried out here, and two more beside it.',
    to: 'the split one that was in the rocks by the sea wall, which a week of tides has carried out here, and two more beside it. (If the six sent the split one to the stores at Slack Water, there are two, and a stave of the third lies between them, broken off on the rocks.)' },
  // L6577 (D5): the notice says what she did (N053).
  { name: 'L6594: the notice',
    find: 'it has been there for a month: REFUSED SERVICE, and a name.',
    to: 'it has been there for a month: LEFT SERVICE WITHOUT LEAVE, and a name.' },
  // L7417 to L7418 against L3071 and L3077 (A1): the instrument is the flute.
  { name: "L7434: the elf's flute",
    find: 'His instrument is not named: name it at the table.',
    to: "His instrument is the flute, which a table that sat through the Mind's Eye has already heard." },
  // L7762 to L7763 (D5, E4): Pip, not "it".
  { name: 'L7779: Pip in the trap',
    find: 'having gone in after a brass hinge. It is furious, foul-mouthed, terrified, and refusing the help it obviously needs. This is Pip.',
    to: 'having gone in after a brass hinge. This is Pip: furious, foul-mouthed, terrified, and refusing help that is obviously needed.' },
  // L9169 and L9223 (A3): about a hundred stewards.
  { name: 'L9186: the stewards',
    find: 'Three companies of stewards are in the side streets, each of them thirty people who have waited their whole lives for exactly this.',
    to: 'Three companies of stewards are in the side streets, about a hundred people who have waited their whole lives for exactly this.' },
  { name: 'L9240: a hundred with a voice',
    find: 'one player has to hold ninety people with a voice.',
    to: 'one player has to hold a hundred people with a voice.' },
  // L9407 (H2): the word, if they gave none.
  { name: 'L9424: the word on the form',
    find: 'and writes in whatever word they gave him on the third day.',
    to: "and writes in whatever word they gave him on the third day, or, if they gave him none, the police's word, *occurrence*." },
  // L10474 (D1): the fragment.
  { name: 'L10490: three in ten',
    find: '(About three in ten should turn, and the magic show does.)',
    to: '(About three nights in ten should turn, and a night at the magic show is one of them.)' },
  // L10682 against L9005 to L9007 (H3): the machine left over, by its condition.
  { name: 'L10698: the machine left over',
    find: 'The machine left over goes to the Young One.',
    to: 'The machine left over goes to the Young One, if one of the six kept their own or was made; if all six took one, he waits for a seventh.' },
  // Section 3, L10761, L11328, L11706, L12208 (F3): the red team is retired (C30).
  stillToBuild('Book Two', '**One evening imagined in full.**'),
  stillToBuild('Book Three', '**Too many answers at once.**'),
  stillToBuild('Book Four', '**The keeper of the stone**'),
  stillToBuild('Book Five', '**Thin on purpose, and now too thin.**'),
]);

// The ledger of facts: the dig's dead follow Part One, and section 8 gains the small fills above.
edit('ledger/facts.md', [
  { name: "the dig's dead, in the table",
    find: 'The rest, about five and a half thousand, died over those two and a half centuries',
    to: 'The rest, about five thousand four hundred, died over those two and a half centuries' },
  { name: "the dig's dead, in section 8",
    find: 'Of about nine thousand who reached the Rock, about five and a half thousand died in',
    to: 'Of about nine thousand who reached the Rock, about five thousand four hundred died in' },
  { name: '#34, the second sweep\'s lows',
    find: 'the standing leave is born of a plain answer, or comes a week late to the letter.',
    after: `\n${wrap(`34. **The second sweep's lows** (reviews/depth-sweep-2.md). ◇ all, and none changes a secret. The dig's dead are about five thousand four hundred, so the count closes. Hyuck has lost count of his bodies. A hidden recruit born in Kurose to a hidden family has a family who know what they are. A recruit who wanted this is asked by Nozomi what they wanted it for. The harbour mile is the island's old name for the quays, the yards and the first street back; its standing leave comes within a week of the third day. A great deed may move a standing further, and its scene says where. A liberty runs about half an hour. Vetch is hardly ever right on the merits, and, won to friendly, warns of an inspection. Mr. Pell sees that three things stood up where the grey lay, and does not know why. If none of the six chose the Lantern, it is the bar by the wire. If the split crate went to the stores, the Point has two crates and a stave. The notice on the board reads LEFT SERVICE WITHOUT LEAVE. A table that gave Takamine no word gets the police's, *occurrence*. Bell Street's stewards are about a hundred. The elf's instrument is the flute.`, '   ', 117)}` },
]);
