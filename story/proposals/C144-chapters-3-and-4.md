# C144: Chapters 3 and 4 become Episodes Five to Eight

*The Plot Agent's working plan for card bi-a67.87, for the Boss's review before any round of `DEPTH.md`. Written 26
November 2026, from `DEPTH.md` at 92c3cecc, the Boss's read (`../reviews/book-one-read-2026-11-26.md`) and her four
answers (C144, in the rants archive word for word).*

**Where I am.** Approved by the Boss (9a8ca80a), who ruled that step 5 and both new fights stand. Steps 1 to 6 are
done: step 1 (7e0fdd8d), step 2, R4 (e61b3291), step 3 (e2ad825c), step 4 (c5c64d14), step 5, R5 (0414499e), and
step 6 (1961fe28), with round A between 5 and 6, out of her C150 and C151 (bfdcfa6d). Episode Eight's Scene 5 is
left for the Soldier's word (D193, granted), so that step 7 renames nothing. Before step 7 come her answers to the
gem list (C154), one round each, by the Boss's order: Kept for later, rebuilt by subject under her standing order
(D194, `tools/edition/kept-for-later-c154.mjs`); then a round in Episode Two, for D169 and the Lance in the
mountains on the third day (`tools/edition/episode-two-c154.mjs`); then Manako's round
(`tools/edition/manako-c154.mjs`). Step 7 deepened Episode Eight and wrote the Soldier's word
(`tools/edition/c144-step7.mjs`), for the Boss's commit. Each keyed scene's rooms follow in a round of their own
once the rooms' form (C145) is agreed. If the weekly limit stops me in the middle of a step, this line says which
step and how far.

---

## What she asked, in short

1. Chapters 3 and 4 become episodes now, from the plan. The world answers Episodes Three and Four as written, as
   Chapter 2 opens with the answers to Chapter 1. Chapter 3's deck becomes Episodes Five and Six, and Chapter 4's
   becomes Seven and Eight, each scene deepened toward Chapter 1's density. Everything is answered again after play.
2. "Any scene where the objective is investigation needs this level of depth": room by room, and any scene "which
   asks the players to resolve a complex problem". "Lots of scenes won't need it." Chapters 3 and 4 are keyed in this
   pass. The rule goes into my narrative pass (PROTOCOL 15.2), so that the line keys Chapters 1 and 2 as it reaches
   them. The display is the Stagecraft and Scene Agent's (bi-yeu.21), on her model (C145): a floor plan of plain
   polygons over the scene's own picture, rooms hidden and then discovered, and a small round token for each player.
   How rooms are written in `DEPTH.md` is drawn up by that agent as one form, and agreed before anything is written.
3. A few more fights, where levels 4 and 5 are light: each plot-critical, and hard by her rule.
4. The read's two gaps: a floor under Getting there first, and a garrison moment.

The line stays one scene at a time (her word). This pass is upstream of it, writes narrative only (the mechanics
cards stay the line's), and seals nothing.

---

## The steps

Each step is one round of `DEPTH.md` by script (PROTOCOL 10a: the old edition archived, the ledger first, a read-back,
the check, the quotations, the ripple by owner) and one commit by the Boss. Steps 1 to 4 hold by themselves if the
pass stops there.

| Step | What | Sections touched | Size |
| --- | --- | --- | --- |
| 1 | **The two gaps, and the rule.** The floor under Getting there first; the garrison's two moments; the keyed-room rule in PROTOCOL 15.2, once the rooms' form is agreed | B1.C4 (its How to deal it), getting-there-first, the-scrapyard, the-plot-rooms-call-the-works-yard; PROTOCOL | small |
| 2 | **The world answers Episodes Three and Four** (reaction pass R4, PROTOCOL 12). Chapter 3's Meanwhile becomes its full answers | B1.C3's opening; `ledger/voices.md` | large |
| 3 | **Episode Five**, cut from the deck and deepened, with its keyed place and the first new fight | B1.C3, the first half of its deck | large |
| 4 | **Episode Six**, the same, with two keyed places | B1.C3, the second half | large |
| 5 | **The world answers Episodes Five and Six** (R5). Chapter 4's Meanwhile becomes its full answers | B1.C4's opening; voices | large |
| 6 | **Episode Seven**, with two keyed places (the cells and the scrapyard), and the discredited papers as research | B1.C4, the first half of its deck | large |
| 7 | **Episode Eight**, with one keyed place and the second new fight | B1.C4, the second half | large |
| 8 | **The Book's own pages, swept.** How Book One is built (the shape table, the engine's line about Meanwhile, the turns table, what the thing in the sky learns), the record of Book One, the level counts again, and a report | B1's own sections, the record | medium |

**Step 5 is my reading.** She said "the world answers Episodes Three and Four as written". Episodes Seven and Eight
can only be built the way Chapter 2 was, with every scene caused by somebody, if the world answers Five and Six
first, so I have put that answer at the head of Chapter 4. If the Boss reads her otherwise, step 5 shrinks to a
Meanwhile kept as it is.

**Bell Street keeps its heading and its id** (B1.C4/bell-street). The shape table already calls it Episode Nine,
and it has twenty-three references in the ledger. It needs no answers pass of its own: its "street, party by party"
is that reading. An R6 record of what Episodes Seven and Eight leave goes into the ledger only.

### How a deck becomes an episode

- **Headings and ids.** A deck scene's id is a slug (`B1.C3/the-refit`). As a numbered scene of an episode it
  becomes `B1.C3.E5.S1`, as Chapter 2's are. Seven ledger files hold about 180 references to the decks' ids
  (secrets 60, places 52, cards 42, plan 25, decisions 21, voices 7, ART 1). Each cut renames them by one map, old to
  new, in the same script, and the check finds any it missed. Bell Street and Out From Under keep their ids.
- **Her reader.** Her marks and read state should survive the rename: the reader was built (this session) so that
  read state survives a renamed section. I prove it on a scratch copy before step 3, and never touch
  `reader.json`, `reader-log.jsonl` or `reader-snapshots.json`.
- **Order.** Chapter 2's episodes are in order, with a few scenes that come only when something is true. The new
  episodes are the same. The ambush still comes only when the six hold real evidence, and pump watch only when Vetch
  has a reason.
- **The rooms come last, in rounds of their own** (the Boss, 26 November). Steps 3, 4, 6 and 7 do all their other
  work before the rooms' form is agreed. A keyed scene's levers name its rooms already, so that its later round only
  adds the block of rooms. The order of the steps stands: 2, then 1 after the Map Agent's answer, then 3 and 4,
  then 5, 6 and 7.
- **What deepening means here.** Each scene is read against the line's narrative questions, without its
  mechanics card:
  - who caused it, from the world's answers;
  - the natural ways it can go, including the unplanned (C110);
  - a moment of their own for the minor cast met twice or more (C141);
  - plot holes asked and mended (C71, D157), small ones fixed and reported;
  - what the six can see, change and sway (D101);
  - where it bends for each background;
  - what can be found, with each item left for the Quartermaster's price at the mechanics pass;
  - room to show off;
  - the card's levers and landings;
  - its rooms, where it is an investigation.

  Chapter 1's scenes run 2,000 to 4,000 words after both passes, and these run 900 to 1,600. I aim at about 2,000
  each, and no more than a scene earns. All told, about 30,000 words: the two answers passes are about 4,500 each,
  the nineteen scenes about 800 more each, and the two new scenes about 2,500 each.
- **New places** (none planned) go to the Map Agent, never sited here. Statblocks, DCs and prices stay the line's.

### The episodes, as I would cut them

The week's own fixed points decide the cut: the refit opens Chapter 3, the delegation comes on Wednesday, Sports
Day is Saturday, and the call ends it. The ready room opens Chapter 4, Visiting Day is the last Sunday of term, and
Getting there first closes it. The world's answers may add or move scenes; anything new goes to the Boss before it
is written.

**Chapter 3 · Retrofit** (level 4, up to ten evenings)

- **Episode Five · Fit for Service.** Monday to Wednesday. The refit; the test pilot's school (its first dawn, and
  the rest dealt through the week); the wall trap; the interview; **Playing the enemy** (new, the first new fight);
  the people who pay (Wednesday); the Blue Pigeon, which ends it.
- **Episode Six · Engage on Sight.** Thursday to Sunday. Kiri's card, and her show; the Counting House (the night
  it burns); the ambush (once they hold evidence); pump watch (if Vetch has a reason); Sports Day (Saturday); the
  Plot Room's call at the Works Yard, which ends the chapter and brings level 5.

**Chapter 4 · Irregular** (level 5, up to seven evenings, then Bell Street)

- **Episode Seven · Duty Section.** The ready room; the cells; the second queue; the discredited papers; the
  reopening rally; the scrapyard, which ends it.
- **Episode Eight · Next of Kin.** What irregular means; the booking office; Visiting Day (the last Sunday); the
  tarp; **The Soldier's word** (new, the second new fight); Getting there first, which ends it.
- Then **Bell Street, and the Proof**, as now.

The titles are the island's own phrases, as the first four are: *Mother's Maiden Name* and *Persons Unknown* are a
form and a filing. They are mine to choose and hers to change.

---

## The scenes to key room by room

Her test: the objective is investigation, or the players have a complex problem to resolve (C144). Her model of how
rooms are shown (C145) is this:
- The scene keeps its own picture, darkened a little in a rooms mode.
- A floor plan of plain polygons is drawn above where the cards stand, each room with a simple, elegant label for
  what it is for.
- Rooms can be hidden, and then discovered.
- Each player moves a small round token into the room they are in.
- A critical dialogue may need a stage of its own.

So for each scene below I give, room by room, its **label** (its purpose, as the plan would show it), **what is
there**, **who is there**, **what happens**, **what it connects to**, **what can be searched**, and whether it
**starts** hidden or discovered. All of it is taken from the scene as it stands in `DEPTH.md`. Anything that is not
there yet is marked *proposed*. The checks' DCs are the mechanics pass's, at the line.

**No syntax for `DEPTH.md` is fixed here.** The Stagecraft and Scene Agent is drawing up one form across
`DEPTH.md`, the GM Book page and the stage (C145, bi-yeu.21), and the Boss brings its `DEPTH.md` part to me and the
Rules Agent to agree before anything is written in. Until then the tables below are the content, not the form.

### The Blue Pigeon (Episode Five)

*A cellar club under a pawnbroker's on the Slope.* It is a raid with a search inside it, in front of forty tables
and a band that does not stop. The six may split: some on the floor during the second set, one at the back room,
one watching the cases. **Its dialogue** is Suzume, told to her face that somebody wants her licence; it may want
the stage of its own that her model allows.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **The pawnshop** | The counter at street level, and the stair down | The pawnbroker | In uniform, word goes down the stair before them. As customers, they are waved down. Spared, the Pigeons later lean on whoever here talked to the island | The cloakroom | Nothing | discovered |
| **The cloakroom** | The Pigeons' cloakroom, and a second one for hidden people | The cloakroom girl, who saw the cases | The Pigeons hear everything first. A hidden recruit is offered the hidden people's cloakroom | The pawnshop; the floor | Nothing; it is a place to listen | discovered |
| **The floor** | Forty tables, the dancers, the blue neon bird with one wing | The audience, who are not criminals; the Pigeons, moving on the off-beat | The fight, if there is one, comes in the second set: on a slow number everyone sees everything, and on a fast one the lights swing | The cloakroom; the stage; the back room | Nothing | discovered |
| **The stage** | A stage the size of a tram, and the band | Madam Suzume, singing; the band; at the back, a tall player in a hat and dark glasses | The music stops for nobody. On the third answer Suzume sings the last number at them, as a debt | The floor; under the stage | The tall player's hands: whoever met the elf can know him by them | discovered |
| **Under the stage** | The heavy cases: lamps, basins and trestles, Cicada's show kit | Nobody, until the Pigeons come to move them | Left, or warned, the cases go out by the back door | The stage; the back door | The cases, and a lens in the bottom of one | hidden |
| **The back room** | The booking list (*Miss Kiri, private, no list*); the drawer of forged permits; the club's strongbox | Nobody on the stage's side of the door | A mitflit recruit walks in unnoticed, and can open the drawer without a fight | The floor; the back door | The list, the drawer, and the strongbox in a raid | hidden, *proposed* as glimpsed: a door at the side of the stage |
| **The back door** | The way out to the alley | The Pigeons, if the cases are moving | A recruit posted here stops the cases going out, or watches them go | Under the stage; the back room; the alley | Nothing | hidden |

### The Counting House (Episode Six)

*A narrow building on the old waterfront, three brass plates on one door, on fire.* This is the Book's hardest
complex problem. There are three things in the building that cannot all be saved: Abacus and his book, the ledgers
and the press. Every pair of hands on a stair is a pair not carrying something else. The fire's clock takes a
floor's stairs or a floor's air each round. Her model fits this best of all: six tokens, three floors and a clock.
**Its dialogue** is Abacus, who will not leave his book, and it is short and in the smoke, so no stage of its own
is needed.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **The paper stall** | The corner newspaper stall | The seller, who noticed a gentleman in grey gloves that afternoon | Asked, the seller describes him. Waited for, the next afternoon, a parcel and a card | The street door | Nothing; the seller's word is the find | discovered |
| **The street door** | The door with its three plates (a bookmaker's, a moneylender's and a public notary's); *proposed:* the notary's counter on the ground floor | Nobody, once it is alight | The way in, and the way out | The paper stall; the stair | Nothing | discovered |
| **The stair** | The one stair through every floor | Mr. Nezu, coughing, with a deed box, who asks the nearest uniform to carry it out | The fire takes it floor by floor. Running it twice is how Abacus and the ledgers both come out | Every floor; the cellar | Nezu's box, which holds Cicada's accounts, if they search it | discovered |
| **The ledgers' floor** | The ledgers: who has been buying permits, and what they paid with | Nobody | The six came for these. Saved, they prove that somebody above the gangs pays for all of it | The stair | The ledgers | discovered |
| **The wager room** | The top floor, where the evening wager on tomorrow's count is played | Abacus, who will not leave without his book; at the count book, a recruit already here | If a recruit is at the wager, the fire begins with them inside | The stair | Nothing; the book is Abacus's | discovered |
| **The cellar** | A seal press bolted to the floor, with the Directorate's crest in its casting; a slip pasted inside its cover, initialled N; the coal door to the quay | Nobody | The last to burn and the hardest to leave. Reading the slip costs the round that somebody else needed | The stair; the coal door | The slip inside the press's cover | hidden: a Tug-Yard Hand knows the coal door |
| **The outside wall** | The drainpipes, and every floor's window | Nobody | A mitflit recruit goes up the outside unseen, which nobody else can | Every floor's window; the quay | Nothing | hidden |

### The Works Yard (Episode Six)

*Croglang Works, on the canal behind the harbour, inside the mile.* It is the chapter's great fight, and meant to
be extreme. Two hundred workers have to be got out, three things to be led somewhere, Section Four's two downed
machines to be got clear, and there is a locked shed with a man who has every right to keep it locked. The six
will split, because there are three jobs. **No dialogue here needs its own stage.**

**The ground, for step 4** (the Map Agent, 28 November, 8ed0bdd3). `DEPTH.md`'s "canal behind the harbour" is real,
and its old lines stay.
- **The canal:** a straight, quayed cut off the harbour basin, about 400 m long and 25 to 60 m wide, running
  south-west along the works' north-west side. It is a dead end, and does not lead inland.
- **The canal wharf:** the works' long north-west sheds stand on its bank, and slag can lie there in heaps.
- **The far bank:** a lane runs down the city side.
- **The canal fence:** the canal's head stops about 80 m short of the works' gate road. A fence across that gap is
  the natural way in on foot, and the fence the Laughing Stock comes through. The other way in is over the water
  from the far bank.
- **The edge of the mile:** unchanged, the shore road just beyond the canal's head, where step 1 put Lieutenant
  Arima.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **The gatehouse** | The lobby, with three portraits (the founder, his son and the present Mr. W. Croglang, all with the same chin), and a framed photograph of the Croglang Home | The works manager on the steps, begging the Directorate to keep the things from the shed; afterwards, Pip at the gate, if a friend | He says "process chemicals", and believes it | The rolling mill; the crane track | The portraits and the photograph: whether anybody looked | discovered |
| **The rolling mill** | A mill the length of a street, hot | Two hundred workers; the hurt | Emptied first, or last. The last out tell the papers who pulled them out | The gatehouse; the crane track | Nothing; the hurt are found by whoever looks for them | discovered |
| **The crane track** | The track down the middle of the yard | Two of Section Four's five machines, sitting down with their pilots inside; Reika Asano | The things go for the same joint on every digger. Lead them down the track, and the mill empties behind them. The Laughing Stock drags out whoever is down | The gatehouse; the rolling mill; the slag heaps; the east shed | Afterwards, the crust of grey the things leave | discovered |
| **The slag heaps** | Slag along the canal wharf; the canal fence | Nobody; the Laughing Stock, through the fence, as the net | A road for a machine that can climb | The crane track | Nothing | discovered |
| **The east shed** | Low, windowless, one small door | A works policeman, under orders to admit nobody, the Directorate included | The things make for it, and deal with whatever stands in between | The crane track; the cold room | The door itself: forced, it opens on frost | discovered |
| **The cold room** | Racks of sealed drums under frost; a pipe | Nobody | Reached by one of the things, it goes through the wall as if it were paper, and the fight is twice as hard | The east shed; the pit | The drums, for a breath before the frost closes the view | hidden |
| **The pit** | Beyond the racks: something the size of a house, under a tarpaulin | Nobody | A shape, seen for one breath, and no more (S-benefactor) | The cold room | Nothing; it is seen, not searched | hidden |
| **The shore road** (the garrison) | The corner behind the works, about 250 m down the gate road, where the gate road meets the shore road and the mile ends | Lieutenant Arima | Leading the things across it, or following them, means asking his leave | The gatehouse; the city | Nothing | discovered |

### The cells (Episode Seven)

*Two places, so two plans.* The first is the city's cells under the Harbour Court, which hold whoever the police
took. The second is the island's cells behind the provost's office, which hold whoever the island took. Which
cells are full depends on the record. A cell starts hidden, and is discovered when the record says its person is
held. The six can split, a token at each grille, ten minutes a cell. **Its dialogues** are the whole scene. Hirata's
new thought ("the nearest that anybody in Book One comes to the truth") and Nozomi's silence may each want the
stage of their own that her model allows.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **Custody** (the city's) | The sergeant's desk, and the rules | The cells' sergeant | A Constable's Child knows him and his rules. A Duty Section recommends releases here, and the magistrate usually agrees | Each cell | Nothing | discovered |
| **Sanza's cell** | A cell | Whistle Sanza, if taken in the drain or at the tug yard | He trades what he knows for a word to the magistrate: a quartermaster's runner paid the Salt Dogs, in cash, every month | Custody | His word: the runner and the cash | hidden |
| **Yuu's cell** | A cell | Yuu, sixteen, if the painter was handed over; not eating | He knows the rule for the walls, and the next three | Custody | His brush, if released | hidden |
| **Shinobu's cell** | A cell | Shinobu Kudo, if her hearing was adjourned, or nobody went | She asks whether the things were as big as people say | Custody | Nothing | hidden |
| **Hirata's cell** | A cell, and the next one along | Doctor Hirata, if still held; the woman in the next cell, whom she has been seeing to | Her new thought: nothing rose without the grey, and it rose hours after her people had gone home, once the street had filled | Custody | Her notebook of the nights, if released | hidden |
| **The doorman's cell** | A cell | A doorman of the Pigeons, if the Blue Pigeon was raided | He describes the new manager, and the agent's brass plate | Custody | His word: the plate | hidden |
| **The teacher's cell** | A cell | A schoolteacher of the forty, if Kiri's show was reported | She asks them, calmly, what they thought they were protecting | Custody | Nothing | hidden |
| **The provost's desk** (the island's) | The visitors' book | The provost | The book has two names in it every evening: Hanae's, and Lance Six's | Nozomi's cell | The visitors' book | discovered |
| **Nozomi's cell** | A cell | Nozomi, if she was turned in, waiting for her court martial | She will not talk to them about anything | The provost's desk | Nothing | hidden |

If Nozomi was never taken, the island's cells are empty, and the provost's notice for her is on the Duty Section's
own board, which belongs to the ready room and not to this plan.

### The scrapyard (Episode Seven)

*Half a mile of wrecks on the mud flats, inside the mile.* It is a raid in machines, with finds hidden in the
wreckage, a gantry that moves the fight, and the garrison at the gate. The six split by machine, and the crane
decides where somebody ends up. **Its dialogue** is Shimazu at the gantry, on the third answer, and it may want the
stage of its own that her model allows.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **The landward gate** | The yard's gate, onto the open mud flats, well inside the mile | Hulda Brack, if she was brought | The way in, and the way a bolting rig goes out | The wreck field; the flats lane | Nothing | discovered |
| **The flats lane** (the garrison) | A lane across the flats, past the long sheds, about 550 m to its head, where it meets the first city street and the mile ends | Lieutenant Arima, with his notebook, at the head of the lane | A rig makes a run for the city. Follow it with his leave, without it, or let it go | The landward gate; the city | Nothing | discovered |
| **The wreck field** | Hulls, boilers, tram bodies | The Scrap Sisters, a dozen of them, in four rebuilt diggers | The rigs come out to meet them, on ground they chose. The Sisters put machines in the mud and send the bill | The landward gate; the gantry; the mud; Shimazu's shop | The wreckage, where the three small weapons may be | discovered |
| **The gantry** | A magnet crane that can lift a lighter | Big Sister Shimazu, the Magnet | Whatever stands under it is picked up, pilot and all, and set down somewhere worse. On the third answer, the six walk up and talk to her | The wreck field; the mud | Nothing; it is the fight's twist | discovered |
| **The mud** | The flats, and the tide | Nobody | Rigs sink in it, and a light vehicle goes further than a Frame. A Tug-Yard Hand knows when the rigs will sink | The wreck field; the gantry | Nothing | discovered |
| **Shimazu's shop** | Her shelves of stock for the freelances; the three small weapons of exact workmanship; the customers' book | Nobody, during the fight | Shown one of the weapons, Pip goes very still | The wreck field | The shelves (the weapons), and the customers' book in a raid | hidden, *proposed* as glimpsed: a shed among the wrecks |

### The booking office (Episode Eight)

*Two rooms over a tram stop, with a painted sign: theatrical bookings, halls and squares.* It is a fight with a
search inside it. The choice of where to look matters: whoever reads the wall and whoever searches the desk get
different things. The six split between the dockers, the window and the desk. **Its dialogue** is the Anchor's
offer of the door. It is short, and it opens the fight or ends it, so no stage of its own is needed.

| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |
| --- | --- | --- | --- | --- | --- | --- |
| **The stair** | The street door and the painted sign | Nobody | The way in | The front office | Nothing | discovered |
| **The front office** | Filing cabinets; a wall of handbills for magic shows, every hall Cicada has booked this spring | Four dockers playing cards on a trunk | A cabinet comes down across the doorway on the end of the hook | The stair; the back office | The handbills | discovered |
| **The back office** (*proposed:* the scene does not say which of its two rooms holds what) | The desk; the calendar (Bell Street, a date, *for A.*); the window over the tram stop; in the desk's bottom drawer, the list | The man with the hook, at the desk, writing slowly with his left hand | If he knows them, he offers the door. Otherwise he holds the room until a docker gets the calendar out of the window, and then goes out of it himself | The front office; the tram roof | The calendar, read or copied; the bottom drawer, where the list is | discovered |
| **The tram roof** | A tram pulling out below, and its live wire | The Anchor, if he went through the window | The chase over the tram roofs ends at the depot, where he is gone into the sheds | The back office; the depot | Nothing | hidden |

### Not keyed, and why

- **The discredited papers** is an investigation, but it runs across the city, not through one building. A paper
  in the archive leads by three roads to a bill in somebody's pocket, the instrument makers' counter and a name
  looked up on the first day, with a fourth through the doctor. A floor plan would have to invent an archive to hold
  it. **Decided** (the Boss, 26 November): it takes GM Core's research subsystem, the depth her rule asks for in
  the form that fits, and the archive stays unkeyed. The Rules Agent sets the subsystem's numbers at the line.
- **Getting there first** is a map of three places (Bell Street, the small square and the warehouse), not rooms.
  Rooms for the warehouse are a choice for Bell Street's own pass.
- The rest are talk, a race or a choice: the refit, the school, the people who pay, the wall trap, the interview,
  Playing the enemy (a fight on open ground), Kiri's show, the ambush, pump watch, Sports Day, the ready room, the
  second queue, the rally, what irregular means, Visiting Day, the tarp and the Soldier's word.

**For the line, in Chapters 1 and 2** (the rule decides each as it comes), the strongest candidates are:
- the storm drain (Flood Tunnel Clearance);
- the bell-post (twenty doors and a back room);
- the stores audit;
- the tug yard;
- Bell Street by daylight;
- the fish market.

### The rule, for PROTOCOL 15.2 (provisional)

Added to the narrative pass, once the form is agreed:

> A scene whose objective is investigation, or which asks the players to resolve a complex problem, is keyed room
> by room (C144), in the form agreed for `DEPTH.md`, the GM Book page and the stage (C145). "Lots of scenes won't
> need it" (C144), and those are not keyed.

The details of what a room holds are left to that form, so that the rule does not fix a syntax before it is agreed.

---

## The new fights

Levels 4 and 5 each hold three fights now:
- **level 4:** the Blue Pigeon, the ambush and the Works Yard, with the Counting House's fire as a hazard;
- **level 5:** the scrapyard, the booking office, and the warehouse on the night of Bell Street.

The checklist wants five or six a level. Her rule is fewer, harder and plot-critical, and GM Core's advice for
people-fights is to keep the severe one for a reveal (`references/GM-CORE.md`, step 4). I propose two new fights,
one a level, which makes four each. Both are severe for six (180 XP of foes, by GM Core's table for six) and both
come with a way out written in, so that nobody dies unless a player chooses it.

### 1. Playing the enemy (level 4, Episode Five)

*From the ground up.* At the end of Chapter 2, Captain Oshiro of the Duty Lance said that the six would tell her
how those things move. This is where she means it. On the harbour flats she stages an exercise:
- Section Nine plays the hostiles, in their machines, with their new refits and practice rounds.
- The Lance's seven best pilots, in better machines than the six will ever own, engage them under the Lance's own
  standing order.
- Wren reads the net, as she would for a real call. Hesk umpires, and wants it by the book.

The six can fight the Lance as hard as they like, and lose with honour or win. Or they can play the things as they
really are, standing still and turning only on whoever strikes them, which no rule of engagement covers. The Young
One is among the seven, and does what he did at the Point: he stands where he is told, and does not fire.

*Why it is plot-critical.*
- **It closes a gap in the Watcher's learning.** At the Works Yard the Breakers go for exactly what each refit leans
  on, because the thing in the sky "learned it by watching your players". Today nothing between the refit and the
  Works Yard shows it the six fighting with those refits, since Sports Day is a race. This exercise does, and the
  thing in the sky watches it.
- **It decides the Lance at Bell Street.** What Oshiro takes away (that they can be beaten by fire, or that they
  turn only on whoever strikes) is how she behaves when the Lance walks, and whether she asks on the net who is in
  danger.
- **It moves two standings,** the island's and Section Four's, if the six bring them in.
- **It carries the Young One's trail** in plain sight, for whoever watches the one pilot who never fires.

*Hard by her rule.* The Duty Lance is the best opposition on the island, so this is a severe fight in machines.
Its way out is that it is an exercise: Hesk stops it, nobody's ammunition is live, and what is at stake is pride
and a lesson. It is also the six's only fight in machines at level 4 before the Works Yard, and the checklist wants
one at every level from level 2.

*No new people.* It uses the Lance (Oshiro, the Young One and the pilots who already have names), Wren, Hesk and
Brack's shop.

### 2. The Soldier's word (level 5, Episode Eight)

*From the ground up.* The Soldier is Kuze, once a Directorate instructor and now Cicada's armed wing, a man whose
squad has never killed anybody. In Chapter 3 he took evidence off the six, and Book One promises that "he will come
back with one new trick each time, and the way to beat him never changes". In Chapter 4 he wants the memorial
called off, because there will be too many guns.

He knows from Cicada's source on the island that Section Nine is Duty Section, and that the standing order says
machines leave the gate armed and engage hostiles in a crowd. So on a night in the last week he comes for the six
once more, in the stepped lanes of the Slope, where no machine fits. He is not there to take anything. He is there
to put them on the ground and tell them, in the only way he knows: keep your guns off the Slope on the fourteenth.
The trick that beats him is the one they may have learned in Chapter 3: put a life in his way, and he stops.

*Why it is plot-critical.*
- **It carries the ending's floor** (below). It comes whatever the six have found, and to a table that found
  nothing, it gives the date and the place. This is GM Core's own device for a mystery whose trail stalls: it sends
  somebody who wants it left unsolved.
- **It decides how the Soldier's squad stands in Bell Street,** beside the kneeling people, and whether he trusts
  the six enough to keep his people still when they ask him.
- **It sharpens the question of the live rounds.** The man who has never let anybody die is the one telling them
  not to bring the guns.

*Hard by her rule.* He is a worthy opponent with a trained squad: severe for six, on foot, in lanes too narrow for
machines. His way out is the one Book One gave him: he withdraws by the book, and kills nobody.

*No new people.* The Soldier and his squad, met in the ambush.

**If the Boss or she would rather have only one,** I would keep the Soldier's word, because it carries the floor.

---

## The floor under Getting there first

Today Getting there first "needs at least two of three things" (the discredited papers, the booking office's
calendar, the boy's painted walls), and Sumida trades for a missing third. It says nothing of a table that found
none. My choice is two roads, both already in the world, so that the six are in Bell Street anyway, knowing less:

1. **The Soldier's word, in Episode Eight**, as above. It reaches every table, and gives the date and the Slope.
2. **Wren's footnote, at dusk on the day.** For a table that planned, Miss Tanuma's telephone call is the sign. For
   a table that did not, Wren says it on the net in her footnote voice: the count is nought, and it is a year
   tonight. She does not say go. She never chooses for them.

*What they know less of.* They have no method, so they don't know that the things will rise, or when. Nothing is
known of the stewards or the warehouse. Section Four has not been told, and Sumida has not been asked. No plan is
on the fitter's bench. They walk, or run, from the island as the lanterns catch.

*What does not change.* A table that chose to obey Vetch has already heard both, and stays where it chose to be,
so that branch stands as written. The obey-or-go choice is still theirs, now at dusk.

Chapter 4's How to deal it changes to: two of three let them plan the night; one, and Sumida trades; none, and the
night still finds them (Getting there first says how).

## The garrison

The garrison is the thinnest of the eight standings: before Bell Street the six can move it only at the Hearing
and the Point. What wins it is asking leave, so its moments go where a machine reaches the edge of the mile.

1. **The scrapyard (Episode Seven), the main moment.** Written in step 1. The yard is well inside the mile: its
   landward gate opens onto the open mud flats. A lane runs from the gate across the flats, past the long sheds, to
   the head of the flats lane, about 550 m up, where it meets the first city street. That corner is the mile's edge,
   and Arima stands there with his notebook. When the fight turns, a rig makes a run for the city, and the run up
   the lane is the moment:
   - **asked**, Arima gives a leave for that street and that hour, writes it down, and the standing rises a step;
   - **followed without leave**, it is "a machine where it has no leave", and the standing falls;
   - **let go**, the rig is gone into the city with its Sister, and the city's bounty for it.
2. **The Works Yard (Episode Six), a smaller one.** Written in step 1. Croglang Works is inside the mile. Behind it
   the gate road runs about 250 m to the shore road, which is the mile's edge, and Arima is at that corner. The
   railway's crossing is further inland, outside the mile. Leading the things across the shore road, or following
   them, means asking his leave on the net. A table that leads them down the crane track, inside the walls, never
   needs to.
3. **His voice in both answers passes,** with what the six can see, change and sway, so that he is named in more
   than three lines.

*The map.* The Map Agent checked both edges (c79255ef, at-harbour-mile's `checked:` line), and the moments follow
the ground it found. Neither corner is a named place. Whether either should be is a question put to the Boss.

---

## What is hers, for the Boss to put to her

1. **Two new scenes.** Playing the enemy, and the Soldier's word, told from the ground up above. Both use people
   already in the Book. Either can be struck, and the second carries the floor.
2. **Chapter 4 opening with the world's answers to Episodes Five and Six,** my reading of "now, from the plan".
3. Nothing else needs her now: the episode titles, the cut and which scenes are keyed are mine to decide, and to tell
   her. How rooms are written in `DEPTH.md` comes to her with the Stagecraft and Scene Agent's form (C145).

## What I need from others, through the Boss

- **D numbers,** when she agrees to the new scenes: a D record for each, claimed by message.
- **The Map Agent:** where the mile's edge meets the scrapyard and Croglang Works.
- **The Stagecraft and Scene Agent, through the Boss:** the rooms' one form across `DEPTH.md`, the GM Book page and
  the stage (C145), for me and the Rules Agent to agree. Until it is agreed, no room is written into `DEPTH.md`: the
  keyed scenes' steps (3, 4, 6 and 7) write everything else, and their rooms go in once the form is agreed.
- **The Paizo Rules and Mechanics Agent, at the line:** how an exercise with practice rounds is scored, and the
  Soldier's way of putting people down without killing them, on SF2E's own rules.
- **The NPC Agent, at the line:** the Lance's machines and pilots as foes, and the Soldier's squad.
- **The auto-sync:** no pause needed. This pass touches only `story/`, which is not shipped.

## Usage

The week stands at 97% and resets on 28 November at 02:00 UTC. Steps 2 to 7 are each a large round. If the limit
stops me, the step in hand is left with its script unrun, or run and reported, and the line at the top of this file
says which.
