# Step 3's evidence: what the sweeps and the audit say about our process

*The QA Agent, 25 November 2026, for the Boss Agent, who writes REWRITE.md step 3's proposals. This file gives only
the evidence, and what it points to. It proposes nothing.*

**Sources.** Four documents and the commits that fixed them:
- the first sweep, `reviews/depth-sweep-2026-11-25.md` ("S1");
- the second, `reviews/depth-sweep-2.md` ("S2");
- the third, `reviews/depth-sweep-3-documents.md` ("S3");
- the audit, `reviews/people-and-research-audit-2026-11-25.md`.

**What else was read.**
- The rules themselves, at the tree of 737de52b: TEAM.md, ledger/PROTOCOL.md, HOUSE-STYLE.md, the cards' and voices'
  headers, `tools/plot.mjs`, `tools/line.mjs`, `tools/honesty.mjs` and `ledger/stamps.json`.
- ledger/RUN-LOG.md, by search.
- Her rants archive, by search only, for two questions: what she asked of facts, and what she has said of stamps.

**Line numbers** are each source's own: a sweep's line in that sweep's file, a rule's line in today's rule file.

---

## 1. Every finding, by its cause in our process

### How the findings were counted

- **Each finding is counted once,** by its main cause, as each sweep listed it. A finding that a sweep counted "with
  the group" is not counted again.
- **Each mechanical scan that found something** counts as one finding.
- **The audit has no numbered findings.** Its seventeen failings are counted as it tells them (sections 1 to 3, and
  its own section 5).
- **The totals are mine,** not the sweeps'. S1 counted 86 findings and 5 scans; this count finds 100 there, because
  S1's tables fold some separate places into one row. S2's 62 come to 63, and S3's 60, with its 3 leftovers in
  DEPTH.md and its re-check's 3, come to 66.

Two kinds were added to the Boss's (a) to (g), because the evidence needs them:
- **(h)** a judgement about one case made universal;
- **(i)** one road assumed.

| Kind | S1 | S2 | S3 | Audit | All |
| --- | ---: | ---: | ---: | ---: | ---: |
| (a) One fact told in two places, and the copies drifted | 38 | 19 | 47 | 0 | **104** |
| (b) A form that demands a field, and so invites an absolute | 2 | 1 | 0 | 4 | **7** |
| (c) A check that passed on form while the substance was wrong | 1 | 0 | 0 | 2 | **3** (and see section 3) |
| (d) Old material leaking in (D76) | 8 | 0 | 2 | 0 | **10** |
| (e) The team's working notes, or a proposal's voice, left in the GM's text | 17 | 5 | 4 | 0 | **26** |
| (f) A rule or her decision not read, or read wrong | 5 | 4 | 2 | 4 | **15** |
| (g) Other: prose, a model's habits, plot logic, gaps | 25 | 13 | 7 | 2 | **47** |
| (h) A judgement about one case made universal | 4 | 3 | 1 | 5 | **13** |
| (i) One road assumed, where the table has others | 0 | 18 | 3 | 0 | **21** |
| **All** | **100** | **63** | **66** | **17** | **246** |

**What the table shows.**
- **(a) is two findings in five,** and it is the only kind that grew. S3 found 47 of them in the documents beside a
  DEPTH.md that S2 had just found clean of most of them.
- **(d) fell from 8 to none** once the rewrite began (S2 found none). S3's two were judged not faults (section 1.4).
- **(e) and (h) fell sharply** after D78 was changed by C106, and after N054's rule on attribution.
- **(i) appears only from S2 on,** because S1 did not look for it. It is her choices pass of 25 November.

---

### 1.1 (a) One fact told in two places: 104

**Examples.**
- **facts.md against itself** (S3, the facts.md stretch). Its row 85 said the stewards were "Three companies,
  thirty each: ninety". Its own 8.34, written by the next fix round, said "Bell Street's stewards are about a
  hundred". Four more rows disagreed with 8.33 and 8.34 the same way: Hyuck's bodies, the instrument, the week's
  pay, and the machine left over.
- **The ledger against DEPTH.md, after a fix to DEPTH.md.** Calder's voice kept "four bells were silent ... I have
  four" (S3, voices.md) long after the first sweep's fix gave DEPTH.md "three of them, and a bell" (S1 L547).
- **The same fact told across one document.** S1 L645 had the stewards as thirty or ninety, in five places. S2 L523
  still found them. S3's closing re-check still found "stop ninety people" at DEPTH.md L9322, after three fix rounds.
  Each fix mended the place it was pointed at.

**What let it happen.**
- **The arrow runs one way.** PROTOCOL section 4, step 4 (L84): "Change the ledger first: dates, secrets, cards,
  plan". Step 5 (L85): "`check` now lists every section of `DEPTH.md` that rests on what changed".
  - A change to the ledger makes DEPTH.md's sections stale (`tools/plot.mjs`, the `stale` report, L69).
  - A change to DEPTH.md makes nothing in the ledger stale.
  - The fix rounds of 25 November edited DEPTH.md directly, by script (`tools/edition/sweep2-*.mjs`), so the cards,
    the voices, the spine and facts.md's rows were never flagged. S3's 47 are almost all of this one shape.
- **The cards claim to follow DEPTH.md, and nothing holds them to it.** cards.md L9: "A card says only what
  `DEPTH.md` says." The check reads a card's `names`, `not`, `born`, `died` and `ages` (cards.md L5 to L7). It never
  reads its `is:` line, which is where every one of S3's card findings was.
- **facts.md was made to stop the drift, and became another copy.**
  - Her words of 16 November asked for "a more strict approach to work in future that keeps us from drifting
    accidentally". The proposal she approved then was "one home per fact" (archive, 2026-11-16).
  - facts.md section 1 says so itself: "This table does not copy them. Two copies of one fact is what the sweep
    found again and again."
  - Yet its rows restate DEPTH.md's facts. When the fix rounds settled a fact, they appended it as 8.33 and 8.34,
    and did not change the row.
  - Its own rule is "a new fact comes here first" (facts.md L8). The fix rounds wrote DEPTH.md first.
- **No check reads a number against another.** S1 section 5 already said it: "Nearly every slip of fact is one fact
  told in two places, written at different times. Each place reads well alone."

---

### 1.2 (b) A form that demands a field: 7

**Examples.**
- **S1 L471: First Period's Cannot happen.** "She never looks at any of them as more than kit to be passed. Vetch is
  never right, and never cruel." A required line was filled with two absolutes about people.
- **S1 L422: a gallery entry's `Never:`.** Brack "Never: what the machines are, before the third morning". The
  gallery's Knows field has a Never half, and it was filled. The same words were in Assembly's working file until
  76289303 (S3).
- **S2 L324: the Road In's Cannot happen.** "Nobody opens a crate" took a choice away from the table.
- **The audit, section 3.3.**
  - The voices' `never:` gave "Say anything false".
  - The required Cannot happen gave "Kiri does not lie to them" and "The fitter gives nothing away".
  - The `unsaid:` field, never committed, would have given every person a secret.
  - The audit's section 1.1: Evangeline's sheet was "asked for because the scene's card listed her statblock as
    'still missing'. So it was there to fill a box" (D145).

**What let it happen.**
- **The forms that ask for it.**
  - PROTOCOL L116: "Every scene in Book One ends with a card: Levers, Landings, and what Cannot happen."
  - voices.md L8: "`never` is what it would not do, whatever the plot would like."
  - PROTOCOL L109: "five or six new people, each with a want and a place to be met".
  - The gallery's `Knows · Freely ... Never:` (DEPTH.md's gallery entries).
  - D145: every person, creature and hazard in a scene has a statblock before the scene is complete.
- **Small numbers, large damage.** Seven findings, but they wrote people, which is what she minds most (HOUSE-STYLE
  rule 17, L239). Since C105 and C106 none has been found in newly written text. S3 found none.

---

### 1.3 (c) A check that passed on form while the substance was wrong: 3, and the stamps

**Examples.**
- **S1 L848: Part Three's "Every date here is kept in ledger/spine.md, where it is checked."** The check checks the
  spine's dates against each other and against DEPTH.md's. It does not check the prose's spans, and S1 found
  thirteen of those drifting (its section 5, "Time that drifts").
- **The audit, section 3.4.** "Evangeline's first sheet passed every check we had. Gates prove form. They have been
  treated as proof of substance." And the honesty check (`tools/honesty.mjs` L3 to L7) can "ban a phrase ... It
  cannot tell an honest person from a robot". It is now a warning, and it still fires today on DEPTH.md L8363, "does
  not lie", where the line may be right.
- **The audit, section 3.8.** The Boss "verified tests, line endings and file lists, and passed people on without
  reading their stories".
- **`tools/line.mjs` L108 to L114, L178.** A working file is on the line only while its status table has exactly
  eight rows ("s.rows.length === 8 ? scenes : aside"). Any other is set aside, with one line of output and no
  failure. The Boss found it when adding history to the tables (97fa6f44: "line.mjs keeps a working file on the
  line only while its table has exactly eight stage rows, and sets any other aside"). The line check would have
  passed while a scene silently left it.

**What let it happen.**
- **The quality ratchet turns every finding into a check, and ranks checks first.** The memory note
  `scene-quality-ratchet.md` (READ BEFORE WRITING ANY SCENE) says "every finding locked (check > feature > question >
  memory)". A check can count fields and ban phrases. It cannot read a story.
- **"Passed" has been reported as "good".** PROTOCOL section 6, step 2 (L150) makes a passing check part of "before
  saying that anything is done". The check prints PASSED today with 164 warnings, 127 of them stale stamps. A
  real warning, such as the honesty line, is one line in that list.

---

### 1.4 (d) Old material leaking in: 10

**Examples.**
- **S1 L195, L259, L536, L712, L769.** "The Core" or "your canon" cited as the source of a fact, in about ten
  places: L377, L398, L457, L727, L749, L885, L903, L4294, L7739 and L8917.
- **S1 L360, L716.** "From the old notes" and "From your old table's own records" as source notes in the plot.
- **S3.** "◆ D09, N026" (secrets.md, S-broom) and the old GM notes in the spine (E-cargo-deck, L488).
  - The owners judged "N026" not a fault: it is a note in today's ledger (`ledger/notes.md` L439). I agree.
  - The spine's line was fixed (30c61f55).

**What let it happen.**
- **The rule was clear, and the old text cited the old canon openly.** PROTOCOL section 2 (L49 to L62) and
  HOUSE-STYLE rule 6 (L222) are clear, and the old text cited the old canon in the open. The rewrite, which wrote
  from facts.md and the ledger, ended it: S2 found none.
- **The rule ran the other way too.** In the audit, section 3.6, D76 was applied to method as well as to story:
  "The lessons about how to research were quarantined as if they were story." That is counted under (h).

---

### 1.5 (e) The team's working notes, or a proposal's voice, in the GM's text: 26

**Examples.**
- **The voice of a proposal in a plot that has decided.**
  - S1 L254: "If you take the offer in section 8".
  - S1 L433 and L439: the cold open's "If you use this opening", and "two others that would do the same work".
  - S1 L667: Flashback 1's "A thought: the two might come out remembering nothing ... if you take it".
- **Working notes left in brackets.** S1 L192, L194 and L335 (a group); S1 L452, "by night if a night version can
  be made"; S2 L209, "the Rules Agent's ancestry".
- **The team and the cards named where she reads at the table.**
  - The Induction's lever: "The ten backgrounds as sf2e items are bd bi-a67.9.1, the NPC Agent's" (S3, the Boss's
    seed).
  - Seven sheets' private notes: "The NPC Agent's note; the rest of the GM notes wait on Ingram" (S3).

**What let it happen.**
- **Agents write DEPTH.md and the pages straight from their working files,** and the working files' voice is
  "for you to strike". PROTOCOL section 5 (L98) has had the rule since N054: "`DEPTH.md` never says who wrote what
  ... no bracket or sentence labelled Mine or Yours". The check flags only the marks (`tools/attribution.mjs`), not a
  sentence that offers a choice, names an agent or cites a card.
- **Nothing scans the Book pages or the sheets for team words.** The NPC Agent's own scan of its 21 sheets
  (b73e4238) was the first.

---

### 1.6 (f) A rule or her decision not read, or read wrong: 15

**Examples.**
- **The two strangers fixed as "mages".**
  - Against D163, in four places: S1 L231, L304, L671. This was S1's first high finding.
  - Still in the spine as "Two human mages" two days later: S3, spine.md L619.
- **The reaction pass not run during the rewrite.** S3's voices medium: voices.md stayed "as-of R2" (17 November)
  through the whole rewrite, written for the table that disobeyed.
  - PROTOCOL section 12, L254: "When. After an episode is written, and before the next one is."
  - L423: "After the last scene of an episode is ready, the reaction pass ... runs before the next episode."
  - The rewrite wrote every episode in parts 9 to 28, and ran none.
- **A standing that moves two steps** (S2 L381, L571). Against DEPTH.md's own rule that a standing "moves by one
  step".
- **The allowance called "a week's pay"** (S2 L476). Against "not a wage".
- **The audit, section 1: Evangeline built and described from one scene.**
  - `plot.mjs brief evangeline` "would have shown me in its first card line that she is Baldwin's spy".
  - The audit's own section 5 is a fourth case. It wrote its proposals before searching her words, which PROTOCOL
    section 9 asks first.

**What let it happen.**
- **"Brief first" bound only the Plot Agent's writing** (the audit, section 3.1, PROTOCOL L97) until TEAM.md's
  "Research first" (L65), on 25 November.
- **The reaction pass has no trigger but a person remembering it.** Nothing in `plot.mjs check` notices that the
  voices' `as-of` is older than the episodes they speak for.

---

### 1.7 (g) Other: 47

Mostly prose and a model's habits:
- echoes: "quiet" 58 times, the number eleven 28 times, "the far side of the world" (S1 L150, L155, L617);
- broken sentences: "His never is to leave a trail" (S2 L484), since copied into PEOPLE-NUMBERS.md (S3);
- arithmetic: S2 L257, "about a dozen evenings a level, it is nearer forty", which comes to about seventy;
- gaps: the Lid with no introduction (S1 L288); Momo's promise in Book Four (S2 L604; S3's re-check).

None of these has a single cause in our process. They are the kind a reader finds, and a sweep exists to find them.
S1 section 5, "What this sweep could not see", notes that "a model misses more as a text grows, and this text is
long".

---

### 1.8 (h) A judgement about one case made universal: 13

**Examples.**
- **S1 L311: "Mitflits do not feel revenge" and "Revenge is not a thing their people feel".** Her words about cultured
  mitflits made a law of a people (facts.md section 6: "a habit of a people ... never a law").
- **"Never lies", then its reverse.**
  - She said Evangeline "speaks the truth even if it makes others uncomfortable" (17 November). That became "She
    never lies", and two statblocks lost their Deception (the audit, sections 1.5 and 3.2).
  - Then C103's "assume inner motives" became "every person covers something up". TEAM.md and HOUSE-STYLE rule 17
    said so, and the people pass gave all seven speakers at Assembly a hidden thing and a tell (the audit, section 2).
- **Mr. Ibuki "who would answer anybody who asked him"** (S1 L378), and "cannot lie" in his card, two secrets and his
  sheet (S2 L274; S3). From C83's curse, which shows his lies, not that he has none.
- **D76 applied to method** (the audit, section 3.6). "Research before telling" and "Explain plot as if she is new"
  were filed under "Old plot only".

**What let it happen.**
- **D78 as first written.** "applied across the whole of Plot 2.0, accurately, with its ripples, and developed in more
  depth than she suggested" (the audit, section 3.2, which calls it "the amplifier").
- **The ratchet** (section 1.3), which locks each correction as a check.
- **D78 has been changed since** (C106, PROTOCOL section 4, L77: "never turned into a blanket rule, a required field
  or a check without asking her"). The memory note `feedback_corrections_and_failings.md` (READ FIRST) says the same.
- **What followed.** S2 found three, all left in old text (Ibuki, Vetch, the Watcher's "wants nothing from anybody").
  S3 found one new place (three small absolutes in three cards), and the old ones still standing in the ledger.

---

### 1.9 (i) One road assumed: 21

**Examples.**
- **The Road In's "Nobody opens a crate"** (S2 L324, counted under (b) as well, since a form wrote it).
- **The Errand: the only road to the tea house is Madam Plink** (S2 L357).
- **The Hearing answered only for the table that kept to the shore** (S2 L446).
- **voices.md, written for the table that disobeyed** (S3, counted under (f)).
- **"Five of the six machines wake"**, true for one made recruit only:
  - S2 L290;
  - the same words in V-mordant, S-marker and S-gen-two (S3).

**What let it happen.**
- **Nobody asked until 25 November.** No form asked for a scene's other roads. The cards ask for Levers, Landings and
  Cannot happen (PROTOCOL L116), and none of the three is "what if they do the other thing". "Ways it can go" and
  "Where it bends for the six you have" grew as habits during the rewrite.
- **Once asked, it fixed itself.** S2 found 18, nearly all in Chapter 1 or earlier, and found that "from the world
  answers on, nearly every scene already carries its other roads". S3 found 3.
- **The H4 kind is the same arithmetic copied.** "Five of six" was written once for one made recruit, and then into
  four records.

---

### 1.10 What the evidence points to

- **Most of what goes wrong is copies drifting.** It is not bad writing and not bad research. Every fix since 16
  November has added a copy:
  - facts.md;
  - the cards' `is:` lines;
  - the voices' `says:`;
  - the gallery's Knows;
  - the descriptions for her in each working file;
  - the status tables.
- **The tools carry ripples one way only.** Ledger to DEPTH.md, never back.
- **The forms that write people did real harm,** where there were few of them. The harm stopped once the rule
  changed (C105, C106), but the forms are unchanged: Cannot happen, `never:`, and the gallery's `Never:`.
- **Checks have caught real slips,** such as the honesty line and the attribution marks. But they have been read as
  proof of substance, and the one tool that tracks re-reading (section 3) now mostly reports noise.

---

## 2. The reading load

### 2.1 What an agent reads before it writes

Counted with `wc -w` at 737de52b.

| What | Words |
| --- | ---: |
| CLAUDE.md, the project's | 1,587 |
| CLAUDE.md, her global one | 493 |
| TEAM.md | 4,858 |
| ledger/PROTOCOL.md | 6,826 |
| HOUSE-STYLE.md | 8,459 |
| **The standing rules** | **22,223** |
| The memory index, MEMORY.md (loaded into every session) | 2,545 |
| The 22 memory files marked READ FIRST or READ BEFORE | 16,533 |
| Her taste files: `_global.md` 466, `Blank Inheritance.md` 5,630 | 6,096 |
| **All of it** | **47,397** |

**How the 22 memory files divide.**
- **Five are marked READ FIRST, 4,393 words,** for everybody: the Boss Agent, Corrections and failings, the Plot 2.0
  protocol, Fewer restrictions and the GM Book pattern.
- **The other seventeen are READ BEFORE some kind of work.** A Plot Agent writing a scene meets about eight of them,
  about 7,000 words. A Map, Combat or Midjourney agent meets others.

So a writer reads about 40,000 words before the story: the rules, the index, the READ FIRST notes, its share of the
READ BEFORE notes, and the taste file.

**The story, for comparison.**
- A person's whole brief, as `plot.mjs brief` prints it:
  - Vetch, 1,112 words;
  - Mr. Ibuki, 2,859;
  - Evangeline, 5,422.
- A scene of Book One is about 1,500 to 3,000 words of DEPTH.md.
- HOUSE-STYLE.md alone is longer than Evangeline's whole brief.

**Repeated, not read.** Several of these say the same thing in more than one place:
- the corrections rule: PROTOCOL L77, HOUSE-STYLE rule 17, memory `feedback_corrections_and_failings.md`, and
  TEAM.md;
- research first: TEAM.md L65, memory `feedback_research_before_telling.md`, `feedback_read_brief_before_numbers.md`
  and `read-the-whole-person.md`, which are three notes for one rule;
- the protocol itself: PROTOCOL.md (6,826 words) and memory `plot-2-protocol.md` (1,840), which summarises it.

Her taste file is 5,630 words, about 33 KB. That is over the cap of about 32 KB she chose on 24 November (the
audit's correction 5.2), and far over the global rule's ~3.5 KB.

### 2.2 Which rules the findings show followed, broken, or never in play

Judged only from the four sources' findings, and the commits that fixed them.

**Followed** (no finding broke them since they were made, and findings fell after them):
- **Old material is a pathogen** (PROTOCOL section 2; HOUSE-STYLE rule 6). Followed from the rewrite on: S2 0, S3 0.
- **A correction fixes that mistake where it is** (PROTOCOL L77, C106; memory `feedback_corrections_and_failings.md`).
  No new blanket rule was made after it. The three corrections of S3's stretch 1 were each applied where they were.
- **Research first, and the whole person** (TEAM.md L65; memory `feedback_read_brief_before_numbers.md`,
  `read-the-whole-person.md`, `feedback_research_before_telling.md`). The NPC Agent's fixes say "Each person's brief
  read whole first" (b73e4238), and S3 found the sheets right "nearly everywhere".
- **Never stamp a section that was not re-read** (PROTOCOL L151). Kept honestly: 30c61f55, 9e1c4a8c and 76289303
  each left the sections unstamped "since no section was re-read".
- **Plot holes hunted in every scene** (TEAM.md L221, C71). The three sweeps and every working file's Holes section.
- **Making the six special** (HOUSE-STYLE rule 9). No finding.
- **The six belong to their players** (D75; PROTOCOL section 5). No finding.

**Broken:**
- **Change the ledger first** (PROTOCOL L84). The fix rounds of 25 November changed DEPTH.md first, and S3's 47
  findings of kind (a) followed.
- **A new fact comes to facts.md first** (facts.md L8). The fix rounds wrote it into DEPTH.md, and appended it to
  facts.md section 8, leaving the rows.
- **The reaction pass after each episode** (PROTOCOL L254, L423). Not run during the rewrite.
- **The one page at the front kept up to date** (PROTOCOL L155). Out of date in S1 (L174, L177, L181) and in S2 (L95,
  L106).
- **A feature's state legible; "closed" is not "finished"** (her global taste; global CLAUDE.md). Out of date in the
  status tables and S3's seal note (S3, the scene files).
- **DEPTH.md never says who wrote what** (PROTOCOL L98, N054; HOUSE-STYLE rule 20). Broken in S2 ("your word, and
  the right one", L457), and fixed.
- **An absolute where she meant a judgement** (HOUSE-STYLE rule 17). Broken in old text still standing: the ledger's
  Vetch and Ibuki, until 30c61f55.

**Never in play** (nothing in the four sources touched them):
- Most of the READ BEFORE notes for other trades: the art facelift, scene geometry, the Stagecraft audit, the Map
  Agent, the Combat Map Agent, the reader, name searches with `--no-ignore`.
- HOUSE-STYLE rules 1 (carelessness as a cause), 2 (groups that agree), 10 (loading your players), 13 (cages where
  she said consent), 14 (a villain made nicer), 16 (a truce with no conflict) and 18 (an idiom that reads two ways).
  No sweep found a breach of them.
- The GM Core and Kingmaker yardsticks, except as stale facts in their own files (S3: "a quarter of an hour", "five
  weeks").

**What it points to.** The rules that worked are short and absolute about process: never stamp unread, never open
old material, brief first. The rules that were broken are about keeping two things in step:
- the ledger and DEPTH.md;
- facts.md and DEPTH.md;
- the voices and the episodes;
- the front page and the Book;
- the status and the work.

No check enforces any of these. The many rules that never came into play are still read by every agent, at every
start.

---

## 3. The stamps

**What a stamp is.**
- `plot.mjs stamp <section>` records that a section of DEPTH.md "was re-read against the ledger"
  (`tools/plot.mjs` L13).
- It writes the ledger records the section rests on, a date, and a `how` (L189 to L196).
- When any of those records changes, the check lists the section as stale until it is re-read and stamped again.

**Not to be confused with the seal.** Her "stamp for approval" (rants archive, 22 November: "then that scene is
finally stamped for approval and ready to play") is `validate`, which locks a section's words (PROTOCOL section 7). One word serves two tools.

**What they hold today.**
- `ledger/stamps.json` has 233 stamps. 212 of them are dated 25 November, and 152 say only "re-read".
- `plot.mjs check` prints PASSED with 164 warnings, of which 127 are stale stamps. The fix commits since 30c61f55 say
  why: these are "sections whose ledger records were brought into line with what DEPTH.md already says". So the
  sections are stale because the ledger caught up with them, not because they have anything to re-read.

**What a stamp has caught that was real, from the history.**
- **The eighth edition** (ledger/RUN-LOG.md L1978 to L1981).
  - "87 sections stamped, each after its re-read ... That re-read found two more lines the new facts made wrong
    (the tarp's 'never answered anyone but her', and the tug's 'knows exactly what was done to make her'), both
    fixed."
  - This is the one place in the log where a stale warning led to a real fix of the story.
- **The fifth edition's read-back** (RUN-LOG L912 to L914). It corrected the author's own fix for N051 ("Amaznen did
  hold the Memory"). But that was a read-back of changed paragraphs, which section 6 asks for anyway, not a stale
  warning.

**What its warnings have cost.**
- **Her time.**
  - Twice on 22 November she was asked to press a button to have sections stamped. She answered "Yes, stamp them"
    and "Yes, re-read them" (rants archive, 2026-11-22, the thirteen sections for N050 and the 34 sections for the
    card changes).
  - Once a batch of 78 waited for her word, because "the permission check refused stamping them in one batch"
    (RUN-LOG L1849 to L1851).
- **The work it bent.** A note was taken off Takamine's card "because it would have made twenty scenes stale for
  nothing" (RUN-LOG L915 to L916). So a true ledger line was dropped to keep the warnings down.
- **Sessions waiting on each other.** "The other eight ... became stale for the cast session's cards before they could
  be stamped, so they wait for that session" (RUN-LOG L1477 to L1479).
- **The noise.** At 127 stale warnings the check's other warnings are lost in the list. An agent reading "PASSED,
  0 errors, 164 warnings" learns to read only the first word.
- **It watches the wrong side.** A stamp goes stale when the ledger changes, and never when DEPTH.md changes. So it
  could not have caught S3's 47 findings of kind (a), all of which were DEPTH.md moving and the ledger standing still
  (section 1.1).

**What the evidence points to.**
- Across the history, a stale stamp has led to two real fixes, in one edition.
- In the same history it has cost her button presses, a dropped true line, waits between sessions, and a check
  whose warnings are mostly noise.
- It guards against the ledger moving under DEPTH.md. But the drift the sweeps found ran the other way, and it was
  found by reading, not by the stamp.
