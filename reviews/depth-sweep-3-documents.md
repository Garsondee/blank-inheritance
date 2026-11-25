# The documents around DEPTH.md, the third sweep: read against the rewritten plot

*The QA Agent, from 25 November 2026, for the Boss Agent.*

REWRITE.md, step 2: "The same checklist, and then the same kind of fix, on what feeds DEPTH.md or is built from it."
DEPTH.md was rewritten end to end, swept (`reviews/depth-sweep-2.md`), and fixed in two rounds (461e8271, fcfa3fbc).
This sweep reads what every agent reads beside it (the ledger, through `plot.mjs brief`), what Ingram reads at the
table (the live Book pages), the scene working files, the studies and the NPC sheets' GM notes, against today's
DEPTH.md and `ledger/facts.md`.

Nothing has been changed by this sweep. It lists; it does not fix. Each finding names its owner where that is clear.

**Severity.** As the second sweep. **High** would mislead the GM or break the story at the table. **Medium** weakens
a scene or a brief, or hands an agent a fact that DEPTH.md has since changed. **Low** is polish. A wrong fact in the
ledger is weighed a step higher than the same slip in a study, because the ledger is what agents write from.

**Line numbers** are those of copies frozen at acef51b8 (the Boss's commit that opened step 2). DEPTH.md's are those of
acef51b8's DEPTH.md, 12,567 lines. Each finding also quotes the text.

**Sources used:** DEPTH.md, `reviews/plot-2.0/ledger/`, the two sweeps, and the documents in scope. No old material
was opened (D76): not canon/ beyond canon/book/, not the story files in data/, not design/ or ideas/, quarantine/ or
reviews/plot-2.0/archive/.

**Section 7 of the second sweep waits on Ingram** (a recruit of a Starfinder people and the marker; a mitflit
recruit's letter; how many evenings Book One runs; who stays at the rift). Passages that turn on those are left alone
wherever they turn up.

---

## 1. What we look for

The second sweep's checklist, unchanged: its section 1, codes A1 to G3 and her choices pass, H1 to H4. Each finding
carries one of its codes. Three of them matter most here, as REWRITE.md asks:

- **C2, a person made an absolute.** "Cannot happen" and `never:` lines, and traits stated as laws ("never once",
  "cannot lie"), where her taste is people. A `never:` in voices.md is defined as what a force would not do "whatever
  the plot would like", and is read as that: it is a finding only where DEPTH.md has the person do it, or where it
  outruns what DEPTH.md says of them.
- **A1, A3 and A6, anything DEPTH.md now says differently,** above all where a fix round changed DEPTH.md and the
  document beside it was not changed with it. A `knows:` line that hands a person more than their secret's holders
  give them is an A6.
- **D7, the team and the old canon named in the plot,** above all on a page she reads at the table.

## 2. How it is read

In the Boss's order, most-read first, in stretches, each reported when it ends:

1. The ledger: cards.md, voices.md, secrets.md, spine.md and facts.md, about 43,000 words. Read whole, every record
   checked against DEPTH.md where it states a fact, a trait or a holder.
2. The live Book pages: canon/book/e0/, canon/book/b1c1e1/ and cast.md, each against its scene in DEPTH.md.
3. The scene working files, scenes/*.md: the live scenes first, then Assembly, Kamo-ya and the beetle races.
4. The studies, for stale facts only.
5. The GM notes on the 21 NPC sheets in data/npcs/, each against that person's whole story.

## 3. Mechanical scans

A scan script ran over frozen copies of every document in scope: 5 ledger files, 21 Book pages, 8 scene files, 9
studies and 21 sheets. It looked for absolutes, `Cannot happen` and `never:` lines, the old canon cited, the team and
the cards named, attribution, the voice of a proposal, and 35 stale facts. Each fact is one that facts.md, the first
sweep or the second sweep settled.

**What it counts.** "Never", "cannot" and "always" appear 643 times; almost all of them are ordinary prose. The
team is named, or a card cited, 359 times, nearly all in the working files and studies, where that is their job. The
voice of a proposal turns up 60 times. Attribution turns up 605 times, nearly all as decision numbers and ◇ marks in
the ledger and the working files, which are their record-keeping and not a fault.

**What it finds.** The stale facts are where the findings start. Each was read in place, and each that holds is in
section 4 under its document:

- The Book pages name the team once: the Boss's seed finding, which is still there (section 4, the Book).
- "Never once right on the merits" survives in Vetch's card and in Assembly's working file.
- "Cannot lie" or "never lies" survives in Mr. Ibuki's card, two secrets, his sheet and several working files.
- "Four bells were silent" survives in Brother Calder's voice.
- "Two human mages" survives in the spine.
- "Sixth or seventh body" survives in Hyuck's card and secret.
- "The oldest pilot on the island" survives in Silver Heron's card.
- REFUSED SERVICE survives in the spine and the Induction's working file.
- "A week's pay to enter" survives in the beetle race and the Quartermaster's study.
- "A quarter of an hour" for a liberty survives in GM-CORE.md.

The other stale facts were found only in facts.md's own "places that drifted" column, where they belong.

---

## 4. Findings, by document

### The ledger: what it does well, and what the rewrite left behind it

The ledger is close to DEPTH.md almost everywhere. The dates hold, and so do the holders of every secret this sweep
tested. No `knows:` line hands anybody more than their secret gives them; the Boss's example of that kind (V-landlord
and Mr. Pell) is fixed. The `never:` lines in voices.md read as what each force would not do, and none of them is
broken by DEPTH.md.

What the rewrite left behind are two kinds of thing:
- The sweeps' changes to DEPTH.md that were never carried back to the cards, the voices or facts.md's own rows.
- A whole file of voices last asked on 17 November, for the table that disobeyed.

#### cards.md (Plot Agent)

- **L130, Vetch: "never once right on the merits".** DEPTH.md now says "hardly ever right on the merits" (L2248, L2779), and facts.md 8.34 records the change. The card still says the old line, and `plot.mjs brief vetch` hands it to every agent who writes him. *C2, medium.*
- **L436, Mr. Ibuki: "Why he cannot lie is a Fey's curse".** DEPTH.md now says "His lies show" (L2171, L6199). The card's "cannot lie" is the absolute the second sweep listed. It points at S-ibuki-curse, which says the same (see secrets.md). *C2, medium.*
- **L16, Hyuck: "He is in his sixth or seventh body".** The card states it as a fact. DEPTH.md now has him lose count, "this is his sixth, he says, or his seventh" (L1465), and facts.md 8.34 says the same. *A1, low.*
- **L21, Rupiah: "he plays his instrument in the city".** DEPTH.md names it now: the flute (L3095, L7455; facts.md 8.34). *A1, low.*
- **L267, Silver Heron: "the oldest pilot on the island".** DEPTH.md now says "the oldest pilot in the Duty Lance" (L2369), so that the gnoll can be the island's oldest (L4669). *A1, low.*
- **L401 and L406, Mr. Kudo and Shinobu: "held without charge".** DEPTH.md has her held three weeks without a hearing, then charged under the Calm Statute (L6707; facts.md 8.4). *A1, low.*
- **L182, Big Oto: "He cannot hold a grudge"; L282, Thimble: "never speaks in public"; L309, the Soldier: "that is the only way he is ever beaten".** Absolutes about people that DEPTH.md does not state. Each is a fair joke as a habit ("he has never held a grudge for long"). As written, a brief hands them to an agent as laws. *C2, low.*
- **L88, the Watcher: "Claude plays it"; L48, the two: "your two new players".** The team and the reader named in a card. *D7, low.*
- **L811, Minkai: "It gave the Directorate the Rock, on condition that on the day the city is sealed."** A sentence with a clause missing: the condition is not stated. *D5, low.*

#### voices.md (Plot Agent)

- **The whole file is as of R2, 17 November, and assumes one road.** R1's `assumes:` line says it plainly: "three things in the harbour fought against an order". Every voice of the island speaks for the table that disobeyed: V-takamine "knows ... that six recruits disobeyed" (L47); V-vetch "his section ignored it" (L89); V-four fears "That obeying was the wrong thing to have done" (L101); V-brack "Nothing of theirs walks for five days" (L132); V-manako "knows: That the guns fired first" (L476). DEPTH.md now plays the obeying table everywhere, with *If they obeyed* in each scene and facts.md 8.11 to 8.14 to say what changes. No pass since the rewrite has asked the voices again. An agent briefed from them writes the one road. *H1 and A6, medium.* (A reaction pass, R3, after the rewrite, is the fix the file's own rule names: "`knows`, `says` and `next` are rewritten by every reaction pass".)
- **L392 to L393, V-readers, Brother Calder: "four bells were silent on the third which ought not to have been ... I have four."** DEPTH.md now says three, and a fourth that rang when it should not have: "I have three of them, and a bell that rang when it should have been silent" (L5324 to L5326, L5806 to L5812; facts.md section 4, "Brother Calder's silences"). The voice still carries the first sweep's error, word for word. *A3, medium.*
- **L145, V-mordant: "Six of six ... or five of six if one of them was made".** True for one made recruit only. "One for each born recruit" holds for any table. *H4, low.*
- **L45, V-takamine: "Being wrong in public twice in thirteen months."** The night of nineteen was 14 Gozran 4920; the third day falls in Pharast 4921, about eleven months later, since Bell Street, a year to the night, comes about four weeks after the first morning (facts.md section 2). *A3, low.*
- **L286, V-arima: "Grants the harbour mile".** The harbour mile is a place, the island's old name for the quays (facts.md 8.34); what he grants is its standing leave. And the voice has no word for the table that put a machine on the city's waterfront, which the fix round gave him (facts.md 8.33: "Arima watched it from the garrison's steps"). *A1 and H3, low.*
- **L629 and L642, V-ondine and V-hinata: "at: B3".** Kamo-ya is now a liberty of the fortnight in Book One, Chapter 2 (DEPTH.md L5430). *A1, low.*

#### secrets.md (Plot Agent)

The holders and the three moments hold against DEPTH.md wherever this sweep tested them (the Sap's two orders, the fitter's thirty-six years, the four's research, the marker, the Lid's one test in 4879). No `knows:` or holder line was found that hands a person more than the secret gives them. The findings are stale words.

- **L310, S-lifeboat: "least of all Mr. Ibuki, who cannot lie"; L556, the record's title, "Why Mr. Ibuki cannot lie"; L569, S-ibuki-free's cover.** The same absolute as his card (cards.md L436, medium, counted there). The cover at L558, "All of City Hall knows that he cannot lie", may stand, since a cover is what the world believes; but DEPTH.md has City Hall believe the foxfire, "His lies show" (L2171). *C2, counted with cards.md L436.*
- **L367, S-bells-blind: "At the Second Impact twenty bells stop, and it goes on."** facts.md section 4 settles Book Four's last bells: all twenty ring; nineteen stop; the Dawnflower goes on. "Twenty bells stop" is the wording that row calls wrong. (DEPTH.md L12054 still has it too: see "DEPTH.md, met in passing".) *A3, low.*
- **L446, S-young-one: "Masked, he is one of Manako's lieutenants".** DEPTH.md counts four lieutenants and names them, Kiri, the Soldier, the Anchor and Mr. Nezu (L6794, L7439, L7638, L7876), and the cards say the same. As one of them, he is a fifth. "Masked, he fights for Manako" keeps the count. *A3, low.*
- **L300, S-broom: "Mr. Ibuki knows nothing"; and cards.md L436, "He does not know where his tips come from".** DEPTH.md: "Mr. Ibuki, asked straight out where his tips come from, tells the truth, because he has never thought it a secret: a gentleman from the steelworks" (L2154; facts.md 8.14 names Mr. Pell). He knows who; he does not know why. *A1, low.*
- **L482 and L494, S-marker and S-gen-two: "Six in one section, or five if one of them was made".** True for one made recruit. *H4, low (with V-mordant).*
- **L15 and the `mark:` lines: "● canon, your Core, or your old campaign", and L306, "◆ D09, N026".** The marks still cite the old canon and its notes as an authority; N026 is an old note's number. DEPTH.md dropped its old citations in the rewrite (second sweep, section 6). The ● marks are the file's own history, but "N026" sends a reader into old material (D76). *D7, low.*
- **L199, S-hyuck: "He is in his sixth or seventh body".** As his card (cards.md L16). *A1, low, counted there.*
- **L585 to L586, S-hinata: "roads: B1", and "In the errand".** Kamo-ya is a liberty of Chapter 2 (B1.C2), and "the errand" reads as Episode One's Errand. *A1, low.*

#### spine.md (Plot Agent)

The dates agree with DEPTH.md and facts.md throughout, as the plot check says. The findings are in the words of three events.

- **L619, E-two-kept: "leaves: Two human mages who are with the four in every flashback."** The first sweep's high finding, still in the ledger. D163 makes the two's classes and pasts their players' own, and facts.md section 6 says "Never 'mages'". "Human" fixes their ancestry as well. The `what:` line above it is right ("they did nothing but hold a line"). *A6, medium.*
- **L1103, E-nozomi: "the REFUSED SERVICE notice outside the adjutant's office".** DEPTH.md's notice now reads LEFT SERVICE WITHOUT LEAVE (L6615; facts.md 8.34). *A1, low.*
- **L512, E-eleven-days: "an honour guard speaks every name aloud. It takes days".** facts.md section 4: the reading takes seventeen days, one for each day the rift ran, "a rite, not a measure of the count". "It takes days" is the wording that row calls overstated. *A3, low.*
- **L488, E-cargo-deck: "Your old GM notes kept a boss beyond that portal ... It can be the newborn swarm."** It cites the old notes, and is in the voice of a proposal. DEPTH.md has decided it (the four beat it on the cargo deck, and it runs east as a slick). *D7, low.*

#### facts.md (Plot Agent)

The table was built before the rewrite, and its rows were not changed when sections 8.33 and 8.34 settled the fix rounds. Five rows now disagree with the table's own later entries. A reader who takes the row, as section 1 tells them to, gets the old value.

- **L85, "The stewards in Bell Street: Three companies, thirty each: ninety", against L373 (8.34), "Bell Street's stewards are about a hundred".** DEPTH.md says "about a hundred" at L9208, and thirty at L8656 and L9141 (see "DEPTH.md, met in passing"). *A3, medium,* because this table is the one source the rewrite writes facts from.
- **L63, "Hyuck's bodies: His sixth or seventh ... kept as his card has it", against L365 (8.34), "Hyuck has lost count of his bodies".** *A1, low.*
- **L232 (8.17), "the instrument left to be named at the table", against L373 (8.34), "The elf's instrument is the flute".** *A1, low.*
- **L193 (8.12), "a week's pay to enter", against DEPTH.md L5586, "A week's allowance to enter (Rule · The allowance)".** The allowance is "not a wage" (the second sweep's L5550). Drago's side bet stays "a week's pay", which is his own word. *A1, low.*
- **L272 (8.21), "the machine left over goes to the Young One".** It has no condition; DEPTH.md's tarp gives it to him only if one of the six keeps their own machine, or one was made (the second sweep's L10682). *H3, low.*
- **L91, "The evenings of Book One: Thirty-nine at most".** This is the second sweep's question 3, which waits on her. Left alone, and listed here only so that the row is not read as settled.

### The live Book pages (Book Agent)

Read against their scenes in today's DEPTH.md: Episode 0 and its two handouts, the cold open, the Mind's Eye's six
glimpses and the six, the Road In's five roads, Intake Medicals, the two episode pages and cast.md.

The pages carry the rewrite faithfully, and both fix rounds reached them:
- a recruit who insists may open a crate on the lorry;
- the doctor is "very honest", where he once "never lies";
- the note's five versions follow the made recruit and the refusal through;
- each road says what follows when nobody takes it.

The read-aloud matches DEPTH.md word for word wherever both have it, and so do the letter and the players' page. The
choices pass finds the pages as well covered as their scenes: every lever has its landing, and a table that nobody
plans for (a player away, nobody on the ferry, a recruit by another road) has a line.

#### Episode 0 (canon/book/e0/)

- **01-the-induction.md L54: "The ten backgrounds as sf2e items are bd bi-a67.9.1, the NPC Agent's."** The Boss's
  seed: a card number and an agent named on a page she reads at the table. The other sentences of that lever are the
  GM's; this one is the team's, and belongs in the card. *D7, low.*
- The page and DEPTH.md otherwise agree throughout. The players' page still promises "twenty to forty of those
  evenings", the second sweep's question 3, which waits on her; left alone.

#### Episode One (canon/book/b1c1e1/)

- **01-cold-open-first-light.md L41 and L53, and cast.md L8 and L21: "Hyuck Bonebox", "Anabala Macthata".** Neither
  surname is in DEPTH.md or the cards. The card's rule is that "a name belongs to one card", and that "a card says
  only what DEPTH.md says". cast.md also gives the founders details that DEPTH.md does not carry:
  - Rupiah "a whisper elf, the Star Singer" (L15);
  - Shucks "a skeleton who climbed out of his own tomb" (L19);
  - Anabala "a mitflit with fire in her blood" (L24).
  They come from FOUNDERS.md, which works from the old table's records. If they are hers, from her players' own
  sheets, the cards should carry the surnames; if not, the pages should drop them. *A1, low. Book Agent, with the Plot
  Agent for the cards.*
- **cast.md L65, Mr. Pell: "later the six's landlord".** Mr. Pell speaks for "the landlord", the man who does not show
  his face (V-landlord), and Cicada's bookkeeper "knows there is a landlord, and not who". He is nobody's landlord
  himself, and never the six's: the six are the landlord's broom. "Later the face of the landlord's business" says
  it. *A6, low.*
- **cast.md L136, the seasick knight: "A freelance off the ferry, she, bound for the hiring hall".** A pronoun left
  standing in the sentence. *D5, low.*
- **02-dawn.md L50: "what any child in Kurose would say: how many of the twenty bells rang in the night".** The count
  leaves the Dawnflower out (facts.md section 4: "the Dawnflower is recorded, and not counted"), so it is how many of
  the nineteen. A child would say "how many bells rang"; the page's gloss is the GM's and should be exact. *A1, low.*
- **12-tram.md L16: "You may ask one question of whoever is beside you."** The tram's stage has nobody on it, and its
  Notes say so: "nobody is on the tram stage". No lever answers a question. Either the four who step off can be asked
  ("they have been up all night at the temples, and do not say why"), or the line goes from this page. *H2, low.*
- **15-intake-medicals.md L11 against L89 to L96: "Nothing is rolled: the levers are questions".** The page's own
  Look, What the island knows of him, is a check rolled in the open (Medicine or Society DC 13), as DEPTH.md's gallery
  has it (L2717). "Nothing is rolled to make him talk" keeps both. *D5, low.*

Checked and cleared: Saba "met again on the ferry at First Contact" (cast.md L111), which DEPTH.md has (L4756, L4786,
L4907); Lark as "she" (cast.md L164), which DEPTH.md does not contradict.

### The scene working files (Plot Agent; the status rows, the Boss)

Read: E0.md whole; Kamo-ya and the beetle races whole; for the cold open, Scenes 1 to 3 and Assembly, the status
table, every "in-depth description, for Ingram", every card and gallery section that is still a source for a stage
not yet done, and every line the scans found.

A working file is the record of how its scene was made. Its old drafts are history, and are not findings: E0's
"Monday next", its draft letter, its "theirs to answer", and the Road In's first "nobody opens a crate" were each
right when they were written, and each was mended in the next stage. The findings are of two kinds:
- the parts a reader takes as the scene's present state (the status table, the description for Ingram);
- the working file of Assembly, the one scene still to be built from its file.

- **B1.C1.E1.S4.md (Assembly), the source of stages 4 to 7: four facts DEPTH.md has since changed.**
  - L230: "Their names are read on the hill every summer". DEPTH.md L3422: "here on the island".
  - L393: "What is under the tarpaulin in Hangar Two?" DEPTH.md L3528: "in the far hangar".
  - L629, L833 and L917: Vetch "never once right on the merits", "never right on the merits". DEPTH.md L2779:
    "hardly ever".
  - L647: Brack's "Never: what the machines are, before the third morning". DEPTH.md has dropped it; it was the
    first sweep's.

  Assembly is stage 4, in progress, and is the next scene the Book Agent builds. Its gallery and its "What the scene
  is now" are what the builder reads beside DEPTH.md, and the Hangar Two line would send a GM's table to the wrong
  hangar. *A1 and C2, medium.*
- **Every live scene's status ends before the rewrite.** The tables of E0, the cold open and Scenes 1 to 3 end on 23
  and 24 November. None of them records:
  - the rewrite (C106);
  - the two fix rounds;
  - the live pages that followed them (3d41984d, 204f30e0, 3b021d43);
  - the re-seals (98e9fd4b, b6145db7).

  B1.C1.E1.S3.md's last section, "The seal, opened by C103" (L733 to L738), still says "The live GM Book page still
  has the old wording, so the seal stays open". The page now says "very honest", and the scene was re-sealed. Her
  standing wish is that a feature's state be legible at a glance, and that "closed" never stand in for "finished";
  as they are, these files say less than the truth about five scenes that are done, and the wrong thing about one.
  One dated row per stage that the rewrite reopened mends it. *F2, low. The Boss, for the rows; the Plot Agent, for
  S3's note.*
- **B1.C1.E1.S2.md L435, the in-depth description for Ingram: "Nobody learns what a bell was for, and nobody opens a
  crate".** Since the second sweep's fix, a recruit who insists may open one (DEPTH.md L3216 to L3219). This is the
  page she is pointed to. *A1, low.*
- **B1.C1.E1.S3.md L648 and L661, the in-depth description for Ingram: "He never lies".** C103 replaced it with "a very
  honest man" (the file's own L735), but the description above it was not changed. *C2, low.*
- **B1.C1.E1.S1.md, the description's "The count. How many of the twenty bells rang in the night".** As the live page
  02-dawn.md: the Dawnflower is not counted. *A1, low, counted with the page.*
- **E0.md L590, the in-depth description for Ingram: a made people "tests clean at Intake Medicals and later wakes no
  Gen Two".** D160 and DEPTH.md give the made recruit a way into a Gen Two: the makers' medicine, offered later and at
  a price (and E0.md says so itself, at L392). "Wakes none at the tarp" is what is meant. *A1, low.*
- **B1-kamo-ya.md L1 and L4, and beetle-races.md L1 and L4: "recorded, not built ... Nothing here is in the story
  yet".** Kamo-ya and race one are now scenes of Book One, Chapter 2 (DEPTH.md L5430, L5551). Kamo-ya's "Chapter Two
  ... or Three" (L23) is settled too. *A1, low.*
- **beetle-races.md L61, L244 and L275: "a week's pay".** DEPTH.md now says "a week's allowance" (L5586), since the
  allowance is "not a wage". *A1, low.*
- **beetle-races.md L241 against DEPTH.md L5612, the half capful.** The file: "A Small drinker needs half a capful".
  DEPTH.md: "A mitflit recruit (D182) is the one rider who needs only half a capful". A halfling, gnome or goblin
  recruit is Small too. Either the scene's line says "a Small rider, a mitflit recruit above all", or the rule is
  for mitflits only, with its reason. *H4, low. The Plot Agent, with the Rules Agent.*

### The studies and the sheets

*Not yet read: stretches 4 and 5.*

---

## 5. DEPTH.md, met in passing

This sweep does not read DEPTH.md again. But checking the ledger against it turned up places in DEPTH.md that a fix
did not reach. They are listed so that the right agent can see them, and are not counted below.

- **L12054, Book Four: "All twenty bells stop. One goes on."** facts.md section 4 calls this wording wrong: all twenty
  ring; nineteen stop; the Dawnflower goes on. (The second sweep did not read Books Two to Five by hand.) *Plot Agent.*
- **L8656 and L9141, the stewards: "Thirty armed amateurs".** facts.md 8.34 says Bell Street's stewards are about a
  hundred, and DEPTH.md says so at L9208. The two earlier places still say thirty. *Plot Agent.*
- **L11616, Book Three: "One of the Returned, a mage of 4721".** The Returned are the taken, not the two, so D163 does
  not bind this one. But a reader who has just learned "never mages" will stop at it. *Plot Agent, to judge.*

---

## 6. Questions for her, not for the text

None yet from this sweep. The second sweep's four questions still wait on her, and the passages that turn on them
are left alone.

---

## 7. Progress, and the totals so far

**Read:**
- **Stretch 1, the ledger,** whole: cards.md, voices.md, secrets.md, spine.md and facts.md.
- **Stretch 2, the live Book pages,** whole: Episode 0 and its handouts, Episode One's fifteen pages, and cast.md.
- **Stretch 3, the scene working files:**
  - E0, Kamo-ya and the beetle races, whole;
  - for the other five, their state, their descriptions for Ingram, Assembly's sources, and every scan hit.

**Totals so far:**
- **High: 0.**
- **Medium: 7.**
  - The ledger, six:
    - Vetch's "never once right on the merits" (cards.md).
    - Mr. Ibuki "cannot lie" (cards.md, with secrets.md).
    - The voices, written for one road (voices.md).
    - Brother Calder's "four" (voices.md).
    - "Two human mages" (spine.md).
    - The stewards' row (facts.md).
  - The scene files, one: Assembly's working file, with four facts that DEPTH.md has since changed.
- **Low: 37:**
  - 23 in the ledger;
  - 7 on the Book pages, the seed among them;
  - 7 in the scene files.

**Next:** stretch 4, the studies, for stale facts only.
