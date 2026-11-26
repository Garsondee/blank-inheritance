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
was opened (D76): not attic/canon/ beyond attic/canon/book/, not the story files in data/, not design/ or ideas/, attic/quarantine/ or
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
2. The live Book pages: attic/canon/book/e0/, attic/canon/book/b1c1e1/ and cast.md, each against its scene in DEPTH.md.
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

#### Episode 0 (attic/canon/book/e0/)

- **01-the-induction.md L54: "The ten backgrounds as sf2e items are bd bi-a67.9.1, the NPC Agent's."** The Boss's
  seed: a card number and an agent named on a page she reads at the table. The other sentences of that lever are the
  GM's; this one is the team's, and belongs in the card. *D7, low.*
- The page and DEPTH.md otherwise agree throughout. The players' page still promises "twenty to forty of those
  evenings", the second sweep's question 3, which waits on her; left alone.

#### Episode One (attic/canon/book/b1c1e1/)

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

### The studies, for stale facts only

Read whole: RIFTS.md, FOUNDERS.md, PEOPLE-NUMBERS.md and MITFLIT-ANCESTRY.md. Read by section where a fact of the
plot is stated: QUARTERMASTER.md, READ-ALOUD.md and FRAME-SCALE.md. GM-CORE.md and KINGMAKER.md were read only where
the scans or a fact of our plot led. Their method was not weighed, as the Boss asked.

Most of these are proposals, dated and marked ◇, and much of what they propose still waits for her. A proposal that
DEPTH.md has not taken is not stale. A study's statement of what the plot is now, where DEPTH.md has since moved, is.

Checked and cleared:
- MITFLIT-ANCESTRY.md's "quick to anger", which is DEPTH.md's own "quick-tempered" (L393);
- READ-ALOUD.md's pass log, which is current to the second sweep's fix round;
- FRAME-SCALE.md's account of the forty minutes, which DEPTH.md has.

- **QUARTERMASTER.md section 2, "What there is today" (L64 to L138), and L6, "Nothing in DEPTH.md ... changes until
  the Boss and she have said so".**
  - Since the treasure ruling's small edition (7d233a95), DEPTH.md's gallery carries Rule · Promotion at 350, 600,
    800, 1,600 and 1,900, Rule · The allowance at 25, 60 and 100 a day, and Rule · Found and taken.
  - Section 2 still says "Nothing in the story ... pays the six between level marks". It still gives the old
    figures, 750 to 5,000, as "what there is" (L72 to L74). And its gaps 1 and 2 are now closed.
  - Its question to the Plot Agent, whether the allowance is a wage (L208 to L212), is answered: DEPTH.md calls it
    kit money, "not a wage".

  A reader who opens the plan on hold to see where things stand is told the opposite. *A1, low. Quartermaster.*
- **E0.md L361 to L362 and L614: the old promotion figures, in the in-depth description for Ingram.** "Promotion
  from level 2 (750, 1,250, 2,125, 3,375 and 5,000 credits each)". Superseded by the same ruling. *A1, low. Plot
  Agent, counted here with the Quartermaster's because it is one change.*
- **RIFTS.md L19, "they kept three of the ship's guns", and L27, "The Benefactor ... carries one of the founders'
  kept guns".** DEPTH.md has the Council vote to keep Baldwin's guns (L1118 to L1124), and S-gifts has three of the
  Nine Gifts of Baldwin's make. None of the ship's guns is kept anywhere in DEPTH.md. "Three of the Gifts, his work
  under the donors' crests" is what DEPTH.md says. *A3, low. Plot Agent.*
- **RIFTS.md L168 to L179, "Breadcrumbs, scene by scene".** Four of the nine are Book One's:
  - the count read with the weather;
  - the elf's "thin book of tables" at Assembly;
  - the fitter's two books at the audit;
  - a file marked *Gently* at What irregular means.

  The file says "DEPTH.md takes it in at each scene's edition", but those editions are done. DEPTH.md has neither
  the book of tables, nor the *Gently* file, nor "the Almanac" anywhere. Either Book One takes them, or RIFTS.md
  marks them as not taken. Book Two's shelf "labelled *Almanac*" rests on the same name. *F4, low. Plot Agent.*
- **RIFTS.md L147, "Baldwin has lived on the makers' medicine for a century".** He took it in 4741, so for 180
  years. *A3, low. Plot Agent.*
- **FOUNDERS.md section 11.6 (L614 to L630): "Q17 still waits for you", "Q18 still waits for the two players", and
  "the two will be handed level-eight casters for the Proof".**
  - She answered both: the bead (D167) and the two's amnesia (D163).
  - D163 makes the two's classes their players' own, so "casters" is the old reading the first sweep found high.

  *A6, low. Plot Agent.*
- **FOUNDERS.md L176 to L177, "In Book One nobody shows him the grey paste: it goes to the police under its stores
  slip".** DEPTH.md gives the drain's crate several roads (to the stores with the job sheet, to Medical, to the Board,
  to the police; V-bookkeeper's `change:`). The doctor learns whose crates they are in Chapter Four, which still
  holds. *H1, low. Plot Agent.*
- **PEOPLE-NUMBERS.md L26, Mr. Pell: "His never is to leave a trail that ends at his own gate."** The second sweep's
  broken sentence (DEPTH.md L6172), copied into the ruling. *D5, low. Rules Agent.*
- **GM-CORE.md L377: "Liberty is short (about a quarter of an hour for all six)".** facts.md 8.34 and DEPTH.md L1939
  now say about half an hour. *A3, low. Rules Agent.*
- **KINGMAKER.md L335: "Book One is five weeks for six levels".** DEPTH.md has Bell Street about four weeks after
  the first morning (facts.md section 2), and Kage says four weeks (facts.md 8.20). *A3, low. Plot Agent.*
- Left alone: KINGMAKER.md L357 and GM-CORE.md L535, "twenty to forty evenings", which is the second sweep's question
  3.

### The NPC sheets (NPC Agent)

Read the GM-facing text of all 21 sheets on `data/campaign/npc-roster.json`: each sheet's `role`, `designNotes`,
`status` and the reskin's `notes` (the public and private notes the built sheet carries). Each was read against that
person's card, voice and secrets, and against DEPTH.md where it shows them. The base creatures' own Paizo text is
replaced by the reskin's notes on the built sheet, and was not weighed (Mitsu's base is a gnome daredevil; her
reskin removes the gnome and adds orc and human, as her card has her).

The sheets agree with their people nearly everywhere. Some notes follow C103 and the Rules Agent's rulings well:
- Evangeline lies "when covering what she does needs a lie", with her Deception DC 38 and her Perception DC 35, as
  DEPTH.md L3619 has it;
- Takamine is "very honest and careful";
- Mr. Pell's private note carries PEOPLE-NUMBERS.md's ruling, the corrected Sense Motive included.

- **ibuki.json, the private note: "He cannot lie: when he says anything untrue, foxfire flickers at the tips of his
  ears".** The same absolute as his card (cards.md L436), on the sheet she reads at the table. The rest of the note
  is right, and better than the card: "He has learned what a man whose lies show must learn". "His lies show" in the
  first sentence would make it one note. *C2, low.*
- **tanuma.json, the public note: "who writes down every bell the city rings, at what minute, and for what".** The
  Bell Office writes the stroke and the minute, never what a bell was for. Her voice's `never:` is "Say what a bell
  was for", and the Road In's Cannot happen is "Nobody learns what a bell was for". A public note is one that a
  player may read. "At what minute, and for whom it rang" is not right either. "At what minute" alone says it. *A6,
  low.*
- **takamine.json, the public note: "The Deputy Director, standing in for four absent founders".** The city mourns
  the four as long dead, and their chairs as a memorial. DEPTH.md has the founders out of their chairs "never said
  aloud by anybody who does not know who they are" (facts.md section 3). "Absent", in a note a player may read,
  says that they are somewhere. The island's own words are "a Deputy Director who deputises for four Directors who
  never sit" (spine.md, E-commander). *A6, low.*
- **seasick-knight.json, the design note: "She has no card yet and no name".** She has a card now (cards.md L513, "the
  seasick knight", with her nod at the Day Board). *A1, low.*
- **pell.json, the design note and status: "PROVISIONAL: the scene where the six meet this person has not had its
  mechanics pass ... provisional until its scene's mechanics pass".** His private note on the same sheet carries the
  Rules Agent's ruling of 25 November (level 4 for a fight, 8 for talk). The sheet calls itself provisional and ruled
  at once. *A1, low.*
- **Seven sheets' private notes (brack, mitsu, ren, takamine, vetch, wren; and ibuki's "The ledger has it,
  S-ibuki-curse"): "The NPC Agent's note; the rest of the GM notes wait on Ingram."** A private note is what the GM
  reads on the sheet at the table. It names an agent, the ledger and a secret's id there, the same kind as the
  Induction's seed. The design note is the place for it. *D7, low.*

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

**None new.** Every finding in this sweep can be mended from DEPTH.md, facts.md and her decisions, by its owner.
Two need a choice from the team rather than a fix, and the Boss can make both:
- whether voices.md gets a reaction pass (R3) after the rewrite, or its `knows:`, `says:` and `next:` lines are
  mended by hand where they assume the disobeying table;
- whether the founders' surnames from her old table (Hyuck Bonebox, Anabala Macthata) go into the cards.

The second sweep's four questions still wait on her. The passages that turn on them were left alone:
- a recruit of a Starfinder people and the marker;
- a mitflit recruit's letter;
- how many evenings Book One runs, which shows up here in the players' page, GM-CORE.md and KINGMAKER.md;
- who stays at the rift, which shows up in FOUNDERS.md.

---

## 7. Progress, and the totals

**Read:**
- **Stretch 1, the ledger,** whole: cards.md, voices.md, secrets.md, spine.md and facts.md.
- **Stretch 2, the live Book pages,** whole: Episode 0 and its handouts, Episode One's fifteen pages, and cast.md.
- **Stretch 3, the scene working files:**
  - E0, Kamo-ya and the beetle races, whole;
  - for the other five, their state, their descriptions for Ingram, Assembly's sources, and every scan hit.
- **Stretch 4, the studies,** for stale facts: four whole, and the rest where a fact of the plot is stated.
- **Stretch 5, the 21 NPC sheets:** their roles, design notes, status and GM and public notes, whole.

The whole of step 2's scope has been read.

**Totals:**
- **High: 0.**
- **Medium: 7.**
  - The ledger, six, all the Plot Agent's:
    - Vetch's "never once right on the merits" (cards.md).
    - Mr. Ibuki "cannot lie" (cards.md, with secrets.md).
    - The voices, written for one road (voices.md).
    - Brother Calder's "four" (voices.md).
    - "Two human mages" (spine.md).
    - The stewards' row (facts.md).
  - The scene files, one: Assembly's working file, with four facts that DEPTH.md has since changed.
- **Low: 53:**
  - 23 in the ledger;
  - 7 on the Book pages, the seed among them;
  - 7 in the scene files;
  - 10 in the studies;
  - 6 on the sheets.

**By owner:**
- **The Plot Agent:** all 7 mediums, and 36 of the lows: the ledger's 23, the scene files' 6 (the seventh is
  the Boss's), and the studies' 7.
- **The Book Agent:** 7 lows.
- **The NPC Agent:** 6 lows.
- **The Rules Agent:** 2 lows (PEOPLE-NUMBERS.md and GM-CORE.md).
- **The Quartermaster:** 1 low.
- **The Boss:** 1 low (the status rows of the scene files).
- Three of DEPTH.md's own leftovers, met in passing and not counted (section 5).

**What it comes to.** Wherever a fix round changed DEPTH.md, the documents read beside it did not follow. Two kinds
of finding come of that:
- facts.md's rows against its own later sections;
- the cards, voices and spine against the rewritten scenes.

The absolutes that REWRITE.md named are in the ledger (Vetch and Mr. Ibuki, in their cards and in two secrets),
in Assembly's working file (Vetch again), and on one sheet (Mr. Ibuki's). No secret was found leaked to a player,
except in two public notes on the sheets: Miss Tanuma's "for what", and the Deputy Director's "absent founders".
Both are a word's fix.


---

## 8. The closing re-check (25 November, at a2decec4)

*The QA Agent, at the Boss's word: every finding above, read again in today's tree, so that "fixed" means seen fixed.
QUARTERMASTER.md is left out, as the Boss asked: its refresh is still uncommitted.*

**How it was checked.**
- **Each finding** became a script check (`s3-recheck.mjs`, in the QA Agent's scratchpad): the old words that must
  be gone, and the new words that must be there, in the file the finding named, on the sheets in their notes. Every
  check that did not hold at once was read in place.
- **The section 3 scans** were run again over today's whole scope, with DEPTH.md added.
- **The fixes' own risks** were read by hand: the half capful, the founders' full names, and the voices left as of R2.

### What holds

- **The ledger: all 23 lows and all 6 mediums, fixed** (30c61f55, 9e1c4a8c, 76289303).
  - Vetch is "hardly ever right on the merits"; Mr. Ibuki's "lies show", in his card and in four secrets.
  - Calder has "three of them, and a bell", the Dawnflower.
  - The two are of their players' own making, with no "human mages" left in the spine.
  - facts.md's rows now agree with its 8.34, the stewards at about a hundred among them, and row 91 waits on her.
  - The voices have an R3 record. Eighteen voices that answer the obeying table differently now give both halves,
    in DEPTH.md's own labels.
- **The R2 voices that are left.** Twenty-six voices stay as of R2, and the R3 record says why: they say the same
  on either road. I read the ones most likely to differ:
  - Manako's "the guns fired first" holds on the obeying road too, since the gun crews are one of the three roads
    First Contact hurts (DEPTH.md L4825).
  - The Readers, the bells and the little ones are the same either way.

  I agree.
- **Section 5's three: fixed.** Book Four's last bells (all twenty ring, nineteen stop); the stewards at about a
  hundred; the Returned man is no mage.
- **The Book pages: all 7, fixed** (a2decec4).
  - The seed is gone: the Induction's lever now tells the GM what to do until the ten backgrounds are items.
  - Pell is "the face of the landlord's business".
  - The stray "she" is gone.
  - 02-dawn's gloss follows the settled Rule · The count (nineteen at most).
  - Intake Medicals says "Nothing is rolled to make him talk".
- **The scene files: all 7, and Assembly's medium, fixed** (76289303, 97fa6f44, 937ac0bc, 8de4e52b).
  - Assembly has the names read on the island, the far hangar, and Vetch hardly ever right. Brack's "Never" is gone.
  - The status tables record the rewrite and the re-seals.
  - The descriptions for her carry the crate, "a very honest man", the made recruit's machine, and the new promotion
    figures.
  - Kamo-ya and the beetle races are in the story, and the race's stake is a week's allowance.
- **The studies: all 9 within scope, fixed** (76289303, 937ac0bc). RIFTS.md, FOUNDERS.md, KINGMAKER.md,
  PEOPLE-NUMBERS.md and GM-CORE.md.
- **The sheets: all 6, fixed** (b73e4238).
  - Ibuki's private note says "His lies show".
  - Tanuma "at what minute" only.
  - Takamine "deputises for four Directors who never sit".
  - The knight's card is cited.
  - Pell is no longer provisional.
  - A scan of the nine sheets I flagged finds no agent, ledger, document, id or her name in their public or private
    notes.

### Fixed another way, and I agree

- **The founders' surnames** stay on the live pages, and DEPTH.md (Part One, section 7; the gallery's Doctor
  Mordant) and the cards now carry them, from her players' own sheets. The held-back name stays held back.
  "Shucks Mord" is only in GM text, and Doctor Mordant's sheet still has no "Shucks" in it.
- **12-tram** keeps its spoken line and says who can answer it: another recruit on the tram. That is better than new
  words in a sealed scene.
- **S3's seal note** keeps its history and closes under it ("Closed, 25 November ... re-sealed ... 98e9fd4b").
- **RIFTS.md L28**, "one of the founders' kept guns", now reads true. L19 says the kept guns are three of the Gifts
  of Baldwin's work, and S-gifts has one of them loaded for the ransom.
- **RIFTS.md's breadcrumbs** are marked one by one, taken, in part, or not taken, as proposals that nothing rests on.
- **Rule · The count** is settled in DEPTH.md (the counted bells, nineteen at most; the rhyme's twenty is the day
  every bell rings), and the page, the description and the gallery all follow it. The Mind's Eye file's old gallery
  draft (S1 L280) still says "twenty bells". It is that pass's history, under "For the gallery, for the edition",
  and not the file's present state.

### Judged not faults by the owners

- **"Claude plays it"** (cards.md L88). Agreed. DEPTH.md says so itself, as her arrangement (L2111). It is a fact of
  her table, not the team named in the plot.
- **"◆ D09, N026"** (S-broom). Agreed. N026 is a note in today's ledger (`ledger/notes.md`), not old material. The ●
  legend that sent readers into old material is fixed.
- **The "is not X. It is Y" lines** (the second sweep). Agreed where the contrast is the point of the line, which is
  how the fix round judged them.
- **Momo, "the only ship left in the harbour" at the end of Book Four** (the second sweep). Agreed as a promise held
  open, since Book Four is still an outline (D95). But nothing in Book Four yet names it: its Still to build carries
  no line for it. One line there keeps the promise from being lost when Book Four is written in depth. *Low, Plot
  Agent.*

### What does not hold, or is new

The fixes broke nothing that I could find.
- **The half capful** now says the same in DEPTH.md (L5619: "A recruit of a Small people, a mitflit (D182) above
  all"), the race's file (L242) and facts.md (8.12 and #35).
- **The founders' full names** agree across Part One, the gallery, the cards, facts.md #35 and the live pages.
  Nothing in them contradicts "S. is the doctor's own initial, from a name the island has forgotten", or the Test
  Pilot who never gives his name.

The rerun scans found two places in DEPTH.md, outside Book One's live scenes, that the fix rounds did not reach:
- **L11378, Book Three's Still to build: "... command and the first night: nine answers in three levels".** The list
  names eight, and facts.md row 93 settles it at eight. *A3, low, Plot Agent.*
- **L9322, Bell Street: "somebody has to stop ninety people who crossed the world for this".** The stewards are
  about a hundred (facts.md 8.34, and DEPTH.md L9208). *A3, low, Plot Agent.*

Everything else the scans found is history in a working file's old pass, which was judged so in section 4, or
the evenings, which wait on her.

### The totals

| | Medium | Low |
| --- | --- | --- |
| Found by this sweep (sections 4 and 5) | 7 | 53, and 3 in DEPTH.md |
| Seen fixed, or fixed another way | 7 | 52, and 3 |
| Left out: QUARTERMASTER.md, still uncommitted | | 1 |
| New in this re-check | | 3 (two in DEPTH.md, and Momo's line for Book Four) |

**Step 2's sweep holds.** Every finding in its scope is seen fixed, except QUARTERMASTER.md, which waits on its
commit. Three new lows are left, all the Plot Agent's, and none of them touches a live scene.
