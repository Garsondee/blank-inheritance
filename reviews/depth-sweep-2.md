# DEPTH.md, the second sweep: the rewrite read end to end by a reader who wrote none of it

*The QA Agent, from 25 November 2026, for the Boss Agent.*

On 25 November Ingram read the first sweep (`reviews/depth-sweep-2026-11-25.md`) and asked for "a full end to end
rewrite of DEPTH.md". The Plot Agent rewrote it whole, in parts 1 to 34 (last commit 744f00b4). This is the read that
REWRITE.md asks for next: a reader who wrote none of it sweeps it again, end to end, with the same checklist. Then its
findings are fixed the same way, and Book One is ready for her to read.

Nothing in DEPTH.md has been changed by this sweep. It lists; it does not fix.

**Severity.** **High** would mislead the GM or break the story at the table. **Medium** weakens a scene, or leaves a
question a player will ask with no answer. **Low** is polish.

**Line numbers** are those of the copy read: `git show 744f00b4:reviews/plot-2.0/DEPTH.md`, 12,527 lines and about
178,000 words. They will drift as the live file is edited, so each finding also quotes the text.

**Sources used:** DEPTH.md, `reviews/plot-2.0/ledger/` and the first sweep, plus Ingram's taste file for her choices
pass. No old material was opened (D76).

---

## 1. What we look for

The first sweep's checklist, unchanged: its section 1, codes A1 to G3 (facts and continuity; cause and plot logic;
people; prose and the habits of a language model; concepts and the world; incompleteness; at the table). Each finding
below carries one of its codes.

**One addition: H, her choices pass.** In her words, 25 November:

> What assumptions are we making about the player's choices? … What if a scene has natural alternative ways to
> conclude it or resolve threads within it but the scene is written to assume the players only take one route. Do we
> cover a range of ways in which the players might resolve a scene or resolve a challenge and do we describe the
> outcomes in a consistent way with that decision rippling forwards through the scene?

- **H1. One route assumed.** A scene or challenge written as if the players take a single road, when there are
  natural others.
- **H2. A route with no outcome.** A way out is named, but nothing says what follows from it.
- **H3. No ripple.** A choice is made and its outcome is not carried forward: the later scene still reads as if the
  other road was taken.
- **H4. A six that the page did not plan for.** A recruit the Induction allows (a made recruit, a hidden one, a
  mitflit, one from far away) whom a later scene cannot hold.

Each part of Part Two gets its own **Choices** list after its other findings. Part One is fixed history, so it has
none.

## 2. How it is read

1. **Mechanical scans first** (section 3), with the first sweep's script, run on the copy.
2. **Then by hand, in order,** a few hundred lines at a time. Findings are written here as each piece is read, and a
   ledger of facts (section 5) is carried forward.
3. **Then the ledger is checked across the document.**

Where a finding of the first sweep has been fixed by the rewrite, section 6 says so. Where it is still there, it is
listed again below as "still there".

**Progress:** see section 8.

---

## 3. Mechanical scans

The first sweep's `depth-scan.mjs`, copied and run on the copy.

- **Placeholders and leftovers.** None: no TBD, TODO, `null`, authorship marks, Mine or Yours. Four "to be ..."
  phrases, three of them expected:
  - L2835, the gallery: Evangeline's "level is to be ruled (provisional)". Still there from the first sweep. It is
    expected only while her statblock is being rebuilt; once it is done, this line should go. *F1, low.*
  - L12300 and L12311, Book Five: "still to be written". Expected (D95).
  - L6042, "a receipt to be written". This is prose, not a placeholder.
- **First person.** One hit, L5012, and it is a speech ("and so, I think, are you"). Not a finding.
- **A heading with no body.** L2854, "## Chapter 1", still runs straight into Episode One with nothing of its own.
  Chapters 2, 3 and 4 open with their shape or question. Still there from the first sweep. *F2, low.*
- **Stock phrasing, much reduced since the first sweep.**
  - "Is not X. It is Y": 7, down from 9. None is wrong in itself. *D2, low.*
  - "Quiet" and "quietly": 19, down from 58. No longer a tic.
  - "Never once" and "only ever": 15, the same as before. Each is read in section 4 for whether it is a trait or a
    fact.
  - Hedging words ("perhaps", "seems", "maybe"): 15. Each is read in section 4.
  - No em dashes, one "not X, but Y", four "in that moment" or "a long moment".
- **"Still to build, before your table is here. (What the red team of 16 November found thin in this Book …"** still
  opens Books Two to Five word for word (L10761, L11328, L11706, L12208). The red team is retired (C30), so each
  points at a document that is no longer part of the plan. Still there from the first sweep. *F3, low.*
- **Repeated phrases.** Nearly all are the cards' own labels ("what can be found, given or taken", "where it bends
  for the six you have", "a hero point if you give one is for"), which is as intended. In the prose, nothing repeats
  four or more times.
- **Names.** No misspelt names. The close pairs the script flags (Sora and Sorn, Esther and Either, Whiting and
  Writing) are different words or people. "Monday" at L2458 is the real table's evening, on the players' page, and
  is right beside the setting's "Moonday".
- **Book One's scene cards.** Every scene has its Open, Levers, Landings and Cannot happen. Only Episode One's Scenes
  1 to 4 have a mechanics card; the rest are missing it. As in the first sweep, that is expected while the mechanics
  pass reaches each scene in turn (D139), and is not counted.
- **Long sentences.** 8 run past 55 words. Five are table rows or record lines, and three are her own words in Kept
  for later. Not findings.
- **The word counts on the first page (L12 to L17) are well out.** It says the Induction and Book One are "about
  eighty-five thousand" words and Books Two to Five "about twenty thousand". Counted on the copy: Part One about
  21,000 (right), the Induction and Book One about 130,000, and Books Two to Five with Part Three about 25,000. The
  total, "more than a hundred thousand", is true but is now nearly 178,000. *A3, low; the page's first fact.*

---

## 4. Findings, in the order of the document

### The opening pages (L1 to L108)

- **L80 to L81, "Five are there: the Induction, the cold open, the Mind's Eye, the Road In and Intake Medicals.
  Assembly is next."** This is a status line in the plot, and it will be wrong the day the next scene goes live.
  It was right or nearly right on 25 November (Intake Medicals was proved in the rig that day, and is with the Boss
  for its live check). Status belongs on the state board, with at most a pointer here. *A7, low.*
- **L91 to L97, "When the rewrite reaches Book Four, it brings you a proposal from the four founders' whole stories,
  with the players' choice as one way."** The rewrite has reached Book Four. Book Four now carries that question as
  C107 ("This is not decided, and the text works for each of the ways it can be", L12041) with a proposal waiting on
  her (L11716). The front page still speaks of it as future, so she cannot tell from her first page that a proposal
  is ready for her. *F4 and A7, low to medium.*
- **L68 and L1226, "Baldwin's spy for thirty-six years".** Checked and holds: hired by the works in 4885, and 4921 is
  thirty-six years on. (Baldwin found her in 4863, so she has been his for fifty-eight years and his eyes on the
  island for thirty-six. Both are right as written.)

### Part One: 1 to 4, the offer to the long dig (L110 to L463)

Clean. The dates hold from the first night to the year 309 (section 5), and the rewrite has answered three of the
first sweep's points here: Amaznen's motive now runs through his three forbidden things, the old canon is no longer
cited, and the walkers who did not arrive are now counted ("about five and a half thousand died in the shaft or at
its mouth").

- **L442 to L453, the walkers' count is a hundred over.** Nine thousand arrive and about 5,500 die, which leaves
  about 3,500. Then about 3,000 lie down in the shaft and about 600 stay outside, which is 3,600. Each number says
  "about", but this table counts. Five thousand four hundred died, or "about two and a half thousand" lay down,
  would close it. *A3, low.*
- **L436 to L438, the doors that open for a mitflit, and "the smallest person in the campaign lets them out".** A
  promise to four later scenes: the founders in 4771 (kept, L924), the fitter in Book Three, the six shut in in
  Book Four, and the smallest person letting them out. Carried in the ledger, to check when those Books are read.

### Part One: 5 to 10, the long silence to the thing that got loose (L464 to L916)

Clean on dates and counts: the Baldwin generations (4612, 4640, 4668, 4696), Inicrium's seventy-six years to Whale
Night, the sixteen days and three days of First Impact, the seventeen days of the rift, the swarm's three years of
gathering and forty years of drifting (4721, 4724, 4768). The first sweep's points here are answered: the ore is now
stated, not guessed; the two who came back are no longer called mages; "nobody now alive can say why" is now "the
few who know why have never said"; the eyes have hung over the bay "since 4768", and the deck fight is part of the
plot.

- **L912, "It means no harm, and it wants nothing from anybody."** Seven lines above, it "waited to be taken aboard
  and carried home", and Book Two's answer is that "it is answering a ship's call". It wants one thing very much:
  its ship. The sentence means it wants nothing from the people of Kurose, and should say so, because this is the
  paragraph called "the centre of the whole campaign, put as plainly as it can be". *D1, low.*
- **L914 to L915, "(Claude plays the Watcher. The part fits ...)".** A production note in the middle of the history.
  If it is a fact about the table, it belongs in How Book One is built, where the GM looks for how the evening runs.
  *D7, low.*

### Part One: 11 to 13, Kurose to the long quiet (L917 to L1474)

Clean on dates: the twenty-five years of digging Frames, the bells from 4774 and the Bell Office from 4790 (so "a
hundred and thirty years" of strips), Whale Night's dead (52 and 160 make 212, and 160 is "three times as many" as
52), a hundred and twenty-four years of laughing at the Dawnflower, the Ban in 4808, Baldwin's 153 years in 4829,
Evangeline's ages (21 in 4771, 113 in 4863, 171 now), Manako's (20 in 4879, 23 at the congress, 58 when he met Aoi),
and Nobu's (17 in 4879). The first sweep's Lid, feed, Sap-gap and revenge points are all answered (section 6).

- **L987 to L988, "every faith built a temple at Kurose: twenty of them".** Golarion has many more than twenty
  faiths, and a player who knows the setting will ask which ones did not come. "Twenty faiths", or "every great
  faith", says what is meant. *A3 and E1, low.*
- *(Checked and cleared, on reading Episode One: L1066, "when a bell rings in a tea house in Episode One, and
  everybody but one old man ignores it". It is the Errand: at Shigure-an the three empties the room, the Dawnflower
  follows, half the room laughs, and Manako stops pouring (L3902 to L3910). A first reading looked for it in the
  Mind's Eye and did not find it.)*
- **L1149, "three people were making themselves ready, none of whom knew about the other two."** It is false for
  the first of the three. Baldwin, the exile, recruited the fitter in 4863 and paid for her schooling (L1196 to
  L1226: "He thinks of her as his heir. She thinks so too"). He has bought Sap from the chemist since 4884, through a
  courteous buyer, and the still poured into the sky is his (L1356, L1563). The chemist knows neither of them, which
  is true. The fitter knows the chemist's hand: she "has seen it every season, on the invoices for the preparation
  that keeps her patron alive" (The Train Back, L4002 to L4004). But the sentence that opens the section tells the GM the three
  threads are separate, and the section then shows Baldwin holding two of them. "None of whom knew what the others
  were doing" would match. *A4, medium.*
- **L1157, "(He was the third human to have it, and he has never known that.)"** The first two to have the ship's
  medicine are the two who came back (L809 to L813). Who they are belongs to their players: their classes, "and the
  basic facts of them" (L719, D163). Calling Baldwin the third human makes the two human, and that is the players'
  to say. "The third person to have it" keeps the point. *C7 against D163, medium.*
- **L818 against L1360, when the feed of the two who came back changes hands.** Section 9 says "Where the feed comes
  from changes in 4884". Section 13 says the doctor's standing order with Manako has run "for almost as long" as
  Baldwin's, which began about 4884, so it began after 4884. The leash itself now holds (it is the Council's money,
  through the doctor), which answers the first sweep. Only the year is loose. *A1, low.*
- *(Checked and cleared, on reading Intake Medicals: L1426 against L1628, the blood screen. "This spring he began
  to screen recruits" and "which he has not yet tried on anybody" agree once Intake Medicals says "These six are the
  first people he has ever tried it on" (L3287): Part One speaks from the day the six arrive.)*
- **L1467, "He is in his sixth or seventh body."** Still there from the first sweep. A count the GM may need when a
  player asks or a ghost is named, left as a guess. If the guess is Hyuck's own (he has lost count), the text should
  say so. *D8, low.*

### Part One: 14 and 15, Aoi and the city (L1475 to L1637)

Strong, and the dates hold (14 Gozran 4920; the circle grown in two years; the second Event "in a hundred and
twenty-three years"). The first sweep's undecided bell and its "young for the first time in a century" are both
answered.

- **L1565, "His landlord is young for the first time in two centuries".** The years are now right. But "his
  landlord" is used here for the first time, with no gloss, in a bracket about Baldwin. The GM has to guess that the
  people who gave Manako "venues" are Baldwin's, and that Baldwin owns the roof over him. Book One's part "The
  landlord's broom" (L2105) uses it as a name. One clause at first use would do: "Baldwin, who owns the buildings
  Cicada meets in". *D5, low.*
- **L1621 to L1625, mitflits in the city.** "Kurose has never hunted them. Nor do Minkai's courts count them as
  people: the ruling of 4721 holds on the Rock, and stops at the causeway." This holds with Part One and with her
  words on how the city treats them. It raises the question under the Induction's mitflit recruit below.

### Episode 0 · Induction (L1644 to L1789)

It holds together well. The ten backgrounds each point at real scenes, the four questions each come back, the
contingencies for the evening are good, and the week after the Induction is written in (C113).

- **L1677, "A mitflit recruit is built from the Rules Agent's ancestry".** A team role named inside the plot. The GM
  reading the Induction needs to know where the ancestry is (a rule in the gallery, or a file), not which agent made
  it. *D7, low.*
- **L1733 against L1772, why the date was brought forward.** The letter: "a family with a cousin on the island has
  heard that a pilot walked out." The card's Cannot happen: "Nobody is told why the date was brought forward." The
  rumour is the reason, or most of it. If the rumour is meant (and it is a good one), the Cannot happen should say
  "Nobody official says why", or "Nobody is told who walked out, or why". *A4, low.*
- **L1750 to L1752, "Each of them who was born carries a mitflit ancestor somewhere up a mother's line".** For a
  recruit of a Pathfinder people born in Kurose, or anywhere on Golarion, this follows from section 13: the marker is
  common in Kurose and "not rare anywhere", because the Scattered were in every country. But the Induction also
  allows a recruit of a Starfinder people, hiding who they are (L1664), and section 15 says such people came from
  other worlds, or their grandparents did (L1617 to L1619). A small blue grandmother up the mother's line of a
  shirren or a kasatha from another world is the first thing a sharp player will question, and nothing answers it.
  Either the text says such a recruit has the marker for a reason the story gives (a family on Golarion for
  generations, mixed blood), or it says they test clean, like a made recruit, and the scenes bend for it. *E1 and
  H4, medium.*

#### Choices (Episode 0)

- **L1668 and L1677, a mitflit recruit has a letter.** The call-up "takes the young people of Kurose and the country
  round it", and a recruit from further away is "called up as a resident". But Minkai's courts do not count mitflits
  as people off the Rock (L1621). So who put a mitflit on the register, and why did the call-up reach them? It may be
  the best hook the Induction has (the Directorate's ruling of 4721 counts them, the city's does not, and a mitflit's
  letter is the first time a Minkai office has written their name), but as written a player making a mitflit asks
  "why did I get a letter?", and the page has no answer. D182 says the scenes bend for a mitflit recruit; this is
  the first scene, and it does not. *H4 and E1, medium.*
- **L1671 to L1672, a hidden recruit's family.** "Their family knows only that they came to Kurose because they heard
  a call (D161)." That assumes the hidden recruit came to Kurose from elsewhere. But section 15 says the hidden
  people in Kurose came "or their grandparents" came, so a hidden recruit can be born in the city to a hidden family,
  and that family knows exactly what they are. The note should allow for both. *H1, low.*
- *(Checked and cleared, on reading the gallery: L1675 and L1753, a made recruit tests clean, and "what the marker
  is good for comes at the end of this Book". Rule · A made recruit (L2580 to L2585) answers it: the made recruit
  keeps their own machine from Hangar Two with every refit, is offered a way into a Gen Two later, and Book Two
  weighs the two so that it is "never a lesser seat".)*
- **L1708, "Why do they report on Moonday next, when they could have run?"** The contingency covers the answer "they
  nearly ran". It does not cover the opposite one, which a lot of players will give: the recruit wanted this, and
  volunteered before the letter came. The question still works for them, but the note "And why they stayed, on the
  night they meet the one who walked out: Nozomi" lands harder on a recruit who nearly ran than on one who was keen.
  A line for the eager recruit would cover the range. *H1, low.*

### How Book One is built: the shape to the landlord's broom (L1790 to L2149)

Strong. The engine, standing, liberty and the machines' three rules are clear and can be run. The level marks fall
where the shape table says (the drain, the third day, the fortnight, the Works Yard, Bell Street). Each level's three
kinds of fight are named. The table of what the thing in the sky learns bends to what the six really did. The DCs by
level are GM Core's (15, 16, 18, 19, 20, 22), and the boon's fortune effect is ruled against the Hero Point. "Thirteen
short parts follow" is right now (the first sweep found twelve).

- **L1814 to L1821, "By the pace your table kept over that adventure, about a dozen evenings a level, it is nearer
  forty."** A dozen evenings a level, over Book One's six levels, is about seventy evenings, not forty. The bracket
  sets out to show that Book One fits under the ceiling of about forty evenings a Book. At the pace it quotes, Book
  One would be nearly twice that, and at the "third to two thirds of Episode One an evening" it also quotes, Episode
  One alone is two to three evenings. The sum either needs redoing, or the sentence should say plainly that at her
  table's old pace Book One runs over its ceiling, and what gives. Her players' page tells them "Book One is twenty
  to forty of those evenings" (L2458), so the number reaches the players. *A3, medium.*
- **L1936, "it takes about a quarter of an hour for all six".** A liberty is cut between six visits of "a few
  minutes each", each with a place, a night and a boon card, and a trouble with a roll. Six times a few minutes is
  nearer half an hour. Fifteen minutes is the time if most of the six go together. *A3, low.*

### The mayor's lifeboat, the people of Book One, and who is hiding (L2150 to L2326)

The lifeboat is well built: six ways the secret can go, each with what follows. The three tables of people are
consistent with the scenes (the crew chiefs and Marrow make six, the Duty Lance makes seven, Section Four has four
and Taka and a gap).

- **L2163, "He cannot lie: when he says anything untrue, foxfire flickers at the tips of his ears".** The second
  half says he can, and that it shows. L2186 repeats "A man who cannot lie". Ingram's own idea is that freeing him
  from the curse "lets him lie undetected", which needs him to be able to lie now. "His lies show" says it, and keeps
  the trait from reading as an absolute. *C2 and D1, low.*
- **L2316 to L2318 against L2561 to L2564, catching a hidden person's tell.** Who is hiding: "A hard Perception check
  catches it at once, and plain attention catches it in time." The rule for a hidden recruit's tell, in the city: a
  success "notices that something is not as it seems, never what; a critical success knows." And the rule for what
  the table saw (L2649) reads a tell by Perception against Deception. Three wordings of one check, and the first
  gives more on a success than the rule does. *A1 and G1, low.*

### Faces in the crowd, and the gallery (L2327 to L2853)

Faces in the crowd does what she asked: people with a people, a way of being, and a quarrel. The gallery's rules
match the Induction, and the note on the desk now carries every count, including a refusal and a made recruit who
refuses.

- **L2581 to L2582, "At Book One's end five of the six machines wake (D160)."** True when exactly one recruit is
  made. With none made all six wake, and with two made, four. "The machines wake for every recruit who carries the
  marker" says it for any table. *H4, low.*
- **L2769 and L3708, Vetch, "never once right on the merits".** It is said three times (L2240, L2769, L3708). Read
  literally, the GM can never let Vetch be right about anything, which makes him a device. Ingram's taste is people,
  not absolutes. "Hardly ever right on the merits" or "wrong on the merits, today" keeps him a person who could, once,
  be right. *C2, low.*
- **L2775, Vetch's steps stop at indifferent.** He starts unfriendly, and his card says what indifferent, unfriendly
  and hostile do. Nothing says what happens if the six win him to friendly, though his Wins list ("a recruit who makes
  him look good to his superiors") invites them to try. *H2, low.*
- **L3619, the fitter's look: "her Perception (+25 ...)".** A number is given for her, while the gallery says her
  level "is to be ruled (provisional)" (L2835). If the +25 is the ruled number, the gallery line is out of date; if
  not, the look uses a number that may change. *A3 and G2, low.*

### Episode One: the day's bells, the cold open, and Scene 1 · The Mind's Eye (L2854 to L3137)

The cold open is clean and good. It asks one old player for five lines, it allows for that player being away, and it
keeps the bead's secret while showing it. The day's four bells hold against every scene: the Dreamer at twenty to six
and the Banker at ten past six make the Bell Office's slate "2" in the afternoon, Old Salt and the Dawnflower come
together at the tea house, and the radio reads "three at eighteen hundred". The flowers at the tram pole are "four days
old" and fresh every Thursday, so the first day is a Moonday, as the letter says. The Mind's Eye allows for a made, a
mitflit or a hidden recruit answering the bells question.

- **L2945, "it is read again in Flashback 8".** Book One ends with Flashback 1, the Proof. Whether a Flashback 8
  exists is for the later Books' reading. Carried in the ledger.

### Episode One, Scene 2 · The Road In (L3138 to L3269)

- **L3215 and L3140, "Two players may share a road".** Six players and five roads, and nothing says what happens when
  three or four choose the ferry, which is the likeliest road for recruits from far away. The scene works for any
  number; the card should say so. *H1, low.*

#### Choices (The Road In)

- **L3196 to L3197 and L3223, "Nobody opens a crate."** A recruit on the lorry who tries is stopped by the driver,
  once, and "the lorry goes on". A player who insists, or comes back to the lorry at the gate, has no outcome, and the
  card's Cannot happen forbids it. The same crates can be opened in the drain that night, where the guard is better:
  "Inside are chemicals in island stores packing, and in one of them a grey paste that nobody in the room can name"
  (L4203). The Road In could use that same guard (they may open it, and find what they cannot name, and the seal is
  now a matter for the Harbour Court), so the secret is kept without taking the choice away. *B9 and H1, medium.*

### Episode One, Scenes 3 and 4 · Intake Medicals and Assembly (L3270 to L3637)

Intake Medicals reads clean against the proof of 24 November: the refusal, the made, hidden and mitflit recruits,
and the note's counts all agree with the gallery. Assembly's five breaks each have all four degrees, and the one
question has nine answers ready.

- **L3400, Takamine: "Their names are read on the hill every summer".** Part One puts the second monument and its
  reading "inside the Directorate's island at Kurose" (L741 to L742), and the first liberty lists "the hall of names"
  among the places on the island (L4248). The names are read on the island, not the hill. *A1, low.*
- **L3446 to L3448, Vetch's rules: "The harbour mile."** How Book One is built says the standing leave for the harbour
  mile exists "since the third day" (L2052). Vetch names it on the first morning. The Hearing says "Within the week" (L4983).
  Either the harbour mile is an old name and the leave only becomes standing later, which the text should say once,
  or Vetch should not name it yet. *A1, low.*

### Episode One, Scenes 5 to 9 · First Period to The Train Back (L3638 to L4029)

Each scene has its ways it can go and where it bends for the six, and the Errand's landings feed the drain, the third
day and Bell Street as promised. Croglang's library answer (a brochure, three generations of Mr. W. Croglang, "nobody
has ever seen two of the three in the same room") is the best kind of wall.

- *(Checked and cleared: L3728 to L3730, Nobu "paying for a still". Part One names only the "friends" who gave
  the still, but Book Three's raid says the still's money "turns out to come partly from inside the Directorate
  itself: from a mild quartermaster" (L11380). The first sweep cleared it the same way.)*

#### Choices (The Errand)

- **L3929 to L3931, "Every stop but the tea house can be missed ... Plink always sends them on to Manako."** The
  tea house is the one fixed stop, and the only road to it is Madam Plink. If the six skip the instrument makers, or
  go straight back to the island once they see that the docket is a joke, nothing says how they come to Manako, and
  the day's fourth bell (L2868: "It rang because six young soldiers had just sat down at a table with the one man in
  Kurose who can still be saved"), the Dawnflower lesson and Shigure-an's landings all wait on it. A second road
  (Miss Tanuma or Dame Ottoline sends them to "the old man at Shigure-an, who was sent for the same thing once"; a
  shower drives them in) would keep the scene's heart without forcing it. *H1, medium.*
- **L2868 and L3932, the Dawnflower if the six split.** "They split up across the stops" is covered for the clock.
  But the Dawnflower rings "because six young soldiers had just sat down" with Manako. If only two reach him, the
  bell still rings, and the reason should not need all six. *H3, low.*

### Episode One, Scenes 10 and 11 · Canteen and Flood Tunnel Clearance (L4030 to L4255)

The Canteen holds: Section Four is four and a gap, the radio's count is the day's, and Taka's five answers are all
true. The drain is the best-covered scene so far: the share, the fight, the retreat, an opened crate and a sluice that
never opens each have an outcome, and every room of Second Period is a tool in it.

- **L4182 to L4183, "That leaves the first bell and the fourth, and nobody will ever explain either."** The fourth
  bell is the Dawnflower, and the end of Book One turns on what it rings for (L1061 to L1066, and the Errand's own
  bracket, L3917 to L3920). "Nobody in the story will ever explain either" is what is meant: the players may still
  work it out. *D1, low.*
- **L4188, "a two-hundred-year-old signature on a charter that looked like a doctor's scrawl".** No scene so far shows
  the six a charter, or its signatures. Assembly names the charter but does not show it. If a copy hangs somewhere the
  six pass (Assembly's platform, the corridor of portraits), the scene that has it should say so. *F3, low.*
- **L4239 to L4240, "the Day Board is friendly from tonight, whatever happened at the tram stop".** A standing moves
  "by one step" (L1898). If the tram stop ended in **bad blood**, a single night cannot make the Day Board friendly by
  that rule. "One step warmer, and friendly if the tram stop went well" keeps the rule. *A1, low.*

#### Choices (Episode One, as a whole)

The episode is well covered. Every scene has a "Ways it can go" list, and every scene from Assembly on has "Where it
bends for the six you have". The two mediums above (the crate on the lorry, the tea house) are the only
places found where one road is assumed.

### Episode Two, Scenes 1 to 4 · As Discussed to The Night Off (L4256 to L4517)

The count is nought on both days, as its own note says, and the Empress's one stroke falls after midnight, as the
Names scene and the bell-post later agree (L5067 to L5070, L5735). The Lesson's four rooms each leave a gap, and the
crate on the sea wall can be opened, which is the guard the Road In lacks.

- **L4267 to L4268 against L4294, the vial.** The scene opens with "He ignores whatever they handed in. The vial sits
  in its padded case on his desk", as if for every table. Its own Ways say "If they filed it, the vial is on his
  desk". A table that handed in nothing gets the vial anyway from the first paragraph. *H3, low.*
- **L4280 to L4284, "None of it makes him right on the merits."** Vetch's absolute again, here as the GM's
  explanation of him. Listed with the gallery's. *C2, low (counted there).*
- **L4983 against L2052, the harbour mile.** The Hearing: "Within the week there is a standing leave for the harbour
  mile." How Book One is built: "Since the third day". With Vetch naming it on the first morning, that is three
  times for one fact. Listed with Assembly's. *A1, low (counted there).*

#### Choices (Episode Two, Scenes 1 to 4)

- **L4449 to L4451 against L4237 to L4238, Whistle Sanza at the Lantern.** The Night Off's last orders has Sanza walk
  into the Paper Lantern for the berth money, and its Cannot happen says "Whistle Sanza always gets out of the door."
  But the night before, in the drain, one landing is **arrested**: "Arrested, Whistle Sanza is in a cell when the six
  are allowed to question detainees." A table that arrested him on the first night meets him free on the second, and
  nothing says why. Either the Salt Dogs send somebody else (the scene works as well with any collector, and a
  stranger collecting is a sign that the six's arrest cost the Salt Dogs a man), or he was let out at dawn, which
  the scene should say. *H3, medium.*
- **L4449 to L4450, "Whoever went elsewhere comes to the Lantern at closing, to collect the others."** It assumes
  that some of the six went to the Lantern. If all six chose other haunts, there is nobody to collect. The Ways cover
  "They stay on the island", not this. *H1, low.*

### Episode Two, Scenes 5 to 7 · Hangar Two, The Range, First Contact (L4518 to L4847)

First Contact is the best-built scene in Book One so far. It does not push; its three roads each say what a Frame
and what a vehicle can do there; it covers obeying, splitting, standing still, talking and aiming for the eye; and it
has two watchers whom the six can notice, one of whom can be hailed. Hangar Two's nine machines and its ways (nobody
wants a Frame, a recruit refuses to choose, a recruit wants to change later) are complete.

- **L3506 against L4474, which hangar the tarpaulin is in.** Assembly's one question: "What is under the tarpaulin
  in Hangar Two?" The Night Off: "Better is under a tarpaulin in the far hangar, Hangar Four." Part One also says
  "the far hangar" (L1387). Hangar Two is where the six's own leftover machines stand. A GM following Assembly sends
  the table to the wrong hangar. *A2, low.*
- **L4637 against L2360, the oldest pilot.** The Range: "the island's worst machine, with the island's oldest
  pilot", meaning the gnoll. Faces in the crowd: Silver Heron, "an elf of a hundred and ninety: the oldest pilot on
  the island". Both cannot be. (In years Hyuck is the older; in the body he wears, he is young.) *A1, low.*
- **L4612 to L4614, "watch six recruits become heroes for refusing".** Section Four's bracket assumes the six go.
  First Contact's own Ways allow them to obey, and then there is nothing for Section Four to resent. One clause ("if
  the six go") keeps it true. *H3, low.*

### Episode Two, Scenes 8 to 10 · The Apron, The Hearing, The Names Are Still Up (L4848 to L5093)

The Apron plays the obeying table as carefully as the heroic one ("Play it the same, and let the silence round it do
the work"), and its girl and boy are her own moment, kept. The crowd's chant of *Heroes!* agrees with her word that
she does not mind the city calling the six heroes. The Hearing rules on each recruit by what each did, and reads every
entry in Vetch's book.

#### Choices (Episode Two, Scenes 8 to 10)

- **L4977 to L4980, "Did the Directorate's machines enter the city this morning? ... They did not: the fight was on
  the island's own shore, and in the channel."** First Contact's third road is the city's waterfront, across the
  channel (the Apron: "Across the channel, faint over the water, the waterfront answers"), and it offers a Frame "to
  lift the tram clear or stand in the street". A table that sent a machine onto the waterfront has put a Directorate
  machine in Minkai without leave, which is the Bargain's one rule and the reason Arima is in the room. The Hearing
  answers his question for the table that kept to the shore, and for nobody else. It needs a line for the other
  table: Arima's question has a different answer, the standing leave of the harbour mile is born of it (or held back
  by it), and the garrison's first standing starts there. *H3 and A6, medium.*

### Across How Book One is built and Chapter 1

- **The GM's own words given back as authority.** "Your word, and the right one" (L4687), "Your note, and your
  moment" (L4899), "It is your own wish of September" (L5006), "Your own complaint about published adventures"
  (L1911). Ingram asked on 24 November that DEPTH.md carry no attribution ("saying who wrote what isn't really
  helpful") and that the reason for a decision be kept instead. Each of these has its reason beside it already; the
  "your" can go. *D7, low, as a group.*

### Chapter 2 · The Fortnight: the world answers, Kamo-ya, the beetle race (L5094 to L5595)

The world answers is the best-made page in the Book. Every power speaks for itself, says what it does in the first
half hour, the first day and the first week, and says what the six can see, change or sway. Each answer is written
for the table that went, with *If they obeyed* wherever the world would answer differently. The ten who said no each
changed the plan. Kamo-ya follows her note closely: six ideas for stopping the song, Ondine and Hinata underneath, the
letter, and its forty days, which run out the week after Bell Street, as the Book's later pages agree.

- **L5340 to L5343, and L6174 to L6175, the landlord and Mr. Pell: "He knows what the grey is, so he knows why they
  stood up where they did."** Knowing what Sap is (he lives on it) is not the same as knowing that a swarm nobody can
  see gathers where it is spilt. Manako needed forty years and a lens to learn that. If Baldwin knows it, from the
  makers' medicine in him or from the keeper of the stone, a clause should say how; if he does not, he knows only
  that the grey was in the water. *A4, low.*
- **L5550, the beetle race: "A week's pay to enter (Rule · The allowance)".** The rule for the allowance says it is
  kit money and "not a wage" (L2536). "A week's allowance" is what is meant. *A1, low.*

### Chapter 2: Episode Three · Persons Unknown (L5596 to L6394)

Each of its eight scenes answers the third day as it came out, and the bell-post's three finds are the best research
scene in the Book. The tea house again carries every way the sack's letter could have gone.

- **L6172, "His never is to leave a trail that ends at his own gate".** A broken sentence: a word is missing ("His
  rule is never to leave"). *D5, low.*
- **L6301 to L6302 against L4401 to L4402, the split crate.** The Point finds "the split one that was in the rocks by
  the sea wall, which a week of tides has carried out here". But Slack Water lets the six open that crate, and then
  "It goes to the stores with the job sheet". A table that sent it to the stores meets it again on the shoal. The
  Point works with two crates and a stave; it needs one clause for the table that took the split one away. *H3, low.*

### Chapter 2: Episode Four · Recorded, and Not Counted (L6395 to L7068)

Strong throughout. Bell Street by daylight lets the table do the sum (a bell at forty-one, a shot at forty-two,
nineteen bells at forty-three), and every other scene has someone who caused it. The fish market teaches stillness
under pressure and covers fighting by blows as a real win.

- **L6577, the notice on the board: "REFUSED SERVICE, and a name".** Episode 0's bracket takes care to say that
  Nozomi "is not refusing a call-up: she answered hers a year ago, and has walked out of a service she was already in"
  (L1746, N053). The notice's two words say the thing that bracket warns against, and the scene's title, The one who
  said no, leans the same way. A notice may be wrong, but if it is meant to be, the scene should say so. *D5, low.*

### Chapter 3 · Retrofit (L7071 to L8212)

Every scene in the deck has its *If they went*, *If they obeyed* and *If some of each* where it matters, and its
broom target has its three answers plus the others (warned, reported upwards, some raid and some refuse). The ambush
is the fair fight that is meant to be lost, with a stranger in the lane to win it. The Works Yard makes the extreme
fight's way out the things' own aim.

- **L7417 to L7418 against L3071 and L3077, the elf's instrument.** The Blue Pigeon: "His instrument is not named:
  name it at the table." The Mind's Eye has already named it: "Somewhere below, a flute is playing", and "the flute,
  which is Rupiah at his night music (D135)". *A1, low.*
- **L7762 to L7763, Pip: "It is furious, foul-mouthed, terrified, and refusing the help it obviously needs."** The
  GM's text calls Pip *it*, in the one scene whose whole point is that mitflits are people the city looks through.
  Every later line says "Pip". If *it* is how the six first see the creature in the trap, the text can say that; as
  written it is the narrator's own word. *D5 and E4, low.*

### Chapter 4 · Irregular (L8215 to L9152)

The chapter pays off nearly every thread it promised: the calendar "for A.", the discredited papers, the second
queue (a cook has it), the tarp, and a Getting there first whose plan is laid on the fitter's bench with everything the
six have made. The tarp handles a made recruit, a mitflit recruit, and a player who keeps their own machine.

- **L9169, "Three companies of stewards ... each of them thirty people", and L9223, "one player has to hold ninety
  people".** The Day Board says that the Second Dawn is "forty idealists" (L6457), and the Ninth Hour thirty. The
  stewards are three companies, so the count is about a hundred, or the Second Dawn sent thirty of its forty. *A3,
  low.*
- **L10682 against L9005 to L9007, the machine left over.** The record: "The machine left over goes to the Young
  One." The tarp: if one of the six keeps their own machine, or one was made, the spare is his; "If all six are taken,
  he waits, and the engineer who built them is asked for a seventh." The record should carry the condition. *H3,
  low.*

### Bell Street, Out From Under, and Flashback 1 · The Proof (L9155 to L9615)

Bell Street reads as the sum of the Book, party by party, by standing, and its *If they obeyed* and *went on foot*
cases are complete. Out From Under brings both mornings to one door for Book Two. The Proof keeps the two strangers'
classes, names and pasts theirs (D163), which answers the first sweep's high finding.

- **L1847 against L9414 to L9419, the mark to level 6.** How Book One is built: level 6 comes after Bell Street, and
  "a word is struck from a form". Out From Under strikes *counterfeit* only if Bell Street held. If it did not, "The
  word *counterfeit* stays on the form". The level mark speaks for one road. *H3, low.*
- **L9407, "writes in whatever word they gave him on the third day".** The Hearing records whether the six gave him a
  word at all (L5048). A table that gave none has no word for him to write. One clause (their report's word, or
  *occurrence*, the police's) covers it. *H2, low.*

### The haunts of Kurose, the turns and the rumours (L9616 to L10525)

The haunts are complete: each has its regulars and their attitudes, a boon, three nights, three troubles, how it
changes with the number who come, what the Book does to it, and its turn. Several of them already carry the fixes
that scenes elsewhere lack. The Paper Lantern's collector is "Whistle Sanza, if he is free. If he is in a cell, a
younger Salt Dog", which is the line the Night Off needs.

- **L9792 to L9794, the hall of names: "more than anybody could read in a lifetime. In summer an honour guard reads
  every one of them aloud, and it takes days."** Still there from the first sweep. The rift took "about three thousand
  nine hundred people" (L678). That many names are read aloud in an afternoon, and Part One's own account says the
  reading takes seventeen days "one for each day the rift ran" (L742), as a rite. "More than anybody could read in a
  lifetime" is a thing a table will test. *A3, medium.*
- **L9833, Saelith: "they were gone before her grandmother's time".** Still there from the first sweep. She is an elf
  whose husband went into the rift in 4721 (L2402), and the wall at Kurose was made long afterwards (L741). The names
  cannot have been gone before her grandmother's time. "They were gone before she came" is true. *A1, medium.*
- **L10474, "(About three in ten should turn, and the magic show does.)"** Still there from the first sweep. The
  second half reads as a fragment. *D1, low.*

### The record of Book One (L10526 to L10697)

It now has a row for every scene with landings, which answers the first sweep's finding that half of Episode One was
missing from it. Its threads, Nozomi's routes and "What Book One leaves open" agree with the scenes, except the one
low above (the machine left over).

### Across Chapters 2 to 4

- **A standing that moves two steps at once.** The rule: a standing "moves by one step, and only because of something
  the six did" (L1898). Five places move it further: the drain ("the Day Board is friendly from tonight, whatever
  happened at the tram stop", L4239, already listed); the Day Board ("friendly, or helpful if it was friendly
  already", L6502, which jumps from unfriendly); Kiri's show and the basin ("The Slope's standing falls two steps",
  L7572 and L10242); and the wall trap ("The little ones are friendly, and helpful if something was left on the
  ledge", L7825). Each may be meant as a great deed, but the rule should then say that a great deed moves two.
  *A1, low, counted once with L4239.*
- **More of the GM's own words given back as authority, and the team named in the plot.** "Your ruling: he is not
  Taka" (L7084); "as her race note has it" (L5547); "The course and its numbers are built by the Rules Agent"
  (L5548). With the four places listed under Chapter 1, and "the Rules Agent's ancestry" in Episode 0. *D7, low,
  counted with those.*

#### Choices (Chapters 2 to 4)

Her choices pass finds almost nothing to fault after Chapter 1. Every scene from the world answers to Out From Under
has a "Ways it can go" list and a "Where it bends for the six you have"; every broom target has its warned, reported
and split cases; and the record carries each landing to where it is read. The four lows above (the split crate, the
level mark, the word not given, the machine left over) are the places where one road was assumed.

---

### Books Two to Five, and Part Three (L10699 to L12527)

At the Boss's direction this sweep did not read Books Two to Five by hand. They were read only to check the ledger's
promises from Book One and Part One, and Part Three was read whole.

- **Part Three is her words, untouched.** Every one of the ten blockquoted paragraphs under Kept for later was matched,
  whole, against her archive (`~/.claude/rants/Blank Inheritance.md`), and each is there word for word, her typos
  included. "What it is about" counts its two sixes correctly.
- **Kept for later's pointers point true.** The founders' secret research: the Glass Shoal (L11500), the ransom
  (Chapter 14) and Flashback 8 (L11838) are all there, and `RIFTS.md` exists. What the taken see: the Proof (L9535 to
  L9539). Mr. Ibuki's curse: Book Three's Still to build names it (L11342 to L11346). Kamo-ya and the beetle race:
  both now in Book One, Chapter 2, and `scenes/B1-kamo-ya.md` and `scenes/beetle-races.md` exist.
- **L4877, Captain Momo "is the only ship left in the harbour" at the very end of Book Four.** Book Four has her
  pulling Dry Jiro out of the water on the day the city empties (L12072), and Book Five has her aboard (L12225), but no
  line of Book Four puts her alone in the harbour. Either the promise goes, or Book Four, when it is written in depth,
  keeps it. *F4, low.*

---

## 5. The ledger of facts, checked across the whole document

The facts carried forward from Part One were checked against every later place that names them, through the end of
Book One, and in Books Two to Five wherever a promise reaches them.

**Dates and counts that hold, everywhere they are used.**
- The ship arrives in −5293, with about 60,000 aboard; about 40,000 live and 20,000 die. The rescue ship arrives in
  −4294, with 96 crew. "About ten thousand years ago" and "nine thousand years" both hold from 4921.
- The year 1: Aroden and the Starstone. The year 4: about 12,000 set out. The year 62: about 9,000 arrive. The year
  309: about 3,000 lie down and about 600 stay out (a hundred over the count, section 4). "Forty-six centuries" holds.
- About 3,900 taken by First Impact, 4 to 21 Sarenith 4721: sixteen days to the twentieth, seventeen in all, and a
  reading of seventeen days. The Proof's "for sixteen days a whole island has believed that the rift kills" holds.
- Baldwin: born 4676, the stone in 4696, the medicine in 4741 at sixty-five, "dead" in 4829 at 153, east about 4860.
  Croglang Works' founder "came east sixty years ago" holds.
- Evangeline: born about 4750; found 4863; the works 4885; Certifying Fitter 4906; 171 now. "A hundred and seventy
  years" of watching big people, at Getting there first, holds.
- Manako: born 4859; conscripted 4879; the lens 4881; the congress 4882; Baldwin's order from about 4884; Aoi 4917;
  the night of nineteen, 14 Gozran 4920, at 19.41 (one bell), 19.42 (the shot), 19.43 (nineteen bells), and the
  Dawnflower again from 5.02 the next morning. The strip, the police file and Doctor Hirata all agree.
- Nobu: seventeen in 4879; "forty-two years" of paying, and "most of forty years" off the books.
- The bells: twenty, built 4774 to 4789; the Bell Office from 4790, so "a hundred and thirty years" of strips; Whale
  Night, 9 Rova 4797, seven rang, the Banker first and the Dawnflower last; 212 dead; "a hundred and twenty-four
  years" of laughing at the Dawnflower, said three times and right each time.
- Book One's calendar: the letter's crossed-out date is 27 Pharast, brought forward two weeks, and the first day is
  a Moonday. Five weeks later Bell Street is 14 Gozran, a year to the night. The Mind's Eye's "next month it will be a
  year" and Kamo's forty days (out the week after Bell Street) both fit.
- The first day's bells: the Dreamer 5.40, the Banker 6.10, Old Salt about 3.40, the Dawnflower a moment later. The
  slate says 2 in the afternoon, and the radio says three at six. The second and third days are nought, and the
  Empress's one stroke falls just after midnight, on the fourth day's strip. Every later scene agrees.
- Shinobu: held three weeks at the Canteen, and "five weeks ago" at her hearing in the second week. It holds.
- The Duty Lance: seven, with Oshiro, Kessel (Lance Three), the Young One (Lance Six), Silver Heron (Two), Iron Plum
  (Four), Gale (Five) and Thimble (Seven). Section Four: four and Taka, and Nozomi's gap. Section Eight: three.
- Carriers of the marker named in Book One: Lady Ladle, Mr. Seki, Mitsu, Ren, Reika Asano and the Young One. Taka is
  tested, and is not one. About one in five born round the bay carry it, and one in twenty elsewhere.
- The tarpaulin is in Hangar Four, the far hangar (one slip, at Assembly, section 4). Nine leftovers in Hangar Two.
- Promotion and the allowance agree in every place they are named: 150 credits at the Induction (170 for a
  Fish-Market Family recruit), about 440 at Kit Issue, then 350, 600, 800, 1,600 and 1,900 at the marks; an
  allowance of 25 a day, then 60 from level 4, and 100 from level 5.

**Who knows what: holds.** The taken are alive: the founders, the Council and Sarenrae know; the players learn it at
the Proof; the characters learn it in Book Three. The doctor learns whose crates they are in Chapter Four, when Nobu
keeps his promise. Nobody tells the six that the Young One took Nozomi to the show (D162), and every scene that could
break it keeps it. The fitter knows Manako's hand from the invoices. The one break is Part One's own sentence about
three people who did not know each other (L1149, medium).

**Promises to later parts.**

| Promise | Where it is made | Kept? |
| --- | --- | --- |
| A gift left on the drain's ledge comes back in Chapter Three, and in Book Four | L4142 | Yes: the wall trap (L7765), and Book Four's way out (L11690) |
| The doors open for a mitflit, for the fitter in Book Three, and the smallest person lets the six out | L436 to L438 | Yes: L11632, L11637, L12140 |
| Esther Williams is heard | L614 | Yes: in a flashback of the Sitting, in Book Two (L11106) |
| A young gnoll looks for the harbour statue; Hyuck's challenge in Chapter Seven | L1093, L1472 | Yes: L11133 to L11151 |
| The Benefactor: "your table has stood on top of it since Chapter Three" | L1449 | Yes: under the east shed, at the Works Yard (L8085) |
| What the marker is good for, and what it means | L1753 | Yes: What irregular means and the tarp; the Gathering, in Book Two |
| Kage says that six levels in five weeks is fast, in Chapter Four | L1850 | Yes, near enough: "Four weeks" at the ready room (L8313) |
| Wren asks what the things changed, at the end of Chapter Three | L2102 | Yes: L8199 |
| The bead is read again in Flashback 8 | L2945 | Yes: L11838 |
| A ledger shows that the Dawnflower rang at every one | L4716 | Yes: Calder's table (L5827) |
| A calendar reads "Bell Street", a date and "for A.", in Chapter Four | L3925 | Yes: the booking office (L8700) |
| Forty-one short, in a vault, in Book Three | L5936 | Yes: L11644 |
| Captain Momo is the only ship left in the harbour, at the end of Book Four | L4877 | Not yet (section 4, low) |

---

## 6. The first sweep's findings: answered or still there

The first sweep (`reviews/depth-sweep-2026-11-25.md`) made two high and twenty medium findings, and many lows. Within
what this sweep read (Part One to the end of Book One, and Part Three), the rewrite has answered nearly all of them.

**Answered.** Both highs: the two strangers fixed as mages (now of their players' classes, D163, in every place), and
the front page's stale questions. Then: the old canon cited as authority, in all eight places, and the old notes named
as sources; Amaznen's motive; the walkers who never arrived; the ore as a "maybe"; Baldwin's leap to the ship;
"twenty bells are silent in Book One"; "nobody now alive can say why"; "if you take the offer"; the eyes "waiting for
two hundred years"; Anabala pictured old; the Lid with no introduction; the leash against the purchase, and the years
with no Sap; revenge as a law of mitflit nature; the bell left undecided on the night of nineteen; "young for the
first time in a century"; Kanbara's promotion; Mr. Ibuki "who would answer anybody"; Sachi found out by the screen;
Brack "the one adult with no agenda"; the seasick knight with no card; the cold open's voice of a proposal; the
recorder away on the day it counts; "a thousand armed strangers"; the fitter seeing the trick "exactly once before";
"state three sounded on Whale Night"; the crates tipped on two days; a counted bell "late that night"; Wren as
"Control"; the Watcher's lessons out of order; Dry Jiro's "two of them"; Calder's "four bells"; which "forty"; the
grey crates; refusing service as a matter for the Harbour Court; the Ninth Hour's numbers; Shinobu's charge; the count
of the Young One's signs; the eleven minutes everywhere; Kage's "Five weeks. Some of us have been here two years";
"months later a calendar"; "a thought: the two might come out remembering nothing"; and the record of Book One missing
half of Episode One.

**Still there** (each listed again in section 4, where it is counted, unless marked):
- "Sixth or seventh body" (L1467).
- "## Chapter 1" with no body (L2854).
- "Still to build ... the red team of 16 November", in four Books.
- The front page's word counts and status line, which have moved again.
- Vetch "never once right on the merits" (three times).
- Mr. Ibuki "cannot lie", where his lies only show.
- Brack "Never: what the machines are, before the third morning" (L2790): the woman who runs the machine shop does not
  know what the machines are, and nothing says why. *G1, low, not counted again.*
- "By night if a night version can be made" (L3091), a production note in the Mind's Eye. *D7, low, not counted
  again.*
- The hall of names, "more than anybody could read in a lifetime" (L9793), medium.
- Saelith's "before her grandmother's time" (L9833), medium.
- "About three in ten should turn, and the magic show does" (L10474).
- How many stewards there are in Bell Street (now thirty a company, against the Second Dawn's forty).

---

## 7. Questions for her, not for the text

Most findings are slips that a fix can mend without her. These need her word first, because the answer changes what
the story is, or how long it runs.

1. **A recruit of a Starfinder people, and the marker** (L1750, medium). The Induction lets a recruit be of a people
   from another world, hiding who they are. The plot gives every recruit who was born a small blue grandmother up the
   mother's line, and Book One's last chapter wakes the living machines only for the marked. Should such a recruit
   carry the marker (a family on Golarion for generations), or test clean, as a made recruit does, and take the made
   recruit's road to a machine?
2. **A mitflit recruit's letter** (L1668, medium). Minkai's courts do not count mitflits as people off the Rock, yet
   a mitflit recruit is called up like anybody. Is the letter the first time a Minkai office has written a mitflit's
   name (a hook for that recruit), or does the Directorate send it, under the ruling of 4721? The Plot Agent can
   propose either; it touches D182, which is hers.
3. **How long Book One runs** (L1814 to L1821, medium). At her table's old pace, about a dozen evenings a level, Book
   One is about seventy evenings, not "nearer forty", and her players' page promises twenty to forty. Does she want
   Book One cut to fit, the ceiling raised, or the players' page changed?
4. **Who stays at the rift** (L91 to L97). Already hers, as C107, with a proposal waiting in Book Four. The front
   page only needs to say so.

---

## 8. Progress, and the totals

**Read by hand:** all of Part One, Episode 0 and Book One (L1 to L10698), and Part Three (L12443 to L12527). Books
Two to Five (L10699 to L12442) were read only for the ledger's promises, by the Boss's direction.

**Four first readings were checked and cleared** (L1066, L1426, L1675, and Nobu's still at L3728). Each has its
reason written where it was found.

**Totals** (sections 3 and 4 together):
- **High: 0.**
- **Medium: 11, and one low to medium.**
  - Part One and Episode 0: L1149 (three people who did not know each other); L1157 ("the third human"); L1750 (the
    marker in a recruit from another world); the mitflit recruit's letter.
  - How Book One is built: L1814 to L1821 (the evenings do not add up to forty).
  - Chapter 1: the crate on the lorry (the Road In); the one road to the tea house (the Errand); Whistle Sanza free
    after an arrest (the Night Off); a machine on the city's waterfront (the Hearing).
  - The haunts: the hall of names (L9793) and Saelith's grandmother (L9833), both still there from the first sweep.
  - Low to medium: the front page's proposal (L91).
- **Low: 50.**

Six of the eleven mediums come from her choices pass. After Chapter 1 the pass finds only lows: from the world
answers on, nearly every scene already carries its other roads.
