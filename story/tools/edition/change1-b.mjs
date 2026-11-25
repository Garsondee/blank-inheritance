// Step 3's change 1 (D183), step B, 25 November 2026: the cards' is: lines shrink to what a brief needs to find a
// person or a thing: their people and their role. A new field, told:, names the sections of DEPTH.md that tell their
// story, as the spine's told: does for an event, and the check holds it to DEPTH.md's headings. Names, dates and
// ages stay as they were.
//
// Before any clause went, it was found in DEPTH.md (the report to the Boss gives the method and the count). Two true
// details were on a card alone, and go into DEPTH.md first, in the same script: Rupiah's noble birth (her words of
// 22 November) in Part One, section 7; and Big Oto, always hungry, in the Canteen. Every change or none.
import fs from 'node:fs';
import { edit, writeSafe, ROOT, lf } from './edlib.mjs';
import { depthSections, parseRecords } from '../lib.mjs';

// ---- first, the two details that only a card held
edit('DEPTH.md', [
  { name: 'Part One, section 7: Rupiah of noble birth',
    find: 'A whisper elf called Rupiah, the Star Singer, an oracle travelling as a performer under a false name.',
    to: 'A whisper elf called Rupiah, the Star Singer, of noble birth, an oracle travelling as a performer under a false name.' },
  { name: 'The Canteen: Big Oto, always hungry',
    find: 'Big Oto, a tanuki the size of a wardrobe,',
    to: 'Big Oto, a tanuki the size of a wardrobe and always hungry,' },
]);

// ---- the cards: id, then [is, told]
const C = {
  // the four founders
  hyuck: ['A founder: a gnoll, who talks to his ancestors. On the island he is the Test Pilot.', 'P1.7, P1.13/the-test-pilot, B1.C3/the-test-pilots-school'],
  rupiah: ['A founder: a whisper elf and an oracle. On the island he is the administrator, the elf at the end of the platform.', 'P1.7, B1/the-people-of-book-one, B1.C3/the-people-who-pay'],
  shucks: ['A founder: a skeleton with a doctor\'s hands. On the island he is Doctor Mordant, head of Medical.', 'P1.7, B1/the-gallery, B1.C1.E1.S3'],
  rand: ['Shucks\'s right hand, with a life of its own, hidden in the city with the island\'s honest archive.', 'B1/the-people-of-book-one, B3.C11/the-arm'],
  anabala: ['A founder: a mitflit, the Council\'s engineer, who designed the Frames.', 'P1.7, P1.13/the-machines-nobody-could-wake, B2.C6/the-gathering'],
  // the enemies, and the lost
  abraxas: ['A demon that feeds on knowledge. She is carried by Anabala.', 'P1.5, B5.C20/the-test'],
  'the-two': ['Two of the people the first rift took, brought out at the Proof: the two new players\' flashback characters.', 'P1.8, P1.9, F1'],
  baldwin: ['Lord of a mining house on Kortos, and armourer to a frightened world. In Kurose he is Mr. Croglang, of Croglang Works.', 'P1.6, P1.13/the-exile, B4.C14/the-ransom'],
  keeper: ['A living alghollthu, which can wear a human face: the keeper of the stone.', 'P1.6, B4.C13/the-stone'],
  evangeline: ['A mitflit of the door-keepers\' line: the Directorate\'s Certifying Fitter.', 'P1.13/the-fitter, B1/the-gallery, B1.C2.E3.S4'],
  manako: ['An old chemist, who keeps the corner table at Shigure-an, and founded Cicada.', 'P1.13/the-chemist, B1/the-people-of-book-one, B1.C1.E1.S8'],
  aoi: ['Manako\'s wife, who gave his circle its rule and its form. She was killed in Bell Street.', 'P1.14'],
  watcher: ['The first ship\'s eyes: a swarm of machines too small to see, over Kurose since 4768.', 'P1.10, B1/what-the-thing-in-the-sky-learns'],
  mother: ['The first ship\'s reasoning mind, still in the wreck.', 'P1.2, P1.4'],
  sarenrae: ['The goddess who stood in the first rift\'s way and lost an arm. Her bell is the Dawnflower.', 'P1.8, P1.11/the-hill, B1.C2.E3.S2'],
  amaznen: ['God of invention, magic and secret knowledge, held in the ship\'s side room since the first night.', 'P1.1'],
  aroden: ['The mortal who raised the Starstone in the year 1, and became a god.', 'P1.4'],
  acavna: ['Goddess of the moon and of wards, held since the first night.', 'P1.1'],
  // the Directorate's people
  takamine: ['The Deputy Director: a fair and careful man.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S4'],
  wren: ['The comms officer: the voice in the six\'s ear.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S4'],
  vetch: ['The six\'s section officer.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S4'],
  brack: ['A minotaur, who runs the machine shop.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E2.S5'],
  nobu: ['The quartermaster.', 'B1/the-people-of-book-one, B1.C1.E1.S6, B1.C2.E3.S4'],
  taka: ['A trainee a year ahead, of Section Four, who claims the six as his table.', 'B1/the-people-of-book-one, B1.C1.E1.S10'],
  ota: ['A gnome, the recruits\' teacher of history and of the count.', 'B1/the-people-of-book-one, B1.C1.E1.S5'],
  reitz: ['The assessor of Abadar\'s bank.', 'B3.C9/the-assessor'],
  commander: ['A dwarf of Absalom: the Council\'s Commander of the fortress and its weapons.', 'B1/the-people-of-book-one, B1.C4'],
  kanbara: ['A young strix: the officer of Section Four.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S4'],
  reika: ['Of the first families: the leader of Section Four, and the six\'s rival.', 'B1/the-people-of-book-one, B1.C4/the-ready-room'],
  kage: ['A tengu of Section Four.', 'B1/the-people-of-book-one, B1.C1.E1.S10'],
  oto: ['A tanuki of Section Four.', 'B1/the-people-of-book-one, B1.C1.E1.S10'],
  hanae: ['A wayang of Section Four, and Nozomi\'s bunkmate.', 'B1/the-people-of-book-one, B1.C2.E4.S3'],
  dreng: ['A hobgoblin, who teaches civil defence.', 'B1/the-people-of-book-one, B1.C2.E4.S6'],
  kagami: ['An old nagaji lawyer, who teaches civics and defends people held under the Calm Statute.', 'B1/the-people-of-book-one, B1.C2.E4.S4'],
  hesk: ['The duty officer of the Plot Room: the voice the net calls Plot.', 'B1/the-people-of-book-one, B1.C4/bell-street'],
  marrow: ['A dwarf crew chief in Brack\'s shop.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C3/the-wall-trap'],
  oshiro: ['The captain of the Duty Lance.', 'B1/the-people-of-book-one, B1.C4/the-ready-room'],
  kessel: ['The loud one of the Duty Lance.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  gribble: ['A goblin crew chief in Brack\'s shop.', 'B1/the-people-of-book-one, B1/the-spoil-heap'],
  'little-dragon': ['A kobold crew chief in Brack\'s shop.', 'B1/the-people-of-book-one, B1.C1.E2.S5'],
  tomo: ['A ratfolk crew chief in Brack\'s shop.', 'B1/the-people-of-book-one, B1.C2/liberty-in-the-fortnight-the-beetle-race'],
  moss: ['A leshy crew chief in Brack\'s shop.', 'B1/the-people-of-book-one, B1/the-spoil-heap'],
  sachi: ['A crew chief in Brack\'s shop: a lashunta, hiding her antennae under a headscarf.', 'B1/the-people-of-book-one, B1.C1.E2.S5'],
  grell: ['A hobgoblin: the range officer.', 'B1/faces-in-the-crowd, B1.C1.E2.S6'],
  fumi: ['The cook in the long hall: orc-blooded.', 'B1/faces-in-the-crowd, B1.C1.E1.S10'],
  seki: ['The registry\'s clerk: elf-blooded.', 'B1/faces-in-the-crowd, B1.C4/the-second-queue'],
  orrin: ['A dwarf of the honour guard in the hall of names.', 'B1/faces-in-the-crowd, B1/the-hall-of-names'],
  'silver-heron': ['An elf: Lance Two of the Duty Lance.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  'iron-plum': ['An orc: Lance Four of the Duty Lance.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  gale: ['A tengu: Lance Five of the Duty Lance.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  thimble: ['A halfling: Lance Seven of the Duty Lance.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  mitsu: ['Orc-blooded, of Section Eight, the six\'s own year.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S4'],
  ren: ['Elf-blooded, of Section Eight, the six\'s own year.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C3/sports-day'],
  lark: ['A tengu of Section Eight, the six\'s own year.', 'B1/the-people-of-book-one, B1.C1.E1.S10'],
  // Cicada
  kiri: ['A stage magician: one of Manako\'s four lieutenants.', 'B1/the-people-of-book-one, B1.C3/kiris-card-and-her-show'],
  soldier: ['One of Manako\'s four lieutenants: once a Directorate instructor.', 'B1/the-people-of-book-one, B1.C3/the-ambush'],
  fixer: ['A ratfolk, once a bank clerk: one of Manako\'s four lieutenants, who keeps Cicada\'s money.', 'B1/the-people-of-book-one, B1.C3/the-counting-house'],
  'young-one': ['The youngest pilot of the Duty Lance: Lance Six.', 'B1/the-people-of-book-one, B1.C2.E3.S3'],
  anchor: ['A hungerseed docker: one of Manako\'s four lieutenants, who runs the street crews.', 'B1/the-people-of-book-one, B1.C2.E4.S5'],
  // the city's people
  pip: ['A young mitflit of the hill people.', 'B1/the-people-of-book-one, B1.C3/the-wall-trap'],
  bobbin: ['An old mitflit, whom the four freed from Baldwin.', 'B2.C8/the-grey-building, B3.C10/the-strike'],
  'croglang-home': ['Croglang Works\' charity for mitflits, in the hills.', 'B1.C3/the-plot-rooms-call-the-works-yard, B2.C6/the-gathering'],
  'the-nun': ['A nun of Abadar, who saw Baldwin kill a gnoll near Otari in 4721.', 'P1.7, P1.9, F3'],
  'regina-key': ['Baldwin\'s mage in 4721. From the old table\'s records.', 'P1.7'],
  peregrine: ['The assassin hired to kill the four in 4721. From the old table\'s records.', 'P1.7'],
  'te-uruk': ['The jungle valley on Kortos where the first ship lies. The old table\'s name for it.', 'P1.7'],
  inicrium: ['The dark ore of the hills round Croglang, which holds magic like a battery. From the old table\'s records.', 'P1.6, P1.7'],
  momo: ['A skittermander under a glamour: captain of the tug Second Helping.', 'B1/the-people-of-book-one, B1.C2.E3.S7'],
  marsh: ['A knight of the freelances, of the Second Dawn.', 'B1/the-people-of-book-one, B1.C1.E1.S8'],
  hori: ['The constable who fired in Bell Street, and now a night watchman.', 'P1.14, B1/the-people-of-book-one, B1.C4/bell-street'],
  sumida: ['A police inspector.', 'B1/the-people-of-book-one, B1.C3/the-interview'],
  marit: ['A leshy priestess of Sarenrae, sent by the twenty temples.', 'B1/the-people-of-book-one, B1.C2.E3.S2'],
  tanuma: ['The clerk of the Bell Office.', 'B1/the-people-of-book-one, B1.C1.E1.S8'],
  kudo: ['A tengu booking clerk at the ferry terminal: the father on the radio.', 'B1/the-people-of-book-one, B1.C2.E3.S5'],
  shinobu: ['A tengu, Mr. Kudo\'s daughter, held under the Calm Statute.', 'B1/the-people-of-book-one, B1.C2.E4.S4'],
  nozomi: ['The pilot who walked out of Section Four, and the conductor of the night tram.', 'E0, B1/the-people-of-book-one, B1/the-night-tram'],
  hirata: ['A retired physician of Cicada, who leads its dawn circle.', 'B1/the-people-of-book-one, B1.C3/the-interview'],
  mayor: ['A tanuki, once a fish auctioneer: the mayor of Kurose.', 'B1/the-people-of-book-one, B1/the-mayors-lifeboat'],
  'the-six': ['The players\' characters: six recruits of Section Nine.', 'E0, B1/the-gallery'],
  arima: ['The lieutenant of Minkai\'s harbour garrison.', 'B1/the-people-of-book-one, B1/machines-and-when-they-may-walk'],
  ibuki: ['A kitsune: the mayor\'s secretary, who runs the Liaison Office.', 'B1/the-people-of-book-one, B1/the-mayors-lifeboat'],
  pell: ['Company secretary of Croglang Works: Baldwin\'s face in Book One.', 'B1/the-people-of-book-one, B1/the-landlords-broom'],
  banba: ['A lizardfolk police sergeant.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S2'],
  sabine: ['A centaur: Iomedae\'s knight on the hill.', 'B1/the-people-of-book-one, B1.C2.E3.S2'],
  calder: ['A tripkee clerk-priest of Abadar\'s bank: a Reader.', 'B1/the-people-of-book-one, B1.C2.E3.S2'],
  chalk: ['A goblin, who runs the Day Board, the freelances\' hiring hall.', 'B1/the-people-of-book-one, B1/the-day-board-after-hours'],
  drago: ['Captain of the Red Sashes, a company of freelances.', 'B1/the-people-of-book-one, B1.C2.E4.S1'],
  jiro: ['A catfolk: the boss of the Salt Dogs.', 'B1/the-people-of-book-one, B1.C2.E3.S7'],
  sanza: ['An orc: the Salt Dogs\' collector.', 'B1/the-people-of-book-one, B1.C1.E2.S4'],
  suzume: ['A tengu torch singer, who owns the Blue Pigeon and runs the Pigeons.', 'B1/the-people-of-book-one, B1.C3/the-blue-pigeon'],
  abacus: ['A kobold bookmaker: the boss of the Tally Men.', 'B1/the-people-of-book-one, B1/the-count-book'],
  shimazu: ['A sarangay: the boss of the Scrap Sisters.', 'B1/the-people-of-book-one, B1.C4/the-scrapyard'],
  riku: ['An azarketi, a retired harbour pilot, who keeps the Paper Lantern.', 'B1/the-people-of-book-one, B1/the-paper-lantern'],
  ono: ['A samsaran: the magistrate of the Harbour Court.', 'B1.C2.E4.S4'],
  yuu: ['A vanara boy, who repaints the violet marks.', 'B1.C2.E4.S5'],
  'granny-kame': ['A yaoguai, who runs the Tortoise Bath.', 'B1/the-people-of-book-one, B1/the-tortoise-bath'],
  'seasick-knight': ['A freelance knight, seasick on the first morning\'s ferry.', 'B1/the-gallery, B1.C1.E1.S2'],
  saba: ['An athamaru: the ferry\'s deckhand.', 'B1/faces-in-the-crowd, B1/the-gallery, B1.C1.E1.S2'],
  nib: ['A goblin of the Salt Dogs, and Auntie Chalk\'s nephew.', 'B1/faces-in-the-crowd, B1.C1.E1.S11'],
  plink: ['A gnome at the instrument makers\' counter.', 'B1/faces-in-the-crowd, B1.C1.E1.S8'],
  pomme: ['A halfling nurse.', 'B1/faces-in-the-crowd, B1.C3/kiris-card-and-her-show'],
  bragga: ['An orc who served in the garrison.', 'B1/faces-in-the-crowd, B1/the-gallery, B1.C1.E1.S2'],
  'brother-nine': ['An automaton: the face of the Ninth Hour.', 'B1/the-people-of-book-one, B1.C2.E4.S1'],
  saelith: ['An elf, a widow from the Slope, who reads a name in the hall of names.', 'B1/faces-in-the-crowd, B1/the-hall-of-names'],
  'madam-asano': ['Of the first families: Reika Asano\'s grandmother.', 'B1.C2.E3.S4'],
  'mrs-sen': ['A kasatha under a glamour: a laundress, who keeps a book of the people from elsewhere.', 'B1/faces-in-the-crowd, B1.C4/the-reopening-rally'],
  teo: ['A kasatha under a glamour: the organist at the Harbour Kinema.', 'B1/faces-in-the-crowd, B1/the-harbour-kinema'],
  kaji: ['A ysoki from another world: a pawnbroker.', 'B1.C4/the-reopening-rally'],
  ando: ['A shirren under a glamour: a piano tuner.', 'B1/the-paper-lantern, B1.C4/the-reopening-rally'],
  nami: ['A lashunta under a glamour: a schoolmistress.', 'B1/faces-in-the-crowd, B1.C4/the-reopening-rally'],
  goro: ['A vesk in exile, under a glamour: the bank\'s night porter.', 'B1.C4/the-reopening-rally'],
  kinu: ['An android from elsewhere: a tailor.', 'B1.C4/the-reopening-rally'],
  aya: ['An android: Mrs. Kinu\'s daughter.', 'B1.C4/the-reopening-rally'],
  tama: ['A pahtra from another world: a fishmonger.', 'B1/faces-in-the-crowd, B1/the-paper-lantern'],
  fuwa: ['A barathu: a lamplighter.', 'B1.C4/the-reopening-rally'],
  tumbler: ['An astrazoan: a locksmith.', 'B1.C4/the-reopening-rally'],
  sprout: ['A khizar: a market gardener.', 'B1/the-paper-lantern, B1.C4/the-reopening-rally'],
  zaa: ['A man who mends radios, of a people nobody is sure of.', 'B1.C4/the-reopening-rally'],
  // groups
  directorate: ['A school, an army and an archive on an island at Kurose, founded in 4726 to be at the next rift.', 'P1.9, P1.11, B1.C1.E1.S4'],
  council: ['The powers that pay for the Directorate, with Absalom in the chair.', 'P1.9, P1.12/the-ban'],
  cicada: ['Manako\'s circle, which shows the city what is in its sky.', 'P1.14, B1/the-people-of-book-one, B1/the-landlords-broom'],
  'duty-lance': ['The Directorate\'s team of combat Frames.', 'P1.11/the-machines, B1/the-people-of-book-one, B1/faces-in-the-crowd'],
  freelances: ['The people who came from all over the world to be there when it ends.', 'P1.15, B1/the-people-of-book-one, B1/the-day-board-after-hours'],
  readers: ['Priests, bookmakers and insurers who read the bells.', 'P1.11/the-hill, B1.C2.E3.S2'],
  mitflits: ['A people from the stars, organic robots: the makers. Without the ship\'s upkeep their children grow small, and the world takes them for goblins.', 'P1.4, B1/the-gallery'],
  alghollthu: ['The old masters of the deep.', 'P1.1, P1.6, B4.C13/the-stone'],
  sleepers: ['About three thousand High mitflits, switched off under the Rock since the year 309.', 'P1.4, B3.C12/three-parties-underground, B4.C14/the-waking'],
  'old-hands': ['Forty-one sleepers stolen on Whale Night, and woken without their memories at Baldwin\'s benches.', 'P1.12, P1.13/the-exile, B2.C8/the-grey-building'],
  'rescue-crew': ['The second ship\'s ninety-six rescuers.', 'P1.3, B4.C15/the-rug'],
  'door-keepers': ['The six hundred left outside the Shaft, and their small descendants in the hills round Kurose.', 'P1.4, B1.C3/the-wall-trap'],
  unrung: ['The city\'s word for the things the Watcher makes.', 'B1/what-the-thing-in-the-sky-learns, B1.C2'],
  'section-four': ['The best section on the island: the six\'s rivals.', 'B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S10'],
  'salt-dogs': ['Dry Jiro\'s gang of tug crews.', 'B1/the-people-of-book-one, B1.C2.E3.S7'],
  pigeons: ['Madam Suzume\'s people: the ushers, doormen and cloakroom girls of the city\'s night rooms.', 'B1/the-people-of-book-one, B1.C3/the-blue-pigeon'],
  'tally-men': ['Abacus\'s bookmakers and forgers.', 'B1/the-people-of-book-one, B1.C3/the-counting-house'],
  'scrap-sisters': ['Big Sister Shimazu\'s riggers and ship-breakers.', 'B1/the-people-of-book-one, B1.C4/the-scrapyard'],
  companies: ['The companies of the Day Board: the Second Dawn, the Red Sashes and the Ninth Hour.', 'B1/the-people-of-book-one, B1.C2.E4.S1'],
  benefactors: ['The people who pay for the island, on the Council\'s behalf.', 'B1.C3/the-people-who-pay'],
  'dawn-circle': ['Doctor Hirata\'s prayer circle, in Cicada.', 'B1.C2.E4, B1.C2.E4.S7'],
  // places
  kurose: ['A harbour city in Minkai: the most protected city on Golarion, and the most frightened.', 'P1.15'],
  rock: ['The black island of volcanic glass at Kurose, over the second ship.', 'P1.3, P1.5'],
  shaft: ['The way down through the Rock.', 'P1.4, P1.11, B1.C3/pump-watch'],
  hill: ['Twenty temples above the harbour, each with a bell that no hand rings.', 'P1.11/the-hill'],
  slope: ['The old hillside district under the temples.', 'P1.13/the-chemist, B1/faces-in-the-crowd'],
  'bell-street': ['A short street at the foot of the hill, where the bells were cast.', 'P1.14, B1.C4/bell-street'],
  'bell-office': ['The office at the foot of the hill that records every stroke of every bell.', 'P1.11/the-hill, B1.C2.E3.S2'],
  'shigure-an': ['Manako\'s tea house on the Slope.', 'B1.C1.E1.S8'],
  'croglang-works': ['The steelworks that supplies the island. It is Baldwin\'s.', 'B1/the-people-of-book-one, B1.C3/the-plot-rooms-call-the-works-yard'],
  'croglang-hold': ['A hold on Kortos: the Baldwins\' seat.', 'P1.6'],
  'paper-lantern': ['A bar by the harbour.', 'B1/the-paper-lantern, B1.C1.E2.S4'],
  'glass-shoal': ['A scar at sea, left by the test of the Lid in 4879.', 'P1.13/the-chemist, B3.C11/the-glass-shoal'],
  kortos: ['The island in the Inner Sea where the old campaign was played.', 'P1.4, P1.7'],
  absalom: ['The great city on Kortos.', 'P1.8, P1.9'],
  azlant: ['The greatest empire of its age, whose heart was taken whole on the first night.', 'P1.1, B5.C20/inside'],
  minkai: ['The country Kurose belongs to.', 'P1.4, P1.9'],
  otari: ['A town on Kortos, beside the ruined keep of Gauntlight.', 'P1.7, F2'],
  volkheed: ['The village under Croglang.', 'P1.6'],
  'blue-pigeon': ['A jazz club on the Slope.', 'B1.C3/the-blue-pigeon'],
  'counting-house': ['The Tally Men\'s shop on the old waterfront.', 'B1.C3/the-counting-house'],
  'harbour-mile': ['The quays, the yards and the first street back from the water, where the Directorate\'s machines may walk.', 'B1/machines-and-when-they-may-walk'],
  'spoil-heap': ['The machine shop crews\' own mess behind Hangar Two.', 'B1/the-spoil-heap'],
  'hall-of-names': ['The hall inside the island where the names of the lost are cut into stone.', 'B1/the-hall-of-names, B2.C5/the-two-hundredth-reading'],
  'tortoise-bath': ['A public bath on the Slope.', 'B1/the-tortoise-bath'],
  'night-tram': ['The last tram up the hill and down again until dawn.', 'B1/the-night-tram'],
  'harbour-kinema': ['A picture house in the new town.', 'B1/the-harbour-kinema'],
  // things
  dawnflower: ['Sarenrae\'s bell, the only one that calls for calm.', 'P1.11/the-hill, P1.12/the-bells-that-night, B1.C1.E1.S5'],
  'old-salt': [null, 'P1.11/the-hill'],
  banker: [null, 'P1.11/the-hill'],
  dreamer: [null, 'P1.11/the-hill'],
  empress: [null, 'P1.11/the-hill, B1.C1.E2.S10'],
  sap: ['The feedstock of the makers\' machines.', 'P1.13/the-chemist'],
  lid: ['The Directorate\'s own weapon, which fights a rift with a rift.', 'P1.13/the-chemist, B3.C10/the-nine-doors, B3.C11/the-glass-shoal'],
  gifts: ['Nine terrible weapons under the Rock, sent by nations and churches.', 'P1.11/the-gifts, B3.C10/the-nine-doors'],
  flower: ['Sarenrae\'s relic: a flower of seven petals that held one sunrise.', 'P1.8, F1'],
  knot: ['What was left of the first rift: a dark bead with a violet heart.', 'P1.8, B1.C1.E1/cold-open-first-light'],
  stone: ['The alghollthu\'s own account of the first night, read by touch.', 'P1.6, B4.C13/the-stone'],
  'gen-one': ['The first generation of Frames, designed by Anabala.', 'P1.11/the-machines'],
  'gen-two': ['Six machines of the makers\' living technology, built by Anabala.', 'P1.13/the-machines-nobody-could-wake, B1.C4/the-tarp'],
  'first-ship': ['The slow ship that carried sixty thousand mitflits to Golarion.', 'P1.1, P1.2'],
  starstone: ['The first ship\'s Memory, which the world calls the Starstone.', 'P1.4, B5.C20/the-test'],
  benefactor: ['Baldwin\'s own Frame, under Croglang Works.', 'P1.13/the-machines-nobody-could-wake, B4.C14/the-ransom, B4.C15/the-benefactor'],
  'second-ship': ['The rescue ship, buried under the Rock since −4294.', 'P1.3'],
  'second-helping': ['Captain Momo\'s harbour tug.', 'B1.C2.E3.S7'],
  'calm-statute': ['The law that makes a false alarm of the Event the gravest crime in Kurose.', 'P1.12/what-the-night-left-behind, B1.C1.E2.S2'],
  'laughing-stock': [null, 'B1.C3/the-test-pilots-school'],
  'count-book': ['The Tally Men\'s wager on the next day\'s count of the bells.', 'B1/the-count-book'],
};

// ---- check the data before writing anything
const sections = new Set(depthSections(lf(fs.readFileSync(`${ROOT}DEPTH.md`, 'utf8'))).map((s) => s.id));
const file = `${ROOT}ledger/cards.md`;
const before = lf(fs.readFileSync(file, 'utf8'));
const records = parseRecords(before, 'ledger/cards.md');
const problems = [];
for (const r of records) if (!(r.id in C)) problems.push(`${r.id}: no entry in this script`);
for (const id of Object.keys(C)) if (!records.some((r) => r.id === id)) problems.push(`${id}: no such card`);
for (const [id, [, told]] of Object.entries(C)) for (const t of told.split(',').map((s) => s.trim())) if (!sections.has(t)) problems.push(`${id}: told names ${t}, which is not a section of DEPTH.md`);
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }

// ---- rewrite each card's is: line, and add its told: line after it
const lines = before.split('\n');
let current = null;
let changed = 0;
const out = [];
for (const line of lines) {
  const head = /^## (\S+) · /.exec(line);
  if (head) current = head[1];
  const is = /^is: (.*)$/.exec(line);
  if (is && current && C[current]) {
    const [text, told] = C[current];
    out.push(`is: ${text ?? is[1]}`, `told: ${told}`);
    changed += 1;
    continue;
  }
  out.push(line);
}
let after = out.join('\n');
after = after.replace(
  '*Plot 2.0 · source · one card for each person, place, group and thing: its names, its dates, and one line*',
  '*Plot 2.0 · source · one card for each person, place, group and thing: its names, its dates, who or what it is, and where DEPTH.md tells it*',
).replace(
  'A card says only what `DEPTH.md` says. Nothing here was taken from the old plot.',
  '`is` says who or what it is: their people and their role, in a line. `told` names the sections of `DEPTH.md` that tell\ntheir story, which is there and not here (D183); the check fails a `told` that names no section. A card says only\nwhat `DEPTH.md` says. Nothing here was taken from the old plot.',
);

// every other field of every card is as it was
const a = parseRecords(before, 'x');
const b = parseRecords(after, 'x');
for (let i = 0; i < a.length; i += 1) {
  const keys = new Set([...Object.keys(a[i].fields), ...Object.keys(b[i].fields)]);
  for (const k of keys) if (k !== 'is' && k !== 'told' && a[i].fields[k] !== b[i].fields[k]) problems.push(`${a[i].id}: ${k} changed`);
  if (a[i].id !== b[i].id || a[i].title !== b[i].title) problems.push(`${a[i].id}: the heading changed`);
}
if (a.length !== b.length || changed !== records.length) problems.push(`${a.length} cards before, ${b.length} after; ${changed} is: lines rewritten`);
if (problems.length) { console.error(`STOPPED. Nothing was written to the cards.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, after);
const words = (r) => (r.fields.is || '').split(/\s+/).filter(Boolean).length;
console.log(`ledger/cards.md: ${changed} cards, is: from ${a.reduce((n, r) => n + words(r), 0)} words to ${b.reduce((n, r) => n + words(r), 0)}, each with a told: line.`);
