# Places

*Plot 2.0 · where each place of the story stands on the Campaign Map, and whether I have checked it (C35) · written with
`node tools/plot.mjs places`*

One record for each place the story uses. `card` is the place's card, when it has one. `meant` is what `DEPTH.md`
says the place is like, in short, with the sections that set something there, or, for a place of mine, what it is for.
`about` is its character, for the table: mine, unless it says otherwise. `stands` is where it is on the painted
map: a building of the map, by its id in the map's own index of buildings; a region of the map; an area, as a box or
an outline of points; a point; not placed yet; or off the map. `at` is its centre and the map region round it, and `map` a place the live map already has on
that building, both written by the tool. `checked` is what I looked at, and when. `status` is valid (checked, and
right), to check (placed, not yet checked), to place, her call (waiting on her), or off the map.

Each is checked one at a time, as she asked on 22 November: what the place is meant to be like; where it stands on the
map; a better building if it is wrong; whatever else needs checking if it is right; then valid. Nothing here changes the
live map. When 2.0 replaces the old plot, the map is built from these records.

## at-rock · The Rock
card: rock
meant: The island the Directorate stands on: a black island of marble, as glassy as obsidian, born in one eruption, that drinks magic and is very slowly getting taller; the island was poured round it, and nine doors are in its ground (Part One section 11; the card).
about: The island under the island: black marble, as dark and as glassy as obsidian, cold and dry at the waterline at any tide, with no weed on it. Paint will not take on it, and a charm held against it goes out. Most of it lies buried under the concrete the Directorate poured round it; it shows where the bottom course of the sea wall ends by the Point, and in the Shaft, and the survey marks on the end pier say it is a little taller every year. At the table: the ground everything on the island stands on, a place where magic goes quiet, and the oldest secret in Book One, under the parade ground.
stands: area 6123,6369; 6457,5552; 6478,5534; 6578,5452; 7112,5038; 8544,5353; 10874,6904; 10827,6986; 9444,7851; 8731,8294; 7376,8317; 7047,8120; 6994,8041; 6332,7051; 6160,6785
at: 7672, 6776 · in the map region island-centre (Island Centre)
checked: 2026-11-22 · the whole island, as DEPTH.md uses the name: Minkai gave the Directorate the Rock and nothing but the Rock, and the ruling of 4721 holds on the Rock and stops at the causeway. Drawn as the outline round the island's six map regions, basins included. Its black marble shows at the waterline where the sea wall ends, by the Point (Slack Water), and the Shaft is capped at the south shore. 2026-11-28 · the stone is black marble, as glassy as obsidian, not glass (C154, D33 re-locked; bi-a67.90): this record and the Shaft, the Point and the hall of names aligned
status: valid

## at-shaft · The Shaft
card: shaft
meant: The way down through the Rock, perfectly round, under one sealed door set flat into the rock: the upper half the makers’ work, the lower half the Directorate’s, with a hoist; the nine great cells near the top hold the Gifts (Part One section 11; B1.C3.E6.S4).
about: The way down through the black marble: a perfectly round bore with a hoist in it. The upper half is as smooth as the inside of a bell, and the island thinks the Directorate cut it; lower down the blasting marks begin, where the Directorate went on digging. Near the top are the nine great cells where the Gifts are kept, and a gallery of old pumps that runs all night, whose watch is a punishment detail. At the table: pump watch for defaulters, a door that is asleep and must not be woken, and the place where the island's two histories meet.
stands: area 8403,7956; 8298,8115; 8383,8123; 8426,8111; 8468,8075; 8504,8022
at: 8414, 8067 · in no map region
checked: 2026-11-22 · the painted structure on the island's south shore, a fortified cap with round heads and an inner block: the head of the Shaft over the black marble, with the sealed door and the hoist gate where every charm goes out. Its outline is the painting's own, not an indexed building, so it stands as an area
status: valid

## at-causeway · The causeway
meant: The line across the water between the city and the island, with a train on it: halfway across every charm goes flat; the Lance comes over it forty minutes late; on Visiting Day it is opened to families (B1.C1.E1.S9, B1.C1.E2.S8, B1.C4.E8.S3).
about: A low embankment of stone across the causeway pool, carrying the line and a roadway wide enough for a walking machine, with gulls on the rail that leave when the train comes. Halfway across, every charm in a pocket goes flat, and the old hands say they can feel the moment. When the Duty Lance is called it takes forty minutes to come over; on Visiting Day the causeway is opened to families, with bunting at both ends. At the table: the only way onto the island for most people, a line where magic stops, and half a mile on which nobody can follow anybody unseen.
stands: area 5905,6110; 6400,6262; 6395,6305; 5890,6150
at: 6148, 6207 · in the map region causeway-pool (The Causeway Pool)
checked: 2026-11-22 · the train's line across the water from the city's long pier to the island's south-west corner, about 500 m: halfway across is where every charm goes flat. A road bridge further north is painted too, but DEPTH.md has one causeway, and it is this one, with the train
status: valid

## at-causeway-gate · The causeway gate
meant: The gate where the causeway meets the island, with the founders' promise over it in iron letters, READY, seen across the water from the harbour square; reporters wait at it, Mr. Kudo waits there with his hat in his hands, and the fish porters leave a box of the first catch at it (B1.C1.E1.S1, B1.C2.E3, B1.C2.E4.S4, B1 the shape).
about: The island's front door: a gatehouse of four storeys at the causeway's end, with the founders' promise over it in iron letters, READY, which the whole harbour can read when the island's lamps come on. Below it, a barrier, a sentry box and the gate book, in which every recruit who comes back after liberty is written down, and which Vetch reads every morning. Reporters wait outside with cameras; Mr. Kudo waits with his hat in his hands; at dawn the fish porters leave a box of the first catch on its step. At the table: a word with the man on the gate, a name that is or is not in the book, and the first place the city comes when it wants something from the island.
stands: building a80c46c4511164de
at: 6395, 6305 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · the building at the island end of the causeway, beside the line where it lands (860 m2): the gate where reporters wait and Mr. Kudo stands with his hat, and where a box of the first catch can be left
status: valid

## at-medical · Medical, and the night ward
meant: Intake medicals, a school crossed with a passport office, and Doctor Mordant’s blood screen; the second queue; and after dark the night ward: twelve iron beds, a lamp on the doctor’s desk, and a window onto the range (B1.C1.E1.S3, B1.C4.E7.S3, B1.C4.E8.S1, B1/the-night-ward).
about: A white building by the sea wall that smells of carbolic and floor polish. By day: forms that ask for your mother's maiden name twice, queues, and a skeleton in a white coat who takes blood left-handed and tells each recruit alone that the screen came back irregular, nothing to worry about. By night, the ward: twelve iron beds, a lamp on the doctor's desk at the end of the row, and a window onto the range, where a recruit who wants to be mended by morning sleeps through everything. At the table: the doctor's questions, a note on his desk for anyone who looks, the ward's book of every bruise in Book One, and the second queue.
stands: building 90d8c056e4a1d38e
at: 7223, 5183 · in the map region garrison (The Garrison)
map: the-medical-block (The medical block), the live map's place there
checked: 2026-11-22 · a large block (5,567 m2) just behind the range's north end, across the road from it: its windows look onto the range and the Point, as the night ward's must; big enough for intake medicals, the blood screen, the second queue and twelve iron beds
status: valid

## at-drill-hall · The drill hall
meant: Where the whole base welcomes the intake from a platform, with four chairs draped at the back of it that nobody sits in, which the island takes for a memorial (D138), and where a photograph of the instructors hangs, Kuze in a row of them (B1.C1.E1.S4, P1.12/the-ban, B1.C3.E6.S3).
about: A hall the size of a hangar with a platform at one end, flags, a wooden floor marked out for drill, and photographs of the instructors in rows along the back wall, a young Kuze among them. At the back of the platform stand four chairs draped in cloth that nobody sits in; the island takes them for a memorial. The whole base turns out here for an intake, and every face on the platform is somebody the six will come to know; the small blue person on a crate by the stores door is not listening to the speeches. At the table: the Directorate explaining itself, four empty chairs worth asking about, a photograph that answers a question much later, and the room for anything the island does all together.
stands: building edb0b9d2da7c134f
at: 6913, 5592 · in the map region garrison (The Garrison)
checked: 2026-11-22 · the big hall (19,387 m2) between the barracks and the range: room for the whole base to welcome the intake from a platform, and wall for a row of instructors' photographs
status: valid

## at-school · The school
meant: Classrooms: Mister Ota’s wall map of the city; natural history, with giant centipedes in jars; the four lessons; and the Board, where every first-year stands ten minutes aloud (B1.C1.E1.S5, B1.C1.E1.S7, B1.C1.E2.S2, B1.C2.E4.S6).
about: Classrooms with tall windows and cast-iron desks, where Mister Ota, a gnome with hair the colour of a struck match, teaches the city from a wall map and the count from a rack of twenty hand bells he tuned himself. Natural history keeps giant centipedes in jars; civil defence teaches the four alert states; and at the front stands the Board, where every first-year stands for ten minutes aloud. At the table: lessons that are clues, a teacher who loves his city, and a blackboard on which a recruit can be made a fool or a hero.
stands: building 74b57369ad0a2bdd
at: 6797, 6244 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a broad block (3,154 m2) in the Landing End, between the causeway gate and the drill hall, with a second block beside it: classrooms for Mister Ota's wall map and the natural history room, the four lessons, and a room for the Board
status: valid

## at-stores · The stores
meant: The quartermaster Nobu’s stores: kit issue, and every shelf counted in the stores audit with the Certifying Fitter (B1.C1.E1.S6, B1.C2.E3.S4).
about: A long brick store by the causeway gate, shelf after shelf of everything a recruit can be issued, with a hatch at which everybody on the island queues sooner or later. Nobu the quartermaster is generous, and will find something extra off the books for anybody who asks him properly; nothing leaves without the fitter's plate, at her bench by the door. When the island wants an audit the shelves are counted against the books, and the books do not always agree. At the table: kit, favours, a hatch to be back at by seven, and a paper trail that runs from these shelves into the city.
stands: building 7fca4a5203c55aea
at: 6353, 6405 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · the long building (2,893 m2) facing the causeway's landing: goods come over the causeway straight in, and its hatch is the first door back on the island, which the Errand must reach by seven
status: valid

## at-long-hall · The long hall
meant: The canteen: supper, Taka’s table, and the Duty Lance’s table across the hall (B1.C1.E1.S10).
about: The canteen: one long room of trestle tables under a timber roof, steam from the serving hatch, the clatter of hundreds of trays, and a seating plan nobody ever wrote down and everybody keeps. Taka claims the new section as his table; the Duty Lance eats across the hall at a table nobody else sits at; Section Four eat in step, with an empty chair at the head of theirs. At the table: supper, gossip, rivals, and the evening's orders, read out before the pudding.
stands: building 2e22f425c80049de
at: 6806, 5774 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a long building (7,876 m2) between the drill hall and the Lance's hangar: long enough for Section Nine's table at one end and the Duty Lance's across the hall, about 200 m from the barracks
status: valid

## at-section-office · Vetch’s office
meant: Section Nine’s officer’s office: the vial in its padded case on his desk, the roster turned round to be read, a notice outside his door (B1.C1.E2.S1, B1.C2).
about: A small, very tidy office with a filing cabinet, a desk and a window onto the yard; on the desk, in a padded case, a vial that its owner never once looks at. Vetch turns his roster round so that the six can read it, and expects them to be glad of the work. Outside the door hangs whatever notice the hiring hall has sent about Section Nine this week. At the table: orders, the dullest jobs on the island and the best roads into the story, and an officer who does everything by the book and expects the same.
stands: point 6945, 6150
at: 6945, 6150 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point in the headquarters: Section Nine's officer's office, with the vial on the desk and a notice outside the door; across the street from the school, where his section studies
status: valid

## at-sea-wall · The stretch of sea wall
meant: A stretch of the island’s sea wall to scrape and repaint before the tide turns: a violet stencil under the old growth, a split crate in the rocks, something on the water (B1.C1.E2.S3).
about: A stretch of the island's north sea wall below Medical, green with weed down to the tide line, with mooring rings every few yards and an end pier cut with a column of survey marks. It is the job given to a new section to make six strangers work as one: scrape it and paint it before the tide turns. Where the bottom course ends the island itself shows, black and dry, and the job sheet says: do not paint the Rock. At the table: honest work, a violet stencil under the weed, a split crate in the rocks, and the first sight of what the island stands on.
stands: point 7230, 5100
at: 7230, 5100 · in the map region garrison (The Garrison)
checked: 2026-11-22 · a point on the island's north shore just west of the Point, by Medical: a stretch of sea wall whose split crate the tides carry out to the shoal off the Point within the week, as the Point scene has it
status: valid

## at-hangar-two · Hangar Two
meant: Where the six old diggers stand in a row under work lights, with their crew chiefs and Hulda Brack; the board by the door where the pilots’ names are chalked; the Spoil Heap behind it (B1.C1.E2.S5, B1.C1.E2.S10).
about: A tall brick shed with doors the height of a house, where six old digging machines stand in a row under work lights, each with its crew chief and its smell of oil and coal smoke. A board by the door has the pilots' names chalked on it, and Hulda Brack's voice fills the place whether or not she is in it. Through a side door at the back is the Spoil Heap. At the table: the six's machines, their crews, the fitter with her clipboard at the door, and a place on the island that is theirs.
stands: building 45c8bb8f75099721
at: 7279, 5789 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · a long plain shed (15,227 m2, about 230 by 66 m) along the range's edge: six house-high diggers stand in a row under work lights with room left for Brack's machine shop at one end. Its range side opens on the apron; behind it is open ground down to the basin, where the Spoil Heap stands. The Duty Lance's fortified hangar is across the yard, so the difference in rank is on the map
status: valid

## at-range · The range
meant: Where each pilot walks a machine the length of the range with Wren on the net and the crews betting; where three things stand up out of the water; the range road runs to the causeway; the night ward’s window looks onto it; the test pilot’s school, at dawn, at the end of the range before the range officer is up (B1.C1.E2.S6, B1.C1.E2.S7, B1/the-harbour-kinema, B1.C3.E5.S2). Seen from the harbour square in the Mind's Eye's evening glimpse: something enormous and badly painted falls over at its far end (B1.C1.E1.S1).
about: A long strip along the island's north-west shore, with the butts at one end, flags on poles, the range officer's hut, and floats bobbing out on the water for the guns. It is where every pilot walks a machine for the first time, badly, with Wren calm on the net and the crews betting on them; the night ward's window looks out over it. At the table: training, wagers, the gulls, and the beach where three things stood up out of the water on the third day.
stands: region the-proving-ground
at: 7414, 5484 · in the map region the-proving-ground (The Proving Ground)
checked: 2026-11-22 · the long field on the island's north-west shore, painted as a range: lanes across it, shell holes, target lanes and a fortified battery at the far end, where the test pilot's machine can wait at dawn. Its beach looks straight across the channel at the old waterfront, so First Contact's three roads (the range's beach, a ferry in the channel, the waterfront with its tram and freelances) are all within a kilometre. Hangar Two runs along its south-east edge; the range road leads down to the causeway about 700 m away
status: valid

## at-range-point · The Point
meant: The range point, and the shoal off it that the lowest tide of the fortnight uncovers for an hour and a half (B1.C2.E3.S8).
about: The island's north-western tip, where the tide runs hard round the corner and the black marble shows at the end of the wall. Off it lies a shoal that the lowest tide of the fortnight uncovers for an hour and a half: mud, weed, three crates, a slick the gulls will not land on, and small things on stalks that stand in the shallows as still as herons. At the table: a race against the tide, a job done in machines with grabs and winches, and a dozen wet eyes that turn to look.
stands: point 7450, 5150
at: 7450, 5150 · in the map region garrison (The Garrison)
checked: 2026-11-22 · the range's north corner, with two sandbars just off it in the painting: the shoal the lowest tide uncovers. Medical looks onto it from across the road, as fits the order in green ink that sends the six out to it
status: valid

## at-apron · The apron
meant: Where the six machines come in to the crews’ cheers after First Contact, and Vetch wants them held as evidence (B1.C1.E2.S8).
about: The concrete apron in front of the hangars where machines come in from a walk: wide, oil-stained and painted with bays, with fire buckets on hooks and a standpipe where the crews hose the mud off. After First Contact the six come in here to cheers, for ten minutes, before Vetch wants the machines held as evidence. At the table: a welcome, a hosepipe, and the moment the island decides what the six are.
stands: point 7200, 5790
at: 7200, 5790 · in the map region the-proving-ground (The Proving Ground)
checked: 2026-11-22 · the hard standing on the range side of Hangar Two, between it and the Lance's hangar: where the six machines come in to the crews' cheers, and where Vetch wants them held
status: valid

## at-plot-room · The Plot Room
meant: The map table with the morning laid out on it, the wall slate of callsigns in chalk and paint, the panel of twenty small lamps, and Wren in person (B1.C1.E2.S9).
about: The island's nerve centre: a room with no windows, a great map table with the morning laid out on it in wooden markers, a wall slate of callsigns in chalk and paint, and a panel of twenty small lamps, one for every bell, wired from the Bell Office. Wren runs it from a headset as if it were the most ordinary job in the world. A waiting room outside is where the island's hearings begin. At the table: the net, the map, the twenty lamps that stayed dark on the third day, and a voice that keeps everybody calm.
stands: building effdbb8014bd1bf2
at: 6952, 6164 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a square building (2,627 m2) across the street from the school, about 350 m from the causeway gate: the island's headquarters, whose heart is the Plot Room with its map table, wall slate and twenty lamps; the adjutant's office, the registry and Vetch's office are rooms in it
status: valid

## at-lance-quarters · The Duty Lance's hangar and ready room
meant: Across the yard from Section Nine: the Duty Lance, its captain, and its ready room, with six pegs at the end of a row under a board of every pilot who has worn the brassard (B1.C2.E3.S3, B1.C4.E7.S1).
about: The painted hangar across the yard from Section Nine's, home to the island's film stars: seven gleaming machines, a ready room with leather chairs and a board of names in gold, and a runner in a better uniform than any recruit will own for years. At the end of the row of pegs are six more, under a board of every pilot who has ever worn the brassard. At the table: the Captain's compliments, cigarette cards signed in person, a captain who has never been in a fight, and six pegs that could one day be the six's.
stands: area 6987,5779; 6909,5888; 7139,6014; 7200,5907; 7129,5863; 7111,5873; 7083,5871; 7064,5858; 7053,5843; 7051,5826; 7051,5815
at: 7071, 5867 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · the island's painted hardened hangar: nine bays in a row behind great doors that open onto the range, the grandest building on the island, as the prestige posting should have. Across the yard from Hangar Two, as DEPTH.md has it. Its outline is taken from the painting; it is not one of the map's indexed buildings, so it stands as an area
status: valid

## at-far-hangar · The far hangar (Hangar Four)
meant: Hangar Four, the far hangar: six machines of living flesh and metal under a tarpaulin, waiting eighteen years for somebody they will answer (B1.C1.E2.S4; B1.C4.E8.S4).
about: A hangar at the island's far end, kept locked, its windows painted over, where six shapes stand under a tarpaulin that nobody has lifted in eighteen years. Inside it is warm and quiet, and now and then there is a sound like breathing. The fitter will not go in: they are not machines, she says, and she does not sign for animals. At the table: the island's best-kept rumour, the one door the fitter's key does not open, and six machines of living flesh and metal waiting for somebody they will answer.
stands: building 52458f5fdb14cdfd
at: 8810, 6160 · in no map region
checked: 2026-11-22 · a long shed (11,814 m2) on the far east pier, beside the painted strips, about 1.5 km from Hangar Two and out of everyone's way: room for six machines under a tarpaulin that nobody lifts
status: valid

## at-brack-shop · Hulda Brack’s shop
meant: The machine shop: a refit week, and the days a wrecked digger spends there (B1.C3.E5.S1, B1 machines).
about: The machine shop: a cavern of cranes, lathes and forges, so loud that people talk with their hands, where a wrecked digger comes in on a low-loader and walks out a week later better than it was. Hulda Brack, horned and loud, runs it; the fitter signs what leaves it, and her first answer to anything clever is: I am not signing that. At the table: refits, a budget that buys capability and never levels, and a signature after dark for a brilliant idea that breaks three rules.
stands: point 7240, 5870
at: 7240, 5870 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · a point in the south-west end of Hangar Two, nearest the yard: the machine shop is the hangar's own (the Spoil Heap is the machine shop crews' mess behind Hangar Two, and Brack is in the hangar when the six meet their machines)
status: valid

## at-registry · The registry
meant: Where four hundred letters about the third day come in: a tea chest of post, three trays and a rubber stamp (B1.C2.E3.S5).
about: A long room of pigeonholes, ledgers and one rubber stamp, where every letter to the island is opened, logged and answered by hand. Mr. Seki, the clerk, wheels a tea chest of post across the yard himself, humming. In the fortnight after the third day it holds four hundred letters: eleven confessions, prophecies, a child's drawing, two proposals of marriage to the whole section, a knitted scarf and a bill. At the table: what the city is saying to the island in its own handwriting, and three letters that are doors.
stands: point 6962, 6180
at: 6962, 6180 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point in the headquarters: the registry, where the island's post comes in and four hundred letters about the third day wait to be sorted
status: valid

## at-adjutant · The adjutant’s office
meant: The board outside it: the official line, the Deputy Director’s order of the day, and the notice REFUSED SERVICE (B1.C2.E3, B1.C2.E4.S3).
about: A brisk front office with a counter, a clock and a noticeboard outside, where the island learns what it is meant to think: the official line, the Deputy Director's order of the day in his own hand, and now and then a notice that names somebody, like REFUSED SERVICE. Everybody reads the board on the way to breakfast and pretends not to. At the table: the Directorate's face to its own people, and orders in writing that nobody can later deny were given.
stands: point 6936, 6172
at: 6936, 6172 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point in the headquarters: the adjutant's office, with the board outside it where the official line, the order of the day and the notice REFUSED SERVICE are pinned
status: valid

## at-archive · Rand's hiding place, and its archive
meant: Rand has gone rogue and lives hidden somewhere in the city; the doctor does not know where, and the group has to discover it (D125). It took the island's one honest archive with it: two hundred years of notes on rifts and where taken things go. Mine: under the roof of Sarenrae's temple on the hill, in a loft full of paper, its kite tied off under the eaves, beside the temple line's last stop (B1.C2.E3.S2; B2.C5/a-hand-on-a-kite). The Mind's Eye sees the kite tied off under the eaves, and something small and pale slip back inside the loft (B1.C1.E1.S1).
about: A loft under the eaves of Sarenrae's temple, reached through a gap in the tiles that only something the size of a hand could use, where two hundred years of the island's honest notes on rifts, and on where taken things go, lie stacked in bundles tied with ribbon among the temple's old one-armed images. A child's kite is tied off under the eaves. Everything is filed, cross-referenced and annotated in green ink. At the table: the place the six find in Book Two, and until then a kite over the hill at night that nobody looks at twice.
stands: point 3632, 4655
at: 3632, 4655 · in the map region slope (The Slope)
checked: 2026-11-22 · Ingram said yes (C41, D128): Rand lives under the roof of Sarenrae's temple at the top of the temple hill, beside the temple line's last stop, at the city's edge where the streets meet open hillside, which suits a kite. The point is in the temple's roof; the temple itself is its own record
status: valid

## at-spoil-heap · The Spoil Heap
card: spoil-heap
meant: The machine shop crews’ own mess behind Hangar Two: a tin room with a stove, a kettle the size of a boiler, and a dartboard made from a digger’s pressure dial (B1/the-spoil-heap).
about: A tin room behind Hangar Two with a stove that is never out, a kettle the size of a boiler, a dartboard made from a digger's pressure dial with its needle stuck at full, and benches worn smooth by overalls. Before every walk a crew chief knocks once on the fitter's plate with a knuckle, and nobody laughs. Chief Marrow blames the gremlins for everything that goes astray. At the table: the island's working people at their ease, customs nobody wrote down, and crews who can make a player's next walk easier or harder.
stands: point 7330, 5812
at: 7330, 5812 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · a point behind Hangar Two, on the open ground between the shed and the basin: a tin room too small for the map's buildings, as the haunt describes it
status: valid

## at-hall-of-names · The hall of names
card: hall-of-names
meant: A long, cold hall inside the island, with the wall of the lost: names cut into black stone from the floor to higher than a ladder reaches (B1/the-hall-of-names).
about: A long, cold hall inside the island, lit by lamps on brackets, with the wall of the lost down one side: names cut into black stone from the floor to higher than a ladder reaches, more than anybody could read in a lifetime. People come in the evening, touch a name and go; an old elf widow reads one aloud every night, and a dwarf sergeant polishes the brass rail. Two of the names were cut out again long ago, and the stone is smooth where they were. At the table: grief kept by hand, a name to look for, and two smooth places in the stone that a sharp player will ask about.
stands: point 8400, 7975
at: 8400, 7975 · in no map region
checked: 2026-11-22 · a point at the north side of the Shaft's cap: the way into a long cold hall cut inside the island, whose wall of the lost is black stone, the Rock's own black marble. A recruit at liberty can walk to it, about 2 km from the barracks
status: valid

## at-rule-house · The Rule House
meant: Mine (◇), accepted by her on 22 November (C42): a one-room hut where the island's surveyors keep the Rock's height, measured every Monday against a brass rule and written in a ledger nobody reads; they call it settling the other way. Their work is the column of survey marks cut into the end pier at Slack Water, each with a year and each a hand's breadth lower than the last, which comes back with Known. R. in green ink if the six report it (B1.C1.E2.S3): a second road to the same secret, the ship under the Rock.
about: A hut of tarred boards on the quay by the end pier, with a brass rule as long as a man on the wall, a ledger on a shelf, a kettle and two stools. Every Monday a surveyor walks out to the marks on the pier, measures, and writes down a number that is a hair larger than last week's; nobody has asked to see the ledger in years, and the surveyors have stopped expecting anybody to. At the table: a column of numbers that says the island is rising, a second road to what is under it, and two bored men who would love somebody to ask.
stands: point 7300, 5105
at: 7300, 5105 · in the map region garrison (The Garrison)
checked: 2026-11-22 · moved from the south shore to a point on the north shore quay between the stretch of sea wall and the Point, beside the end pier where Slack Water's survey marks are cut: the surveyors' hut belongs next to their marks
status: valid

## at-listening-post · The Listening Post
meant: Mine (◇), accepted by her on 22 November (C42): a lone hut at the island's quiet east end, its aerials strung over the empty field, where the night watch logs the empty bands and writes up the slow bell under the hiss as sea-state. It is louder every year. A road to the call, which Mr. Zaa hears all day in the city (B1/the-paper-lantern).
about: A hut at the far east end of the island with a stove, a desk, a bank of receivers and three tall aerials strung over the empty ground, manned all night by one watchman with a logbook. The log is pages of nothing: band after band of empty hiss, and, every night, the same line, sea-state, slow. The stove is the warmest place on the island at three in the morning, and the watchman is glad of company. At the table: a quiet posting for a defaulter, a logbook with the call written in it every night under another name, and the island's own pair of ears for what Mr. Zaa hears in the city.
stands: building f8924d2651a6e2bf
at: 10005, 6579 · in the map region container-ground (The Container Ground)
checked: 2026-11-22 · a lone building at the island's quiet east end in the container ground, with open ground round it for aerials and far from the machinery of the long sheds: where a listening post would be put to hear past the island's own noise
status: valid

## at-pigeon-loft · The Pigeon Loft
meant: Mine (◇), accepted by her on 22 November (C42): because the Rock drinks magic, no sending spell leaves the island, so the Directorate keeps carrier pigeons behind the telephone. The recruits laugh at them, and the keeper races them on Sundays. The one message the exchange cannot hear.
about: A loft on the island's east end, painted white with blue trim, with a landing board, a trap and two hundred birds in it, and a keeper who knows every one by name and by temper. A pigeon goes to the city in eleven minutes, to the garrison in fourteen, and back faster. The recruits coo at the keeper behind his back; on Sundays he races the birds against the garrison's and nearly always wins. At the table: a way to send a message off the island that no telephone hears, and a keeper who will carry anything for anybody who asks after his birds properly.
stands: building 3b47d60354fd9883
at: 9862, 6722 · in the map region container-ground (The Container Ground)
checked: 2026-11-22 · a small building at the island's east end in the container ground, open on every side for birds to come and go, about 200 m from the listening post: the island's other way of sending word, kept with its listening one
status: valid

## at-mould-loft · The Mould Loft
meant: Mine (◇), accepted by her on 22 November (C42): the long shed alone on the pier, whose upper floor is black, where the loftsmen draw every plate of a machine full size in chalk. Each spring the floor is painted over, and by summer old lines show through: a machine nobody on the island has seen. A road to the six under the tarp.
about: A long two-storey shed alone at the end of a pier, its whole upper floor one black-painted room as long as a machine, where the loftsmen crawl about on their knees drawing every plate full size in chalk, with battens, splines and long brass weights. Each spring the floor is painted black again, and by summer the old lines are coming through the paint, faint as frost, in shapes nobody here has drawn. The loftsmen are proud, silent and dusty to the elbows. At the table: the place where the island's machines are designed, and a floor that remembers a machine the island has never built.
stands: building 74120a21bfba6657
at: 7876, 5736 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · the long shed standing alone on its pier among the long sheds, long enough for an upper floor on which a whole machine is drawn full size, set apart from the workshops it serves
status: valid

## at-coaling-stage · The Coaling Stage
meant: Mine (◇), accepted by her on 22 November (C42): where the diggers take on coal and water before they walk, fed by the line over the causeway; the stokers keep a book of every boiler lit, by machine and minute, and on the third day Lance Six's was lit before the siren. A road to the Young One.
about: A great timber stage over a pair of rail sidings, with coal chutes on one side and water towers on the other, where every machine on the island stands to be fed before it walks. It is black with dust, loud with shovels, and the stokers who work it are the island's only real union. Their book lies open in the stage office, a line for every boiler lit, the machine and the minute, in a stoker's square hand. At the table: the dirtiest work on the island, a crew who know when every machine was ready to walk, and one line in their book that says somebody knew before the siren.
stands: building 7df394756a6e1488
at: 7742, 6377 · in the map region long-sheds (The Long Sheds)
checked: 2026-11-22 · a building on the long sheds' rail sidings, where the line from the causeway comes in among the machine sheds: the coal and water stage stands on the railway that brings the coal
status: valid

## at-kurose · Kurose
card: kurose
meant: The harbour city in Minkai, the most protected and the most frightened on Golarion: the whole of the Campaign Map (the card).
about: A harbour city of wood, brick and tile round a deep bay, under a hill of twenty temples, with an island fortress in its harbour and a bag packed by every door. It is the most protected city on Golarion and the most frightened: the count of the bells is read on the radio with the weather, the trams stop at dusk on a three, and five kinds of armed people turn out for every alarm. It is also, most days, a good place to live: tea houses, baths, a jazz club, the pictures, ferries to everywhere, and neighbours who leave a saucer out at night. At the table: the whole of Book One, and a city the six should come to love before it is in danger.
stands: box 200, 200, 12200, 12200
at: 6200, 6200 · in the map region causeway-pool (The Causeway Pool)
checked: 2026-11-22 · the card makes Kurose the harbour city; the Campaign Map is Kurose and its bay, hills and island, so it stands as the whole map, and each part of it has its own record
status: valid

## at-slope · The Slope
card: slope
meant: The old hillside district under the temples, the old town under the hill, where Manako was born and keeps his tea house (the card; B1 standing).
about: The old town on the hillside under the temples: stepped lanes too narrow for a handcart, tram wires overhead, washing lines, roof gardens, shrine lanterns, and twenty bells that might ring at any moment. Families have lived here for generations over their shops, and know everybody's business and keep most of it. It has the city's best tea house, its kindest bath and its liveliest cellar. At the table: a neighbourhood with a long memory, lanes that no machine can walk, and the streets in which Book One ends.
stands: area 3470,4560; 4060,4540; 4190,4600; 3866,5480; 3420,5480; 3420,5000
at: 3738, 4943 · in the map region slope (The Slope)
checked: 2026-11-22 · drawn round the old quarter of small, close-packed buildings on the hillside, in the hill's shadow: the hill on its west side, the boulevard on its east, the temple line terminus at its top. The map's own region called the Slope is mostly empty mountainside, so this outline replaces it. Shigure-an, the Tortoise Bath and the old dye-house all fall inside, as DEPTH.md has them
status: valid

## at-temple-hill · The temple hill
card: hill
meant: Twenty temples on one hill above the harbour, each with a bell that no hand rings, in a quarter of a mile: a wild mix of faiths; the cheapest place in the city to live, where nobody sleeps (Part One section 11; B1.C2.E3.S2).
about: Concord Hill: twenty temples of twenty faiths in a quarter of a mile, crowded shoulder to shoulder up one hill above the harbour, each with a bell that no hand rings, and outside each the best fighters its church has, bored and watchful. Between the temples are the cheapest lodgings in the city, because nobody who lives under twenty bells sleeps. Pilgrims, priests, bell-watchers, and a tram that runs all night. At the table: the gods' warning system in stone, a hill of people who all believe something different, and a climb that leaves every visitor out of breath.
stands: area 3480,4560; 3960,4540; 3990,4700; 3760,4760; 3500,4760
at: 3738, 4664 · in the map region slope (The Slope)
checked: 2026-11-22 · the top band of the Slope's old quarter, where the streets climb into the hill and the map's churches, temples and shrines gather: about 500 m across, twenty temples in a quarter of a mile, with the temple line's terminus in it. It looks down over the whole city to the harbour, so it is a hill above the harbour; Bell Street is at the foot of the same slope, about 400 m below
status: valid

## at-bell-street · Bell Street
card: bell-street
meant: A short street at the foot of the hill, where the bells were cast, and where Aoi died; the end of Book One (Part One section 11; B1.C2.E4.S2; B1.C4/bell-street).
about: A short street at the foot of the hill where the twenty bells were cast, now a street of little shops selling ear plugs, charms and insurance against the count, with the Bell Office at its foot and a tram loop at its end. At the foot of a tram pole stands a jar of flowers that is never more than a few days old, and that nobody near it looks at. On the anniversary the Faithful come with paper lanterns and kneel in the street. At the table: the street where Aoi died, the place everything in Book One is heading for, and the worst place in the city to stand on the wrong night.
stands: area 3975,4925; 4080,4965; 4072,4995; 3968,4955
at: 4024, 4960 · in the map region slope (The Slope)
checked: 2026-11-22 · the last hundred metres of the Slope's main lane, where it meets the boulevard: a short street lined with a cluster of small shops (31 to 260 m2) at the foot of the hillside. The Errand climbs from here, so it is below every other stop, and from it you look straight up the Slope, as the Bell Street climax needs. The temple line's trams run up this lane, hence the tram pole
status: valid

## at-bell-office · The Bell Office
card: bell-office
meant: A small office at the foot of the hill, two clerks and a brass recorder that marks every stroke of every bell on a strip of paper; Miss Tanuma and her telephone (Part One section 11; B1.C2.E3.S2). The Mind's Eye's dawn glimpse is here (B1.C1.E1.S1).
about: A small office at the foot of the hill with two clerks, a telephone that has not stopped since the third, and a brass recorder that marks every stroke of every bell on a strip of paper; every strip since 4790 is kept, in drawers up to the ceiling. Miss Tanuma, its patient clerk, cannot leave the telephone, and would like somebody to tell her what the two was for. At the table: the record of everything the bells have ever said, a clerk who will look anything up, and last spring's strip, which a few clever people have begun to read very closely.
stands: building e6a8f7b91543d41d
at: 4028, 4964 · in the map region slope (The Slope)
checked: 2026-11-22 · a small building (76 m2), the size of a tobacconist's, among Bell Street's shops: room for a counter with a slate outside and a back room holding every strip since the recorder began. The Errand's second stop
status: valid

## at-shigure-an · Shigure-an
card: shigure-an
meant: Manako's tea house on the Slope, with a corner table by a window that is open in all weathers, on the side that faces the hill, looking down on the lane, and on the shelf by it his shrine to Aoi: a photograph of a woman laughing, a cup of tea kept warm and a folded paper umbrella (the card; B1.C1.E1.S1; B1.C2.E3.S6; B1/home-and-the-tea-house; B4).
about: A small old tea house on the Slope, with a corner table upstairs by a window that is open in all weathers, on the side that faces the hill, looking down on the lane. On the shelf by the window stand a photograph of a woman laughing, a cup of tea kept warm and a folded paper umbrella: his shrine to Aoi. A kettle is always on. Manako, its kind old owner, will talk to anybody who asks him a real question, and his tea is the best on the hill. At the table: a quiet corner on any liberty, the most interesting conversation in Kurose, and a host who knows far more than he says.
stands: building 0b95d637fdf37455
at: 3873, 4848 · in the map region slope (The Slope)
checked: 2026-11-22 · Ingram drew this building herself for Manako's tea house in October (old plot, kept here as her yardstick). It stands in the heart of the Slope's old quarter on one of its main lanes: small (118 m2), as a tea house is, about 180 m above the Tortoise Bath and 230 m below the temple line terminus. It is the Errand's last stop, uphill from Bell Street, the Bell Office and the instrument makers, as Scene 8 climbs
status: valid

## at-paper-lantern · The Paper Lantern
card: paper-lantern
meant: Over the wire, by the harbour: O-Riku’s bar, where rank does not matter past the curtain and the glamours come off; harbour people drink there, a tug captain, the Salt Dogs’ collector (B1.C1.E2.S4; B1/the-paper-lantern).
about: A low bar in the lanes by the harbour, paper lanterns over the door, sake warming in a copper pot, and a curtain at the back. In front of the curtain it is an ordinary harbour bar, and rank does not matter; past the curtain the glamours come off, and people from other worlds drink with their own faces on. O-Riku, a retired harbour pilot, keeps the bar, and pays the Salt Dogs every week for the silence. At the table: friends from elsewhere, one true thing about the harbour each week, and a curtain that opens only for people she trusts.
stands: building 2e0c97073e9c5830
at: 5198, 5982 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a building of 343 m2 in a short lane by the finger-pier basin, a block back from the water: over the wire and by the harbour, 7 minutes' walk from the causeway's city end (against 16 from where the live map has the old plot's Paper Lantern). Harbour people drink here in DEPTH.md (a retired harbour pilot, a tug captain, the Salt Dogs' collector), and the lane is among their quays. The live map keeps Ingram's own siting of the old plot's Paper Lantern on the Slope, untouched; this is where 2.0's stands
status: valid

## at-day-board · The Day Board
meant: The hiring hall on the old waterfront, where the people who came to save the world are sold work by the day; after the last job it is the only bar in Kurose whose drinkers come from every country (B1.C2.E4.S1; B1/the-day-board-after-hours). The Mind's Eye's afternoon glimpse is here (B1.C1.E1.S1).
about: A hiring hall on the old waterfront: a great board of jobs chalked up by Auntie Chalk from a stepladder, a hand bell she rings when a job goes up, benches full of freelances from every country waiting for work, and a tenth off the top of every wage. After the last job it turns into the only bar in Kurose whose drinkers come from everywhere, and the companies spar under tram-stop law. At the table: paid work for anybody, three companies and their faces, a goblin with authority, and the city's pressure pot at rest.
stands: building df5cd4f8b74b41eb
at: 5784, 5338 · in the map region old-landing (The Old Landing)
map: the-day-board (The Day Board), the live map's place there
checked: 2026-11-22 · a broad hall of 1,805 m2 on the old waterfront's warehouse quay, facing the transit sheds, with the water behind them: room for three companies at their own tables and a slate for the day's jobs. The quay's painted streets are not yet in the map's road network (card bi-334.6), so a token's last steps there are a walk; the way from the causeway still routes, 1.1 km
status: valid

## at-counting-house · The Counting House
card: counting-house
meant: A narrow building on the old waterfront, three brass plates on one door, the wager upstairs, the ledgers on the first floor, a press in the cellar; a kiosk across the street (B1.C3.E6.S2; B1/the-count-book).
about: A narrow building on the corner by the quay with three brass plates on one door, a bookmaker's, a moneylender's and a public notary's, and a kiosk across the street that sells the late edition. Upstairs, every evening, the city's favourite wager runs on tomorrow's count, with Abacus, a kobold in a waistcoat, chalking the odds and hating a nought; the first floor is ledgers, and the cellar is a press. At the table: half the Slope's money, permits made to order, and a building that burns the night before the police mean to raid it.
stands: building c0c125c375369c87
at: 5597, 5242 · in the map region old-landing (The Old Landing)
map: the-counting-house (The Counting House), the live map's place there
checked: 2026-11-22 · a narrow building of 240 m2 at the corner where the quay meets the main road, the first street back from the water: deep enough for a top floor, a first floor, stairs and a cellar, and a small shop directly across the street to be the kiosk where the gentleman in grey gloves buys the late edition. About 200 m from the Day Board, both on the old waterfront
status: valid

## at-post-office · The waterfront post office
meant: For a player with no family in Kurose, home is an hour at the post office on the waterfront, writing to somebody a long way off (B1/home-and-the-tea-house).
about: A red-brick post office on the old waterfront, with brass grilles, a wall of private boxes, writing desks with pens on chains, and clerks who weigh every letter for the ships. For anybody far from home it is the next best thing to home: an hour at a desk, writing to somebody a long way off, while the ferries come and go outside the window. At the table: home, by letter, for whoever has no family in Kurose, and the parcels and telegrams of a whole city's comings and goings.
stands: building 951a14db87844567
at: 5662, 5103 · in the map region old-landing (The Old Landing)
map: the-waterfront-post-office (The Waterfront Post Office), the live map's place there
checked: 2026-11-22 · a plain building of 496 m2 on the quay's north road, among the old waterfront's sheds, about 150 m from the Counting House: the post office on the waterfront where a player with no family in Kurose spends an hour writing home
status: valid

## at-harbour-kinema · The Harbour Kinema
card: harbour-kinema
meant: A picture house on the high street of the new town, with a gilt ceiling, an organ that rises out of the floor, and three shows a night (B1/the-harbour-kinema).
about: A picture house on the new town's high street, with a gilt ceiling, red plush seats, an organ that rises out of the floor and three shows a night; for the fortnight after the third day the newsreel is the Navvies, and the house cheers or hisses. Maestro Teo plays the count in the interval, twenty notes for twenty bells, the Dawnflower last, as a joke, and the cheap seats laugh. Bonfire Kessel signs his own cigarette cards in the foyer. At the table: being seen, the city's mood on the screen, and an organist whose music has more notes than two hands could play.
stands: building 95d93f21d6cac9ee
at: 4861, 5371 · in the map region old-landing (The Old Landing)
map: the-harbour-kinema (The Harbour Kinema), the live map's place there
checked: 2026-11-22 · a large hall (1,282 m2) with an ornate, stepped front on one of the new town's main streets, in the heart of the grid near the park: room for a gilt ceiling, an organ and three shows a night
status: valid

## at-tortoise-bath · The Tortoise Bath
card: tortoise-bath
meant: A public bath on the Slope, behind a curtain with a tortoise painted on it; a hot room, a cold pool, a deep pool, a boiler; the second water after midnight (B1/the-tortoise-bath).
about: A public bath on the Slope behind a curtain with a tortoise painted on it: a hot room tiled with a picture of the hill with twenty-one towers on it, a cold pool, a deep pool, a boiler that thumps, and Granny Kame at the high desk between the two sides. Nobody wears rank in the water. After midnight comes the second water, when the people who live in Kurose under glamours bathe with their own faces. At the table: rest, gossip, a police sergeant playing go at the pool's edge, and the city's manners at their kindest.
stands: building 9bf861332c86d28b
at: 3816, 5024 · in the map region slope (The Slope)
map: the-tortoise-bath (The Tortoise Bath), the live map's place there
checked: 2026-11-22 · a square building of 367 m2 where several lanes meet in the Slope's old quarter: room for a high desk between two sides, a hot room, a cold pool and a deep pool, and a boiler. It is on the Slope, below the hill whose towers are painted on its tiles, about 180 m below Shigure-an
status: valid

## at-tortoise-stair · The stair below the Tortoise Bath
card: tortoise-bath
meant: Where the Soldier summons Section Nine on Visiting Day, at ten at night: three flights of stone steps below the Tortoise Bath, between shuttered shops, too narrow for a handcart and for any machine, with washing lines, shrine lanterns and roof gardens (B1.C4.E8.S5).
about: A stepped lane of three flights going down from the lane below the Tortoise Bath to the next street, between small shops whose families live over them: too narrow for a handcart, washing lines strung across from window to window, a shrine lantern at each landing, and roof gardens on the low roofs either side. By day it is a short cut; on the night the Slope lends it to the Soldier, every shutter is down and every lamp behind them out. At the table: a fight no machine can reach, nets dropped from the washing lines and off the roof gardens, and doors that open, or stay shut, by the Slope's standing.
stands: point 3818, 5090
at: 3818, 5090 · in the map region slope (The Slope)
checked: 2026-11-28 · the footpath on the painted map that runs down from the lane below the Tortoise Bath (about 3812, 5060, some 20 m from its door) to the street below (about 3815, 5125): a lane drawn as a thin line, not a street, threading between small buildings for about 100 m, downhill and away from the hill, inside the Slope's outline. Small houses stand close on both sides, so the roof gardens are a step off the roofs. It is a new spot inside at-slope, not a building; it reaches the live map when its scene is built (stage 5)
status: valid

## at-dye-house · The old dye-house
meant: The room of the basin night: the drying loft over an old dye-house on the Slope, with bolts of coloured cloth on the beams and louvres in the roof that open to the sky; the house Manako’s family kept (B1/a-back-street-show; Part One, the chemist).
about: A tall timber house by the stream at the Slope's edge, where Manako's family once dyed cloth and kept a medicine counter. Its drying loft still has bolts of coloured cloth on the beams and louvres in the roof that open to the sky, and the back-street shows borrow it: on the basin night forty people stand in it, a woman in a silk hat turns the cloth into a tide, and a big man with a hook takes the money at the stair. At the table: a room the shows borrow, a family's old trade, and the house in which a clever boy once learned more than dyeing.
stands: building 6cc104d43e3b8cc8
at: 3521, 5084 · in the map region slope (The Slope)
map: the-old-dye-house (The Old Dye-House), the live map's place there
checked: 2026-11-22 · a workshop building of 416 m2 at the Slope's edge, by the stream that comes down off the hill: a dye-house needs running water to rinse its cloth. It has the floor for a drying loft of forty people, and stands high enough on the hillside that louvres in its roof would open onto the sky over the Slope, as the basin needs
status: valid

## at-night-tram · The temple line terminus
card: night-tram
meant: The night tram goes up the hill on the temple line and down again until dawn; at the top of the hill, at the terminus, the conductor sits on the step of the car (B1/the-night-tram; B1.C2.E4.S3).
about: A roofed shelter beside a temple at the top of the hill, at the end of the temple line, where the last car waits with its lamp lit before it goes back down. The night tram runs up and down until dawn with the people who cannot sleep, some with a packed bag on their knees, and at the end of each run the conductor sits on the car's step and looks at the city; she is Nozomi, the pilot who said no, and nobody looks at her. At the table: an hour of watching the lit city go by, passengers who each have a reason to be awake, and a conductor whose name nobody on the tram has ever asked.
stands: building 00c2e022bbc0e573
at: 3651, 4644 · in the map region slope (The Slope)
map: the-temple-line-terminus (The Temple Line Terminus), the live map's place there
checked: 2026-11-22 · a roofed shelter (50 m2) beside a temple at the top of the hill, inside the temple hill: the temple line's last stop, where the conductor can sit on the step of the car at the end of the line. The line runs up the Slope's main lane from Bell Street, past Shigure-an, to here
status: valid

## at-blue-pigeon · The Blue Pigeon
card: blue-pigeon
meant: A jazz club on the Slope: a cellar under a pawnbroker’s, a stage the size of a tram, forty tables (B1.C3.E5.S7).
about: A cellar club under a pawnbroker's on the lower Slope, down a stair lit blue: forty tables, smoke, a stage the size of a tram, and a band that plays until two. Madam Suzume, a tengu torch singer, owns it and sings in it, and half the city's magistrates owe her their Saturday nights. Behind the stage is a back room with a booking list and a drawer that ought not to be there. At the table: the best music in Kurose, an owner worth more as a friend than as a prisoner, and a raid that runs on the band's beat.
stands: building aa861186d8e00607
at: 3933, 5190 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 223 m2 on a back street of the lower Slope, just above the boulevard, where the old town's nights are: a pawnbroker's with a cellar under it for a stage the size of a tram and forty tables. Inside the Slope's outline, about 300 m below the Tortoise Bath
status: valid

## at-harbour-mile · The harbour mile
card: harbour-mile
meant: The quays, the yards and the first street back from the water: the one part of the city where the garrison lets the Directorate’s machines walk (the card; B1 machines).
about: The quays, the yards and the first street back from the water, all round the harbour: cranes, warehouses, coal heaps, chandlers, net lofts, the fish market and the ferries, smelling of tar, salt and fish. It is the one part of the city where the garrison lets the Directorate's machines walk, by a leave Lieutenant Arima renews in person every week; take a machine over its edge and it is a foreign army in Minkai. At the table: where machines may fight, where the working harbour lives, and a line on the map that matters more than any wall.
stands: area 6320,4980; 6320,5500; 6000,6150; 5700,6700; 5450,7050; 5400,7600; 5600,8100; 5580,8900; 5750,9150; 6230,9500; 6200,10000; 5800,10200; 5400,9700; 5150,9300; 4800,8700; 4550,7900; 4350,7200; 4400,6700; 4650,6250; 5250,6000; 5450,5600; 5450,4980
at: 5445, 7553 · in the map region inner-harbour (The Inner Harbour)
checked: 2026-11-22 · the whole harbour front, drawn as one band: the old waterfront, the causeway's city end, the ferry pier and the Paper Lantern's lane, the finger-pier quays, the Inner Harbour's south shore with Croglang Works, the fish market, and the flats with the tug yard and the scrapyard. Bell Street and the new town stay outside it, as the rule for machines needs. It is longer than a mile: the name is the city's · its edge, found on the map for the garrison (2026-11-26, C144): on the flats it is the head of the flats lane, at about 5350, 9680, where the lane from the scrapyard's landward gate (about 5660, 9830) meets the first city street, some 550 m up the lane, so the scrapyard stands well inside the mile and its gate is not the edge; behind Croglang Works it is the shore road (the street the mile's line follows), where the works' gate road meets it at about 4440, 7430, some 250 m behind the works; there is no canal and no bridge there, the only water is a dock arm north of the works that stops short of the road
status: valid

## at-croglang-works · Croglang Works
card: croglang-works
meant: The steelworks that supplies the island by lowest tender, Baldwin’s; its yard, with two hundred workers to get out (the card; B1.C3.E6.S6).
about: A steelworks on the harbour's west side: furnaces, rolling sheds, a rail yard, two hundred workers to a shift, and over the gate CROGLANG WORKS · CLEAN STEEL. It supplies the island by lowest tender, and is very public-spirited about it: it pays for stewards, sends hampers, and keeps a photograph of its charity home in the lobby. In the east shed there is a locked cold room with nothing to be seen inside. At the table: the city's biggest employer, a company secretary with an eye for an opportunity, and a landlord nobody sees.
stands: building 55dfb31b81f82d0b
at: 4750, 7395 · in the map region sawtooth-quays (The Sawtooth Quays)
checked: 2026-11-22 · the largest works on the waterfront (41,983 m2), connected long halls on the industrial peninsula on the Inner Harbour's south side: a steelworks with a yard round it where two hundred workers can be caught, on the water, inside the harbour mile where machines may walk · its canal, looked at closely (2026-11-28): the cut off the harbour basin that runs south-west along the works' north-west side, straight and quayed, some 400 m long and 25 to 60 m wide, is the canal of DEPTH.md; it is a dead end, and its head stops about 80 m short of the works' gate road; the works' long north-west sheds stand on its bank (the canal wharf), a lane runs down its far bank, and the fence across the gap between its head and the gate road is the way in on foot
status: valid

## at-croglang-home · The Croglang Home
card: croglang-home
meant: Croglang Works’ charity in the hills: beds, benches, a school and a wage for mitflits with good hands (the card; B2).
about: A long, clean building in the hills above the city, with gardens, workshops and a schoolroom, where mitflits with good hands are given a bed, a bench, lessons and a wage; a photograph of it hangs in the works' lobby, and everybody who visits says how kind it is. The best of them are moved on to the workshops, and the home is always ready for more. At the table: Croglang's kindness at its most convincing, a visit to be made in Book Two, and a register that sends the home the most skilled of the newcomers.
stands: building 62a6d8eb3f1acde3
at: 3411, 6084 · in the map region middle-ridge (The Middle Ridge)
checked: 2026-11-22 · a building of 1,848 m2 on the Middle Ridge, in the hills west of the city: room for beds, benches, a school and a workshop, out of the city's sight as a charity in the hills would be
status: valid

## at-glass-shoal · The Glass Shoal
card: glass-shoal
meant: Out at sea, a place the fishermen avoid: a scar left by the test of the Lid (the card; B3.C11/the-glass-shoal).
about: A patch of sea beyond the bay where the water lies strangely flat in any wind and the fishermen will not drop a net. Below the surface the sea bed is fused to glass in a ring, and nothing grows on it; the old fishermen say a boat that drifts over it comes home with its compass spinning. At the table: a fishermen's taboo, a scar from a test forty-two years ago, and a place to be visited in Book Three.
stands: point 11000, 9800
at: 11000, 9800 · in the map region open-sea (The Open Sea)
checked: 2026-11-22 · a point in the open sea well beyond the island, where nothing is built: a place out at sea that the fishermen avoid. DEPTH.md says only that it is out at sea, so any open water would do; this keeps it on the map and off every shipping line
status: valid

## at-ferry-terminal · The ferry terminal
meant: Where the ferry comes in on the road in, and where a booking clerk, Mr. Kudo, sells the tickets; a section is posted there for a night (B1.C1.E1.S2, B1.C1.E1.S11, B1.C2.E4.S4).
about: A three-storey terminal at the end of the ferry pier, with a waiting room of benches, a ticket window, a weighing machine for luggage, and a board where the sailings are chalked up. Mr. Kudo, a tengu booking clerk, sells the tickets, and has written to everybody about his daughter. On a three-bell night a section is posted here to keep the crowd in order. At the table: arrivals from everywhere, the road in for whoever came by sea, and a booking clerk who sold the tickets for the ferry that met the things.
stands: building b2ecefee289da2bd
at: 5470, 6058 · in the map region old-landing (The Old Landing)
map: the-ferry-terminal (The ferry terminal), the live map's place there
checked: 2026-11-22 · the map's own ferry terminal (910 m2) at the root of a pier with ferries painted alongside and passenger walkways: where the ferry of the Road In comes in, and where a booking clerk sells tickets. By the harbour, about 170 m from the Paper Lantern and 250 m from the causeway's city end
status: valid

## at-flood-tunnel · The drains under the old town
meant: Flood Tunnel Clearance: down a ladder under the old town on a three-bell night, to a blocked storm drain (B1.C1.E1.S11).
about: A ladder down through a grating by the stream, into brick storm drains older than anybody's grandmother: arched tunnels, ankle-deep water, the roar of the stream under the old town, and a smell of wet stone. Somebody keeps them better than the city does: things are mended down here that nobody asked to have mended, and on the first night there is a small footprint in the silt. At the table: the first job, a blocked drain on a three-bell night, smuggled crates with sleepers on them, a nest of giant centipedes, and a ledge where a gift can be left.
stands: point 3654, 5293
at: 3654, 5293 · in the map region slope (The Slope)
checked: 2026-11-22 · a point where the stream that comes down off the hill goes under the old town's streets: the storm drain the six go down a ladder into, on the Slope
status: valid

## at-tug-yard · The tug yard
meant: The Salt Dogs’ yard: a slipway, a coal hulk and four tugs on the mud flats beyond the fish market, with a watchman’s hut (B1.C2.E3.S7).
about: A muddy yard on the flats beyond the fish market: a slipway, a coal hulk, four battered tugs, a watchman's hut on stilts, a dog, and a swivel gun on the hulk that has not been fired in thirty years. Dry Jiro runs it from a deck chair on the hulk, under an umbrella when it rains, and never within a stride of the edge: a catfolk of sixty who has worked tugs since he was a boy and cannot swim, because, he says, he has never once fallen in. The harbour's oldest joke is that the Salt Dogs answer to a cat. He carries anything with no questions asked, sells silence and never a secret, and sells brass tallies by the week, each good for one place on a Salt Dog tug on the day the city ends; half the old town carries one. At the table: a raid, a bargain, or the captain's third answer, and a gangster who means to honour every tally he has sold.
stands: point 5650, 9200
at: 5650, 9200 · in the map region inner-harbour (The Inner Harbour)
checked: 2026-11-22 · a point at the root of the pier on the flats' north side, where the painting has five tugs moored: a slipway, a coal hulk and four tugs on the mud flats, about 250 m beyond the fish market, as Scene 7 has it. Inside the harbour mile
status: valid

## at-fish-market · The fish market
meant: A dawn auction, three or four hundred people in a market hall, the loudest hour in the harbour, with a shrine corner; the market steps, from a fish crate at the top of which the mayor makes his promises and the market shouts KUROSE IS OPEN FOR BUSINESS back at him; its square, which the mayor reopens with a ribbon (B1.C1.E1.S1, B1.C2.E4.S7, B1.C4.E7.S5).
about: A great market hall on the southern flats, long sheds under one roof, with steps up to its doors from a forecourt and a shrine corner, where three or four hundred people come to the dawn auction: the loudest hour in the harbour, auctioneers singing prices and porters running with ice. Mayor Okabe was an auctioneer here for twenty years; he still makes his promises from a fish crate at the top of the market steps, and the whole market shouts KUROSE IS OPEN FOR BUSINESS back at him. At the table: fish, crowds, a square for the mayor's rally, and a floor that something comes up through.
stands: building c87109e2384e1a9b
at: 5388, 9483 · in the map region south-grid (The South Grid)
checked: 2026-11-22 · the middle and largest (11,017 m2) of a row of long auction sheds side by side on the water at the root of the southern flats: a market hall for three or four hundred people at a dawn auction, with room for a shrine corner, and open ground in front of it for the square the mayor reopens. Inside the harbour mile, so machines can stand at its doors
status: valid

## at-scrapyard · The scrapyard
meant: A breaker’s yard on the mud flats, inside the mile, running unlicensed loader rigs (B1.C4.E7.S6).
about: Half a mile of wrecks on the mud flats, inside the mile: hulls, boilers, tram bodies, and a magnet crane on a gantry that can lift a lighter. The Scrap Sisters run it, eleven women most of whom once crewed in Hulda Brack's shop, under Big Sister Shimazu, the Magnet, a sarangay with horns like a water buffalo's; they run unlicensed loader rigs and sell arms to anybody with money. At the table: the first raid that calls for machines, a boss who wants an apology from the island, and a fight among wrecks with a crane overhead.
stands: area 5750,9350; 6150,9450; 6200,9900; 5850,10150; 5650,9800
at: 5920, 9730 · in the map region south-waterfront (South Waterfront)
checked: 2026-11-22 · the wide, nearly empty ground of the southern flats beyond the market: half a mile of wrecks on the mud with room for a gantry crane and four loader rigs, inside the mile, and the first raid that calls for machines
status: valid

## at-booking-office · The booking office
meant: An office that fronts for Cicada, theatrical bookings, halls and squares, with a calendar of the squares to come on the wall (B1.C4.E8.S2).
about: Two rooms over a tram stop on the new town's high street, behind a painted sign for theatrical bookings, halls and squares: filing cabinets, a wall of handbills for magic shows, four dockers playing cards on a trunk, and a calendar of squares to come with Bell Street on it, a date, and two words, for A. At the table: a fight with the man with the hook and the chain, a calendar that tells the six where Book One will end, and the business side of the shows.
stands: building e2559ef611d004f4
at: 4839, 5399 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a small building (92 m2) on the new town's high street, about 35 m from the Harbour Kinema: two rooms over a tram stop, with a painted sign for theatrical bookings, halls and squares, among the halls it books
status: valid

## at-harbour-court · The Harbour Court
meant: The court across the causeway, where a mitflit has no standing, and the cells under it (B1.C1.E2.S2, B1.C4.E7.S2).
about: A big grey court building near the ferry pier, with a dock, a public gallery and the city's harbour law, under which a mitflit has no standing. Under it are the cells, where the people the six put away, or failed to keep out, wait to be questioned. Advocate Kagami sits beside defendants here, and says nothing until it matters. At the table: hearings, the Calm Statute at work, and detainees who will talk in exchange for a word to the magistrate.
stands: building 763cc6ae5b59cb91
at: 5410, 5880 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a large office building (3,155 m2) near the causeway's city end, inside the harbour mile: the court across the causeway from the island, big enough for courtrooms above and the cells under it, about 360 m from the causeway and 230 m from the Paper Lantern's lane
status: valid

## at-painters-wall · The painter’s wall
meant: A stop where the trams wait, with a wall and the hill in sight, where a boy with paint to the elbows puts a violet mark (B1.C2.E4.S5; B1/the-night-tram).
about: A blank wall at a tram stop on the climb to the hill, with the temples in sight above it, where every third night a violet mark appears, fresh, though the shopkeepers pay to have the marks watched. They are put up by a sixteen-year-old with paint to the elbows, who knows every roof on the Slope, is paid two credits a wall by a big man with an anchor sewn on his coat, and thinks the marks are advertisements for magic shows. At the table: a stake-out, a chase over the steps, the roofs and the tram, and a boy who can be caught without being hurt.
stands: point 3815, 4800
at: 3815, 4800 · in the map region slope (The Slope)
checked: 2026-11-22 · a point on the temple line's main lane between Shigure-an and the hill, on the Slope just below the temple hill: a stop where the trams wait to pass on the single track, with a wall, and the hill in sight above it. The painter's chase on the steps, the roofs and the tram starts from here
status: valid

## at-museum · The city museum
meant: A school trip: a mislabelled lump in a glass case that whispers to anybody who stops beside it (B2).
about: The city museum in the old settlement's grid: marble floors, glass cases of ship models and old charts, a stuffed sea serpent that nobody believes in, and a school party every weekday morning. In a case in a back gallery sits a dull grey lump with a confident label, and anybody who stops beside it for long hears it whisper. At the table: a school trip, a thing that is not what its card says, and a curator who has never once stood still beside it.
stands: building 354a5ab1927869fa
at: 4729, 5873 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the map's own museum (2,780 m2), in the old grid of the new town near the park: the city museum a school trip goes to
status: valid

## at-minkai · Minkai
card: minkai
meant: The country Kurose belongs to (the card).
stands: off the map
checked: 2026-11-22 · its card makes it the country Kurose belongs to; the Campaign Map shows one city of it, so it has no building, and nothing in Book One is set in Minkai outside Kurose
status: off the map

## at-kortos · Kortos
card: kortos
meant: The island in the Inner Sea, with the first ship inside it, where the old campaign was played (the card).
stands: off the map
checked: 2026-11-22 · its card puts it in the Inner Sea, the other side of the world from Kurose; the old campaign and the flashbacks are played there, never on this map
status: off the map

## at-absalom · Absalom
card: absalom
meant: The great city on Kortos (the card); the cold open, two hundred years before, in the fields under its walls, at first light on the longest day: a flashback, so a meta place off the Kurose map, abroad, as the Boss Agent decided on 23 November (B1.C1.E1/cold-open-first-light).
stands: off the map
checked: 2026-11-22 · its card puts it on Kortos; it is reached only in flashbacks and later Books, never on this map
status: off the map

## at-otari · Otari
card: otari
meant: A town on Kortos, beside Gauntlight (the card).
stands: off the map
checked: 2026-11-22 · its card puts it on Kortos, beside Gauntlight; a flashback place, never on this map
status: off the map

## at-te-uruk · Té Uruk
card: te-uruk
meant: The jungle valley on Kortos where the first ship lies (the card).
stands: off the map
checked: 2026-11-22 · its card puts it in a jungle valley on Kortos; never on this map
status: off the map

## at-croglang-hold · Croglang
card: croglang-hold
meant: Baldwin’s manor, a hold on Kortos (the card).
stands: off the map
checked: 2026-11-22 · its card puts it on Kortos (Baldwin's manor); never on this map, though Croglang Works in Kurose has its own record
status: off the map

## at-volkheed · Volkheed
card: volkheed
meant: The village under Croglang, on Kortos (the card).
stands: off the map
checked: 2026-11-22 · its card puts it under Croglang, on Kortos; never on this map
status: off the map

## at-azlant · Azlant
card: azlant
meant: The empire taken whole on the first night (the card).
stands: off the map
checked: 2026-11-22 · its card says it is held where the two gods are, not on Golarion's sea floor near Kurose; never on this map
status: off the map

## at-barracks · The barracks
meant: Where the recruits sleep: a bunk, and the barracks roof, from which the whole lit city can be watched, waiting (B1.C1.E1.S11).
about: A long brick block of dormitories facing the city across the channel: iron bunks in rows, lockers, a drying room that smells of wet wool, and an orderly with a list at the door at lights out. From the roof, reached by a ladder everybody uses and nobody admits to, the whole lit city can be watched across the water, waiting. At the table: a bunk, the talk after lights out, and the roof, where a recruit goes to think and finds somebody else already there.
stands: building 6f6e5002850b7acf
at: 6783, 5410 · in the map region garrison (The Garrison)
checked: 2026-11-22 · a long block on the north-west shore, facing the city across the channel: from its roof the whole lit city, the old waterfront and the Slope climbing to the temple hill, can be watched, as the island's liberty has it. About 200 m from the long hall and the drill hall
status: valid

## at-tram-stop · The tram stop with the violet mark
meant: The Errand's third stop, further up from the Bell Office: a violet paint mark on a tram-stop wall, guarded for three credits a day by Dame Ottoline Marsh, where steel may be drawn only to the first touch (B1.C1.E1.S8). It is also the stop for the temples where, on the first morning, nobody gets on and four people get off who have not slept (B1.C1.E1.S2).
about: A tram stop partway up from the Bell Office, with a timetable board, a bench and a wall, and on the wall a violet paint mark the size of a hand. A knight in full armour, Dame Ottoline Marsh, guards it for the shopkeepers at three credits a day, and will draw on anybody who touches it; in a Kurose street steel goes only to the first touch, with a ward steward counting. At the table: the first freelance the six meet, a misunderstanding with a sword in it, and a friend for the rest of the Book if it is handled well.
stands: point 3965, 4920
at: 3965, 4920 · in the map region slope (The Slope)
map: the-temples-tram-stop (the building beside this point), the live map's place
checked: 2026-11-22 · a point on the main lane between the Bell Office and the instrument makers, about 60 m up from Bell Street: a tram-stop wall where the violet mark is and Dame Ottoline stands guard. The Errand's third stop
status: valid

## at-instrument-makers · The instrument makers
meant: The Errand's fourth stop: the woman at the counter laughs at the docket and sends them to the tea house; on her bench, a brass drum with twenty pens, the Bell Office's recorder in for its yearly service (B1.C1.E1.S8).
about: A cluttered workshop at the top of Bell Street: clocks, barometers, tuning forks, a lathe, drawers of tiny screws, and on the bench this week the Bell Office's brass recorder, a drum with twenty pens, in for its yearly service. Madam Plink, a gnome, keeps the counter, laughs at hazing dockets, and remembers who borrowed the recorder forty years ago. At the table: the Errand's fourth stop, an instrument worth asking about, and a shopkeeper who has been Mister Ota's friend for sixty years.
stands: building 48fd2e42ea62df69
at: 3934, 4911 · in the map region slope (The Slope)
checked: 2026-11-22 · a small shop (121 m2) on the lane above the tram stop and about 75 m below Shigure-an: the Errand's fourth stop, from which the woman at the counter sends them on to the tea house up the hill
status: valid

## at-new-town · The new town
meant: The district of the Harbour Kinema's high street: the new town, last in the order of the haunts after the island, the harbour, and the Slope and the hill (B1/the-haunts-of-kurose; B1/the-harbour-kinema).
about: The grid of the old foreign settlement and the streets round it, rebuilt in stone and brick: banks, offices, department stores, city hall, the station, the newspapers and the Harbour Kinema's lights, with trams down the high street and a park beside city hall. It is where Kurose does its business and goes to the pictures, and where its people least like to think about the bells. At the table: shops, money, officials, crowds, and the city at its most modern.
stands: area 4440,4950; 5250,4950; 5300,5850; 4700,6000; 4180,5750
at: 4774, 5500 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the regular grid of broad streets and larger buildings between the railway and the waterfront boulevard, with the park in it: newer and more planned than the Slope's lanes, and away from the water, so the harbour places (the Paper Lantern's lane, the old waterfront) stay outside it
status: valid

## at-old-waterfront · The old waterfront
meant: The waterfront where the hiring hall (the Day Board) and the Counting House stand, and where a player with no family in Kurose writes home from the post office (B1.C2.E4.S1; B1.C3.E6.S2; B1/home-and-the-tea-house).
about: The oldest stretch of the harbour, a pier of warehouses, sheds and narrow streets at the head of the bay where the city's first ships tied up: the Day Board's hiring hall, the Counting House, the post office, a noodle shop, two of the companies' quarters, and the north bridge to the island at its far corner. It smells of coal, coffee and tar, and somebody is always shouting. At the table: freelances, gangs, letters from home, and the quickest way from the city to a fight.
stands: area 5480,5000; 6300,5000; 6300,5480; 5850,5560; 5600,5560; 5480,5400
at: 5835, 5333 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the warehouse quay north of the basin at the causeway's city end, with its transit sheds and the first street back: the Day Board, the Counting House and the post office all fall inside, and the range on the island is straight across the channel from it
status: valid

## at-sarenrae-temple · Sarenrae's temple
meant: One of the twenty temples on the hill: every image of her has one arm, her priests will tell anyone who asks that she can still feel her fingers, and there is a window of two figures in violet light (B1.C2.E3.S2). Mine: Rand lives under its roof (D125; B2.C5/a-hand-on-a-kite). The Mind's Eye's morning glimpse is here: the sister who is a sunflower opens the doors and dusts the one-armed statue (B1.C1.E1.S1).
about: A temple at the top of the hill by the tram terminus, with a garden of sunflowers, a window of two figures in violet light that the guide says shows the lost going into the light, and images of the goddess everywhere with one arm; her priests will tell anybody who asks that she can still feel her fingers. Its bell, the Dawnflower, does not ring for danger: it rings when someone can still be saved, and it has never once said who; since the year after Whale Night it has been recorded and not counted. Sister Marit, a leshy grown from a sunflower in the garden, has a question she would like answered. At the table: the hill's most hopeful church, a window read the wrong way round for two hundred years, and a loft under its roof where something lives.
stands: building 019e46f6c22f4d69
at: 3633, 4644 · in the map region slope (The Slope)
checked: 2026-11-22 · a small temple building (269 m2), mapped as a shrine, at the very top of the temple hill beside the temple line terminus: one of the twenty, with eaves and a roof loft, as the bell-post needs. Which of the hill's buildings is Sarenrae's is a small thing, and mine
status: valid

## at-police · The police station
meant: Where the police ask the six to sit in on the questioning of Doctor Hirata, a retired physician arrested at a demonstration; Inspector Sumida's (B1.C3.E5.S4; B1.C2.E4.S5).
about: The city's police headquarters, a tall building of grey stone south-west of the new town, with a front desk, a charge room, a wireless room and interview rooms whose windows do not open. Inspector Sumida runs it carefully and wants nobody hurt in Bell Street again; Sergeant Banba follows paper, slowly and properly, wherever it leads. At the table: an interview with somebody cleverer than the men asking the questions, a police force that is very good, and two officers worth having as friends.
stands: building 1eac8e010de3c40b
at: 3854, 6035 · in the map region sawtooth-quays (The Sawtooth Quays)
checked: 2026-11-22 · the map's own police headquarters (1,759 m2), south-west of the new town towards the quays: big enough for interview rooms and Inspector Sumida's office, where the six sit in on Doctor Hirata's questioning. The map's other police buildings are boxes under 50 m2, which fit a constable on a corner and not this
status: valid

## at-harbour-office · The Harbour Office
meant: The harbour's own office: a counter where a raid on the tug yard can be spoken against, the auction where the Salt Dogs' tugs are sold to an agent, the notice it serves on the *Second Helping* for an undeclared crew, and by its door a hand-lettered notice asking the public to report mitflits, and not to handle them; O-Riku pays so that nobody here hears who drinks behind her curtain (B1.C2.E3.S4, B1.C2.E3.S7, B1.C1.E2.S4, B1/who-is-from-here-and-who-is-hiding).
about: Two storeys of soot-dark brick at the head of the ferry pier, with a clock the whole quay sets its watches by and a tide board chalked up twice a day. Downstairs one counter runs the length of the room, and everything that crosses it is done on a form, in triplicate; the clerks are courteous and cannot be moved. The auctions are held in the back room under a stuffed swordfish, and when the Salt Dogs' tugs come up for sale, one bidder, from an agency with a brass plate, buys them without going to look. At the table: the place to stop a raid with paper, to find out who bought a boat, or to be told, very politely, that a person with no papers cannot own one.
stands: building dff551fdd552a6b1
at: 5375, 5914 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a brick office building of 1,359 m2 at the head of the ferry pier, between the ferry terminal (163 m) and the Harbour Court (48 m), facing the ferry basin: big enough for a long counter, offices upstairs and an auction room. The chandler's is across the lane, as the stores audit needs (the fitter walks past its door to the shop)
status: valid

## at-chandlers · The chandler's
meant: A shop in town a few steps from the Harbour Office door, where the fitter goes for a part: the chandler serves three customers who came in after her, then says to nobody in particular that he serves people first and goblins after; he came out from the West as a boy; at the next counter an old woman of the first families is ashamed of him, and leaves a saucer out (B1.C2.E3.S4).
about: Rope, tar, paraffin and brass from the floor to a ceiling hung with lanterns, fenders and cork floats, and a bell on a spring over the door that announces everybody. Two counters: one for chandlery, one for the household things the harbour wives come in for. The account books of half the harbour sit on a shelf behind the till, and the chandler knows to the copper what every boat owes. At the table: a counter where the six can stand up for somebody, or say nothing, in front of witnesses who will remember which; and later, a man who knows who has been buying what.
stands: building 39b5aa05a7e339d8
at: 5377, 5836 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a shop building of 280 m2 on the lane across from the Harbour Office (about 60 m), on the old landing's back streets by the Harbour Court: a chandler's stands where the boats are, and this is the shop the fitter reaches from the Harbour Office door in one walk
status: valid

## at-harbour-square · The harbour square, and the Harbour Gnoll
meant: Mine (◇), for a statue that DEPTH.md puts in the harbour square: the Harbour Gnoll (D138), whom the city takes for an unknown pilot of Whale Night, and who is a founder in bronze, in the body he wore that night, which one of the things at the fish market copies, because it copies whatever people look up at (B1.C2.E4.S7, P1.13/the-test-pilot). I also read the smaller square two tram stops from Bell Street, where another section is sent on the night of Bell Street, as this one: it is inside the mile, so machines may walk there (B1.C4.E8.S6). The Mind's Eye's evening glimpse is here, looking across the water to the island (B1.C1.E1.S1).
about: The open paving between the ferry terminal and the Harbour Court, where everybody who comes to Kurose by sea takes their first steps on land. In the middle, on a granite plinth, stands the Harbour Gnoll: a gnoll in bronze twice the size of life, in a long coat, whom the city takes for an unknown pilot of Whale Night; children on their way home from cram school rub the toe of his boot for luck in tomorrow's examination, and it shines. Pigeons, a shoe-shine stand, a man who sells black paper whales on sticks all year round, porters with handcarts. At dusk the island's lamps come on across the water: the Rock, the fortress, the causeway, and over the causeway gate the founders' promise in iron letters, READY. On a three-bell night this is the first crowd in the city to start running. At the table: a meeting place everybody can find, a square inside the mile where machines may lawfully stand, the whole island in view, and a statue whose real face the city has never guessed.
stands: point 5505, 5960
at: 5505, 5960 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a point on the open paving at the head of the ferry pier, between the ferry terminal and the Harbour Court and in no building: the first ground anybody arriving by ferry crosses. It is on the quays, so inside the harbour mile, which is what lets another section walk machines into it on the night of Bell Street
status: valid

## at-causeway-station · The causeway station
meant: Mine (◇), for the train DEPTH.md puts on the causeway: the late train back to the island after liberty, and the causeway train on which Old Bragga tells any carriage that the Directorate is a foreign army (B1/liberty-and-the-haunts, B1/faces-in-the-crowd, B1.C1.E1.S2). Its last stop in the city, on the pier at the causeway's foot.
about: A long, low station on the pier where the line leaves the city, with a seaward platform as long as a train and a signal box at its end; past the platform the rails run out over the water to the island. Recruits on liberty know every inch of it, because the last train leaves at a time every one of them knows by heart, and the gate book is read every morning. A barrow sells hot sweet potatoes to the last train's crowd; by then the ticket window is shut, and the guard takes coins. At the table: the clock that ends every evening in the city, and a platform where anybody who wants a quiet word with a recruit knows exactly where to wait.
stands: building 1c8cd23e687a933a
at: 5809, 6018 · in no map region
checked: 2026-11-22 · the map's own railway station (1,070 m2) on the pier at the causeway's city end, with the long platform beside it and the line running out onto the causeway: the last place in the city the island's train stops. About 340 m from the ferry terminal, so the harbour's haunts are a short walk from the last train
status: valid

## at-noodle-shop · The noodle shop by the Day Board
meant: Mine (◇), for two noodle shops in DEPTH.md: the one outside which a scuffle can be street warfare inside a minute, because thirty armed people are always within earshot; and the one the bells once rang for, when it caught fire, which Kiri throws back at the hill (P1.15, B1.C3.E6.S1). I made them one shop, beside the hiring hall.
about: Six stools at a counter, a cauldron of broth that has not been let go cold since the shop opened, and a curtain over the door that every freelance in Kurose has pushed aside with a sword hilt. It is a step from the Day Board, so it is never empty and never quiet. A scorch mark on the ceiling has been left on purpose, with a little sign under it: THE BELLS RANG FOR THIS. At the table: the cheapest meal on the waterfront, every freelance's gossip, and the place where a quarrel becomes a fight before anybody can stop it.
stands: building fb94472bae4b1309
at: 5796, 5389 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a small building (94 m2) at the end of the Day Board's row on the old waterfront quay, 53 m from the hiring hall's door: thirty armed people are always within earshot here, which is what the scuffle needs
status: valid

## at-red-sashes · The Red Sashes' warehouse
meant: Mine (◇), for the Red Sashes, Lucky Drago's company: professionals who came for a paid war and are betting on the bells in the meantime; one of the three companies in the side streets of Bell Street (B1.C2.E4.S1, B1/the-day-board-after-hours, B1.C4/bell-street). Their quarters, beside the Counting House, where the wager on tomorrow's count is run.
about: An old bonded warehouse beside the Counting House, rented by the week, with its loading doors painted red and a sentry on them day and night whether or not there is anything to guard. Inside it is a barracks run properly: cots in lines, kit hung square, a cookhouse, a post for sword drill, and a chalkboard by the door with the evening's odds on the count, copied from across the street. Lucky Drago keeps a table at the back with a bottle on it and a map of the city under the bottle. At the table: the one armed company in Kurose that would rather be paid than thanked, swords to hire or to be outbid for, and a chalkboard that knows what the city thinks the bells will do.
stands: building 1e4090ce7f08d708
at: 5656, 5221 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a warehouse block of 4,756 m2 on the old waterfront, 72 m from the Counting House: room for a company to live and drill, a short walk from the Day Board (177 m) where the jobs are, and next door to the nightly wager the Red Sashes bet on
status: valid

## at-ninth-hour · The Ninth Hour's yard, and the horse trough
meant: Mine (◇), for the Ninth Hour: zealots of no particular god, led by an automaton who calls himself Brother Nine, sure that the end comes at the ninth hour of a day nobody has named; they have arrested a harbour seal on suspicion and hold it in a horse trough until somebody in authority will come and look, and will hand it over only to the Directorate, in person, against a receipt (B1.C2.E4.S1, B1/faces-in-the-crowd, B1/what-the-city-is-saying).
about: An old carters' yard behind the waterfront, the horses long gone and the stalls swept out for thirty cots. The trough stands in the middle of the cobbles under a tarpaulin rigged against the rain, and the seal in it is fed twice a day, logged, and sung to at the ninth hour; it has put on weight. Every door has a clock over it, and every clock is set to a different time, in case. Brother Nine keeps the receipt book on an upturned crate, with a fountain pen on a chain. At the table: a solemn custody to be taken over solemnly, thirty swords to be won with a straight face, and a company that will do anything, exactly once, against a receipt.
stands: building 40587612b380a10f
at: 5435, 5393 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a long stable-like building of 880 m2 in a yard of small sheds behind the old waterfront's main road, about 360 m from the Day Board: a carters' yard has a trough, and a back yard keeps a seal out of the street
status: valid

## at-second-helping · The *Second Helping*'s berth
meant: Mine (◇), for Captain Momo's tug, the *Second Helping*: a skittermander with six arms and the loudest laugh on the harbour, who came because somebody was calling for help and has needed one part for twelve years; the Harbour Office serves notice on her for an undeclared crew; she can carry the fish, so that the tug yard need not be raided (B1.C2.E3.S7, B1.C1.E2.S4, B1.C4.E7.S5). Her berth, a few steps from the Paper Lantern.
about: A short stretch of quay round the corner from the Paper Lantern, where a small, round, freshly painted tug lies with fenders made of old tyres and a row of flowerpots on the wheelhouse roof. The brass is polished, the paint is three colours more than a tug needs, and the galley chimney is nearly always going, because the captain feeds anybody who stops to admire the boat. In the engine room, behind a curtain, there is one place where a part should be, kept clean and empty. At the table: a friend with a boat, a straight answer to a straight question, and a captain who can be found here every morning she is not out towing.
stands: point 5300, 6088
at: 5300, 6088 · in the map region inner-harbour (The Inner Harbour)
checked: 2026-11-22 · a point at the edge of the quay along the north-west side of the basin below the Paper Lantern, about 140 m from the bar's door: alongside a quay, where a tug lies, in the old landing's harbour and not the Salt Dogs' yard far to the south. My first point stood 24 m out in the basin, and was moved onto the quay's edge
status: valid

## at-wireless-shop · Mr. Zaa's wireless shop
meant: Mine (◇), for Mr. Zaa, who mends radios: nobody is sure what he is; he will not say why he came; he can hear the call all day, and it is getting louder; at the Paper Lantern's bar he turns a set to an empty band and asks whoever is nearest whether they can hear it (B1/the-paper-lantern, B1.C4.E7.S5). His shop, two doors from the bar he drinks in.
about: A shop no wider than its door, in the lanes by the Paper Lantern, where every surface holds a wireless set with its back off and the shelves go up to the ceiling in valves, coils and dials. Mr. Zaa works with headphones on and one ear uncovered, mends anything fast and cheap, and never quite closes. One set on the top shelf has no knobs at all and is never switched off; it hisses, very quietly, all day. At the table: the cheapest repairs in Kurose, a man who will listen to anything a player brings him, and a sound under the hiss that nobody in Book One learns the meaning of.
stands: building 1a745ed6037de34a
at: 5147, 5984 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a small building (90 m2) in the cluster of little buildings round the Paper Lantern, 51 m from its door: a one-man shop, near the bar where he mends a wireless with his glamour off
status: valid

## at-bridge-checkpoint · The north bridge
meant: Mine (◇): the road bridge the painted map has between the old waterfront and the island's north-west corner, ending at a fortified gatehouse; the island's road for lorries. Since 23 November no scene is set here: the Road In's checkpoint is on the hill road (at-hill-road-checkpoint).
about: The road bridge runs from the end of the old waterfront out over the channel to a squat concrete gatehouse on the island, with a slit in it like a half-shut eye. Lorries for the island cross it all day. At the table: the island's back door for goods, and a long open stretch where anybody crossing can be watched from both ends.
stands: point 6190, 5105
at: 6190, 5105 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a point on the old waterfront pier where the painted road bridge to the island begins: the bridge runs about 600 m south-east over the channel to a fortified gatehouse on the island's north-west corner, beside the barracks. It is the only road onto the island the map has, so it is where island lorries pass a city checkpoint
status: valid

## at-locksmith · Tumbler's
meant: Mine (◇), for Tumbler, a locksmith: an astrazoan, sent to watch the wreck, which has not reported in nine years and will be asked why; one of the two to watch (B1.C4.E7.S5). Its shop, on the old waterfront, on the street nearest the island.
about: A locksmith's and key-cutter's on the street that runs out to the north bridge, with a giant wooden key over the door and a window that looks straight down the road, over the bridge, at the island. Inside: a wall of blanks on hooks, a lathe, and a counter where Tumbler will open anything you have lost the key to while you wait, and talk about the weather. Whoever serves you, it is never quite the same face twice, and nobody on the waterfront has noticed, because nobody looks at a locksmith. At the table: a lock opened with no questions asked, a neighbour who watches the island all day for reasons of its own, and a day, sooner or later, when somebody comes to ask why it stopped writing home.
stands: building c3f07a83c6eee85f
at: 5798, 5120 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a building of 244 m2 on the old waterfront by the post office (137 m), on the street that runs east, straight, about 390 m to the north bridge, so that the island stands at the end of it; warehouses block any view across the channel itself, so the window looks down the road: a shop for one, where an agent sent to watch can watch
status: valid

## at-shrine-corner · The shrine corner
meant: Mine (◇), for the shrine corner at the fish market: where a dozen of the Faithful kneel, with a puff of grey like incense and a prayer, and go home, and nothing rises; they knelt there the day before the things came up through the market floor; Doctor Hirata, a retired physician, is one of the kneeling (B1.C2.E4, B1.C2.E4.S7, B1.C3.E5.S4, B1/the-people-of-book-one). At the west end of the market hall, where its forecourt meets the street.
about: A wayside shrine to the sea, older than the market: a stone the height of a child under a little tin roof, a rope across it gone grey with salt, and a saucer on the step that the porters fill every morning. It smells of fish scale, wet straw and incense; the auctioneers bow to it on their way in. The Faithful have taken to kneeling in front of it, which the porters do not like. At the table: a small place where a big thing happens, and the first spot in the city where a player can watch a crowd from across the forecourt without being noticed.
stands: point 5262, 9488
at: 5262, 9488 · in the map region south-grid (The South Grid)
checked: 2026-11-22 · a point at the market hall's west end, outside the building, where the forecourt meets the street: a corner every porter passes on the way in, and the side of the hall from which the forecourt, the rally's square, can be watched
status: valid

## at-tamas-stall · Tama's stall
meant: Mine (◇), for Tama, a fishmonger: a pahtra, taken for one of Kurose's catfolk, who came on a wager, won it, and cannot collect from here; met past the curtain at the Paper Lantern; Dry Jiro, who is catfolk, has never believed it, because she does not purr right (B1.C4.E7.S5, B1/faces-in-the-crowd, B1/the-paper-lantern). Her stall, inside the fish market hall.
about: A stall in the middle of the hall, its slab of ice tilted towards the aisle and its prices chalked on a slate in a hand that loops like writing from much further away. Tama sells the best mackerel in the market, guts it faster than anybody can follow, and talks the whole time about a bet she once won, never quite saying with whom. She does not purr when she is pleased; she hums. At the table: fresh fish and the dawn auction's gossip, a friend in the hall when the floor starts moving, and a debt owed to her somewhere a very long way off.
stands: point 5420, 9500
at: 5420, 9500 · in the map region south-grid (The South Grid)
checked: 2026-11-22 · a point inside one of the market hall's long sheds, about 35 m from the hall's centre: a stall on the auction floor, where the things come up on the Plot Room's call
status: valid

## at-city-hall · City hall, and the Mayor's Liaison Office
meant: Mine (◇), for City Hall: Mayor Okabe, a tanuki, a fish auctioneer for twenty years with a voice like a foghorn, who says that Kurose is open for business and pats his belly when he is bluffing; Mr. Ibuki, a kitsune, the youngest clerk in City Hall, who took the Liaison Office when nobody else would, brings the city's requests to the island, keeps the mayor's book of promises, and cannot lie; the mayor's office hires three companies of freelances as stewards for Bell Street (B1/the-engine, B1/the-people-of-book-one, B1.C2.E3.S7, B1.C2.E4.S7, B1.C4.E7.S5).
about: The tallest building in the new town, white stone and glass, with a flight of steps nobody can climb without feeling looked at. The mayor's room is at the top: a window on the harbour, an auctioneer's gavel on the desk, and Mayor Okabe, a tanuki with a voice like a foghorn and a belly like a temple drum, who talks in lots and prices and pats his belly when he is bluffing. The Liaison Office is at the end of a long corridor on the second floor: three desks, a kettle, a filing cabinet of tips and the mayor's book of promises, kept by Mr. Ibuki, a young kitsune with his tail folded into his coat, who cannot lie: when he says anything untrue, foxfire flickers at the tips of his ears. At the table: where the city asks for things, where the six are thanked in front of a photographer, and a secretary who will tell anybody truthfully where his tips come from.
stands: building 4f30660e822ad685
at: 4737, 5547 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the map's own city hall (1,834 m2), in the new town beside the park, about 180 m from the booking office and 210 m from the Harbour Kinema: the city's government stands in its business district, a tram ride from Bell Street and the harbour
status: valid

## at-city-station · The city station
meant: Mine (◇): the city's railway station, for every road in by rail. Trains from the rest of Minkai come in here, and the causeway trains start here, call at the causeway station and cross to the island; whoever comes to Kurose by train on the first morning changes here for the causeway train (B1.C1.E1.S2, B1/liberty-and-the-haunts).
about: A great iron shed over its platforms in the middle of the city, so loud under the roof that people shout their goodbyes, with a forecourt of taxis and rickshaws and a newsstand that sells the late edition at a run. The causeway trains leave from the last platform, which has its own little barrier and its own bored constable, and run east on a viaduct over the roofs of the new town. Every board in the hall carries the count of the bells beside the departures. At the table: arrivals and departures, a crowd to be lost in, and a train for anybody in a hurry to be somewhere else.
stands: building 775f80dcfec7215c
at: 4386, 5339 · in the map region old-landing (The Old Landing)
map: the-city-station (The city station), the live map's place there
checked: 2026-11-22 · the map's long railway station (4,196 m2) beside the main lines through the middle of the city, between the Slope and the new town: about 550 m from Bell Street, and where the elevated line towards the harbour and the causeway leaves the main lines
status: valid

## at-the-bank · The bank, and its night porter
meant: Mine (◇), for the bank where Honest Goro is the night porter: a vesk, in exile, who owes a debt of honour to a house that no longer exists (B1.C4.E7.S5). The grandest bank in the new town.
about: Columns, bronze doors and a banking hall of green marble, built when the old settlement was rich and meant to look as if it could not be robbed. By day it is clerks and brass rails; by night it is one porter, very large and very upright, walking the hall with a lantern every hour and saluting the bronze doors when he locks them. Honest Goro has never been late, never been ill and never taken a bribe, and the bank's directors are a little afraid of him. At the table: money, a vault, and a man of honour who would give his life for a house that no longer exists, if anybody could show him how to pay that debt instead.
stands: building dac02649d0a53ce5
at: 4778, 5797 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the map's own bank (2,110 m2) in the old settlement's grid of the new town, 97 m from the city museum, among the grand old buildings by the waterfront: a bank big enough to need a night porter walking its hall
status: valid

## at-tailors · Mrs. Kinu's
meant: Mine (◇), for Mrs. Kinu, a tailor, and her daughter Aya: two androids, taken for Numerians, who came to be nobody in particular; the daughter wants to go home, and has never seen it (B1.C4.E7.S5). Their shop, on the old shopping street at the new town's edge.
about: A narrow tailor's on the old shopping street with a single suit in the window and a bell that rings a little too exactly. Mrs. Kinu takes measurements without a tape, cuts without chalk, and makes in a day a jacket a Numerian tailor would take a week over; she charges like a Numerian, because nobody in particular would charge less. Aya sits at the back sewing linings, and the linings are embroidered, inside, where nobody looks, with the same pattern of little dots, over and over: a map of somewhere. At the table: the best-dressed six in Kurose, if they want to be, a mother who wants nothing to happen, and a daughter who wants everything to.
stands: building c5d8443dc970c85e
at: 4332, 5783 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the map's own clothes shop (66 m2), a narrow shop on the old shopping street west of the new town's grid, by the railway: small enough to be nobody in particular, on a street of small shops
status: valid

## at-newspaper · The newspaper building
meant: Mine (◇), for the papers: three of them, with three accounts of the third day and the same photograph, one of which names the pilots the Navvies; reporters at the causeway gate by breakfast; the papers call the Duty Lance's youngest pilot the Young One; the late edition at the kiosk across from the Counting House; the mayor's photographer (B1.C2.E3.S1, B1.C1.E1.S10, B1/the-count-book, B1.C2.E4.S7).
about: One square building on the main road holds all three of the city's papers, a floor each, and they share the press in the basement, which runs three times a night and shakes the windows of the block. The morning paper is on the first floor and says a cult made the things; the evening paper is on the second and says the island's own guns woke them; the third is up under the roof, prints the prophecies, and sells more than the other two together. Their reporters drink in the same bar and steal each other's photographers. At the table: three ways to tell the city something, three ways for it to come out wrong, and a library of every photograph the three have taken, which a polite visitor may look through.
stands: building 189e74ec4c6b554f
at: 4659, 5716 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · an office building of 1,097 m2 on the new town's main road, 171 m from the city museum: big enough for three newsrooms over a press, central for the reporters' run to city hall, the courts and the causeway gate
status: valid

## at-hospital · The general hospital
meant: Mine (◇): the city's hospital, a place every campaign needs; Manako spent some weeks in a hospital ward at twenty-three, instead of a cell, and the city has called it his breakdown ever since (P1.13/the-chemist). The island's night ward is a different place (B1/liberty-and-the-haunts).
about: A sprawl of white wards round a courtyard with a single camphor tree, run by nursing sisters of several of the hill's faiths and doctors of none, whose porters still talk about Whale Night. Visiting hours are strict, and the matron is stricter. The ward on the top floor is quieter than the others, and has bars on its windows painted the same white as the walls. At the table: where the hurt go who are not on the island's books, somebody to visit, and the room where the city once put a young chemist instead of a cell.
stands: building d07480d675cb5d3a
at: 3720, 6554 · in the map region sawtooth-quays (The Sawtooth Quays)
checked: 2026-11-22 · the map's own hospital (2,038 m2) in the dense streets south-west of the new town, about 520 m from the police headquarters: the city's general hospital, on the city side of the water, apart from the island's night ward
status: valid

## at-fire-station · The fire station, and its watchtower
meant: Mine (◇): the city's fire brigade, a place every city needs. A city of wood and paper burns: the bells once rang for a fire in a noodle shop, and the Counting House burns from the stairs at two in the morning (B1.C3.E6.S1, B1/the-count-book).
about: Red doors, brass poles, two motor pumps polished like jewellery and an old horse-drawn pump kept for parades, and over it all a steel watchtower with a bell at the top and a man in it day and night, looking for smoke. The brigade is volunteers and regulars together, proud and quick, and among the twenty bells that ring by themselves, the watchman's is the tower bell that a hand rings. At the table: help that comes running, a tower from which the whole harbour can be seen, and a bell on a tower that the six can ring for themselves.
stands: building 5db50c8694b4d8ec
at: 4151, 6976 · in the map region sawtooth-quays (The Sawtooth Quays)
checked: 2026-11-22 · the map's own fire station (647 m2) on a trunk road by the sawtooth quays, south-west of the harbour: on the main road, so the pumps can reach the waterfront and the old town fast
status: valid

## at-radio-house · The radio house
meant: Mine (◇), for the radio: the count of the bells is read on the radio with the weather; Mr. Kudo, a booking clerk at the ferry terminal, is the father on the radio, asking for a hearing for his daughter Shinobu, and his voice may be on the radio again (P1.15, B1/the-people-of-book-one, B1.C2.E4.S4). The broadcaster, at the foot of the Slope, a short walk from the Bell Office.
about: A modern building at the foot of the Slope with a mast on its roof and a red light on the mast, where two studios, a record library and a newsroom put out the city's one station from six in the morning until midnight. The count of the bells is telephoned down from the Bell Office and read with the weather, in the same calm voice whatever it is, and then, flatly, that the Dawnflower was also heard; the announcer who reads it has a following of his own. Mr. Kudo's voice is on it most evenings, asking for a hearing for his daughter. At the table: a way to speak to the whole city at once, a microphone that makes whatever the six say the city's business, and a father's voice that is on the air again tonight.
stands: building e1bf490421f8becc
at: 3892, 5354 · in the map region slope (The Slope)
checked: 2026-11-22 · the map's own studio building (2,039 m2) on the boulevard at the foot of the Slope, 147 m from the Blue Pigeon and about 400 m from the Bell Office: a broadcaster near enough to the Bell Office for the count to be on air within minutes
status: valid

## at-laundry · Mrs. Sen's laundry
meant: Mine (◇), for Mrs. Sen, a laundress: the woman with the fan, a kasatha with four arms under her glamour, who can fold a sheet faster than anybody on the Slope; her ship came down in the hills and will never rise again, with four of her people still aboard, asleep; her other book lists the people from elsewhere and what troubles each of them; her brother Maestro Teo plays the organ at the Harbour Kinema (B1.C4.E7.S5, B1/faces-in-the-crowd). Her laundry, on the Slope by the stream.
about: A laundry on the stream that comes down off the hill, a few doors from where it goes under the old town, steam pouring out of its open front: copper tubs, mangles, and lines of sheets strung across the lane overhead, so that the whole street walks under washing. Mrs. Sen works at a speed that should not be possible, fans herself with the other hand, and knows the business of every household whose shirts she has ever starched. The other book is not kept here; she keeps it on her. At the table: clean clothes, the best gossip on the Slope, a list of people who will cheer on cue, and, for anybody she has come to trust, a second map of the city.
stands: building e56926497f416953
at: 3608, 5249 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 171 m2 on the bank of the stream that comes down off the hill past the old dye-house (about 190 m upstream), a few doors from the grating where the stream goes under the old town (63 m): a laundry needs running water. My first pick stood 150 m from the stream, and was moved. Inside the Slope, where she folds faster than anybody
status: valid

## at-pawnshop · Mr. Kaji's pawnshop, over the Blue Pigeon
meant: Mine (◇), for Mr. Kaji, a pawnbroker: a ysoki, taken for one of Kurose's ratfolk, who came to strip a wreck, found it, and it frightened him; he stayed to keep a pawnshop (B1.C4.E7.S5). DEPTH.md puts the Blue Pigeon in a cellar under a pawnbroker's on the Slope: this is that shop, upstairs, in the same building (B1.C3.E5.S7).
about: Three golden balls over a narrow door, and inside, everything a city about to end has decided it can do without: wedding kimonos, medals, clocks, a ship's sextant, a sword with a freelance's name scratched off it, and in a locked case at the back, things that nobody in Kurose could have made. Mr. Kaji gives a fair price and never asks where a thing came from. The jazz comes up through the floor every night until two. At the table: money for whatever the six can spare, something nobody else in the city sells, and a man who knows exactly how frightening the wreck is, and will not go back.
stands: point 3933, 5190
at: 3933, 5190 · in the map region slope (The Slope)
checked: 2026-11-22 · a point at the centre of the Blue Pigeon's own building (223 m2), on a back street of the lower Slope: the pawnbroker's ground floor over the club's cellar, as DEPTH.md has it, so the two are one building and the place stands as a room of it
status: valid

## at-miss-nami-school · Miss Nami's school
meant: Mine (◇), for Miss Nami, a schoolmistress: a lashunta, who came to study a city that listens to bells, and has begun to hear the thing that the bells cannot; her sister works on the island, in a headscarf (B1.C4.E7.S5, B1/faces-in-the-crowd). Her school, on the Slope just below the temple hill.
about: A small school for the Slope's younger children, two classrooms and a yard with a single swing, a short walk below the temples, so that the bells are part of every lesson. Miss Nami teaches reading, sums and the names of the twenty bells, and is the only teacher in Kurose whose pupils never fidget: she seems to know what they are going to do before they do it. In the afternoons, when the children have gone home, she sits alone in the yard with her eyes shut, listening to something. At the table: children who notice everything and tell anybody, a teacher who hears more than she says, and a sister on the island who could carry a message either way.
stands: building 89564da2a75f4ae7
at: 3900, 4803 · in the map region slope (The Slope)
checked: 2026-11-22 · the map's own school for small children (338 m2) on the Slope, 53 m from Shigure-an and about 120 m below the temple hill: within earshot of all twenty bells
status: valid

## at-piano-tuner · Mr. Ando's
meant: Mine (◇), for Mr. Ando, a piano tuner: a shirren, who came out of curiosity; his people have stopped answering; met past the curtain at the Paper Lantern (B1.C4.E7.S5, B1/the-paper-lantern). His rooms, next door to the instrument makers.
about: A thin house next to the instrument makers, with a tuning fork painted on the door and a bicycle in the hall with a tool bag on its handlebars. Mr. Ando tunes every piano worth tuning in Kurose, the Blue Pigeon's included, and borrows Madam Plink's forks when his own will not do. He is cheerful, curious about everything, and asks more questions than he answers; at night he sits by an open window with a receiver of his own making, listening on a band nobody else uses, to a silence he knows by heart. At the table: a man who has been inside every music room in the city, a friend who asks good questions, and a people somewhere who have stopped answering him.
stands: building 51fb8751626294a0
at: 3955, 4906 · in the map region slope (The Slope)
checked: 2026-11-22 · a small house (113 m2) 21 m from the instrument makers, at the top of Bell Street, by the tram stop with the violet mark: a tuner's rooms beside the shop that sells the city's forks
status: valid

## at-lamp-store · Old Fuwa's lamp store
meant: Mine (◇), for Old Fuwa, a lamplighter: a barathu, which drifted in on the call and is slowly forgetting what shape it was (B1.C4.E7.S5). The lamplighters' store on the lower Slope, from which the old town's gas lamps are tended.
about: A brick store at a corner of the lower Slope where the old town's gas lamps are kept: ladders, wicks, mantles, cans of oil, and a board of hooks, one for every lamp, with the lane names painted under them. The other lamplighters leave at dusk with their ladders. Old Fuwa leaves without one, after everybody else has gone, and the lamps on its round are always lit first and always lit straight. It sleeps in the store, up in the rafters, and some mornings the children of the lane have to remind it what it looked like yesterday. At the table: the one person who has seen every street of the old town after dark, every night, for years, and a neighbour who is forgetting itself.
stands: building e14c36db498954d8
at: 3811, 5170 · in the map region slope (The Slope)
checked: 2026-11-22 · a small building (165 m2) on the lower Slope between the Tortoise Bath (144 m) and the Blue Pigeon (127 m), among the stepped lanes whose lamps are lit by hand
status: valid

## at-ward-hall · The ward hall, where the Second Dawn sleep
meant: Mine (◇), for the Second Dawn, the knight's company: forty idealists under a patient dwarf, Captain Brannoch, who takes any job that keeps them fed; their ward association paid them to find out what the three bells were for, and they come up the outfall in Flood Tunnel Clearance, the knight from the tram stop among them (B1.C2.E4.S1, B1.C1.E1.S11, B1/the-day-board-after-hours). The old town's ward hall, lent to them to sleep in.
about: The Slope's ward hall, a big wooden room with a stage at one end and the ward's banners over it, where the neighbourhood holds its meetings, its dances and its funerals. Since last summer it has also held forty freelances, who roll up their bedding every morning so the old men can play go. Captain Brannoch keeps a ledger of every meal the ward has given them, meaning to pay it back, and the ward has given up arguing. Dame Ottoline's tram-stop sign leans in the corner by the door between her shifts at the violet mark. At the table: forty swords that came to help and are paid in rice, a ward that has adopted them, and a hall full of people who will tell the six exactly what the old town thinks.
stands: building 00a82a332c9c682e
at: 3760, 5023 · in the map region slope (The Slope)
checked: 2026-11-22 · a hall-sized building (740 m2) in the middle of the Slope, 61 m from the Tortoise Bath and about 250 m from the tram stop Dame Ottoline guards: room for forty to sleep, in the old town whose drains the company was paid to look into
status: valid

## at-abadar-temple · Abadar's temple, and the Banker
meant: One of the twenty temples on the hill: in Abadar's there is a bank with an altar in it, and a room full of clerks with slide rules, who are reading the bells; its bell, the Banker, rings for a fraud, and rang for the lorry on the first morning; Brother Calder, the hill's slide rule, has counted four silences, and his seniors say a silence is not evidence (P1.11/the-hill, B1.C2.E3.S2, B1.C1.E1.S2, B1/the-people-of-book-one).
about: The first temple you reach climbing from Bell Street, square and solid on the main road, with a pediment of gold coins and a bronze door that opens on the stroke of nine and shuts on the stroke of five. The front is a bank, with counters and a vault, and the altar stands among the counters, so that every deposit is made in sight of the god. Upstairs, in a long room lit from above, the clerks sit in rows with slide rules and the Bell Office's strips, reading the count back two hundred years. The Banker hangs in an iron cage over the door. At the table: a loan on honest terms, a room of people who know the bells better than anyone alive, and Brother Calder, who would like somebody to tell him a silence is evidence.
stands: building a7b3611f64e10695
at: 3802, 4713 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 522 m2 on the main road at the temple hill's lower edge, the first temple on the climb from Bell Street (about 340 m) and 89 m from the painter's wall: big enough for a banking hall below and a counting room above
status: valid

## at-pharasma-temple · Pharasma's temple
meant: One of the twenty temples on the hill: in Pharasma's a priest reads from the roll of the lost, and calls them the dead, because what his church really knows is worse: not one of the lost ever came to judgement (B1.C2.E3.S2).
about: A long, dim hall on the hill's quiet western side, under old trees, with a garden of graves behind it climbing towards the woods. The roll of the lost hangs the length of one wall, names in columns, the oldest faded almost to nothing, and a priest in grey reads from it in a low voice, a few names at a time, whenever anybody comes in; the reading never ends, and begins again where it left off. The bell here is small, dark and very old. At the table: a quiet place to think, the names of the lost for anybody looking for one, and a church keeping a worse secret than anybody on the hill suspects.
stands: building 54cf268d675a9964
at: 3697, 4725 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 538 m2, the largest on the temple hill's western side, under the trees at the edge of the woods, about 100 m from Sarenrae's temple: room for a long hall and graves behind, and close to the temple whose church says the lost are not dead
status: valid

## at-iomedae-temple · Iomedae's temple
meant: One of the twenty temples on the hill: in Iomedae's a knight will tell anybody who asks that her goddess was a mortal once, and passed a test in a cathedral on the far side of the world; Dame Sabine Ardier, the best sword the temples have, stands at its door; on the third day she called on her goddess and for the first time in her life nothing was there; she has not told her congregation, and has doubled the guard (B1.C2.E3.S2, B1.C2/the-world-answers).
about: A white temple near the top of the hill with a gate, a forecourt for drill and a guardroom, so that it looks less like a church than a fort with a chapel in it. Its knights train in the forecourt at dawn, and the clash of it carries down the Slope like a second set of bells. Since the third day there are two at the gate instead of one, and Dame Sabine herself at the door, polite to everybody and looking past them up the street. At the table: the hill's best fighters, a knight in a crisis of faith she will not admit to, and a door at which whatever the six say moves the hill.
stands: building 4da3736292327400
at: 3695, 4595 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 215 m2 near the top of the temple hill, one of the old houses there, just below Desna's and about 80 m from Sarenrae's temple: high on the hill, where a guard on the door can watch the street below
status: valid

## at-desna-temple · Desna's temple, and the Dreamer
meant: One of the twenty temples on the hill: its bell, the Dreamer, rings for something arriving from far away; it rang as the ferry cleared the breakwater on the first morning, because six people with the makers' blood in them arrived at once (P1.11/the-hill, B1.C1.E1.S2, B1.C2.E3.S2).
about: The highest temple on the hill, a small round house with a domed roof that opens on clear nights, and butterflies painted on every shutter. Its priests keep no hours, sleep by day, travel when they please, and leave the door unlocked for anybody who needs a bed for the night and a hot drink. The Dreamer hangs under the dome. At the table: a bed for a night on the run, a roof to watch the sky from, and a bell that has already rung once for the six.
stands: building 27fe01b677cd5f7c
at: 3701, 4554 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 130 m2, the highest of the old houses on the temple hill, at its top edge (about 115 m from Sarenrae's temple): the temple of the stars stands where the sky is widest
status: valid

## at-gozreh-temple · Gozreh's temple, and Old Salt
meant: One of the twenty temples on the hill: its bell, Old Salt, rings for the sea and what lives in it; it rang on the first afternoon for the nest under the old town; on the third day it did not ring, and they came out of the sea (P1.11/the-hill, B1.C1.E1.S11, B1.C2.E3.S2).
about: A tarred wooden temple on the hill's seaward edge, built like an upturned boat, with a ship's figurehead over the door and nets, oars and the names of lost boats hung from its rafters. Fishermen's wives come up the hill to it before a storm, and its priests are old sailors who will read the sky for anybody and the sea for nobody. Old Salt hangs in an open frame on the seaward side, so that the harbour can see it swing. At the table: weather, tides and the fishermen's trust, and a bell that should have rung on the third day and did not.
stands: building c27881a5ab03aef3
at: 3826, 4673 · in the map region slope (The Slope)
checked: 2026-11-22 · a building of 187 m2 on the main road along the temple hill's east side, the side that looks down over the city to the harbour: one of the old houses, and the hill's seaward edge
status: valid

## at-market-garden · Sprout's market garden
meant: Mine (◇), for Sprout, a market gardener: a khizar, who came for the soil, and is the only one of the twelve households who is happy; met past the curtain at the Paper Lantern (B1.C4.E7.S5, B1/the-paper-lantern). Terraces on the hillside above the Slope's west edge, where the old town meets the woods.
about: A run of terraces on the hillside above the old dye-house, stone-walled and impossibly green, where the vegetables come up a fortnight before anybody else's and twice the size. Sprout works them barefoot from first light, talks to the beans, and takes a handcart down the steps to the Slope every other morning, singing. Children are let in to pick tomatoes as long as they say thank you to the plants. At the table: the best vegetables in Kurose, the one perfectly contented person the six will meet, and a quiet hillside where nobody comes looking.
stands: area 3340,4870; 3440,4860; 3455,4920; 3350,4935
at: 3396, 4896 · in the map region slope (The Slope)
checked: 2026-11-22 · an outline of about 6,500 m2 of hillside with no buildings on it, on the slope above the old dye-house, at the edge of the woods west of the Slope, just north of the road that winds down to the Slope's lanes (my first outline had that road running through it, and was moved): ground for terraces, with a cart road at its foot
status: valid

## at-sen-ship · Where Mrs. Sen's ship came down
meant: Mine (◇), for Mrs. Sen's ship: it came down in the hills and will never rise again, and four of her people are still aboard, asleep (B1.C4.E7.S5). A fold of the back ridges, an hour's hard climb above the Slope, where the woods have grown back over it.
about: A deep bowl among the back ridges, off every path, where the trees grow a little too straight and a little too young, as if they had all been planted at once. Under the moss along one side of the bowl runs a long curve of something that is not rock, and a door in it that Mrs. Sen opens with two hands while the other two hold the lantern. Inside it is warm and quiet, and four people from another world lie asleep in four glass beds, as they have since it came down. Mrs. Sen climbs up to them once a week, with clean sheets. At the table: a secret to be trusted with, a way to see what a starship is long before Book Five, and a debt a friend could one day help to pay.
stands: point 1240, 4480
at: 1240, 4480 · in the map region back-ridges (The Back Ridges)
checked: 2026-11-22 · a point in a wide wooded hollow of the back ridges, ringed by ridges, with no path into it; the nearest mountain road passes about 150 m to the east, outside the bowl; about 2.2 km west of the Slope: hidden under the trees and below the rim, where a ship could lie for years unseen from the city
status: valid

## at-redoubt · The Redoubt, the garrison's fort
meant: Mine (◇), for Minkai's garrison: the treaty in a pressed uniform; it sealed the city on the night of the nineteen bells; it is never asked and always comes; Lieutenant Arima renews the standing leave for the harbour mile every week, in person, with a chop; Old Bragga served in it (P1.14, B1/standing, B1/machines-and-when-they-may-walk, B1.C1.E1.S2, B1.C4/bell-street). Where it lives: the walled fort that the painted map has in the north bay.
about: A walled fort of grey stone on its own spit in the north bay, four round bastions and a parade ground, with Minkai's flag over the gate and a guardhouse at the landward end of the spit where everything is written down twice. Inside, everything is done by the book, and the book is the Bargain: what the Directorate may do, where, and with whose leave. The garrison is the oldest armed body in Kurose and the least excitable; it drills, it inspects, it waits, and when the bells go it is the first thing in the city to be ready and the last to say anything. At the table: the letter of the treaty, a lieutenant whose good opinion is worth more than it looks, and the one door in the city where asking leave is the whole of the trick.
stands: area 9462,1790; 9669,2038; 9085,2499; 8896,2237
at: 9278, 2141 · in the map region redoubt (The Redoubt)
checked: 2026-11-22 · the outline of the painted walled fort in the north bay, inside the map's region the Redoubt: four round corner bastions, a great hall inside the walls, and a guarded way in from the land. About 4.5 km north-east of the old waterfront, apart from the city and the island alike, as a treaty power's fort should be
status: valid

## at-outfall · The outfall
meant: Mine (◇), for the outfall: one of the three ways back onto the island after liberty, with the late train and a word with the man on the gate; the hill people come up it at night to keep the pumps in the Shaft, and nobody on the island has ever noticed, because nobody stands that watch but defaulters (B1/liberty-and-the-haunts, B1.C3.E6.S4). Its mouth, in the island's west shore, facing the city.
about: A round mouth in the sea wall at the waterline, big enough to stoop in, with a grating that was lifted off its hinges so long ago that the rust has set it fast, open. At low water a recruit can climb in off a borrowed boat and walk, bent double, for a third of a mile in the dark to a manhole behind the barracks; at high water nobody can. Things have been mended inside it that nobody asked to have mended, and on some nights there are small wet footprints going the other way. At the table: a way home after the last train with no name in the gate book, a tide table to get wrong, and a chance of meeting the little ones coming up as you come in.
stands: point 6580, 5835
at: 6580, 5835 · in the map region causeway-pool (The Causeway Pool)
checked: 2026-11-22 · a point at the waterline where the island's west sea wall turns a corner, facing the city across the causeway pool, between the north bridge's gatehouse (about 330 m north) and the causeway gate (about 500 m south), and about 480 m from the barracks: the side a boat from the city reaches, away from both gates. My first point was 220 m out in the water, and was moved onto the painted wall
status: valid

## at-deputy-director · The Deputy Director's office
meant: Mine (◇), for Takamine, the Deputy Director: a fair and careful man in charge of an institution that is afraid of being wrong again; he hears the six out and rules in three sentences; he keeps the report he cannot file in his own drawer, with a wire from the people who pay face up on his desk; at Out From Under he rules again (B1.C1.E2.S9, B1.C2.E4.S8, B1.C4/out-from-under, B1/the-people-of-book-one). His office, in the headquarters with the Plot Room.
about: A corner office on the headquarters' top floor with two windows, one on the harbour and one on the city, and a desk with nothing on it but what he is reading now. Takamine reads everything, writes in pencil so that he can rub it out, and keeps one drawer locked; the key is on his watch chain. A hard chair stands in front of the desk for whoever is being heard, and a softer one by the window for whoever has been. At the table: where hearings end, where a true report waits for the day it can be filed, and a man who will change the Directorate's line in front of six recruits, if they give him the means.
stands: point 6958, 6150
at: 6958, 6150 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point inside the headquarters building (2,627 m2) that holds the Plot Room, Vetch's office, the adjutant's office and the registry, at its harbour side: the island's offices are rooms of the one building, and his is another of them
status: valid

## at-administrators-office · The administrator's office
meant: Mine (◇), for the elf from the end of the platform: the administrator, an ally and a stern boss at once, who has read their files, sends for Section Nine before the benefactors' delegation and asks two things of them; he does not tell them to lie, or who he is (B1.C3.E5.S6). His office, in the headquarters with the Plot Room.
about: An office that looks as if nobody works in it: bare walls, a long table polished like still water, one chair on each side of it, and a window onto the causeway, so that whoever sits there can watch everything come and go from the city. There is no name on the door. The papers on the table are always squared to its edge, and there is never more than one. At the table: courtesy without warmth, a favour honoured to the letter, and the question of who he is, which nobody in Book One answers.
stands: point 6930, 6158
at: 6930, 6158 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point inside the same headquarters building, at its causeway side, away from the Deputy Director's corner: the island's other office of power, a few doors from the Plot Room
status: valid

## at-chemical-warehouse · The chemical warehouse
meant: Mine (◇), for the third place of Getting there first: a chemical warehouse across the city from Bell Street, emptied while every eye is elsewhere; the Bookkeeper, Mr. Nezu, fills a warehouse across the city with a year's supply of what the still runs on, because he does not trust the landlord; raided on the night of Bell Street, somebody is there (B1.C4.E8.S6, B1.C4/bell-street, B1/the-landlords-broom). One shed among many on the South Grid's warehouse pier.
about: A long shed at the end of a row of identical long sheds on the warehouse pier, with the same green doors, the same weighbridge and the same sign as its neighbours, painted with a name nobody has ever heard of. Inside, behind a wall of honest crates of soap and lamp oil, are drums stencilled in a clerk's neat hand, enough for a year, and a ledger of them kept as carefully as a bank's. It has a quay at the back, a night watchman who is paid more than night watchmen are paid, and nobody on the pier who remembers seeing its doors open. At the table: the night of Bell Street's third place, a raid easy to reach and easy to be too late for, and a ledger that leads to a clerk.
stands: building 06a2030d94fbf2a4
at: 5295, 8519 · in the map region south-grid (The South Grid)
checked: 2026-11-22 · a warehouse of 1,234 m2 at the end of a row on the South Grid's warehouse pier, with water behind it, about 3.8 km from Bell Street and far from Croglang Works: across the city, among sheds that all look alike
status: valid

## at-sports-day-course · The Sports Day course
meant: Mine (◇), for Sports Day: the Directorate's sections race their machines in a relay at the harbour, watched by the benefactors' delegation; the Lance's youngest pilot takes the last corner wide enough for a tram; the freelances enter a team on foot; the tug captain runs the refreshments with six hands (B1.C3.E6.S5, B1.C3.E5.S6). The course, inside the mile: along the old waterfront's quay, round the corner at the pier's root, and down the harbour road to the founder's statue.
about: Bunting from every lamp-post, the whole waterfront out on the quay with paper flags, a brass band on the Day Board's steps, and the relay legs chalked on the setts: down the long quay with the sea on one hand, round the corner at the pier's root where the tramlines cross and the crowd is thickest, and down the harbour road to the finish under the Harbour Gnoll. Taka runs a book on it from a crate, and the knight's team carries a tram-stop sign as its standard. At the table: the funniest afternoon in the Book, a crowd that is the whole city in a good mood, and a last corner where a race can be given away.
stands: area 5626,5398; 6034,5455; 6030,5473; 5622,5416
at: 5828, 5436 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · the long straight of the course, drawn on the quay road along the old waterfront's south edge, between the sheds and the water, from the basin's head to the pier's corner (about 410 m); my first outline put it in the sea: on the quays, so inside the mile, where machines may walk. Its last two legs, round the pier's root and down the harbour road to the harbour square (about 500 m), are told and not drawn, because the road there runs among the railway and the Harbour Court's neighbours
status: valid

## at-tram-depot · The tram depot
meant: Where Hori, who was the constable, is the night watchman: he bows to uniforms, nobody has asked him anything in a year, and on his round he stops dead when a bell rings; seen from the Slope, down below it, on the first night; a section is posted here that night; the Soldier chooses a covered lane behind it, at the hour the shift changes, for nine in pairs with staves and weighted nets; on the night of Bell Street the garrison is here, never asked, under Lieutenant Arima, who knows that six machines are outside the mile (B1.C1.E1.S1, B1.C1.E1.S10, B1.C2.E4.S2, B1.C3.E6.S3, B1.C4.E8.S6, B1.C4/bell-street, B3).
about: A long brick car shed on the boulevard at the foot of the Slope, where the temple line's trams sleep: three tracks under a sooty glass roof, an inspection pit, a sand bin, a board of duty rosters, and a yard where the night's cars wait in the order they will go out. After the last car is in, the shed is dark but for one lamp, and Hori, the night watchman who was once a constable, walks his round with a lantern, bows to any uniform, and stops dead whenever a bell rings on the hill. Behind it, under the eaves of a long lean-to, a lane runs from the cross street to the lane beyond, open at both ends, between the shed and the old gardens, with houses a few steps away; the drivers smoke there at the change of shift. It lies about a hundred yards from the Blue Pigeon, on the way down from the Slope to the station and the harbour. At the table: a watchman nobody has asked anything in a year, a lane with a way out at each end where the Soldier chooses his ground, and the yard where the garrison's soldiers wait on the night of Bell Street.
stands: building c84b3e4e3692e6d6
at: 4021, 5243 · in the map region slope (The Slope)
checked: 2026-11-22 · the map's own transport building (708 m2, of the kind the map calls transportation) on the main boulevard at the foot of the Slope, about 280 m below the Bell Office and 420 m downhill from Shigure-an's window: below the Slope, a short walk from Bell Street, well outside the harbour mile, and on the main road down which the temple line's trams would run to their shed. For the ambush: a footway under the eaves of the lean-to behind it runs from the cross street at one end to the lane at the other, so there is a way out at each end, for the six and for the Soldier, and houses across the cross street and past the far end for a stranger to walk in from; about 100 m from the Blue Pigeon, on the way down from the Slope to the city station and the harbour, so on the six's way back with what they found. On the night of Bell Street its yard holds the garrison's soldiers on foot; the six machines outside the mile there are the six's own (the Plot Agent agrees)
status: valid

## at-wall-trap · The eel trap in the sea wall
meant: Mine (◇), for the wall trap: on a harbour patrol, among the flood barriers and the tide marks, the six find a young mitflit, Pip, caught in an old eel trap in the sea wall, having gone in after a brass hinge; Pip's family keeps that panel running; nobody set the trap for a mitflit; reported, the Harbour Office sends a man with a sack (B1.C3.E5.S3). On the old landing's basin below the Paper Lantern, inside the mile.
about: The old sea wall at the corner of the basin below the Paper Lantern, where the stones are older than the quay above them: green with weed below the tide marks, a flood barrier of iron panels on hinges where the lane comes down to the water, and, set into the wall at the waterline, an eel trap of rusted bars that nobody has emptied in years. The barrier's brass hinges shine, because something small keeps them greased. At high water the trap is under; at low water it smells of weed and old rope. At the table: a quiet stretch of a harbour patrol, a furious small person behind bars, a notice by the Harbour Office door to obey or ignore, and the first of the little ones the six can befriend.
stands: point 5249, 6131
at: 5249, 6131 · in the map region old-landing (The Old Landing)
checked: 2026-11-22 · a point on the old sea wall at the west corner of the basin below the Paper Lantern, where a lane comes down to the water, in no building: inside the harbour mile, so on a harbour patrol's round; on the old landing, where the walls are oldest and an eel trap could be forgotten; about 250 m from the Harbour Office, whose man with a sack it would be, and 55 m from the Second Helping's berth on the same basin
status: valid

## at-records · The Directorate's archive
meant: Mine (◇), for the discredited papers: a reference in green ink leads the six to a forty-year-old paper in the archive, filed as discredited, a method for telling where something is paying attention; its roads lead on to a tea house, the instrument makers and the doctor (B1.C4.E7.S4). The Directorate's own records, a room in the headquarters beside the registry; not the honest archive, which Rand took with it when it went.
about: A long room of steel cabinets in the headquarters, beside the registry, where everything the Directorate has ever been sent and decided not to believe is kept: reports, papers and letters, each in a buff folder stamped with a verdict, and a whole bay of cabinets marked DISCREDITED. A clerk with a card index fetches any file for a recruit with a chit, and writes down who asked. It smells of dust and carbon paper. At the table: forty years of things the island chose not to believe, a card index that remembers who borrowed what, and the paper a note in green ink sends the six to find.
stands: point 6975, 6168
at: 6975, 6168 · in the map region landing-end (The Landing End)
checked: 2026-11-22 · a point inside the headquarters building (2,627 m2), beside the registry: the island's own records belong with the office that logs its post, a few doors from the Deputy Director and the Plot Room. The honest archive, which Rand took, is elsewhere, under Sarenrae's roof (at-archive)
status: valid

## at-lobby · The landing scene, Blank Inheritance (Session 0)
meant: A meta place, decided by the Boss Agent on 23 November: the Induction, Session 0, is played out of character, so its place is the landing scene itself, "Blank Inheritance" (sourceId lobby, with her From Up Here painting); nobody travels to it, and it has no place on the Kurose map (E0).
about: Not a place in Kurose: the scene everybody arrives in when Foundry opens, her painting of the city seen from up here, where the table meets out of character and the six are made. At the table: the induction, the first look at the city from above, and nothing on the map to travel to.
stands: off the map
checked: 2026-11-23 · a meta place by the Boss Agent's decision: Session 0 is out of character, so it stands on Foundry's landing scene and not on the map; no building is needed and none is taken
status: off the map

## at-hill-road-checkpoint · The checkpoint on the hill road
meant: Mine (◇): the police checkpoint where the hill road comes down into Kurose. On the first morning Sergeant Banba reads a delivery slip on a lorry of crates bearing the island's stores seal, with a recruit riding in the cab, and waves it through as the Banker rings, at ten past six; he keeps the counterfoil (B1.C1.E1.S2, B1.C1.E1).
about: A striped barrier pole across the hill road where it leaves the last terraces and meets the first houses, a police hut with a brazier and a stamp, and a board of the day's count. Every lorry down from the hill country stops here at dawn, and the sergeant on duty reads its slip and tears off the counterfoil. At the table: where one recruit first hears the Banker, and the start of the paper trail a patient sergeant follows all Book long.
stands: point 4249, 3840
at: 4249, 3840 · in the map region rail-cut (The Rail Cut)
map: the-hill-road-checkpoint (the police hut beside this point), the live map's place
checked: 2026-11-23 · a point on the main road that comes down out of the hills from the north, where the wooded slope ends and the first town blocks begin, north of the city station: the road a lorry from the hill country takes into Kurose, well outside the harbour mile. It replaces the north bridge as the checkpoint, because the scene now has the lorry come from the hill country (B1.C1.E1.S2, finding 6)
status: valid
