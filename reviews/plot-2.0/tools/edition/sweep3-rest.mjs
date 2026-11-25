// The third sweep's rest that is the Plot Agent's (reviews/depth-sweep-3-documents.md, d344ba78), on the Boss's word
// of 25 November: Assembly's working file and the other scene files' lows; RIFTS.md, FOUNDERS.md and KINGMAKER.md;
// Rule · The count settled; the founders' full names, their players' own, in Part One, the gallery and the cards
// (never inside a sealed scene); and V-arima's next put in order. Each file is every change or none.
import { edit, wrap } from './edlib.mjs';

// DEPTH.md. None of it is in a sealed section (E0, the cold open, Scenes 1 to 3).
edit('DEPTH.md', [
  { name: 'Rule · The count: what is counted, and when it is read',
    find: `**Rule · The count.** How many of the twenty bells rang in the night, drawn by the Bell Office's twenty pens and read on every kitchen wireless at dawn, with the weather. The rhyme that every child in Kurose knows teaches it, and each card that changes with the count names this rule.`,
    to: `**Rule · The count.** How many of the counted bells have rung. Through the night the Bell Office's twenty pens, one for each bell, draw every stroke on a strip; at dawn the night's count is read on every kitchen wireless, with the weather, and the radio reads it again whenever it changes. The Dawnflower is drawn with the rest, and is *recorded, and not counted* (since 4798), so the count runs to nineteen. The rhyme that every child in Kurose knows teaches it, and each card that changes with the count names this rule.` },
  { name: "Rule · The count: the rhyme's twenty",
    find: "- **Its numbers.** One for a bad day; three and run home; seven's the red count; twenty's the end. On a three",
    to: "- **Its numbers.** One for a bad day; three and run home; seven's the red count; twenty's the end. The rhyme is older than the rule of 4798, from the years when all twenty were counted: its twenty is the day that every bell rings, the Dawnflower with them. On a three" },
  { name: "P1.7: the four, by their full names",
    find: `A gnoll called Hyuck, who talked to his ancestors. An elf called Rupiah, an oracle travelling as a performer under a false name. A skeleton with a rogue's past and a doctor's hands, Shucks. And Anabala, who had recruited the other three because of what a lord was doing to her people.`,
    to: `A gnoll called Hyuck Bonebox, who talked to his ancestors. A whisper elf called Rupiah, the Star Singer, an oracle travelling as a performer under a false name. A skeleton with a rogue's past and a doctor's hands, Shucks Mord, who had climbed out of his own tomb. And Anabala Macthata, a mitflit with fire in her blood, who had recruited the other three because of what a lord was doing to her people.` },
  { name: "The gallery: Doctor Mordant is Shucks Mord",
    find: 'Starts indifferent to the six, and friendly to a hidden recruit once he has told them (D161).',
    to: 'Starts indifferent to the six, and friendly to a hidden recruit once he has told them (D161). He is the founder Shucks Mord, under the name the island knows, and nobody on the island says so.' },
  { name: 'The beetle race: half a capful for any Small rider',
    find: 'A mitflit recruit (D182) is the one rider who needs only half a capful, and the labs write it down.',
    to: 'A recruit of a Small people, a mitflit (D182) above all, needs only half a capful, and the labs write it down.' },
]);

// cards.md: the full names, as Part One now has them.
edit('ledger/cards.md', [
  { name: 'Hyuck', find: 'names: Hyuck | the Test Pilot | the Harbour Gnoll', to: 'names: Hyuck | Hyuck Bonebox | the Test Pilot | the Harbour Gnoll' },
  { name: 'Rupiah', find: 'names: Rupiah\nis: A founder: an elf oracle,', to: 'names: Rupiah | the Star Singer\nis: A founder: a whisper elf, an oracle,' },
  { name: 'Shucks', find: 'names: Shucks | Doctor Mordant | Mordant', to: 'names: Shucks | Shucks Mord | Doctor Mordant | Mordant' },
  { name: 'Shucks, his tomb', find: 'is: A founder: a skeleton with a rogue\'s past and a doctor\'s hands.', to: 'is: A founder: a skeleton with a rogue\'s past and a doctor\'s hands, who climbed out of his own tomb.' },
  { name: 'Anabala', find: 'names: Anabala\nborn: 4130~', to: 'names: Anabala | Anabala Macthata\nborn: 4130~' },
  { name: 'Anabala, her fire', find: 'is: A founder: a mitflit, and the Council\'s engineer.', to: 'is: A founder: a mitflit with fire in her blood, and the Council\'s engineer.' },
]);

// voices.md: Arima's Point holds on both roads, so it goes with the common sentence (the Boss, after R3).
edit('ledger/voices.md', [
  { name: "V-arima's next, in order",
    find: 'next: Grants the standing leave for the harbour mile within the week, and renews it in person. *If they went:* If a machine stood on the waterfront and the six tell him so plainly, the leave is born of it; if they deny it, he writes the denial down, and the leave comes a week later, to the letter. Is at the Point with a notebook.',
    to: 'next: Grants the standing leave for the harbour mile within the week, and renews it in person. Is at the Point with a notebook. *If they went:* If a machine stood on the waterfront and the six tell him so plainly, the leave is born of it; if they deny it, he writes the denial down, and the leave comes a week later, to the letter.' },
]);

// facts.md: 8.12's capful, and #35.
edit('ledger/facts.md', [
  { name: "8.12: the capful", find: 'a mitflit needs half a capful.', to: 'a Small rider, a mitflit above all, needs half a capful.' },
  { name: '#35',
    find: 'Bell Street\'s stewards are about a hundred. The elf\'s instrument is the flute.',
    after: `\n${wrap("35. **The third sweep's rest** (reviews/depth-sweep-3-documents.md). ◇ all but the founders' names, and none changes a secret. The count is of the counted bells, so it runs to nineteen: the night's count is read at dawn, and again whenever it changes. The children's rhyme is older than the rule of 4798, and its twenty is the day that every bell rings, the Dawnflower with them. The founders' full names are their players' own, from the old table's sheets (sources/the-trouble-with-mitflits.md): Hyuck Bonebox; Rupiah, the Star Singer, a whisper elf; Shucks Mord, who climbed out of his own tomb, Doctor Mordant on the island; Anabala Macthata, a mitflit with fire in her blood. A Small rider needs half a capful, a mitflit above all.", '   ', 117)}` },
]);

// The scene working files.
edit('scenes/B1.C1.E1.S4.md', [
  { name: 'L230: where the names are read', find: 'Their names are read on the hill every summer,', to: 'Their names are read every summer, here on the island,' },
  { name: 'L393: the far hangar', find: 'What is under the tarpaulin in Hangar Two?', to: 'What is under the tarpaulin in the far hangar?' },
  { name: "L629: Vetch's card", find: 'petty, frightened of his superiors, and never once right on the merits.', to: 'petty, frightened of his superiors, and hardly ever right on the merits.' },
  { name: "L647: what Brack keeps for Hangar Two", find: 'Never: what the machines are, before the third morning.', to: 'Never, before the third morning: which machines will be theirs, and what each one is like. She keeps that for Hangar Two.' },
  { name: "L833: Vetch's sheet", find: 'nothing of the investigator (never right on the merits).', to: 'nothing of the investigator (hardly ever right on the merits).' },
  { name: "L917: Vetch's fit", find: 'since he is never right on the merits.', to: 'since he is hardly ever right on the merits.' },
]);
edit('scenes/B1-kamo-ya.md', [
  { name: 'L1: in the story', find: '# Kamo-ya: the quacking shop (Book One, a liberty errand) · recorded, not built', to: '# Kamo-ya: the quacking shop (Book One, a liberty errand) · in the story, Book One, Chapter 2' },
  { name: 'L4: the record of how it was made', find: 'Nothing here is in the story yet: it is written when its scene comes down the line.', to: 'Its scene is now in DEPTH.md (Liberty in the fortnight: Kamo-ya); this file is the record of how it was made, and DEPTH.md wins wherever they differ.' },
  { name: 'L23: Chapter Two, settled', find: 'Book One, Chapter Two (The Fortnight) or Three:', to: 'Book One, Chapter Two (The Fortnight), where DEPTH.md has put it:' },
]);
edit('scenes/beetle-races.md', [
  { name: 'L1: in the story', find: '# The beetle races (Books One and Two: three races on the island, and a payoff) · recorded, not built', to: '# The beetle races (Books One and Two: three races on the island, and a payoff) · in the story, Book One, Chapter 2, and Book Two' },
  { name: 'L4: the record of how it was made', find: 'Nothing here is in the story yet: it is written when its scenes come down the line.', to: 'The races are now in DEPTH.md (Book One\'s Liberty in the fortnight: the beetle race; Book Two\'s second and third races); this file is the record of how they were made, and DEPTH.md wins wherever they differ.' },
  { name: "L61: a week's allowance", find: "Low stakes: a week's pay, a regular's better opinion,", to: "Low stakes: a week's allowance, a regular's better opinion," },
  { name: "L244: a week's allowance", find: "- **The stake.** A week's pay to enter: 175 credits at level 3", to: "- **The stake.** A week's allowance to enter: 175 credits at level 3" },
  { name: "L275: a week's allowance", find: "| The stake | a week's pay | ◇ a week's pay at level 7,", to: "| The stake | a week's allowance | ◇ a week's allowance at level 7," },
]);

// The studies.
edit('RIFTS.md', [
  { name: "L18: the guns they kept",
    find: 'They kept what was left of it, the bead, and they kept three of the ship\'s guns.',
    to: 'They kept what was left of it, the bead, and they kept three of the Nine Gifts that were Baldwin\'s work, under the donors\' crests (S-gifts).' },
  { name: 'L147: a hundred and eighty years',
    find: "Baldwin has lived on the makers' medicine for a century,",
    to: "Baldwin has lived on the makers' medicine since 4741, a hundred and eighty years," },
  { name: 'L168: the breadcrumbs, as DEPTH.md has taken them',
    find: '**Breadcrumbs, scene by scene** ◇, so that the table learns slowly:',
    to: "**Breadcrumbs, scene by scene** ◇, so that the table learns slowly. As DEPTH.md stands after the rewrite (25 November), 1, 3, 6 and 8 are taken, 7 in part, and 2, 4, 5 and 9 are not: neither the elf's book of tables, nor a file marked *Gently*, nor the name *the Almanac*, nor Baldwin's use of the word is in the story. They stay here as proposals, and nothing rests on them:" },
  { name: 'L1: the count with the weather, taken', find: "1. *The Mind's Eye:* the wireless reads the count with the weather. Nothing more, yet.", to: "1. *The Mind's Eye:* the wireless reads the count with the weather. Nothing more, yet. (Taken: Part One, section 15, and the dawn.)" },
  { name: 'L2: the book of tables, not taken', find: '2. *Assembly:* the elf on the platform, watching, with a thin book of tables under his arm.', to: '2. *Assembly:* the elf on the platform, watching, with a thin book of tables under his arm. (Not taken.)' },
  { name: 'L3: the two books, taken', find: '3. *The stores audit (Chapter Two):* the fitter keeps her count in two books.', to: '3. *The stores audit (Chapter Two):* the fitter keeps her count in two books. (Taken.)' },
  { name: 'L4: Gently, not taken', find: '4. *What irregular means (Chapter Four):* a file in Medical with one word on its spine, *Gently*.', to: '4. *What irregular means (Chapter Four):* a file in Medical with one word on its spine, *Gently*. (Not taken.)' },
  { name: 'L5: the Almanac, not taken', find: 'every volume full of weather that never happened.', to: 'every volume full of weather that never happened. (Not taken.)' },
  { name: 'L6: the Lid, taken', find: "6. *Down (Book Two):* an official lets slip the word *the Lid*.", to: "6. *Down (Book Two):* an official lets slip the word *the Lid*. (Taken.)" },
  { name: 'L7: the nine doors, in part', find: "7. *The nine doors (Book Three):* the Lid shown, and a requisition for *boiler work* signed by a founder.", to: "7. *The nine doors (Book Three):* the Lid shown, and a requisition for *boiler work* signed by a founder. (The Lid and its boiler-explosion cover are taken; the requisition is not.)" },
  { name: 'L8: the Glass Shoal, taken', find: "8. *The Glass Shoal (Book Three):* the green ink, *gently*; the Returned, and what they saw; and a founder's answer.", to: "8. *The Glass Shoal (Book Three):* the green ink, *gently*; the Returned, and what they saw; and a founder's answer. (Taken.)" },
  { name: 'L9: the ransom, not taken', find: '9. *The ransom (Book Four):* Baldwin knows the word, and uses it.', to: '9. *The ransom (Book Four):* Baldwin knows the word, and uses it. (Not taken.)' },
]);
edit('FOUNDERS.md', [
  { name: 'L176: where the grey goes',
    find: 'In Book One nobody shows him the grey paste: it goes to the police under its stores slip.',
    to: "In Book One nobody shows him the grey paste: the drain's crate goes to the police under its stores slip, and the Point's grey crate, if the six send it to Medical, comes back as *Known. R.*, answered by his hand and not by him." },
  { name: '11.6: Q17, answered',
    find: 'Make it *Look back*, so that whom Hyuck looks back at, the three or all five, is Steve\'s to choose. Q17 still waits for you.',
    to: 'Make it *Look back*, so that whom Hyuck looks back at, the three or all five, is Steve\'s to choose. Q17 is answered: the bead (D167).' },
  { name: '11.6: Q18, answered',
    find: 'And for the mechanics pass: the four were about level eight at your table, so the two will be handed level-eight casters for the Proof. Give them short sheets with a few signature spells, made ready beforehand. Q18 still waits for the two players.',
    to: 'Q18 is answered: the two come out with a sort of amnesia, and their memories come back slowly; their classes, names and pasts are their players\' own (D163), and their sheets are made for them and handed over complete (D164), of whatever class those players choose, never as casters fixed in advance.' },
]);
edit('KINGMAKER.md', [
  { name: 'L335: about five weeks, and Bell Street at about four',
    find: 'Book One is five weeks for six levels, and `DEPTH.md` says so itself:',
    to: 'Book One is about five weeks for six levels (Bell Street falls about four weeks after the first morning), and `DEPTH.md` says so itself:' },
]);
