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

**Progress:** see section 7.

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
- **L1066, "Remember that when a bell rings in a tea house in Episode One, and everybody but one old man ignores
  it."** No such moment is in Episode One. The Mind's Eye has the tea house shut for the night, with only the old
  man in it, and the bell that rings is heard by the night watchman at the tram depot (L3069 to L3074). Elsewhere a
  tea room "empties on a three" (L3120), which is everybody obeying, not ignoring. The history points the GM at a
  beat that is not there. *A7 and F3, low.*
- **L1149, "three people were making themselves ready, none of whom knew about the other two."** It is false for
  the first of the three. Baldwin, the exile, recruited the fitter in 4863 and paid for her schooling (L1196 to
  L1226: "He thinks of her as his heir. She thinks so too"). He has bought Sap from the chemist since 4884, through a
  courteous buyer, and the still poured into the sky is his (L1356, L1563). The chemist knows neither of them, which
  is true, and the fitter may not know of the chemist. But the sentence that opens the section tells the GM the three
  threads are separate, and the section then shows Baldwin holding two of them. "None of whom knew what the others
  were doing", or "and only one of them knew of the other two", would match. *A4, medium.*
- **L1157, "(He was the third human to have it, and he has never known that.)"** The first two to have the ship's
  medicine are the two who came back (L809 to L813). Who they are belongs to their players: their classes, "and the
  basic facts of them" (L719, D163). Calling Baldwin the third human makes the two human, and that is the players'
  to say. "The third person to have it" keeps the point. *C7 against D163, medium.*
- **L818 against L1360, when the feed of the two who came back changes hands.** Section 9 says "Where the feed comes
  from changes in 4884". Section 13 says the doctor's standing order with Manako has run "for almost as long" as
  Baldwin's, which began about 4884, so it began after 4884. The leash itself now holds (it is the Council's money,
  through the doctor), which answers the first sweep. Only the year is loose. *A1, low.*
- **L1426 against L1628, the blood screen.** Section 13: "This spring he began to screen recruits for it." Section
  15, the same spring: "a doctor with a new blood screen, which he has not yet tried on anybody." Both can be true if
  he is ready to begin with this intake, but as written one says he has begun and the other says he has not.
  "This spring he means to screen recruits for it" would match. *A1, low.*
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
- **L1675 to L1676 and L1753, a made recruit tests clean.** It is handled at the Induction, and in Intake Medicals.
  "What the marker is good for comes at the end of this Book", and if the end of Book One is where the six machines
  wake for the marked, a made recruit is the one recruit who cannot share it. Carried in the ledger, to check that the
  end of Book One gives a made recruit something of their own (or says plainly that it does not). *H4, to check.*
- **L1708, "Why do they report on Moonday next, when they could have run?"** The contingency covers the answer "they
  nearly ran". It does not cover the opposite one, which a lot of players will give: the recruit wanted this, and
  volunteered before the letter came. The question still works for them, but the note "And why they stayed, on the
  night they meet the one who walked out: Nozomi" lands harder on a recruit who nearly ran than on one who was keen.
  A line for the eager recruit would cover the range. *H1, low.*

---

## 5. The ledger of facts, carried forward

Facts that later Books must agree with. Checked so far against everything up to L1789.

**Dates and counts that hold.**
- The ship arrives in −5293, with about 60,000 aboard; about 40,000 live and 20,000 die. The rescue ship arrives in
  −4294, with 96 crew. "About ten thousand years ago" and "nine thousand years" both hold from 4921.
- The year 1: Aroden and the Starstone. The year 4: about 12,000 set out. The year 62: about 9,000 arrive. The year
  309: about 3,000 lie down and about 600 stay out. "Forty-six centuries" since then holds.
- About 3,900 taken by First Impact, 4 to 21 Sarenith 4721; seventeen days; the reading of the names takes
  seventeen days.
- Baldwin: born 4676, the stone in 4696, the medicine in 4741 at sixty-five, "dead" in 4829 at 153, east about 4860.
- Evangeline: born about 4750, found 4863, the works 4885, Certifying Fitter 4906, 171 now.
- Manako: born 4859, conscripted 4879, the lens 4881, the congress 4882, Baldwin's order from about 4884, Aoi 4917,
  the night of nineteen 14 Gozran 4920.
- Nobu: seventeen in 4879, so about fifty-nine now.
- Anabala: born about eight hundred years ago (about 4120); the serum about 4235; the Council's engineer from 4727;
  the six machines 4896 to 4903.
- The bells: twenty, built 4774 to 4789; the Bell Office from 4790; Whale Night, 9 Rova 4797, seven rang, 212 dead.
- Kurose: twenty thousand in 4797, nine hundred thousand now.
- The Gifts: nine, three of them Baldwin's mitflits' work. The Lid is the tenth weapon, finished 4786.

**Who knows what (to check later).**
- Only the founders, the Council and Sarenrae know that the taken are alive. "Your players learn the truth in the
  flashback that ends Book One. Their characters do not learn it until people walk out of the sea in Book Three"
  (L751).
- Kurose does not connect the tall invaders of its old story with today's mitflits.
- The doctor knows he buys from Manako; Manako does not know who buys. From Chapter Four the doctor knows Manako is
  behind Cicada (L1366 to L1370).
- Nobody tells the six that the Young One took Nozomi to the show (D162).

**Promises to later parts (to check when read).**
- Every door opens for the fitter in Book Three; the six are shut in in Book Four; "the smallest person in the
  campaign lets them out" (L436 to L438).
- Esther Williams's statement can still count in Book Four (L614).
- A young gnoll in Book Two looks for the harbour statue (L1093). Found at L11135.
- The Benefactor: "your table has stood on top of it since Chapter Three" (L1449).
- Hyuck's challenge in Chapter Seven, with the six as his seconds (L1472). Chapter 7 is The Test Pilot.
- What the marker is good for, at the end of Book One; what it means, in Book Two (L1753).
- The hall of names: Part One makes it 3,900 names, read in seventeen days. The first sweep found it called "more than
  anybody could read in a lifetime" in the haunts. That line is still there at L9793, to be listed when read.

---

## 6. The first sweep's findings in this stretch: answered or still there

**Answered by the rewrite:** Amaznen's motive; the notes about drafting (L255, L421); the old canon cited as
authority (all eight places); the five thousand walkers; the ore as a "maybe"; Baldwin's leap to the ship (he now
heard the clan's own story as a boy); "twenty bells are silent in Book One"; the two strangers fixed as mages; "nobody
now alive can say why"; "If you take the offer in section 8"; "waiting for two hundred years"; Anabala pictured old;
"sixty years" of guns; the Lid with no introduction; the leash against the purchase; the years with no Sap; revenge
as a law of mitflit nature; the eleven minutes in the congress hall (now "nearly a quarter of an hour"); the bell left
undecided on the night of nineteen; "young for the first time in a century"; "exactly one whom everybody respects";
the notes left as lists in brackets.

**Still there:** "sixth or seventh body" (L1467); "## Chapter 1" with no body (L2854); "Still to build ... red team"
(four Books); the front page's word counts and status line, which have moved again.

---

## 7. Progress, and counts so far

**Read by hand:** L1 to L1789, the opening pages, Part One and Episode 0. **Next:** How Book One is built, from L1790.

**Counts so far** (sections 3 and 4 together; the made recruit's "to check" is not counted yet):
- High: 0
- Medium: 4 (L1149, L1157, L1750, and the mitflit recruit's letter), plus one low to medium (L91, the front page's
  proposal)
- Low: 19 (5 from the scans, 14 from the reading)
