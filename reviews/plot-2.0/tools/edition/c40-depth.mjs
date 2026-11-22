// C40, step 2 (the story): Book One's people who had no names are named, four new people fill the gaps the C36
// breakdown found, and the cast leans away from human (D126: the Pathfinder peoples are of this world and walk openly;
// the Starfinder peoples are hiding, and can be found out). Two new parts after The people of Book One: Who is from
// here, and who is hiding (D126) and Faces in the crowd (◇). Then a name and a people at each first mention in the
// scenes. Every change or none. Run: node tools/edition/c40-depth.mjs, then node tools/edition/rewrap.mjs
import { edit } from './edlib.mjs';

const people = `### The people of Book One

Everybody your players can make a friend or an enemy of in these four chapters. The ones marked with a star, or with
◇, are mine. Most of them are not human, and nor is most of Kurose: the next part, Who is from here, and who is
hiding, says how that works, and the one after it, Faces in the crowd, names the people in the scenes who had no
names.

**The island**

| Who | What they are | What they want |
| --- | --- | --- |
| Takamine, the Deputy Director | A fair and careful man, in charge of an institution that is afraid of being wrong again | An answer he can file without lying |
| Rupiah | A founder: the elf at the end of the platform. The administrator, and the stern one | The island still paid for next year |
| Doctor Mordant | A founder, the head of Medical | To keep six carriers together, and alive |
| Rand | His right hand, gone rogue: it lives hidden somewhere in the city, and he does not know where | A goddess's arm, out of a rift, and pilots to fetch it |
| The Test Pilot | A founder, though nobody says so: a gnoll in the worst machine on the island | Pilots who are harder to kill |
| Section Officer Vetch | Petty, frightened, and never right on the merits | Two more years, and his pension |
| Section Officer Kanbara ★ | What Vetch might have been: a young strix, exact to the minute. She has Section Four | The same promotion Vetch wants |
| Wren | The voice in their ear | For them to choose well, and to choose for themselves |
| Major Hesk ★ | The duty officer the net calls Plot. He declared the Event for nothing last spring | Never to be the man who got it wrong twice |
| Hulda Brack, and Chief Marrow ★ | The machine shop, and its loudest crew chief: a minotaur, and a dwarf | Machines that come home |
| The crew chiefs ◇: Gribble, Little Dragon, Tomo, Moss and Sachi | Each pilot's own: a goblin, a kobold, a ratfolk, a leshy, and a woman in a headscarf | Their machine home, with their pilot in it |
| Nobu | The quartermaster, who is generous | To go on paying for something he saw at seventeen |
| Evangeline Bright | The Certifying Fitter | To be asked. And something else |
| Mister Ota · Instructor Dreng ★ · Advocate Kagami ★ | Their teachers: the city, civil defence, civics. A gnome, a hobgoblin and a nagaji | Pupils who notice |
| Taka | Their friend, a year ahead | Nothing. He likes them |
| Section Four ★: Reika Asano, Kage Ibuse, Big Oto, Hanae | The best section on the island, and Taka's own: Reika of the first families, Kage a tengu, Oto a tanuki, Hanae a wayang | To be what they were before their leader walked away |
| Section Eight ◇: Thunderclap Mitsu, Ren, Lark Ibuse | Their own year: the rival, the friend and the fan. Orc-blooded, elf-blooded, and a tengu | To beat Section Nine; to be left alone with Mitsu; an autograph |
| The Duty Lance: Captain Oshiro ★, Bonfire Kessel ★, the Young One, and Silver Heron, Iron Plum, Gale and Thimble ◇ | The film stars | A fight worth twenty years of waiting. One of them wants something else |

**The city**

| Who | What they are | What they want |
| --- | --- | --- |
| Manako | A kind old chemist with a tea house | To be asked a real question |
| Miss Tanuma | The Bell Office's patient clerk | Somebody to tell her what the two was for |
| Dame Ottoline Marsh | A knight with a tram stop | To have crossed the world for something |
| Auntie Chalk ★ | The goblin who runs the Day Board | Wages paid, and nobody dead on her floor |
| Lucky Drago ★ | Captain of the Red Sashes | A paid war |
| Brother Nine ◇ | An automaton: the face of the Ninth Hour, the third company | A receipt for everything, and the end on time |
| Inspector Sumida, and Sergeant Banba ★ | The police: the careful one, and the one who follows paper, a lizardfolk | Nobody hurt in Bell Street again. And where a delivery slip came from |
| Sister Marit · Dame Sabine Ardier ★ · Brother Calder ★ | The hill: its question, its sword, and its slide rule. A sunflower leshy, a centaur and a tripkee | To know what their gods did not see |
| Lieutenant Arima ★ | The garrison, and the Bargain | The letter of the treaty, kept |
| Mayor Okabe ★, and Mr. Ibuki ★ | City hall: a tanuki and a kitsune, the two great tricksters of the old stories, and both of them are being played | Kurose open for business |
| Mr. Kudo, and Shinobu | A father on the radio, and a daughter in a cell. Tengu, both, and she can copy any sound | A hearing |
| Captain Momo · O-Riku ★ | The tug *Second Helping*, and the Paper Lantern. A skittermander under a glamour, and an azarketi | To be left in peace, with their own faces on |
| Nozomi | The pilot who said no | Not to be made into a slogan |
| Hori | A night watchman, who was a constable | Somebody to ask him |
| Pip | A furious young mitflit | To be asked in |
| Granny Kame ★ | She runs the Tortoise Bath: a yaoguai, who was a tortoise for her first hundred years | That nobody looks, in the second water |

**The other side**

| Who | What they are | What they want |
| --- | --- | --- |
| Kiri | Stage magician. Cicada's shows | The whole city to look up, tonight |
| The Soldier | Once an instructor called Kuze. Cicada's armed wing | Nobody dead, ever again |
| The Anchor ★ | Genta, a hungerseed docker with a hook. Cicada's street crews | Every name on a list to answer |
| Mr. Nezu, the Bookkeeper ★ | A ratfolk who was a bank clerk. Cicada's money | The circle solvent, and not to look at who pays |
| Doctor Hirata | A retired physician, on her knees at a shrine corner | For somebody in a uniform to read the strip |
| Dry Jiro ★, and Whistle Sanza ★ | The Salt Dogs: tugs, crates, and tickets for the last boat. A catfolk who cannot swim, and an orc who whistles through his tusks | The harbour left as it is |
| Madam Suzume ★ | A tengu torch singer. The Blue Pigeon, and the Pigeons | Her club, and her old stage partner safe |
| Abacus ★ | A kobold bookmaker. The Tally Men | A hill that behaves, so the book balances |
| Big Sister Shimazu ★ | The Magnet: a sarangay, horned like a water buffalo. The Scrap Sisters, and their loader rigs | To be owed an apology by the island that sacked her |
| Mr. Pell ★ | Company secretary of Croglang Works. Grey gloves | Whatever his employer wants, delivered with a gift |

(Why so many. Your players choose who matters by who they go back to. The ones they love to fight get away, and
come back. The ones they like are still there at Bell Street. Nobody on this list is spent in one scene.)

### Who is from here, and who is hiding

Most of the people your players meet in Kurose are not human, and nobody in Kurose thinks that worth a remark. A tengu
buys fish, a dwarf polishes brass, and a tanuki is mayor. But a few of the city's people are not from this world at
all, and they are hiding.

- **From here.** The peoples of the Pathfinder books are of this world: dwarves, elves, goblins, tengu, kitsune,
  tanuki, nagaji, minotaurs, leshies, centaurs and all the rest. They walk the streets as themselves, and they carry
  the manners and the quarrels of their own people. A goblin is tired of being asked about the little blue ones. A
  dwarf thinks that moss is rust's cousin.
- **From elsewhere.** The peoples of the Starfinder books are not of this world. A dozen households, and a few
  others, came to Kurose from other worlds, most of them because something under the city has been calling for help,
  and every one of them is hiding. In the city they wear a glamour. On the causeway a glamour itches, and on the
  island it wears thin, so the few who work there hide by plainer means: a scarf, gloves, or a story told often
  enough.
- **Both.** A people in both books is of this world, and somebody of it who came from elsewhere can pass without any
  magic at all. The pawnbroker is taken for one of Kurose's ratfolk, and the tailor and her daughter for androids a
  long way from Numeria.

(Yours: that the peoples of the Pathfinder books are of this world, that those of the Starfinder books are hiding who
they are, and that your players can find them out; and that the cast should lean away from human, so that Kurose
feels like a world of fantasy and science fiction (D126). Mine: everything else here, and every ancestry in these
chapters that your notes did not give.)

**Every hidden person has a tell.** It is something your players can notice if they look: an organ that plays more
notes than two hands could; a headscarf that moves when there is no wind; a fishmonger who does not purr right. A hard
Perception check catches it at once, and plain attention catches it in time. Being found out is never a fight. It is a
secret in your players' hands, and a choice: keep it, use it, or tell somebody who should not know. The Harbour Office
impounds what it learns of. Past the curtain at the Paper Lantern the glamours come off, and in the second water at
the Tortoise Bath the rule is that nobody looks.

(Why. A hidden neighbour is the best kind of mystery for a sharp table: small, kind and true. Each one is also a door.
The laundress's book, at the reopening rally, is the city's own list of them, and every port of call in Book Five
begins as one of their troubles.)

### Faces in the crowd

The people in these chapters who had no names, and four who are new. Each has a people, a way of being, and a reason
to be in a room with somebody else, because a crowd is remembered by its quarrels. All of it is mine (◇), from your
note asking for it (C40), and any of it can be struck.

**The machine shop.** Every pilot has a crew chief, who runs beside the machine in every fight and is the bravest
person in most of them. Deal them out at Hangar Two. Chief Marrow goes to whoever was made to wait.

- *Gribble,* a goblin, who keeps the boilers. She sings to fire, and is offended by the word gremlin: goblin, with a
  G, as in genius.
- *Little Dragon,* a kobold, which is what his name, Ryuko, means. He believes that every boiler holds a sleeping
  dragon, keeps a paper shrine on every dashboard, and names each machine after a dragon from a picture book.
- *Tomo,* a ratfolk, the only person in the shop who fits inside a digger's guts. He chews pencils to splinters, and
  runs a side book with Taka on anything that moves.
- *Moss,* a leshy, who grows a little of herself in the rivet seams, and lays her cheek on a hull to hear what is
  wrong with it. She says very little, and is right about the metal every time.
- *Sachi,* who wears a headscarf in the heat of the boiler room, and answers questions a breath before they are
  asked.

(Sachi is a lashunta, from another world, and the scarf hides her antennae: on the island a glamour would wear
through. Her tells are the scarf, which moves when there is no wind, and the answers. Doctor Mordant's screen found
her out in its first week, and he has said nothing, and will not. Her sister is Miss Nami, the schoolmistress in the
laundress's book.)

(Put any two of them on one machine and they argue. Marrow and Gribble argue about who takes the spanners, and both
are wrong. Little Dragon and Gribble argue about fire, which one of them worships and the other plays with. Moss and
Marrow argue about whether moss is rust's cousin. Sachi ends every argument before it starts, and nobody can say how.)

**The Duty Lance.** Seven pilots, and the papers sell a cigarette card of each. Besides Captain Oshiro, Bonfire Kessel
and the Young One:

- *Silver Heron,* Lance Two, an elf of a hundred and ninety: the oldest pilot on the island, decorated twice for
  punctuality and never for anything else, and proud of both.
- *Iron Plum,* Lance Four, an orc, who collects tea bowls, and is the only person on the island whom Kessel cannot
  out-shout.
- *Gale,* Lance Five, a tengu, who poses for every camera and has his cloak cut to catch the wind. Kage Ibuse would
  give an eye to be him, and would die before saying so.
- *Thimble,* Lance Seven, a halfling, the smallest pilot in the biggest machine, who sits on two cushions and has
  never said a word in public.

**The school, and the mess.**

- *Mother Ladle,* the cook, whose name is Fumi: orc-blooded, as wide as the serving hatch, who knits between sittings
  and gives a second bowl to anybody who looks homesick. She carries the marker, and stands in the second queue: a
  cook has it.
- *Mr. Seki,* the registry's clerk, elf-blooded, with a rubber stamp for every mood, who hums while he sorts and
  wheels the sack over himself. He carries the marker too.
- *Range Officer Grell,* a hobgoblin with a whistle for every occasion, who has never once hit the plank whale
  himself, and is not up before seven. It is why the gnoll's dawn school works.

**Section Eight.** The other first-years in the six's lessons, and the only people on the island as new as they are.
They are in the Canteen, the lessons, the Board, Sports Day, the second queue and Visiting Day.

- *Thunderclap Mitsu,* orc-blooded, and named for her voice. She means to beat Section Nine at everything, and nearly
  does. Her family keeps a noodle stall on the Slope.
- *Ren,* elf-blooded, brilliant at sums and terrible at verse, who writes poems on napkins and hides them. He is
  Mitsu's sweetheart, which the whole year pretends not to know.
- *Lark Ibuse,* a tengu, Kage's little cousin, and from the week after the third day Section Nine's greatest admirer.
  She collects the Lance's cigarette cards and the Navvies' photographs from the papers, and Kage would rather be shot
  than be seen with her.

(New, and mine. The gap was the six's own year: nobody of their age who is neither on their side nor against them.
Mitsu is the rival who is not an enemy, Ren the friend, and Lark the fan who embarrasses everybody. Mitsu and Ren are
the two first-years holding hands in the second queue, so they carry the marker. At the Board, Section Eight goes in
first, and what Mitsu answers tells your players what the rest of their year said.)

**The hall of names.**

- *Saelith,* an elf, the widow from the Slope who reads one name aloud every evening.
- *Sergeant Orrin,* a dwarf of the honour guard, who polishes the brass rail and knows where every column ends.

(They have bickered gently for forty years: he corrects her pronunciation of the names from Taldor, and she corrects
his of the elven ones. And for you: Saelith's husband went into the rift in 4721, and his name is on the wall. She
came to Kurose because the gods said that next time would be here, and she means to be at the door when it opens. He
is one of the taken, alive behind the bead, and if the door opens in Book Five, she is still waiting. Mine, as a seed
for that Book, and nothing more.)

**The harbour.**

- *Saba,* the ferry's deckhand, an athamaru, who names everything from the rail, the bells included. Saba means
  mackerel. On the third day the net calls the thing on the beach Hostile Mackerel, and he takes it personally.
- *Nib,* a goblin of fifteen with a boat-hook, asleep on the crates in the drain: a Salt Dog, and Auntie Chalk's
  nephew, though at the Day Board she will swear she has never seen him.
- *Tama,* the fishmonger in the laundress's book, who passes for one of Kurose's catfolk.

(Tama is a pahtra, from another world. Dry Jiro, who is catfolk, has never believed it, because she does not purr
right. It is the one thing he has never sold.)

**The Slope.**

- *Madam Plink,* a gnome, at the instrument makers' counter. She laughs at hazing dockets, sold Mister Ota the forks
  he tuned his hand bells with, and remembers who borrowed the Bell Office's recorder forty years ago. She is one of
  the forty in Kiri's back room. She and Ota have been friends for sixty years, and neither knows that the other goes
  to the shows.
- *Nurse Pomme,* a halfling, brisk and smelling of camphor, who once treated Chief Marrow for a bad chest and has not
  let him forget it. She is one of the forty too.
- *Old Bragga,* an orc who served in the garrison, and tells any carriage on the causeway train that the Directorate
  is a foreign army that shot a woman in Bell Street. He is nearly right and entirely wrong, and his is the version
  the city tells.

**The Day Board.**

- *Brother Nine,* an automaton, and the face of the Ninth Hour: zealots of no particular god, sure that the end will
  come at the ninth hour of a day that nobody has named. He wants a receipt for everything, and holds the harbour seal
  until he gets one. He means it kindly.

(New, and mine. The Ninth Hour had no face, and it is one of the three companies in the side streets of Bell Street.
He, Dame Ottoline and Lucky Drago are the hiring hall's three faces: the receipt, the vow and the wage. Whatever
Brother Nine has a receipt for, his thirty do.)

**From elsewhere.** Every household in the laundress's book has a name now, in the table at the reopening rally. One
more is on this page, because he plays in public:

- *Maestro Teo,* the organist at the Harbour Kinema, who plays the count in the interval.

(Maestro Teo is a kasatha under a glamour, and the brother of Mrs. Sen, the laundress. His tell: listen closely, and
the organ is playing more notes than two hands could.)

`;

const households = `| Who they pass for | What they are | Why they came | What troubles them |
| --- | --- | --- | --- |
| Captain Momo, a tug captain | A skittermander | Somebody was calling for help | A part she has needed for twelve years |
| Mrs. Sen, a laundress | A kasatha | Her ship came down in the hills | It will never rise again, and four of her people are still aboard, asleep. Her brother plays the organ at the Harbour Kinema |
| Mr. Kaji, a pawnbroker | A ysoki, taken for one of Kurose's ratfolk | To strip a wreck | He found the wreck, and it frightened him |
| Mr. Ando, a piano tuner | A shirren | Curiosity | His people have stopped answering |
| Miss Nami, a schoolmistress | A lashunta | To study a city that listens to bells | She has begun to hear the thing that the bells cannot. Her sister works on the island, in a headscarf |
| Honest Goro, a night porter at the bank | A vesk | Exile | He owes a debt of honour to a house that no longer exists |
| Mrs. Kinu, a tailor, and her daughter Aya | Two androids, taken for Numerians | To be nobody in particular | The daughter wants to go home, and has never seen it |
| Tama, a fishmonger | A pahtra, taken for catfolk | A wager | She won it, and cannot collect from here |
| Old Fuwa, a lamplighter | A barathu | It drifted in on the call | It is slowly forgetting what shape it was |
| Tumbler, a locksmith | An astrazoan | It was sent to watch the wreck | It has not reported in nine years, and will be asked why |
| Sprout, a market gardener | A khizar | The soil | Nothing. It is the only one of them who is happy |
| Mr. Zaa, who mends radios | Nobody is sure | He will not say | He can hear the call all day, and it is getting louder |

`;

const canteen = `At the hatch the cook, whom the whole hall calls Mother Ladle, gives a second bowl to anybody who looks homesick. Two
tables down sits Section Eight, the other first-years, pretending not to watch: Thunderclap Mitsu, loudly; Ren, who is
writing something on a napkin and hiding it; and Lark, a young tengu, who waves at her cousin Kage until he wishes he
were dead.

(Mine: Section Eight, the six's own year, and Mother Ladle. Faces in the crowd has them.)

`;

const to = (name, find, replacement) => ({ name, find, to: replacement });

edit('DEPTH.md', [
  to('How Book One is built: two more parts', 'Nine short parts follow.', 'Eleven short parts follow.'),
  { name: 'the people, and two new parts', between: ['### The people of Book One', '### How a scene is written here'], with: people },
  to('Road In: the deckhand', 'On the ferry a deckhand names everything from the rail.', 'On the ferry a deckhand, an athamaru called Saba, names everything from the rail.'),
  to('Road In: the sergeant', 'On a lorry full of crates a police sergeant reads a delivery slip and waves the load through.', 'On a lorry full of crates a police sergeant, an unhurried lizardfolk, reads a delivery slip and waves the load through.'),
  to('Road In: the old soldier', 'On the train an old soldier tells the carriage', 'On the train Old Bragga, an orc who served in the garrison, tells the carriage'),
  to('Assembly: Kanbara', 'Their officer, a young woman holding a clipboard exactly level, has not sat down.', 'Their officer, a young strix with her wings folded like a closed umbrella, holding a clipboard exactly level, has not sat down.'),
  to('First Period: Ota', 'A teacher who loves his city, Mister Ota, teaches it from a wall map', 'A teacher who loves his city, Mister Ota, a gnome with hair the colour of a struck match, teaches it from a wall map'),
  to('Errand: the instrument maker', 'The woman at the counter reads the docket twice and laughs.', 'The woman at the counter, a gnome called Madam Plink, reads the docket twice and laughs.'),
  to('Canteen: Hanae', 'The fourth, Hanae, is reading a tram timetable.', 'The fourth, Hanae, a wayang whose shadow is never quite where the lamp says it should be, is reading a tram timetable.'),
  { name: 'Canteen: Mother Ladle and Section Eight', find: 'The radio reads the count: three at eighteen hundred', before: canteen },
  to('drain: the two Salt Dogs', 'a wiry man who whistles through his teeth when he is thinking of hitting somebody, and a boy of fifteen with a boat-hook.', 'a wiry orc who whistles through his tusks when he is thinking of hitting somebody, and a goblin boy of fifteen with a boat-hook.'),
  { name: 'drain: Nib', find: 'and this is your table\'s first sight of the gang whose yard it will be asked to raid.', after: ' The boy is Nib, Auntie Chalk\'s nephew, though at the Day Board she will swear she has never seen him.' },
  to('drain: not two men', 'two men with clubs, who run the moment they are losing.', 'a club and a boat-hook, which run the moment they are losing.'),
  to('Night Off: O-Riku', 'O-Riku, a retired harbour pilot, who pays the Salt Dogs every week', 'O-Riku, a retired harbour pilot, an azarketi with gills behind her ears, who pays the Salt Dogs every week'),
  to('Hangar Two: the crew chiefs', '*Each pilot\'s crew chief:* give each a name and one habit as you go. They run beside these machines all Book.', '*Each pilot\'s crew chief:* deal them from Faces in the crowd: Gribble, Little Dragon, Tomo, Moss and Sachi, with Chief Marrow for whoever was made to wait. They run beside these machines all Book.'),
  to('Range: Grell', 'and the range officer orders it off his range.', 'and Range Officer Grell orders it off his range, with his whistle.'),
  to('First Contact: Saba on the ferry road', 'the deckhand who named the bells', 'Saba, the deckhand who named the bells'),
  to('First Contact: Saba bellows', 'The deckhand bellows that she is helping.', 'Saba, the deckhand, bellows that she is helping.'),
  to('Apron: Saba at the quay', 'the deckhand talks the rifle down', 'Saba the deckhand talks the rifle down'),
  to('Hearing: Marit', 'a priestess of the Dawnflower called Sister Marit, who has not slept.', 'a priestess of the Dawnflower called Sister Marit, a leshy grown from a sunflower in her temple\'s garden, who has not slept, and droops.'),
  to('bell-post: Calder', 'the youngest of the Readers, Brother Calder, has a slide rule, a worried look,', 'the youngest of the Readers, Brother Calder, a tripkee who stands on his chair to reach the ledgers, has a slide rule, a worried look,'),
  to('bell-post: Sabine', 'And at Iomedae\'s door stands Dame Sabine Ardier, the best sword the temples have.', 'And at Iomedae\'s door stands Dame Sabine Ardier, a centaur, the best sword the temples have.'),
  to('Lance: the other four', 'and seven pilots who are the nearest thing Kurose has to film stars. Three of them matter.', 'and seven pilots who are the nearest thing Kurose has to film stars. Three of them matter. (The other four, Silver Heron, Iron Plum, Gale and Thimble, are on cigarette cards too, and in Faces in the crowd.)'),
  { name: 'audit: Madam Asano', find: 'At the next counter an old woman of the first families is ashamed of him, and shows it; she is also the kind who leaves a saucer out.', after: ' (She is Madam Asano, Reika Asano\'s grandmother, who comes on Visiting Day.)' },
  { name: 'sack: Mr. Seki', find: 'a tea chest of post, three trays, and a rubber stamp.', after: ' Mr. Seki, the registry\'s clerk, wheels the chest across himself, humming.' },
  to('tug yard: Ibuki', 'Mr. Ibuki brings the first of the city\'s requests, with a bow and a folder.', 'Mr. Ibuki, a young kitsune with his tail folded neatly into his coat, brings the first of the city\'s requests, with a bow and a folder.'),
  to('tug yard: Jiro', 'Dry Jiro runs it from a deck chair on the hulk.', 'Dry Jiro, a catfolk, runs it from a deck chair on the hulk.'),
  to('Day Board: Brother Nine', '**The Ninth Hour** are zealots of no particular god.', '**The Ninth Hour** are zealots of no particular god, led by an automaton who calls himself Brother Nine.'),
  to('Shinobu: Kudo', 'Mr. Kudo is waiting at the causeway gate with his hat in his hands.', 'Mr. Kudo, a tengu, is waiting at the causeway gate with his hat in his hands and his feathers flat.'),
  to('Shinobu: the siren', 'She does it very well.', 'She is a tengu, as her father is, and tengu can copy any sound they hear: she does it very well.'),
  to('Shinobu: Ono', 'Magistrate Ono is tired, and fair.', 'Magistrate Ono, a samsaran who says that this is his fourth life on a bench, is tired, and fair.'),
  to('painter: Yuu', 'Caught, he is a boy called Yuu, with paint to the elbows,', 'Caught, he is a vanara boy called Yuu, with paint to the elbows and on the tip of his tail,'),
  to('painter: the Anchor', 'He is the Anchor: Genta, a docker who lost a hand to a winch,', 'He is the Anchor: Genta, a hungerseed, with an oni\'s horns and a docker\'s shoulders, who lost a hand to a winch,'),
  to('fish market: Okabe', 'Mayor Okabe was an auctioneer in this hall for twenty years,', 'Mayor Okabe, a tanuki with a belly like a temple drum, was an auctioneer in this hall for twenty years,'),
  { name: 'Sports Day: Section Eight', find: 'The Directorate\'s sections race their machines in a relay at the harbour.', after: ' Section Eight, the other first-years, are the outsiders, and Thunderclap Mitsu has told the whole mess that they will win.' },
  to('Sports Day: Ren falls', 'On the last corner a digger from another section loses its footing above the crowd on the quay.', 'On the last corner a digger from Section Eight, with Ren in it, loses its footing above the crowd on the quay.'),
  { name: 'Sports Day: Mitsu owes', find: '*The fall:* **caught**, and by whom.', after: ' Caught, Thunderclap Mitsu owes them, and says so at the top of her voice.' },
  to('scrapyard: Shimazu', 'Their boss is Big Sister Shimazu, whom the harbour calls the Magnet.', 'Their boss is Big Sister Shimazu, a sarangay with horns like a water buffalo\'s, whom the harbour calls the Magnet.'),
  to('rally: Mrs. Sen', 'The woman with the fan keeps a laundry.', 'Mrs. Sen, the woman with the fan, keeps a laundry.'),
  { name: 'rally: the households, named', between: ['| Who they pass for | What they are | Why they came | What troubles them |', '(Mine: the twelve.'], with: households },
  to('second queue: names', 'A cook from the canteen, who has brought her knitting. A registry clerk, grey with worry. Two first-years from another section, holding hands.', 'Mother Ladle from the canteen, who has brought her knitting. Mr. Seki from the registry, grey with worry. Thunderclap Mitsu and Ren, of Section Eight, holding hands, and for once Mitsu is quiet.'),
  to('second queue: Mr. Seki', 'The clerk has written to his wife.', 'Mr. Seki has written to his wife.'),
  to('Spoil Heap: the crew chiefs', '*Each pilot\'s own crew chief,* named at Hangar Two.', '*Each pilot\'s own crew chief,* dealt at Hangar Two: Gribble, Little Dragon, Tomo, Moss or Sachi. Gribble and Little Dragon have not agreed about the stove in nine years.'),
  to('hall of names: Saelith', '*A widow from the Slope,* who has come every evening for forty years to read one name aloud, and has never missed a night.', '*Saelith,* an elf, a widow from the Slope, who has come every evening for forty years to read one name aloud, and has never missed a night.'),
  to('hall of names: Orrin', '*The sergeant of the honour guard,* who polishes the brass rail and knows where every column ends.', '*Sergeant Orrin,* a dwarf of the honour guard, who polishes the brass rail and knows where every column ends.'),
  to('Paper Lantern: past the curtain', 'The piano tuner whose people have stopped answering. The fishmonger who won a wager and cannot collect. The market gardener, who is the only one of them who is happy.', 'Mr. Ando, the piano tuner, whose people have stopped answering. Tama, the fishmonger, who won a wager and cannot collect. Sprout, the market gardener, who is the only one of them who is happy.'),
  to('Paper Lantern: Mr. Zaa', 'He is the man who mends radios, from the laundress\'s book.', 'He is Mr. Zaa, the man who mends radios, from the laundress\'s book.'),
  { name: 'Day Board after hours: Brother Nine', find: 'to hear what they will say.', after: ' *Brother Nine,* of the Ninth Hour, who wants a receipt for every round he is bought, and keeps them all.' },
  to('Tortoise Bath: Granny Kame', '*Granny Kame,* at the high desk between the two sides,', '*Granny Kame,* a yaoguai who was a tortoise for her first hundred years and has not hurried since, at the high desk between the two sides,'),
  to('Tortoise Bath: Banba', '*Sergeant Banba,* who soaks after the night shift', '*Sergeant Banba,* a lizardfolk, who soaks after the night shift'),
  to('Tortoise Bath: the hottest pool', '*Advocate Kagami,* who is nagaji, and so likes the hottest pool,', '*Advocate Kagami,* who is nagaji, and so likes the hottest pool, which Sergeant Banba thinks is his (the two of them have shared it for eleven years without agreeing whose it is),'),
  to('back-street show: Nurse Pomme', 'A tram driver and a nurse, who will both be among the forty', 'A tram driver, and Nurse Pomme, a halfling, who will both be among the forty'),
  to('Kinema: Maestro Teo', '*The organist,* who plays the count in the interval,', '*Maestro Teo,* the organist (a kasatha under a glamour: Faces in the crowd has his tell), who plays the count in the interval,'),
  to('Kiri\'s card: Nurse Pomme', 'a nurse who treated one of the six\'s own crew chiefs for a bad chest.', 'Nurse Pomme, who once treated Chief Marrow for a bad chest.'),
]);
