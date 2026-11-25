# DEPTH.md, swept end to end for bad logic, bad storytelling and unexpected gaps

*The Boss Agent, from 25 November 2026, at Ingram's request:*

> I need you to research and define a wide sweep of what we'd want to look for, errors that LLMs might make whilst
> producing fiction and then scan the entire document end to end looking for problems. Don't do anything about them,
> just create a new document listing what you find.

Nothing in `reviews/plot-2.0/DEPTH.md` has been changed by this sweep. Each finding gives its section, a short quote
from the text, what kind of problem it is (the codes below), and why it is a problem. **High** means it would mislead
the GM or break the story at the table. **Medium** means it weakens a scene. **Low** is polish. Line numbers are those
of the edition read, and may drift if the file is edited later. The quotes find the place.

**What was read.** DEPTH.md as it stood on 25 November 2026: 9,172 lines, about 671 KB. The Plot Agent is fixing
people in Episode One's scenes while this is read, so a few Episode One lines may change under it.

**Start with section 6**, the summary. It names the two high findings and the twenty medium ones, and each points
back to its place in section 4.

---

## 1. What we look for

### Where it comes from

- Ingram's own house style (`reviews/plot-2.0/HOUSE-STYLE.md`) and the failings of the last week.
- Research on how language models fail at long fiction:
  - **[ConStory-Bench](https://arxiv.org/html/2603.05890) (2026).** Long generated stories drift from their own facts,
    character traits and world rules. The errors are most common in facts and in time, and they cluster in the middle
    of a long text ([Microsoft Research's summary](https://www.microsoft.com/en-us/research/?p=1163845)). So the middle
    of this document, Book One's later chapters and Books Two and Three, gets extra care.
  - **[FlawedFictions](https://arxiv.org/html/2504.11900v3).** Generated stories carry at least twice as many plot
    holes as human ones, and models get worse at finding them as the text gets longer. This is why the sweep reads in
    small pieces and keeps a ledger of facts across the whole document.
  - **[StoryScope, on what makes AI-written stories feel off](https://towardsdatascience.com/what-makes-ai-written-stories-feel-off).**
    Themes are stated outright far more often (77% against 52%).
  - **[Art or Artifice?](https://arxiv.org/pdf/2309.14556).** Pet phrases repeat, elements don't cohere, and dialogue
    is direct and expository, with little subtext.
  - **[UC Berkeley's study](https://news.berkeley.edu/2024/10/28/dont-worry-study-shows-youre-likely-a-more-creative-writer-than-chatgpt-for-now).**
    AI stories are formulaic, low in tension and full of clichés.
  - **[A character-centric study](https://arxiv.org/pdf/2409.16667).** Readers most often miss "inner human
    depiction".
  - **[Style over Story](https://arxiv.org/pdf/2510.02025).** Character development and rhetorical range lag behind,
    and the style is uniform.

### The checklist

**A. Facts and continuity**
- **A1. Time.** Dates, years, ages and durations that disagree, here or across sections.
- **A2. Names.** A name or title spelled two ways, one person with two names without a reason, or two people sharing
  one.
- **A3. Numbers.** Counts, distances, populations, money and levels that disagree, or that could not be true.
- **A4. Knowledge.** Somebody knows or acts on what they could not know, or a secret is out before its time.
- **A5. Drift.** A person's traits, skills, voice or loyalty change with no cause.
- **A6. World rules broken.** The setting's own laws (the Bargain, the Calm Statute, the Ban, how the machines work,
  the age's technology) contradicted.
- **A7. Summary against body.** The one-page plot, or a Book's opening, disagreeing with what is written later.

**B. Cause and plot logic**
- **B1. Effects with no cause.** Something happens and nothing in the story makes it happen.
- **B2. Motives.** Missing, unbelievable, or not what this person would do.
- **B3. Convenience.** A coincidence or a lucky gap carries the plot.
- **B4. Idiot plot.** It only works if someone sensible acts foolishly, or forgets the obvious.
- **B5. Loose threads.** Set up and never paid off, or paid off with no set-up, where that wasn't intended.
- **B6. Broken mysteries.** A clue that points nowhere, a reveal the players can't reach, or an answer that doesn't
  fit its clues.
- **B7. Too clever.** A cause or scheme more complicated than the story needs ("I tend to lean away from...").
- **B8. Stakes.** Unclear, or changing from scene to scene.
- **B9. Choice taken away.** The players' choices are nominal, a "Cannot happen" takes their agency, or an outcome is
  fixed whatever they do.
- **B10. Unseen.** Things that happen where the players could never see or learn of them (rule 11).

**C. People**
- **C1. Functions.** A person who is only a mouthpiece, a device or a dispenser of facts.
- **C2. Absolutes, either way.** "Never lies" as a trait, or everyone handed a secret.
- **C3. One voice.** Different people speaking alike.
- **C4. Monoliths.** A group, god or council that all agrees (rule 2).
- **C5. Softened or flattened.** A villain made nicer than she meant (rule 14), a hero too perfect, or a turn with no
  groundwork.
- **C6. No inner life.** A person with nothing of their own: no fear, no contradiction, no history.
- **C7. The six made special.** Destiny or a cause for "why these six" (D96, rule 9).
- **C8. Crowding.** Names that appear once and are given more weight than they can carry.

**D. Prose, and the habits of a language model**
- **D1. Clever and empty.** A sentence that sounds good and says little, or reads two ways ("okay on the surface but
  which are ambiguous").
- **D2. Stock phrasing.** "Not X, but Y", lists of three, "a testament to", "the weight of", strings of dashes, the same
  rhythm everywhere.
- **D3. Told, not shown.** A theme stated outright, subtext written as text (rule 19), or the GM told the same thing
  twice.
- **D4. Echoes.** The same image, phrase or move repeated across scenes until it is a tic.
- **D5. Words that trip.** An idiom that reads two ways (rule 18), a clunky name (rule 8), jargon with no gloss.
- **D6. Softened words.** Her words or a character's words made polite (rule 12).
- **D7. Leftovers.** Replies inside the document (rule 4), marks of who wrote what (N054), notes to self.
- **D8. Hedging.** "Perhaps", "may", "seems" where the GM needs to know what is true.

**E. Concepts and the world**
- **E1. A flawed concept.** An idea that falls over at the first question a player would ask.
- **E2. Institutions that don't work.** Laws, economies or politics that could not run as described.
- **E3. Tone clashes.** A scene's mood fighting its content, or the campaign's.
- **E4. Her known dislikes.** Carelessness as a cause (rule 1), cages where she said consent (rule 13), a truce with
  no conflict (rule 16).

**F. Incompleteness: the unexpected kind**
- **F1. Placeholders.** "TBD", "to be decided", questions or marks left in the text, empty sections, broken
  sentences.
- **F2. Missing parts.** A Book One scene missing part of its card or mechanics where the others have them.
- **F3. Dangling references.** A name, section, handout or scene that is pointed to and doesn't exist.
- **F4. Broken promises.** "Below", "later" or "in Book Two" with nothing there.
- **Expected, and not counted.** Books Two to Five are kept light on purpose (D95), with their "Still to build" lists.
  A gap there counts only if it is not on the list, or if it breaks something already written.

**G. At the table**
- **G1. Thin notes.** The GM can't tell what to do, or why (rule 3).
- **G2. Numbers against the story.** Mechanics that contradict the person or the scene (the Evangeline failure).
- **G3. Overload.** Too much asked of new players at once (rule 10).

---

## 2. How it was read

1. **Mechanical scans first** (section 3): placeholders, stock phrasing, repeated phrases, name variants, and the
   structure of Book One's scenes.
2. **Then the whole document by hand, in order,** a few hundred lines at a time. Findings are written down as each
   piece is read, and a ledger of facts (ages, dates, counts, who knows what) is carried forward.
3. **Then the ledger is checked across the document** (section 5).

**Progress:** read by hand end to end, all 9,172 lines, on 25 November. Afterwards the live file was compared with
the copy. Two passages had changed (the front page's two questions, and the cold open's note on Q17), and both are
marked "Fixed since". Every quote in section 4 was then checked against the copy, and her words against the
archive.

---

## 3. Mechanical scans

Run on a copy of DEPTH.md taken at the start of the sweep, so that the line numbers in this document stay fixed while
the live file is edited. The script is kept with the Boss's working files (depth-scan.mjs).

- **Placeholders and leftovers.** None of the usual ones: no TBD, TODO, `null`, authorship marks, "Mine" or "Yours",
  or first-person author ("I chose", "I recommend"). There are three "to be ..." phrases.
  - L2696, the gallery: Evangeline's "level is to be ruled (provisional)". Expected: it is being rebuilt now.
  - L8972 and L8983, Book Five: "still to be written". Expected (D95).
- **A heading with no body.** L2715, "## Chapter 1", runs straight into Episode One with no opening of its own. The
  other chapters open with their question or shape. *F2, low.*
- **Stock phrasing.** Mostly clean. There are no em dashes, one "not X, but Y" and two of the stock beats ("in that
  moment").
  - **"Is not X. It is Y"** comes 9 times, for example L4220: "what goes through the city is not fear. It is relief".
    This is the model's favourite turn. Each one is worth a look, but none is wrong in itself. *D2, low.*
  - **"Quiet" and "quietly"** come 58 times. That is a tic: the word is carrying mood that the scene should carry.
    *D4, low.*
  - **"Never once" and "only ever"** come 15 times. These are absolutes of the "never lies" kind, and each needs
    reading for whether it is a trait or a fact. *C2, read in section 4.*
- **Repeated phrases.** Most are the cards' own labels ("To run it. About twenty minutes"), which is fine. In the prose:
  - **"the far side of the world"** comes 7 times, and **"a hundred and fifty years"** 9 times. The years are
    consistent (Kurose from 4771 to 4921), but the phrase has become a refrain. *D4, low.*
  - **"Still to build before your table is here: what the red team of 16 November found thin..."** opens Books Two to
    Five word for word. The red team is retired to the archive (C30), so the line points at a document that is no
    longer part of the plan. *F3, low.*
- **Names.** No misspelt names were found. The close pairs (Hirata and Hinata, Sorn and Sora) are different people.
- **Book One's scene cards.** Every scene has its Open, Levers, Landings and Cannot happen. Only Scenes 1 to 4 of
  Episode One have their mechanics card. That is expected: the mechanics pass reaches each scene in turn (D139).
- **Long sentences.** Only 4 run past 55 words, and three of them are her own words in "Kept for later".
- **Questions in the GM's text.** 55, nearly all of them questions the GM asks the players, which is as intended.

---

## 4. Findings, in the order of the document

### The opening pages (L1 to L98)

- **L3, the edition line.** "eleventh edition, 21 November 2026". There have been editions since (the archive holds
  later ones, the last made by C103 today), so the header is out of date. *F1, low.*
- **L71 to L77, "Where it stands".** "You have not validated it yet, and none of it is in Foundry yet." It is no
  longer true. Scenes 1 to 3 of Episode One are validated and live, and the cold open is in Foundry. The page she
  reads first misstates where the work is. *A7, medium.*
- **L82 to L89, "Waiting for you. Two questions."** Q17 and Q18 were listed as open, though she had answered Q18 on
  23 November ("Let's go with they start with a sort of amnesia and they get their memories back slowly") and the
  cold open is built on Q17's bead. *Fixed since: the Plot Agent's sweep (C106, in 958a2d22) rewrote it as "Settled
  since", with both answers and D163 and D167.*
- **L13 to L17, the word counts** ("about 103,000 words", Book One "about 66,000"). They date from the eleventh
  edition and will have moved. A small thing, but it is the page's first fact. *A3, low.*

### Part One: 1 to 5 (L99 to L460)

- **L132 to L142, Amaznen's motive turns back on itself.**
  - His anathema forbids "to share knowledge too freely" and "to take credit for another's invention". He steals the
    Memory "meaning to give it to the world himself, as his own", which breaks both.
  - The bracket says that he was "tempted to bend his own rules", but not why he chose theft over simply refusing
    the offer.
  - A GM explaining it at the table will trip on the knot. *B2 and D1, low to medium.*
- **L255 to L258, a note about the drafting.** "It takes a thousand years of siege out of the story, and puts
  something better in its place". It tells the GM about an older version that is not in the document. *D7, low.*
- **L421, the same.** "(From the new dates: ...)". *D7, low.*
- **L377, L398 and L457 cite the old canon as authority:**
  - "The Core says mitflits are organic robots".
  - "Your canon calls those High mitflits".
  - "That is how the canon's line stays true".

  The old Core and canon are retired. PROTOCOL section 2 says "The old Core is not consulted for Plot 2.0". The facts
  may be hers and right, but the text sends the GM to documents that are no longer part of the plan. *F3, and her rule
  6 (old material), medium.*
- **L364 to L436, about 5,400 walkers unaccounted for.**
  - About 12,000 set out in the year 4, and about 9,000 arrive in the year 62.
  - About 3,000 lie down in the shaft in the year 309, and about 600 are left outside.
  - Nothing says what became of the other five thousand or so, over 247 years, among a people who are "very
    long-lived" while the medicine lasts.

  A sharp table that hears the numbers will ask. *A3 and B1, low to medium.*

### Part One: 5 to 8 (L461 to L690)

- **L520 to L522, a maybe where the GM needs a fact.** "Most likely the ore is what grows in the ground near a buried
  ship... If so, the Baldwins' whole fortune was dug out of the first ship's roots". The plot can decide this. As it
  stands, the GM doesn't know whether to use it. *D8, low.*
- *(Checked and cleared, after the sweep: L566 to L568, "probably the least redeemable person in this story". A
  first reading took the "probably" for a wobble. It is her own word: "under the surface he's probably the least
  redeemable character because he has chosen to put his power and profit above all other considerations and will
  always do so" (her answer on Baldwin, 17 November). The rewrite keeps it.)*
- **L553 to L556, a long leap.** From the tablet, his clan's gift and the dark ore, Baldwin "understood whose ship it
  had been". It is told as cleverness, but nothing he has seen links a falling star to small blue miners, and the
  tablet "showed nothing of the offer". *B3, low.*
- **L668 to L670, "That is why twenty bells are silent in Book One".** Bells do ring in Book One and just before it.
  Nineteen rang on the night of nineteen, and the Dawnflower rings for eleven minutes in Chapter 2 ("Two bells. One
  rang for eleven minutes, and was not counted"). The sentence probably means the bells cannot sense the Watcher,
  but as written it states a rule the plot breaks. To be checked against the bells' own explanation (see section 5).
  *A6, medium; lowered to low to medium at "The bells, resolved", below.*

### Part One: 8 to 10 (L691 to L887)

- **L689, L785, L1323 and L6918 to L6919: the two strangers are fixed as mages.** Part One has "mages", "two human
  mages" and "two very old mages", and Flashback 1 has "two of the finest mages of their generation".
  - That goes against her decision. D163 makes their classes "their players' choice". Her own words of 23 November:
    "could be any class, if non-magical they were there to protect or there as adventurers".
  - Flashback 1 contradicts itself four paragraphs later: "Everything else belongs to the players: who the two
    are" (L6945).
  - A GM reading it would tell two new players what their characters are.

  *A7 against her decisions, high.*
- **L719, "Two names were cut out of the stone, early on, and nobody now alive can say why."** It is false inside the
  story. The four founders are alive, and so are the two whose names they are, kept ageless by the Council (L781 to
  L792). As a mystery for the players it works. As the GM's fact it is wrong, and once the founders are known to be
  alive a sharp table will catch it. *A4, medium.*
- **L714 to L717 and L7120 to L7122, how many names?**
  - The rift took "about three thousand nine hundred people" (L656).
  - The hall of names has "more than anybody could read in a lifetime", and in summer "it takes days" to read them.
  - 3,900 names read aloud is an afternoon. Either the number or the hall is wrong, and both are things a table will
    see.
  - Book Two explains the length well: "Seventeen days of reading because the rift ran for seventeen" (L7853). So
    the reading's length is a rite, not the count. That leaves Part One's "There are so many that it takes days"
    (L716) and the hall's "more than anybody could read in a lifetime" (L7121) as the overstatements.

  *A3, medium.*
- **L855, "If you take the offer in section 8".** The history still speaks as a proposal waiting for her answer, so the
  GM can't tell whether the deck fight is part of the plot. *D7 and F1, medium.*
- **L872 to L874, "Each has been waiting for the other for two hundred years".** The eyes reached Kurose in 4768, so
  over Kurose it is about 150 years, and the ship below has waited nine thousand. It is loose, in the one paragraph
  called "the centre of the whole campaign, put as plainly as it can be". *A1, low.*
- **More of the old canon cited as authority:**
  - L727: "in the canon's words".
  - L749: "the canon's school history 'never says how the rift opened'".
  - L885: "Your Core says that Claude plays the Watcher".

  These belong with L377, L398 and L457 above. *F3 and rule 6, medium as a group.*

### Part One: 11 and 12 (L888 to L1115)

- **L899 to L905, Anabala as "a very small old woman".**
  - At L483 to L486 the serum keeps her young: "from that day she was young by her own hand".
  - Her own words of 22 November settle it: "Anabala is old, but still has a young body presumably because she
    understands how to make the Mitflit life elongation serum."
  - Book Two's "small blue woman" (L7891) agrees. L902 is the one place that pictures her old.
  - How she looks matters whenever she is met in disguise, and to whoever paints her.

  *A7 against her decision, medium. Raised after checking her other appearances (section 5).*
- **L903, "Your canon calls the sleepers High mitflits".** The old canon again, with the group above.
- *(Checked and cleared: L918, "They have finished the job the diggers started." Chapter 8 says "The dig reached the
  hull two years ago. It is whole, and it is shut" (L8176), so the players discover what the founders already
  reached.)*
- **L1081, "whose guns the Council had been buying for sixty years".** Nothing anchors the sixty. Baldwin was selling
  arms from 4722, and the Gifts reached the island from 4771. *A3, low.*
- **The bells, again.** L965 to L971 say plainly that the bells ring for trouble coming to the city, one bell for each
  god's kind of trouble. That makes L668's "twenty bells are silent in Book One" a contradiction as written, not a
  matter of wording. *A6, medium, as above; lowered at "The bells, resolved", below.*

### Part One: 13, the exile, the fitter, the chemist (L1116 to L1337)

- **L1234 and L1240, "the Lid", with no introduction.** "After ninety years the Council wanted proof that the Lid
  worked", and "the Lid's test at sea took three technicians". Nothing in Part One says what the Lid is, and Book
  Three lists it as still to build ("The Lid. What it is, where it stands, and why it has that name", L8232). It is
  the Directorate's own tenth weapon (L8324), and a turning point of Manako's life rests on its test. A GM reading the
  history straight through meets a device with no explanation. *F3 and E1, medium.*
- **L787 to L790 against L1321 to L1324: who feeds the two who came back?**
  - Section 9 says the machines in their blood "must be fed, and the feed is in the Council's keeping". It calls
    that a leash: they "will need the Council's stores for as long as they live".
  - Section 13 says they are fed from a second standing order. The doctor buys it from Manako, paid from an account
    on the island.
  - Both may be meant (the Council's stores running short, the doctor making up the rest), but as written the leash
    and the purchase contradict each other. *A1, medium.*
- **L1152 to L1156 against L1312 to L1319: twenty-four years with no Sap.**
  - Baldwin's casks are "nearly empty" by about 4860, and he comes east for the few jars in the Directorate's stores.
  - Manako's supply to him starts about 4884, and Evangeline joins the Directorate's works only in 4885.
  - Nothing says how a man who must be fed lived through the years between. *B1, low to medium.*
- **L1323, "two very old mages".** The two strangers are given a class again. See L689 and L785, against D163.
  *A7, high, with that finding.*
- *(Checked and cleared: L1187 to L1189 and L1214, Evangeline's revenge "learned from a man". A first reading took
  this for the text giving Baldwin the credit. Her own words of 16 November say both things. The real history "is
  to give the idea to steal the ship", and "Baldwin lifted her out of a provincial life and educated her on reasons
  to hate the gods and to get even. She sees revenge through the lens of Baldwin". Part One, Book Four (L8597 to
  L8605) and Book Five (L8964) all follow her.)*
- **L1189 and L8962, "Mitflits do not feel revenge" and "Revenge is not a thing their people feel".** Her words of
  16 November were: "Revenge. The thing mitflits don't usually feel or do, not cultured or educated ones." The text
  drops both of her limits, "usually" and "cultured or educated". That turns a habit of a people into a law of
  nature, the shape of "never lies" applied to a whole people. A GM who reads it literally can never let Pip, raised
  in a storm drain, or any other mitflit, want to get even. *C4 and D6, medium.*
- **L1297, "For eleven minutes the whole hall saw it".** Eleven minutes again, as with the Dawnflower in Chapter 2
  ("One rang for eleven minutes, and was not counted", L4562). If the echo is meant, it is good. If not, it is a tic. *D4, low.*

### Part One: 13 to 15, the machines, the test pilot, Aoi, the city (L1338 to L1597)

- **L1479 to L1482, an option left undecided in the history.** "If this is one turn of the screw too many, the bell
  can go and the rest stand: he was new, and nothing had rung." The GM cannot tell which version happened, and the
  Dawnflower ringing a minute before is used later as a clue on the Bell Office's strip. *D7 and F1, medium.*
- **L1526, "His landlord is young for the first time in a century".** Baldwin stopped ageing at sixty-five, in 4741
  (L1123 to L1127), so he has not been young for nearly two centuries. *A1, low.*
- **L1584 and L1585, "There is exactly one whom everybody respects. Evangeline Bright".** L1179 has her "served last
  in every shop in Kurose for a hundred and fifty years". Respected on the island and scorned in the shops is surely
  the meaning, but as written it is an absolute. *C2 and A5, low.*
- **L1427, "He is in his sixth or seventh body."** A count the GM may need, if a player asks or a ghost is named,
  left as a guess. *D8, low.*
- **The bells, resolved.** L1495 to L1499 explain it well. The gods "cannot see the makers' work", and they "can see
  people", so the nineteen rang for a widower and not for the thing. That makes L668's "twenty bells are silent in
  Book One" a loose way of saying that the bells cannot sense the Watcher. Still worth a word, but it is lower than it
  first looked. *A6, low to medium.*
- **Several brackets are notes, not prose.** For example L1363, "(It really happened, the players can find it out,
  Anabala started the programme and ended it, and the fitter argued for mitflit pilots." Also L1376, L1394 and L765:
  lists of facts strung together with commas and semicolons, as though pasted from a checklist. They read as a
  draft's working notes. *D7, low, as a group.*

**Part One as a whole.** It is the strongest writing in the document: plain, causal, and the timeline holds. Every
date checked agrees with the next (the voyage, the long walk, the dig, Whale Night, the Ban, the ages of Baldwin,
Evangeline, Manako and Nobu). The weak points are the stale front page, the two strangers made "mages" against her
decision, the unexplained Lid, the leash-and-purchase contradiction over the two's feed, and the old canon cited as
authority.

### Episode 0, and the opening of Book One (L1598 to L1837)

Episode 0 holds together well. The backgrounds' payoffs, the four questions and the letter all point at real
scenes.

- **L1741, "Twelve short parts follow."** There are thirteen, from The shape to How a scene is written here. It is a
  count that drifted when a part was added. *A3, low.*
- **The shape table (L1757 to L1768) adds up.** 39 evenings at most, against her ceiling of about forty, and the
  level marks fall where the table says. No finding.

### How Book One is built: standing, liberty, machines, the broom (L1838 to L2062)

These parts are clear and well made. The DCs by level match GM Core, and the boon rules respect fortune effects.

- **L1952 to L1956, "(From the old notes about the night rests and the haunts: the rumour rule; a hospital that...".**
  DEPTH.md names old material as the source of five rules. PROTOCOL section 2 keeps provenance in the ledger, and
  N054 keeps "who wrote what" out of DEPTH.md. *Rule 6 and D7, low; with the old-canon group.*
- **L2052, the warehouse's third answer is "Somebody is there".** Every other row's third answer is an action. This
  one only makes sense once Bell Street (L6695) has been read. *G1, low.*
- **L1858 to L1863, another bracket of notes.** "(What it rests on: a part of each day is the players' own, and the
  party should split, so that ...; it should feel less like a typical D&D adventure ...; a night out can give ...)".
  It is her requirements, listed, not written. *D7, low, with the group.*

### The mayor's lifeboat, and the people of Book One (L2063 to L2221)

- **L2136, Kanbara wants "The same promotion Vetch wants".** Vetch's row, two lines up, gives him only "Two more years,
  and his pension". As Discussed (L3818) explains it: she "will get the promotion he has waited for". Read together
  it holds, but the table alone reads as a contradiction. *A5, low.*
- *(Checked and cleared: L2140 lists five crew chiefs for six pilots, but Faces in the crowd, L2229, gives the sixth:
  "Chief Marrow goes to whoever was made to wait".)*
- **L2095, "New here: the half of the plan that waits on Vetch's desk".** Language about the edition, not the story.
  *D7, low, with the group.*
- **L2092 to L2093, Mr. Ibuki, "who cannot lie, and who would answer anybody who asked him: Mr. Pell included".**
  - The curse is hers, and L2076 states it well: "when he says anything untrue, foxfire flickers at the tips of his
    ears". That makes a lie visible. It does not make him answer.
  - Her picture of him is the opposite of a man who answers anybody: "instead they were wonderfully smart and turned
    it to their advantage" (L9152). A clever man whose lies show learns to say nothing, to choose his words, and to
    answer a question with a better one.
  - So the mayor's reason for telling him nothing turns the curse into a compulsion to disclose. It is the "never
    lies" reading in a new form, in a person who comes back in Books Two, Three and Four.

  *C2 and B2, medium.*
- **The cast, by count.** About seventy named people in the three tables. That fits "Nobody on this list is spent in
  one scene". Her own word on the size was "It's very possible I'm just wrong. 60+ is a huge cast" (22 November).
  It is not a fault in itself. It is a measure to set against her taste when Book One is read. *C8, a note.*

### Faces in the crowd (L2222 to L2343)

The faces are vivid and quarrel well ("Moss and Marrow argue about whether moss is rust's cousin"), and each hidden
person has a tell the players can catch.

- **L2242 to L2244, Sachi: "Doctor Mordant's screen found her out in its first week".**
  - At Intake Medicals the screen is used on the six and then folded away. Section Eight get "the ordinary medical".
  - It holds only if "its first week" means the island's blood, which he decides to take after the third day (The
    world answers, L4441 to L4443). Nothing says so.
  - The screen looks for a mitflit marker. How it "found out" a lashunta needs a word, since he sees hidden people
    with his own eyes, with no roll (D161).

  *A1, low to medium. Lowered after reading Chapter 2.*
- **L2286 and L2332, "(New. ...".** Language about the edition again. *D7, low, with the group.*

### The gallery: handouts and rules (L2344 to L2515)

The rules check out against the books. The treasure figures are GM Core's party treasure in credits, divided per
player as its rule for a bigger party says. The DCs by level are right, the Lore count is seven as promised, and
every attribute appears in a background's pair.

- **L2490 to L2493, "Waiting for you, in FOUNDERS.md section 11.6".** An open question to her sits inside a handout's
  entry. That is fine while it is open, but it is the one "Waiting for you" left in the gallery, and the front page
  no longer lists it. *F1, low.*

### The gallery: people (L2516 to L2714)

- **L2643, Hulda Brack, "the one adult with no agenda".** It is kept on purpose, as the Plot Agent judged today. But
  "the one adult" makes a claim about every other adult on the island. Under her default (anybody may have an inner
  life, and nobody is handed one to fill a box) it reads as the absolute again, from the other side. *C2, low.*
- **L2651, Brack knows "Never: what the machines are, before the third morning".** The woman who runs the machine
  shop not knowing what the machines are needs a word of explanation: which machines, and why not? *G1 and D1, low.*
- **L2549 to L2558, the seasick knight "has no card yet".** Known, and harmless while she is a walk-on. *F2, low.*
- **Expected, and not counted.** Evangeline's level "to be ruled", every statblock still marked "(provisional)", and
  Kanbara's and Marrow's "met later". All of these are work in progress on the line.

### Episode One: the day's bells and the cold open (L2717 to L2816)

The day's bells add up: four ring, and the Dawnflower is not counted, so the count is three. The cold open is
strong and asks nothing of the new players.

- **L2769 and L2780, the voice of a proposal in a scene that is built and live.**
  - "perhaps with one old player prepared in advance", although the scene uses Steve.
  - "If you use this opening, then it is the gnoll who has carried it".
  - Q17 is settled (D167), and the cold open is in Foundry. The GM is still being sold the idea.

  *D7 and F1, low to medium.*
- **L2790 to L2793, "(Two others that would do the same work."** The two alternative endings that Q17 chose between
  are still in the scene, as options. *D7, low to medium.*
- **L2784, "Q17 is still open on it".** Fixed since: the Plot Agent's sweep changed it to "(D167)" this afternoon
  (C106), and the cold open is re-sealed.
- **L2825 to L2829,** a bracket of notes again ("a handful of scenes in place of one picture and a speech; the city
  shown and not told, ..."). *D7, low, with the group.*

### Episode One, Scenes 1 to 4: the Mind's Eye, the Road In, Intake Medicals, Assembly (L2817 to L3392)

These four have been down the whole line, and it shows. Each glimpse and road pays off later by name, the clues
have their roads counted, and the timings agree (the ferry's Dreamer at twenty to six, the Banker at ten past six,
and the wireless's "next month it will be a year" against a letter dated Pharast). What is left is small:

- **L2950, "by night if a night version can be made".** A production note in the story. *D7, low.*
- *(Checked and cleared: L3151, Rand "is looking for someone". Book Three repeats it on purpose when Rand brings the
  arm back: "It was looking for someone" (L8387).)*
- **Assembly (L3194 to L3392).** Its weaknesses were found today, and are already being fixed at its edition by the
  people pass (committed in 958a2d22). Wren and Brack as "the honest instruments in the room" (L3286), the one
  question with no prepared answers, and no ways out for a table that pushes back. One more, for the edition:
  - **L3283, "His chairs are a true sentence that the hall takes for a memorial".** Clever, and hard to parse at the
    table. *D1, low.*

### Episode One, Scenes 5 to 8: First Period, Kit Issue, Second Period, the Errand (L3393 to L3614)

These are lively, and the small timings hold. The flowers in Bell Street are "four days old" and "fresh every
Thursday", which makes the reporting day a Moonday, as the letter says. The Bell Office's slate says 2 when two
bells have rung. These scenes have no mechanics card yet, which is expected: they have not been down the line.

- **L3555, the Bell Office's recorder is "in for its yearly service" at the instrument makers, on the very day the
  Bell Office is counting.** Its "twenty pens" are what record every stroke (L974 to L975, and the Mind's Eye). A
  sharp table will ask who recorded today, and today's three is exactly the count they will want to check later. If
  the recorder being away is a clue, it needs a bracket. If not, it is a slip. *A1, medium.*
- **L3467 to L3468, First Period's Cannot happen: "She never looks at any of them as more than kit to be passed.
  Vetch is never right, and never cruel."** Both halves state what a person is, where the scene needs what the GM
  must not show. It is the shape of "never lies", in a scene the people pass has not reached yet.
  - **The fitter.** She is Baldwin's spy, and the six carry a trace of her own people (L6546). What she must never
    do here is *show* more than a fitter's interest. Her inner life is more than kit.
  - **Vetch.** His card says "never once right on the merits" (L2630, and L2135). The Cannot happen drops "on the
    merits", and then contradicts Out From Under: "either way he was right on every point of regulation" (L6895).

  *C2 and A5, medium.*
- *(Checked and cleared: L3457, Nobu "quietly paying for a still". Book Three's audit says the money turns out "to
  come partly from inside the Directorate itself: from a quiet quartermaster" (L8270), so he does pay. The still itself came from
  the "Friends".)*
- **L3544, "a thousand armed strangers for a year".** Part One says the freelances number "hundreds, and more on
  every ferry" (L1567). *A3, low.*

### Episode One, Scenes 9 to 11: the Train Back, Canteen, Flood Tunnel Clearance (L3615 to L3792)

The drain is the episode's best scene. Every choice of the afternoon (the room in Second Period, the bout at the
tram stop, who heard which bell) is what the six have to work with, and the "pressure pot in one room" is the
Book's theme, played and not stated.

- **L3630 to L3633, the fitter has seen the trick "exactly once before, in the hand of the one man her patron cannot
  do without".** Manako came back empty-handed from his own errand in 4879, and "has spent forty years working out
  what he should have done" (L1237). Nothing says when she saw his handwriting on a real requisition before. If an
  earlier section went to him, a clause would say so. *B5, low.*

### Episode Two, Scenes 1 to 6: As Discussed to the Range (L3793 to L4024)

The lessons are the best piece of exposition in the Book: four rooms, one piece each, "and the pieces fit only in
the corridor". It is exactly her objective for Assembly, done already.

- **L3837 to L3838, "State three sounded on Whale Night. State four has sounded exactly once, last spring".** Part
  One says the four-tone siren is one of the things the night left behind: "A siren in four tones, which only the
  Directorate may sound" (L1044). So on Whale Night there were no states to sound. And the Event was declared that
  night as it was last spring, so if declaring it is state four, it has sounded twice. *A1 and A6, medium.*
- **When were the crates tipped? Three scenes, two answers.**
  - The Road In shows it happening, from the ferry, on the morning they arrive (L2994): "Off the island's point a
    dark tug tips three crates into the water and runs."
  - Slack Water says "the day before they arrived" (L3882).
  - First Contact says "three days ago" (L4068), which is also the day before they arrived.

  The Sap's timing matters, because it is how long the Watcher's attention has pooled over the water. *A1, medium.*
- **L3797 to L3799, "It is nought on both days... Late that night one counted bell rings once".** If a counted bell
  rings before midnight, the third day's count is one, not nought. Either "after midnight" or "nought until the
  last hour" would fix it. *A1, low.*

### Episode Two, Scenes 7 and 8: First Contact and the Apron (L4025 to L4249)

The two strongest scenes in the Book. "The scene must not push" is the right instruction, the three roads each have
faces the six have met, and the Apron's girl and boy show the city's heart without a word of explanation, which is
her note exactly.

- **L4060, L6181 and L6758, "Wren is Control", "Wren, who is Control" and "Wren, as Control".** At Assembly Wren says "On the net I am Wren,
  and you are Nine" (L3244), and the radio check is "Section Nine, Wren". The gallery has her as "the voice on the
  net, who calls herself Wren". The net's callsigns are something a table repeats, so they should be one thing.
  *A2, medium.*

### Episode Two, Scenes 9 and 10, and the opening of Chapter 2 (L4250 to L4665)

The Hearing's ruling ("You were wrong. I would give the same order again. And I am glad you are alive.") is the
best single line in the Book. "The world answers" does what her note asked: each power argues for itself, and each
answer says what the six can see, change and sway.

- *(Checked and cleared: L4289, "a circle of schoolteachers". The fish market's dozen are "twelve schoolteachers and
  shopkeepers" (L5514), so the circle does have teachers in it.)*
- **L4294, "That is your Core's rule about disobedience".** The old Core again, with the group. *F3 and rule 6.*
- *(Checked and cleared: L4453, Nobu: "They cannot get him to the doctor in time." The stores audit says it: "He
  cannot be got to the doctor before the audit reaches his shelves" (L4851), and "grey" is his face, not the paste.)*
- **L4559 to L4561 against L2006 to L2012, the Watcher's lessons are out of order.** After the third day, The world
  answers says it "has learned two things: what moves is alive, and what comes towards it strikes". The table of What
  the thing in the sky learns gives those two lessons to the fish market, two fights later, after the Point's "some
  things strike, and some only watch". The GM is given two sequences for the Book's main escalation. *A1, low to
  medium.*
- **L4580 to L4581, Dry Jiro: "So his men are at the Point for all three, and not for what was in two of them."** It
  is hard to parse. (The split crate is accounted for: the Point says a week of tides carried it out to the shoal,
  L5066.) *D1, low.*
- **L4503 to L4505 and L4729, Brother Calder's "four bells were silent on the third which ought not to have
  been".** The bell-post lists them: the Banker, Old Salt and the Dreamer were silent, and the fourth is the
  Dawnflower, which rang. So it is three silences and a ring, and "four... silent" is the slip. *A3, low.*
- **L4647 to L4648, "(More testing follows as soon as the six test positive. It is the whole island, in one
  morning...".** The first sentence reads like a working note left in. *D7, low.*

### Episode Three, Scenes 2 to 4: the bell-post, the Lance, the stores audit (L4666 to L4864)

The bell-post's strips are exact: the narrow column marks the Dawnflower "at nineteen forty-one", a minute before
Aoi died at "eighteen minutes to eight" (L1496), and again "from two minutes past five the next morning, for over an
hour". The audit gives Evangeline's speech in her own words, uncensored, and the forty-one missing cradle seals tie
back to Whale Night's forty-one sleepers. No new findings beyond Calder's count above.

### Episode Three, Scenes 5 to 7: the sack, the tea house again, the tug yard (L4866 to L5059)

Strong, and joined up. Manako's letter is "the third time in his life that he has asked this institution
properly", which matches Part One's demonstration, paper and letter. Each way of handling it pays off. His one tell,
a glance at her photograph before a lie, is the "people are people" default done right: a person with a reason, not
a rule.

- **L4926 against L2318, which "forty"?**
  - Thursdays at the tea house: "forty kind, ordinary people are going in by the side door".
  - Faces in the crowd puts Madam Plink and Nurse Pomme among "the forty in Kiri's back room".
  - One circle meeting in two places, or two circles of forty, is not said.

  *A2, low.*
- **L5021, "He has no idea what was in the grey crates."** Elsewhere it is one grey crate among three ("he has never
  known what was in the grey one", L3017; "the grey crate", L4516). *A3, low.*

### Episode Three, Scene 8, and Episode Four, Scenes 1 to 3 (L5060 to L5264)

The Point gives the players their first choice to strike or not "with nobody's life in the balance". Bell Street by
daylight lets them do the sum themselves: a bell at forty-one, a woman dead at forty-two, nineteen bells at
forty-three. Both are as good as anything in the Book.

- **L5262, "Refusing service is a matter for the Harbour Court, the provost has her name".** Whether Nozomi faces a
  court martial or is absent without leave, and before which court, is one of the questions waiting for Ingram (her
  brief before the Canteen). This line has already answered it. *F1, medium, until she answers.*
- **L2333 against L5194 to L5195, the Ninth Hour's numbers.** Faces in the crowd says "his thirty". At the Day Board
  the seal earns "forty more swords". *A3, low.*

### Episode Four, Scenes 3 to 7: Nozomi, Shinobu, the painter, the Board, the fish market (L5264 to L5463)

The timings across the fortnight hold. Shinobu "held for three weeks" on the first day is "five weeks ago" here, and
Dreng's "four times" becomes her "fifth request". The Board is the Book's subject in a classroom, and the fish
market makes the players find "on a nought, stand still" for themselves.

- **L3670 and L3677 to L3678 against L5303 to L5304, Shinobu's charge.**
  - At the Canteen her father says she has been held "for three weeks without a charge", and the bracket says it is
    "for something she said at a demonstration".
  - Here, "She was charged under the Calm Statute with raising a false alarm of the Event", for doing the four-tone
    siren with a paper cone, which is a sound and not something said.
  - "Without a hearing" would square the first. "For something she did" would square the second. *A1, low to
    medium.*

### Episode Four, Scene 8, and Chapter 3's opening (L5464 to L5662)

- **L4177 to L4179 against L5576 to L5578, how many signs of the Young One?**
  - On the Apron his smile "is the first of three signs that your table will have in full by Chapter Four".
  - Chapter 3 says "There have been four already: on the range, on the apron, one quiet question in the Lance's
    ready room, and an open hatch at the fish market".
  - A GM counting the trail is given two counts. *A3, low to medium.*
- Otherwise clean. The report's three answers and the elf's pencil line pay off by name, and Chapter 3's deck of
  nine is nine.

### Chapter 3: the school, the people who pay, the Blue Pigeon, Kiri's card, the Counting House (L5662 to L5876)

Each gang scene has three ways to go, a face with a want, and the landlord's hand somewhere in it. The Blue Pigeon's
fight "on the band's beat" is the kind of set piece a table remembers.

- **The number eleven, 28 times.** It is the Dawnflower's eleven minutes (meant, and it should keep the number to
  itself). It is also:
  - eleven days of bells in 4721, eleven years to catch Baldwin, and eleven years since the seal press was scrapped;
  - eleven children, eleven families and eleven confessions;
  - a digger that "can run for eleven seconds", eleven sisters, and two people arguing "for eleven years".

  When one number turns up everywhere it is a habit, and it blunts the one place it is a clue. *D4, low to medium.*
- **L4743 and L5788, "arguing honestly from a true fact".** The same sentence explains the bells twice, at the bell-post
  and at Kiri's show. *D4, low.*

### Chapter 3's end and Chapter 4's opening: the interview to the discredited papers (L5876 to L6287)

The wall trap, the ambush and pump watch are each the right size. Pip and the fitter bickering over a spanner shows
that "mitflits are not a monolith" without saying it, though the bracket then says it. The Works Yard plants the
Benefactor in one breath, and "All three have the same chin" is a perfect clue. The discredited papers resolve the
bells cleanly: "a nought is not always a quiet day. Sometimes it is a blind one."

- **L6233 to L6234, Kage: "Five weeks. Some of us have been here two years."** Section Four are "second-years",
  "a year ahead" (L3650, L3646). They have been there a little over a year. *A1, low.*

### Chapter 4: the cells, the scrapyard, the reopening rally, the booking office (L6288 to L6492)

The scrapyard's "If they check the fitter" is the best-built piece of misdirection in the Book: every reading of
her is innocent and true, and "the more they test her, the better she passes". Mrs. Sen's twelve households add up
to twelve, and each ties back to a face already met.

- **L3597 against L6456 to L6458, "Months later a calendar will read 'Bell Street', a date, and 'for A.'"** The
  booking office comes in Chapter 4, about four weeks after the first day. *A1, low.*
- **How many stewards in Bell Street: thirty or ninety?**
  - The rally (L6406) says "Thirty armed amateurs will be in the side streets of Bell Street", and Getting there first
    (L6664) says "thirty brave amateurs".
  - Bell Street itself says "Three companies of stewards... each of them thirty people" (L6726), and then "hold
    ninety people with a voice" (L6772) and "stop ninety people" (L6803).
  - This is the number the climax is balanced on. *A3, medium.*

### Chapter 4: the second queue to Getting there first (L6493 to L6711)

No new findings. The numbers agree ("one in five of the recruits who were born round this bay", and the machines
"would have answered one recruit in five"). "Somebody wins every lottery" keeps D96 in the doctor's own voice. The
set-up for Bell Street is clean: his money and her signature put the pieces in place, and "Neither of them needs to
do anything more."

### Bell Street, and Out From Under (L6712 to L6901)

The climax is the sum of the Book, as it says. Every armed party is somebody the six have met, each with three
outcomes set by standing, and "the bell stops" is the right reward. Both mornings end at the same door for Book
Two. The only new finding is the stewards' number above, and "Wren, as Control" with the callsign finding.

### Flashback 1, the Proof (L6904 to L6998)

- **L6980 to L6987, "(A thought: the two might come out remembering nothing... if you take it" and "(Either way".**
  She settled this on 23 November: "Let's go with they start with a sort of amnesia and they get their memories back
  slowly" (D163). The cold open already says so (L2752). The flashback still offers it as a choice. *A7 and D7,
  medium.*
- **L6918 to L6919, "two of the finest mages of their generation".** See the mages finding in Part One, 8 to 10.

### The haunts: the Spoil Heap and the night ward (L6999 to L7103)

Each haunt follows the pattern it promises (regulars, a boon, three nights, troubles, numbers and turns), and its
turns are real second roads to scenes that already exist. No findings in these two.

### The haunts: the hall of names to the count book (L7118 to L7320)

- **L7152 to L7153, Saelith says the two smoothed names "were gone before her grandmother's time".** She is the
  widow whose husband "went into the rift in 4721" (L2297). The names were cut out after the wall existed, and
  Kurose's wall was made "Long afterwards" (L715). She cannot have heard of them as old before her grandmother.
  *A1, medium.*
- The rest is clean. The Paper Lantern's turn and Mrs. Sen's table agree about Mr. Zaa, and the count book's long
  shot on Dry Jiro falling in pays off in Book Four, as it says.

### The last haunts, the turns, the rumours, and the record of Book One (L7321 to L7728)

The thirteen turns are thirteen. Thirteen turns among about thirty ordinary nights is three in ten, as promised.
Each set of rumours is three true and three false.

- **L7651 to L7652, the record of Book One: "If a landing is not on this page, nothing later depends on it."** That
  is not so. The record has no landing from:
  - the Road In or Intake Medicals;
  - Assembly (Vetch's first entry, "read again at the Hearing"; Mitsu, "met again at the Canteen"; Brack's eye, "at
    Hangar Two");
  - First Period, Second Period, the Train Back, the Canteen or Slack Water.

  Each of those scenes names where its landings are read again. Several are among the scenes built most recently,
  so the record has fallen behind the scenes. It is the GM's index of consequences, so a gap in it is a gap at the
  table. *F2, high.*
- **L7605, "(About three in ten should turn, and the magic show does.)"** The second half reads as a fragment. *D1,
  low.*

### Book Two (L7732 to L8191)

Book Two is an outline by design (D95), and it says so, with its list of what is "still to build". It reads as a
good outline: each chapter has its scenes and the reason for each, the flashbacks plant what Book Four pays, and
the Book's answer ("A pair of eyes has found the ship it crossed the world for, and cannot get in") is a picture,
not a statement.

- **L7739, "your Core says everything after Episode Two must be free to follow the players".** The old Core again,
  with the group. *F3 and rule 6.*
- **L7979 to L7980, "(The Starstone may suit this better than a lump in a museum, and the two are squared...".** It
  is a design note to her, left in the plot. *D7, low.*
- **L8008 to L8009, "(From your old table's own records: ...".** Source notes in the plot itself, as at L1952 and
  L592. PROTOCOL keeps provenance in the ledger. *D7 and rule 6, low, with the group.*

### Book Three (L8192 to L8480)

Its outline holds together with Book One. The Glass Shoal's three technicians are the Lid test's three, forty-two
years on. The forty-one missing sleepers and the forty-one short seals meet at the empty cradle. "She took it weeks
ago", with "the fitter is not surprised" as the only sign, is the payoff of everything Book One plants about her.

- **L8366 to L8367, a technician "shared a bench with a shy boy who was good with glassware".** In Part One the
  technician "had shared his bench", Manako's (L1240), and the boy "washing glass at the sink" was Nobu (L1245).
  This line can be read as either. *A2 and D1, low to medium.*
- **L8223 to L8224, "nine answers in three levels".** Eight are named: the Returned, the arm, what the Watcher is,
  Baldwin's name, the accusation, the empty cradle, command and the first night. *A3, low.*
- **Expected, and not counted.** The Lid, the colonel, the strike and Ibuki's curse are all on Book Three's own
  "still to build" list.

### Book Four (L8481 to L8879)

The strongest of the later Books. The ransom, the Benefactor's four stages (each closed by a thread from Book One),
the rug, the run back out with Pip, and "Need a hand, she says. I've got spares" bring the whole campaign's set-ups
home by name.

- **L8763, "All twenty bells stop. One goes on."** The Dawnflower is one of the twenty, and Book Four has just rung
  all twenty ("To twenty", L8703). So "nineteen stop" is meant. This is the climax of the bells' whole thread. *A3
  and D1, low to medium.*
- **L8671 to L8673, the waking crew "have never in their lives met one of their own kind who lies".** This is her own
  decision, D18, and it sets up the fitter's lie at the rug, so it stands. It is noted only because, after today, it
  is the one place where the plot makes a whole people honest by nature. *C4, a note for her, not a fault.*
- **L8781 to L8782, "(The four stages... are one way to make a single fight the end of many things, as was asked
  for."** "As was asked for" is a note to her, left in. *D7, low.*
- **L8694 and L8740, spans counted from Book One's year.** "A hundred and thirteen years ago these twenty churches
  shut their doors on him" is 4921 less 4808. "He has had a hundred and twenty-four years to improve on it" is 4921
  less 4797. But Book Two's reading of the names is "In early summer" (L7842), and Book Four happens "this spring"
  (L8713), so Book Four is in 4922 at the earliest. Each span is a year short. *A1, low.*
- **L8694, "these twenty churches".** In 4808 it was "The churches that had rung together in 4721" (L1085), and
  those were "every temple in Absalom" (L714). Read as the twenty faiths, it holds. But Part One ("he walks up that
  hill", L1103) and Book Four both stage it on Kurose's hill, whose temples did not ring in 4721. *D1, low.*

### Book Five (L8882 to L9089)

An outline, as it says, with its own list of what is still to build. It holds to what is written before it:

- the twelve households of Mrs. Sen's book are the ports of call (L8893, L6420);
- the bead is the one the gnoll put in his coat in the cold open (L2762);
- there is "no beacon at Golarion, and never was", because the first ship was struck before it could plant one,
  and the rescuers came the long way (L111, L242);
- the crumb of the Watcher that follows one of them back in Book Two (L7817) is what can become the ship's eyes;
- the ship's eyes were burned out nine thousand years ago, as Part One has it (L289);
- the mitflits' ayes and nays, "in bedlam", are the ones her old players watched them invent (L585).

The findings:

- **L8917, "It is the work your canon hopes for him".** The old canon again, with the group. *F3 and rule 6.*
- **L8930 to L8931 against L8938 to L8939, can the six bargain with her?** The bracket says "there is no bargain to
  be had with her: the six could not sensibly trust her". Eight lines on, every stop on her trail is a chance "to
  meet her face to face and bargain". *A7, low to medium.*
- **L8962, "Revenge is not a thing their people feel".** Her limits dropped again. See the finding at L1189, in
  Part One. (L8964, "taught to her by a man", is her own idea, and is cleared there.)
- **L8909 against L8516, the gnoll aboard the tug.** Book Five does not name him.
  - He is "too large for the ship", as Hyuck is "huge and stooped" in the cold open. "In the end he has to give it
    up" is said of the bead that Hyuck carries.
  - If he is Hyuck, then Book Five has answered a question that Book Four leaves to her: "which two founders walk to
    the edge of the rift" (L8516). With Hyuck aboard and Anabala at the Test, it can only be Rupiah and Shucks.

  *A7 and G1, low.*
- **L8996 to L8999, "Your six are the first people it was built for."** It follows from the marker, a trace of
  mitflit descent that one recruit in five born round the bay carries (L6546, L6612). But Anabala, a mitflit, walks
  beside them. And the sentence reads as destiny, which D96 keeps out ("Somebody wins every lottery"). *C7 and D1,
  low.*
- **L9010 to L9014, Abraxas at the Test.**
  - The beat is hers (22 November: "Anabala is there, suddenly gets overpowered and the group can face Abraxas").
  - The plot adds a reason: since the serum "the demon has had no hold over her, so it is desperate". That explains
    why the demon tries now. It leaves unsaid how a demon with no hold can overpower her.
  - The text calls the demon "it" ("so it is desperate", "pursue it"), where she said "Abraxas is female"
    (13 November).

  The Test is "for you to write", so these are notes for when it is. *B1 and A2, low.*
- **L9024 to L9031, what time is like inside the dark.**
  - For the people of Azlant "it is still that night", and the six can walk among them and ask what they saw.
  - The people of the first rift are "still standing where they stood".
  - Her note of 23 November, kept at L9147, says the taken "cannot move but they can see", and that they see "the
    two gods frozen in time".

  So some of the held talk, some stand, and some watch. No rule says which, or whether the six's coming wakes them.
  *A6, low, since Inside is still in outline.*
- **L9053 to L9054, "And they know what actually stopped the shooting last time. Somebody said the true thing out
  loud."**
  - Bell Street's landings are "Held, or did not hold", and each party is "held by a sentence, held by a struggle,
    or not held" (L6860 to L6861). Its two mornings are written for both (L6874 to L6893).
  - Book Five's last street is written for one table only, the one at which Bell Street held by a sentence.
  - So is Part Three's history. "Six recruits fired into the sea, and then at what stood up out of it" (L9099) is
    First Contact's bet, "They will fight" (L4064), told as fact. "A friend with a starship" (L9113) and "a hurt
    friend" (L9122) assume that the table made the fitter a friend.

  *B9, low to medium.*
- **L9071, "two gods, who have been in the dark since before the first city was built".** Part One puts them in the
  side room on the night the ship took the heart of Azlant, "its city, and everyone in it" (L183 to L184). They went
  into the dark after a city was built, not before the first one. *A1, low to medium.*
- **L9044, "She is the smallest and most despised kind of person in the world".** It is Book Four's line, word for
  word (L8604). As a deliberate refrain it works. Otherwise it is the echo again. *D4, low.*
- **Expected, and not counted.** The makers' home and "what is wrong there" (Chapters 18 and 19), the Test ("what is
  in it is for you to write"), and what fighting Abraxas means at level 20 all come under the Book's own "Thin on
  purpose, and now too thin".

### Part Three: Afterwards (L9090 to L9172)

Both lists of six are six. Every one of "the ones nobody counts" is somebody in the plot:

- the knight with the tram stop (L2155);
- the tug captain with too many arms, Captain Momo;
- the hand, Rand;
- the child in the eel trap, Pip (L5907);
- the people the world was taught to despise, which Part One puts down to the alghollthu, who feared "their
  betters" (L193 to L201).

"Kept for later" holds her words verbatim, and its pointers are real files (`scenes/B1-kamo-ya.md` and
`scenes/beetle-races.md`). None of its ideas is written into the plot yet, as it says.

- **L9097 to L9100 against L4079, how many times "answered with fire"?** First Contact calls the six's volley "the
  third time in this history that something which meant no harm has shown itself and been answered with fire: a
  chemist's burner, a constable's revolver, and now six guns". Part Three counts six, and the volley is the fifth,
  after the god of defence and the coast's war on the camp. First Contact counts only Kurose's. *A3, low.*
- **L9120 to L9123, three subjects and three answers that do not pair.**
  - The text: "It is a story about being watched, and about machines that think, and about a disaster that is already
    on its way. It gives your players a way to answer all three".
  - The first answer, the thing in the sky, does answer being watched.
  - The second, "tell a hurt friend that she is right", answers the fitter, who is a person and not a machine that
    thinks.
  - The third answers the offer, not the disaster.

  It is a tidy three that does not quite hold. *D2 and D1, low.*
- **L9125, "Every date here is kept in ledger/spine.md, where it is checked."** It is true of the dated events. It
  is not true of the spans counted in the prose, which Book Four reckons from Book One's year. *A1, low.*

---

## 5. Across the whole document

The ledger of facts carried through the reading, checked end to end. What holds comes first, then what recurs. Each
pattern names its places, so that each can be fixed where it is.

### What holds

- **The history's dates.** Every date in Part One agrees with the next, and with the spine: the voyage, the long
  walk, the dig, Whale Night in 4797, the Ban in 4808, and the ages of Baldwin, Evangeline, Manako and Nobu. The
  bells' strips hold to the minute: the Dawnflower at 19:41, Aoi at 19:42, the nineteen at 19:43.
- **Counts kept everywhere they appear.** The twelve households (four places), the ninety-six rescuers, the
  forty-one sleepers and the forty-one seals, nine weapons with the Lid as the tenth, the thirteen turns, the deck of
  nine, the thirty-nine evenings, and the two lists of six in Part Three.
- **Set-ups paid off by name, across the Books.** The backgrounds' payoffs. The crumb of the Watcher that follows one
  of them back in Book Two, which becomes the ship's eyes in Book Five. The bead, from the cold open to the last
  door. The beacon rule, from Part One's first page to Book Five. The mitflits' ayes and nays, from the old campaign
  to the last street. The founders' picture with no mitflit in it.
- **What the research led us to expect, and was not there.** No placeholders, no em dashes, none of the model's
  stock vocabulary, and no misspelt names.

### What recurs

1. **The old canon cited as authority.**
   - Ten places quote "the Core" or "the canon" as the source of a fact: L377, L398, L457, L727, L749, L885, L903,
     L4294, L7739 and L8917.
   - Three more are source notes in the plot: L592 and L8008 ("From your old table's own records") and L1952 ("From
     the old notes").
   - Mentions of "your old players" and "your old table" as people are fine (L66, L175, L226 and others). Their
     campaign is part of 2.0's history.
2. **The voice of a proposal, in a plot that has decided.**
   - **Choices she has made, still offered:** the cold open's "If you use this opening" and its two alternatives
     (L2769, L2780, L2790; D167), and Flashback 1's "A thought... if you take it" (L6980; D163).
   - **Choices never put to her, left open in the text:** "If you take the offer in section 8" (L855), and Hori's
     bell, which "can go and the rest stand" (L1479).
   - **Working notes:** L255, L421, L2095, L2286, L2332, L2950, L4647, L7979 and L8781, and the brackets of notes
     (L765, L1363, L1376, L1394, L1858, L2825).
   - **The reverse, where the text has decided what is hers:** the two strangers' classes (D163), Nozomi's court
     (L5262), and, if the gnoll aboard the tug is Hyuck, which two founders go to the rift (L8516).
3. **Absolutes about people.** After today's failing, every "never", "only", "cannot" and "no agenda" said of a
   person was read.
   - **Found:**
     - "Mitflits do not feel revenge" and "Revenge is not a thing their people feel" (L1189, L8962);
     - Mr. Ibuki, "who would answer anybody who asked him" (L2093);
     - First Period's Cannot happen for the fitter and Vetch (L3467);
     - Hulda Brack, "the one adult with no agenda" (L2643);
     - Evangeline, "exactly one whom everybody respects" (L1584).
   - **Hers, and standing:** D18's waking crew, who have "never in their lives met one of their own kind who lies"
     (L8671, L8826), and Ibuki's curse itself (L2076).
   - **Read and cleared:**
     - The fifteen "never once" and "only ever" are colour ("has never once hit the plank whale") or facts of the
       world ("It has never once said who", of Sarenrae's bell).
     - "Never lies" is gone as a trait everywhere (C103).
     - The gods' "None of them told a plain lie" (L210) is a choice they made, not their nature.
4. **Counts that drift.** Most are one number, stated twice:
   - thirty stewards or ninety (L6406, L6664, L6726, L6772, L6803);
   - three signs of the Young One or four (L4177, L5576);
   - the Ninth Hour's thirty or forty (L2333, L5194);
   - "Twelve short parts" that are thirteen (L1741), and "nine answers" with eight named (L8223);
   - Calder's "four... silent", which are three silences and a ring (L4503, L4729);
   - "the grey crates" for one crate (L5021);
   - "All twenty bells stop. One goes on" (L8763);
   - First Contact's "third time" against Part Three's six (L4079, L9097);
   - the hall of names, overstated for 3,900 (L716, L7121);
   - "a thousand armed strangers" (L3544), "sixty years" of guns (L1081), and the 5,400 walkers (L364 to L436).
5. **Time that drifts.**
   - When the crates were tipped (L2994, L3882, L4068).
   - The Watcher's lessons, in two orders (L2006, L4559).
   - The leash on the two's feed, and its purchase (L787, L1321).
   - Twenty-four years with no Sap (L1152, L1312).
   - State three on Whale Night, before there was a siren (L3837).
   - The Bell Office's recorder, away on the counting day (L3555).
   - Shinobu's charge (L3670, L5303), and Saelith's grandmother (L7152).
   - Kage's two years (L6233), "Months later" (L3597), and "nought" on both days (L3797).
   - Baldwin young "for the first time in a century" (L1526), and "two hundred years" over Kurose (L872).
   - Book Four's spans, reckoned from Book One's year (L8694, L8740).
   - The gods in the dark "since before the first city was built" (L9071).
6. **Echoes.**
   - "Quiet" and "quietly" come 58 times.
   - The number eleven comes 28 times, which blunts the one place it is a clue.
   - "Is not X. It is Y" comes 9 times.
   - "The far side of the world" comes 7 times, and "a hundred and fifty years" 9 times.
   - Two lines are used twice, word for word: "arguing honestly from a true fact" (L4743, L5788) and "the smallest and
     most despised kind of person" (L8604, L9044).
7. **One thread, start to finish: the bells.** The middle of the thread is exact: the strips, the counts, the
   slate, the Dawnflower's minute. Its two loosest sentences are at the ends. "Twenty bells are silent in Book One"
   comes at the start (L668), and "All twenty bells stop. One goes on" at its climax (L8763).
8. **People pictured against her decisions.**
   - **The two strangers** are "mages" in four places (L689, L785, L1323, L6918). The mages of 4721 as a group are
     fine (L8367, L8407, L9070). Only the two are fixed: against D163, and against Flashback 1's own "Everything
     else belongs to the players: who the two are" (L6945).
   - **Anabala**, checked in every place she is described. She is young in body at L482 to L486, and "the small blue
     woman" in Book Two (L7891). Only L902 has her "A very small old woman", against her words of 22 November:
     "Anabala is old, but still has a young body".
9. **Where the findings fall.**
   - **Episode One's Scenes 1 to 4** have been down the whole line, and contradict nothing within themselves.
     - Where one of them is party to a slip, the other side is in a scene still to be built: the crates (the Road In
       against Slack Water and First Contact), Wren's callsign (Assembly against First Contact), and the screen
       (Intake Medicals against Faces in the crowd).
     - What is left inside them is the voice of a proposal.
   - **Part One's dates all hold.** Its slips are loose spans and counts ("two hundred years", "sixty years", "for
     the first time in a century"), and its brackets hold most of the old-canon citations.
   - **Nearly every slip of fact is one fact told in two places, written at different times.** Each place reads well
     alone. They disagree only when read together, which is why this document is kept in one piece.

### What this sweep could not see

- It read DEPTH.md alone: not the Book's pages, the cards, the voices or Foundry.
- It checked rules numbers only where it says so: the DCs by level, the treasure and the shape table.
- Her own words were searched for every finding that turned on them. Because of it, one finding was withdrawn
  (Evangeline's revenge), one was sharpened (the mitflits' revenge), and one was raised (Anabala's looks).
- It is one reading, by one reader. The research it starts from says that a model misses more as a text grows, and
  this text is long.

---

## 6. Summary

**86 findings in the text**, and five more from the mechanical scans (section 3). Eight first readings were checked
and cleared (one of them after the sweep, when the rewrite found her own words), two passages are fixed since, and
two items are notes for her rather than faults.

| | High | Medium | Low to medium | Low | All |
|---|---|---|---|---|---|
| A. Facts and continuity | 1 | 12 | 10 | 20 | 43 |
| B. Cause and plot logic | | | 3 | 3 | 6 |
| C. People | | 3 | | 3 | 6 |
| D. Prose, and a model's habits | | 2 | 3 | 17 | 22 |
| E. Concepts and the world | | | | | 0 |
| F. Unexpected gaps | 1 | 3 | | 3 | 7 |
| G. At the table | | | | 2 | 2 |
| **All** | **2** | **20** | **16** | **48** | **86** |

Half the findings are facts and continuity, as the research predicted. No concept fell over at the first question a
player would ask. The nearest is the Lid, which has no explanation yet.

**The two high ones**

1. The two strangers are "mages" in four places, against D163 (Part One, 8 to 10).
2. The record of Book One lacks the landings of eight scenes, though it says that nothing later depends on a
   landing it leaves out (L7651).

**The twenty medium ones, in the order of the document**

1. L71 to L77: the front page says that none of it is in Foundry.
2. The old canon cited as authority: ten places, and three source notes.
3. L719: "nobody now alive can say why", when the four and the two are alive.
4. L716 and L7121: the hall of names is overstated for 3,900 names.
5. L855: "If you take the offer in section 8".
6. L902: Anabala as "A very small old woman", against her "young body".
7. L1234 and L1240: the Lid, with no explanation.
8. L787 and L1321: the leash on the two's feed, and its purchase.
9. L1189 and L8962: "Mitflits do not feel revenge", with her limits dropped.
10. L1479: Hori's bell, left as an option in the history.
11. L2093: Mr. Ibuki "would answer anybody who asked him".
12. L3467: First Period's Cannot happen for the fitter and Vetch.
13. L3555: the Bell Office's recorder, away on the counting day.
14. L3837: state three on Whale Night.
15. L2994, L3882 and L4068: when the crates were tipped.
16. L3244 against L4060, L6181 and L6758: Wren's callsign.
17. L5262: Nozomi's court, decided before she has answered.
18. L6406 to L6803: thirty stewards, or ninety.
19. L6980: Flashback 1 still offers the amnesia as a choice.
20. L7152: Saelith's grandmother.

**The patterns** (section 5): the old canon as authority; the voice of a proposal left in, and its reverse;
absolutes about people; counts and times stated twice; and echoes.

**What is strong.** Part One's dates. The built scenes of Episode One. The drain, First Contact, the Apron, the
Hearing's ruling and Bell Street. Book Four, bringing the set-ups home by name. Book Five, holding to everything
before it.

Nothing in DEPTH.md was changed by this sweep.
