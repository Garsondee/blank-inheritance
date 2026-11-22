// C40, step 1 (the ledger first): every person in Book One who had no name gets a card, the four new people get theirs,
// and nineteen people whose people the story never said get one (D126: lean away from human; the Pathfinder peoples
// are of this world, the Starfinder peoples are hiding). All of it is mine, ◇, and listed in DEPTH.md's Faces in the
// crowd. Every change or none. Run: node tools/edition/c40-cards.mjs
import { edit } from './edlib.mjs';

const card = (id, title, names, is) => `## ${id} · ${title}\nkind: person\nnames: ${names}\nis: ${is}\n`;

const island = [
  card('gribble', 'Gribble', 'Gribble | Chief Gribble', 'A goblin crew chief in Hulda Brack\'s shop, who keeps the boilers, sings to fire, and is offended by the word gremlin.'),
  card('little-dragon', 'Little Dragon', 'Little Dragon | Ryuko', 'A kobold crew chief, whose name, Ryuko, means Little Dragon. He believes every boiler holds a sleeping dragon, keeps a paper shrine on every dashboard, and names each machine after a dragon.'),
  card('tomo', 'Tomo', 'Tomo', 'A ratfolk crew chief, the only one in the shop who fits inside a digger\'s guts. He chews pencils, and runs a side book with Taka.'),
  card('moss', 'Moss', 'Moss', 'A leshy crew chief, who grows a little of herself in the rivet seams and listens to a hull with her cheek against it. She is always right about the metal.'),
  card('sachi', 'Sachi', 'Sachi', 'A crew chief in a headscarf, who answers questions a breath before they are asked. A lashunta from another world, hiding her antennae; Doctor Mordant knows, and says nothing. Miss Nami\'s sister.'),
  card('grell', 'Range Officer Grell', 'Range Officer Grell | Grell', 'The range officer: a hobgoblin with a whistle for every occasion, who is not up before seven.'),
  card('fumi', 'Mother Ladle', 'Mother Ladle | Fumi', 'The cook in the long hall: orc-blooded, as wide as the serving hatch, who knits between sittings and gives a second bowl to the homesick. She carries the marker.'),
  card('seki', 'Mr. Seki', 'Mr. Seki', 'The registry\'s clerk, elf-blooded, with a rubber stamp for every mood, who hums while he sorts and wheels the sack over himself. He carries the marker.'),
  card('orrin', 'Sergeant Orrin', 'Sergeant Orrin | Orrin', 'A dwarf of the honour guard in the hall of names, who polishes the brass rail and knows where every column ends.'),
  card('silver-heron', 'Silver Heron', 'Silver Heron | Lance Two', 'Lance Two of the Duty Lance: an elf of a hundred and ninety, the oldest pilot on the island, decorated twice for punctuality and never for anything else.'),
  card('iron-plum', 'Iron Plum', 'Iron Plum | Lance Four', 'Lance Four: an orc who collects tea bowls, and the only person on the island whom Kessel cannot out-shout.'),
  card('gale', 'Gale', 'Gale | Lance Five', 'Lance Five: a tengu who poses for every camera. Kage Ibuse would give an eye to be him.'),
  card('thimble', 'Thimble', 'Thimble | Lance Seven', 'Lance Seven: a halfling, the smallest pilot in the biggest machine, who sits on two cushions and never speaks in public.'),
  card('mitsu', 'Thunderclap Mitsu', 'Thunderclap Mitsu | Mitsu', 'Of Section Eight, the six\'s own year: orc-blooded, named for her voice, and set on beating Section Nine at everything. Ren\'s sweetheart. She carries the marker.'),
  card('ren', 'Ren', 'Ren', 'Of Section Eight: elf-blooded, brilliant at sums and terrible at verse, and Thunderclap Mitsu\'s sweetheart. He carries the marker.'),
  card('lark', 'Lark Ibuse', 'Lark Ibuse | Lark', 'Of Section Eight: a tengu, Kage Ibuse\'s little cousin, and Section Nine\'s greatest admirer, who collects the Duty Lance\'s cigarette cards.'),
].join('\n');

const city = [
  card('saba', 'Saba', 'Saba | the deckhand', 'The ferry\'s deckhand, an athamaru, who names everything from the rail, the bells included. Saba means mackerel, and he takes Hostile Mackerel personally.'),
  card('nib', 'Nib', 'Nib', 'A goblin of fifteen with a boat-hook: a Salt Dog, and Auntie Chalk\'s nephew, though she swears she has never seen him.'),
  card('plink', 'Madam Plink', 'Madam Plink', 'A gnome at the instrument makers\' counter, who sold Mister Ota the forks he tuned his bells with and remembers who borrowed the Bell Office\'s recorder. One of the forty in Kiri\'s back room.'),
  card('pomme', 'Nurse Pomme', 'Nurse Pomme', 'A halfling nurse, brisk and smelling of camphor, who once treated Chief Marrow for a bad chest. One of the forty in Kiri\'s back room.'),
  card('bragga', 'Old Bragga', 'Old Bragga | Bragga', 'An orc who served in the garrison, and tells the causeway train the version of Bell Street that the city tells.'),
  card('brother-nine', 'Brother Nine', 'Brother Nine', 'An automaton, the face of the Ninth Hour: zealots of no particular god, who want a receipt for everything and hold a harbour seal until they get one.'),
  card('saelith', 'Saelith', 'Saelith', 'An elf, a widow from the Slope, who reads one name aloud in the hall of names every evening. Her husband went into the rift in 4721, and is one of the taken.'),
  card('madam-asano', 'Madam Asano', 'Madam Asano', 'Reika Asano\'s grandmother, of the first families: very grand, ashamed of the chandler, and the kind who leaves a saucer out.'),
  card('mrs-sen', 'Mrs. Sen', 'Mrs. Sen | the laundress', 'A laundress with four arms under her glamour: a kasatha, whose ship came down in the hills. Her other book lists the people from elsewhere. Maestro Teo is her brother.'),
  card('teo', 'Maestro Teo', 'Maestro Teo | the organist', 'The organist at the Harbour Kinema: a kasatha under a glamour, and Mrs. Sen\'s brother, whose organ plays more notes than two hands could.'),
  card('kaji', 'Mr. Kaji', 'Mr. Kaji', 'A pawnbroker: a ysoki from another world, taken for one of Kurose\'s ratfolk, who came to strip a wreck and was frightened by it.'),
  card('ando', 'Mr. Ando', 'Mr. Ando', 'A piano tuner: a shirren under a glamour, whose people have stopped answering.'),
  card('nami', 'Miss Nami', 'Miss Nami', 'A schoolmistress: a lashunta under a glamour, who came to study a city that listens to bells, and has begun to hear what the bells cannot. Sachi\'s sister.'),
  card('goro', 'Honest Goro', 'Honest Goro', 'The night porter at the bank: a vesk in exile, under a glamour, who owes a debt of honour to a house that no longer exists.'),
  card('kinu', 'Mrs. Kinu', 'Mrs. Kinu', 'A tailor: an android from elsewhere, taken for a Numerian, with her daughter Aya.'),
  card('aya', 'Aya', 'Aya', 'Mrs. Kinu\'s daughter, an android, who wants to go home and has never seen it.'),
  card('tama', 'Tama', 'Tama', 'A fishmonger: a pahtra from another world, taken for one of Kurose\'s catfolk, though Dry Jiro has never believed it.'),
  card('fuwa', 'Old Fuwa', 'Old Fuwa', 'A lamplighter: a barathu that drifted in on the call, and is slowly forgetting what shape it was.'),
  card('tumbler', 'Tumbler', 'Tumbler', 'A locksmith: an astrazoan sent to watch the wreck, which has not reported in nine years.'),
  card('sprout', 'Sprout', 'Sprout', 'A market gardener: a khizar who came for the soil, and the only one of the households from elsewhere who is happy.'),
  card('zaa', 'Mr. Zaa', 'Mr. Zaa | the man who mends radios', 'A man who mends radios, whom nobody is sure of. He can hear the call all day, and it is getting louder.'),
].join('\n');

const is = (name, from, to) => ({ name, find: from, to });

edit('ledger/cards.md', [
  { name: 'the island\'s new cards', find: '# Cicada', before: `${island}\n` },
  { name: 'the city\'s new cards', find: '# Groups', before: `${city}\n` },
  is('kanbara', 'is: The officer of Section Four: young, exact and fair.', 'is: The officer of Section Four: a young strix, exact and fair.'),
  is('ota', 'is: A teacher who loves his city, and teaches the count', 'is: A gnome teacher who loves his city, and teaches the count'),
  is('hanae', 'is: The quiet one of Section Four, and Nozomi\'s bunkmate.', 'is: The quiet one of Section Four, a wayang, and Nozomi\'s bunkmate.'),
  is('banba', 'is: The police sergeant who waved a lorry through', 'is: The police sergeant, a lizardfolk, who waved a lorry through'),
  is('marit', 'is: A priestess of Sarenrae, sent by twenty temples', 'is: A priestess of Sarenrae, a leshy grown from a sunflower in her temple\'s garden, sent by twenty temples'),
  is('sabine', 'is: Iomedae\'s knight on the hill, the best sword the temples have.', 'is: Iomedae\'s knight on the hill, a centaur, the best sword the temples have.'),
  is('calder', 'is: A Reader in Abadar\'s bank: a young clerk-priest with a slide rule,', 'is: A Reader in Abadar\'s bank: a young tripkee clerk-priest with a slide rule,'),
  is('mayor', 'is: Mayor Okabe: a fish auctioneer who became mayor,', 'is: Mayor Okabe: a tanuki, a fish auctioneer who became mayor,'),
  is('ibuki', 'is: The tidy young man from the Mayor\'s Liaison Office,', 'is: The tidy young kitsune from the Mayor\'s Liaison Office,'),
  is('kudo', 'is: A booking clerk at the ferry terminal, and the father on the radio,', 'is: A tengu booking clerk at the ferry terminal, and the father on the radio,'),
  is('shinobu', 'is: Mr. Kudo\'s daughter, held under the Calm Statute', 'is: Mr. Kudo\'s daughter, a tengu, held under the Calm Statute'),
  is('riku', 'is: A retired harbour pilot who keeps the Paper Lantern,', 'is: A retired harbour pilot, an azarketi, who keeps the Paper Lantern,'),
  is('granny-kame', 'is: She runs the Tortoise Bath from the high desk between the two sides,', 'is: A yaoguai, who was a tortoise for her first hundred years. She runs the Tortoise Bath from the high desk between the two sides,'),
  is('anchor', 'is: One of Manako\'s four lieutenants: Genta, a giant of a docker with a hook', 'is: One of Manako\'s four lieutenants: Genta, a hungerseed, a giant of a docker with a hook'),
  is('jiro', 'is: Boss of the Salt Dogs, who has worked tugs for forty years and cannot swim.', 'is: Boss of the Salt Dogs, a catfolk, who has worked tugs for forty years and cannot swim.'),
  is('sanza', 'is: The Salt Dogs\' collector, who whistles when he is about to hit somebody.', 'is: The Salt Dogs\' collector, an orc, who whistles through his tusks when he is about to hit somebody.'),
  is('shimazu', 'is: A crew chief the Directorate let go, who now runs the Scrap Sisters', 'is: A sarangay crew chief the Directorate let go, who now runs the Scrap Sisters'),
  is('ono', 'is: The tired, fair magistrate of the Harbour Court, who hears cases', 'is: The tired, fair magistrate of the Harbour Court, a samsaran, who hears cases'),
  is('yuu', 'is: A boy of sixteen who repaints the violet marks', 'is: A vanara boy of sixteen who repaints the violet marks'),
  is('brack', 'is: The woman with horns who runs the machine shop.', 'is: The minotaur woman who runs the machine shop.'),
  is('chalk', 'and tired of being asked whether mitflits are her cousins.', 'and tired of being asked whether mitflits are her cousins. Nib, a Salt Dog, is her nephew.'),
]);
