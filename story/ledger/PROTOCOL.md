# Protocol

*Plot 2.0 · the rules Claude works by in this folder · decided by Ingram on 16 and 17 November 2026 (D73 to D78, D85, D87, D89,
D91, D93 to D96, D98 to D101)*

---

## Summary

Plot 2.0 is being written fresh, in the smallest number of files, and must not drift or be contaminated. These
are the rules that make that true. Where a habit of mine and a rule here disagree, the rule wins.

1. **Build on 2.0.** The story is `DEPTH.md`. Old material is a possible pathogen.
2. **Look it up. Never write a fact from memory.**
3. **Her words come first,** are numbered, and ripple across everything.
4. **The check must pass** before any work is called done.
5. **What she has decided or validated is locked.**
6. **Her own words are sources.** Search them before asking her anything, or calling something a gap.
7. **Small things are mine to decide, and a circle is mine to square.**
8. **Her spelling is not her meaning.** Quote her with the spelling tidied, and never change a word.
9. **The world answers.** After every episode, and after every evening once play begins, each power in the city says what it saw and what it does next, for itself. And each answer says what the six can see of it, change in it, and sway.
10. **She reads in the reader, and marks it** (C32). Her marks are her notes: numbered, answered, and never lost. A change to a section she has already read is shown to her (section 13).
11. **Every place stands somewhere I have checked** (C35): one store, each place checked one at a time against `DEPTH.md` and the painted map (section 14).
12. **Two layers, two passes** (D133). The plot has two separate domains to critique, improve and verify: the pure narrative, and the mechanics. When the main work is done, each gets a pass of its own (section 5).
13. **A team under a Boss** (D152, D153, since 22 November). Agent sessions build 2.0 into Foundry one scene at a time, down the line in `TEAM.md`. The Boss Agent puts each scene on the live server, confirms it there, and stamps it.

---

## 1. What is where

| | What it is | Who it is for |
| --- | --- | --- |
| `DEPTH.md` | The whole story, and the one place it is kept (C30). It opens with the whole plot on one page. Book One in great detail; the rest in enough detail to prove the concept, each later Book with a short list of what is still to build | Ingram reads, notes and validates it |
| `HOUSE-STYLE.md` | What she responds to, from her own notes | Claude must read it. Ingram may correct it |
| `ART.md` | The pictures (D116): redoing the artwork is part of the plan. The look, how a picture is made, what is checked before one is chosen, and the official selection, each picture tied to its section of `DEPTH.md` so that the plan can one day be printed illustrated | Ingram judges the pictures; Claude makes them |
| `art/` | The pictures themselves: the chosen ones in `art/images/`, every round in `art/rounds/`, the review pages in `art/pages/`. Kept out of git by `art/.gitignore`, as `artwork/` is | Claude |
| `ledger/` | Dates, secrets, names, her decisions, her notes, corrections, the published history beside ours, what each power in the city wants and does next (`ledger/voices.md`), where each place stands on the map (`ledger/places.md`, section 14), this protocol, and the state | Claude |
| `sources/the-trouble-with-mitflits.md` | The records of her old table, from her own Foundry world (D111): who played whom, the order of the campaign, her log of every evening, her plans and handouts. Built by `tools/old-table/` | A source, as her rants are. Claude reads it for the flashbacks and for ideas. Not part of the story |
| `tools/` | `tools/plot.mjs`: check, ripple, build, brief, notes, marks, lock, validate, selftest. `tools/quotes.mjs`: every quotation in a review is real. `tools/edition/`: the scripts a new edition is made with | Claude |
| `Read the plot.cmd`, `tools/reader/` | The reader (C32): `DEPTH.md` as a book in her browser, with the pictures of `ART.md`, a bookmark and three marker pens. Her reading and her marks are kept in `ledger/reader.json`, with an append-only `ledger/reader-log.jsonl` and the words of each section as she read it in `ledger/reader-snapshots.json`. Section 13 | Ingram reads and marks; Claude answers |
| `archive/` | Every older document | Nobody, by default |
| `TEAM.md` | How the agents work together (D152 to D155): who owns what, the line every scene goes down, done, the live server, the old plot's retirement | Every agent reads it; the Boss keeps it |

**Order of authority.** Her decisions and notes (`ledger/decisions.md`, `ledger/notes.md`). Then `DEPTH.md`. Then
the rest of the ledger, which is an index of `DEPTH.md` and must agree with it. There is no second view of the
story: on 21 November (C30) the one-page summary, the overview and the red team were folded into `DEPTH.md`, and
the files went to `archive/retired-2026-11-21/`. Nothing about the plot is kept anywhere else.

## 2. Old material is a possible pathogen (D76)

"Old" means two things: the old plot in `canon/`, `data/`, `design/` and `ideas/`, and everything in `archive/`,
including the earlier Plot 2.0 documents.

- **Do not open it by default.** A gap in `DEPTH.md` is filled by her, or by a proposal of mine, recorded as mine in the ledger (◇ there, and never in `DEPTH.md`: N054).
- **If there is a real reason to look,** say so in the report: what was opened, and why.
- **Nothing old is trusted because it was written down.** Whatever is taken from it is a suggestion. It is given an `origin:` line in the ledger, and marked ◇ there, so that the state page lists it until she has seen it.
- **Never copy old wording,** and never let an old document correct `DEPTH.md`. If they disagree, that is a
  question for her.
- **The one fixed thing from before** is what happened at her own table in the old campaign, as `DEPTH.md` tells it.
- **Her old table's own records** (D111) are in `sources/the-trouble-with-mitflits.md`. They are a source, and not a law: the players will not remember perfectly, and in her words, "we don't need to be a slave to the old plot". Use them to keep the flashbacks close to what her players remember, and for ideas. Whatever comes into `DEPTH.md` from them is marked ◇, *from the old table's records*.
- The old Core is not consulted for Plot 2.0. Her decisions in the ledger are its Core.
- **Her own words are not old material.** Section 9 says where they are, and how they are used.
- **The published history of Golarion is kept apart** (D85), in `ledger/golarion.md`: what the books say, what our
  story says happened, and where the book version came from. A published fact is looked up, never remembered.

## 3. Session start, in this order

1. Read `HOW-WE-WRITE.md` and `ledger/STATE.md`. This file and `HOUSE-STYLE.md` are its references, read when a
   task needs them (C122).
2. `node tools/plot.mjs check`. If it fails before any work has been done, say so first.
3. `node tools/plot.mjs notes harvest`. Every new **IB:** note, and every new mark she made in the reader, is numbered before anything else happens. Then `node tools/plot.mjs marks` shows her open marks in their place (section 13).
4. File what she typed, word for word, in the rants archive, and add a **C** record to `ledger/notes.md`.
5. If an evening has been played, or an episode written, since the last pass in `ledger/voices.md`, the reaction
   pass comes before any new writing (section 12).

## 4. Applying a rant or a note (D78)

A rant is her saying how she feels when she reads something. A correction is applied wherever the same mistake actually is, and she is told where (D78, as changed by C106). It is never turned into a blanket rule, a required field or a check without asking her: a note about one person, or one scene, is a judgement about that case, and the same judgement applies only where the same mistake is. An idea is developed further than she suggested.

1. **Log it** (section 3). Decide what it is: a decision, an idea, a question, or a correction.
2. **Brief.** `node tools/plot.mjs brief <every name it touches>`. Read the sections of `DEPTH.md` the brief lists.
   Do not rely on memory of them.
3. **A decision** becomes a **D** record, in her words, with `from:` her note. **A correction** also adds the wrong
   version to `ledger/corrections.md`, so that it cannot return.
4. **Change the ledger first:** dates, secrets, cards, plan.
5. **Follow the ripples.** `check` now lists every section of `DEPTH.md` that rests on what changed. Re-read each one and rewrite what no longer holds. Ask of each ripple: who else knows this, what did it cause, and what does it pay off later? Look for the same mistake by reading, case by case, and fix it only where it truly is. Never make the fix the opposite rule for everybody (C105).
6. **Develop it** (an idea, not a correction). Ask what would bring it to life for the players at the table, and write that: a scene, a
   person, a clue, a custom. What I add is recorded in the ledger as mine (◇ there), and `DEPTH.md` tells it plainly, with its reason (N054).
7. **Close the note:** `notes close <id> --did "what changed, and where"`. The note leaves the text. No sentence
   in a view is ever a reply to a note.
8. Update `HOUSE-STYLE.md` if the rant shows something new about her taste.
9. **A far-off idea** (D174, D194): if it belongs to a scene that will not be written for a long time, it goes
   into DEPTH.md's last section, Kept for later, by script, under its subject. Its entry says what the idea is, in
   her words where they matter (quoted word for word, and checked with `tools/quotes.mjs`), what it would change
   and set going, where it will go, and what the ledger holds of it. Entries are summarized, so that the section
   stays in order and does not grow too big, and never thinned: the idea's depth, its implications and its open
   questions stay. Where its place in the story is certain, write it as a scene instead. When the scene is
   written, mark the entry done.

## 5. Writing anything

- Brief first. Write from the brief and from `DEPTH.md`, never from recall. - A new fact is hers (with its D or N
  number) or mine, and the ledger says which (◆ or ◇). Nothing is marked hers without a number. `DEPTH.md` never
  says who wrote what (N054): no ◇ or ★, no bracket or sentence labelled Mine or Yours, no "I chose" or "my
  advice". It tells the reason plainly, and a decision's id may stand as a citation. `plot.mjs check` flags each
  mark (`attribution`, `tools/attribution.mjs`). - The six belong to their players. Plan the world and the
  pressure on them, never what they do (D75). - Explain every mystery to the GM in brackets: what it really is,
  and why it is there. - Plain words, short sentences, no reply-style sentences, and her own images kept, in the
  plan's own telling and the GM's notes; read-aloud and spoken lines follow `WRITING-GUIDE.md` and `READ-ALOUD.md`
  instead, at full length and true scale (C159). - No
  dialogue for scenes that are a long way off (D87). Say what a person wants and what they threaten with. - A year
  below 1000 is written with the words: "the year 62". The check reads it then, like any other year. - A level
  needs enough to play. Her worry is that the material is "too slim per level" (C9). A level is measured by what
  it holds, not by evenings (aligned with `references/KINGMAKER.md` and `references/GM-CORE.md`, C61): at her
  table it is about ten evenings from level 3 on, and about three for each of levels 1 and 2 (The shape, in
  `DEPTH.md`). It holds its deed; five or six fights (◇ the measured target of both studies), one in machines from
  level 2, one on foot, one with a twist, fewer than a Paizo adventure has, but each of them plot-critical or
  interesting, and a lot harder (D129); one set piece that is not a fight; two or three small wants; five or six
  new people, each with a want and a place to be met; one or two places keyed room by room; about thirty written
  checks, most of them not talk; one scene of ordinary life; one with a friend and one with an enemy who has a
  face; one choice written down that comes back; one step on a mystery, from a clue the players find; and one new
  thing to play with. It is judged by reading the level whole against the checklist's Across a level
  (`PAIZO-CONTENT-COMPLETE.md`): no code counts its fights or its people (C155), and `node tools/plot.mjs level`
  sums only the six's gear against GM Core's treasure. The first draft, three or four evenings and three fights or
  more, was the red team's, at Paizo's pace; the red team itself is in `archive/retired-2026-11-21/`. - **Book One
  is written to be run, and the later Books are kept light** (D95). Every scene in Book One ends with a card:
  Levers, Landings, and, where the scene has one, what is Kept back: a secret it must not let out, or a road the
  story truly closes, with its reason (D183). Every landing is in the record at the end of the Book, with where it
  is read again. A good speech passes without a roll. An influence encounter is welcome, and its successes are
  awarded for good roleplay, never rolled for (C39). The later Books hold the shape, the good ideas, and where
  Book One's choices pay off. Their scenes are written in depth when the table is near them. No budget is placed
  on length. - **The six are not chosen** (D96). Nothing explains why these six: it is luck, and a great many
  people carry what they carry. A cause for it is never invented, however neat. - **A Book has a size** (D98).
  Four to five years is about forty evenings a Book, as a ceiling. Book One is there already, so it gets deeper,
  and not longer. - **Little is asked of the two new players** (D99). Nothing early in the campaign asks either of
  them to know a second character. - **Two layers, two passes** (D133). When the main work on the plot is done,
  the pure narrative and the mechanics are critiqued, improved and verified in separate passes, and each finding
  is filed under the pass it belongs to. The narrative pass is the story: who wants what, what happens, and what
  the six can see, change and sway. The mechanics pass is the game: fights, checks, numbers, subsystems, machines,
  treasure and levels. `references/KINGMAKER.md` and `references/GM-CORE.md` are studies for the mechanics pass. -
  **Paizo Content Complete** (D134). Every scene will be run against a checklist that decides whether it holds a
  good amount of ways to interact with it that use SF2E's mechanics: tracked attitudes and what moves them, both
  critical results of each check, several routes, breadcrumbs for other scenes, and the way or ways out. The
  checklist is `PAIZO-CONTENT-COMPLETE.md`, built from `references/KINGMAKER.md`, `references/GM-CORE.md` and
  `references/SF2E-ADVENTURE-COMPARISON.md`: twelve core questions for every scene, and a short list for each of
  eleven kinds of scene, each question marked with its pass and with who answers it, the check or a reader. -
  **The mechanics in our own syntax** (D139). When `DEPTH.md` is brought up to Paizo's completeness, every scene
  carries everything needed to run it (checks, attitudes, fights, chases, clues, handouts, what it pays) in the
  syntax proposed in `SCENE-MECHANICS.md`: a second card, The mechanics, after To run it, and a gallery near the
  head of Book One for people, groups, foes, shared rules and handouts, which the reader shows wherever a scene
  names them. She took it as recommended (D143): the card called The mechanics after To run it, the gallery inside
  `DEPTH.md`, every check's four results or which of them change nothing, and attitudes moved by deeds and words,
  with a check where a person has one. Nothing is built yet, and none of it is written into `DEPTH.md` before the
  mechanics pass.

## 6. Before saying that anything is done

1. `node tools/plot.mjs build` writes `ledger/STATE.md`, which also says how far she has read and what she has marked.
2. `node tools/plot.mjs check` must print PASSED. A failing check is reported as failing, with its output.
3. The stamp was retired on 25 November (D183); the seal is unchanged (section 7).
4. The record of a round is its commit (D155): the report gives the Boss a draft commit message that says what she
   asked, what changed, what was opened from old material, and what is not done. The run log until 25 November is
   `archive/retired-2026-11-25/RUN-LOG.md` (D183).
5. The report names: what changed in `DEPTH.md`, the open questions, and every warning the check still gives.
6. If the shape of a Book, its ending or one of the people on it changed, **The whole plot on one page** at the front of `DEPTH.md` is brought up to date, and stays one page (C20). So is a later Book's list of what is still to build, when an item on it is done.
7. The report leads with the one thing that matters, and stays short. She has said that working with LLMs often leaves her "adrift in too much information" (C20).

## 7. What is locked (D73)

- **Her decisions.** The check fails if the words of a **D** record change, or one disappears. The only way
  through is `lock --because "<her note>: why"`, which writes the change into `ledger/changes.md`.
- **What she has validated.** When she says a section of `DEPTH.md` is validated, run
  `validate <section> --note <id>`. From then on the check fails if its words change without a new note of hers. A
  scene stamped ready to play (D144, section 15) is validated in this way.
- Everything else is a draft, and mine to improve.

## 8. Standing limits (D74, lifted by D152 on 22 November)

Until 22 November the rule was: write only in this folder, never touch `canon/`, `data/`, `module/` or `design/`,
never commit, push or deploy, one session, no other agents (D74). That time is over. 2.0 is now being built into
Foundry by a team of agent sessions under the Boss Agent, by `TEAM.md`:

- Each agent writes only the files it owns (`TEAM.md`, Who does what), and asks the owner for anything else.
- The story is still written only in `DEPTH.md` and this ledger, and the Plot Agent holds the only pen on `DEPTH.md`.
- Foundry content (the GM Book's pages, scenes, stages, people, places) is built from `DEPTH.md`, in `canon/book/`,
  `data/` and `module/`, and reaches the live server through the auto-sync. The Boss confirms it there.
- Only the Boss commits, on this machine, and nobody pushes (D155).
- The old plot is retired, never deleted (D154). Old material stays a possible pathogen (section 2).

## 9. Before asking her anything (D89, D91, D93)

She had to explain how Hyuck is alive twice, and was asked to choose between two readings that I could have
reconciled myself. These rules are so that neither happens again.

1. **Search her own words first.** In this order: `ledger/notes.md`; her rants archive
   (`~/.claude/rants/Blank Inheritance.md`); her story talk, which is the file S002 in `story/sources/`. That
   last file is the one place in the old plot that is hers word for word. Reading it is not reading the old plot. But
   it was said about the old plot, so it is quoted with where it came from and used as a wish of hers or a
   yardstick, never as a fact about Plot 2.0 until she says it still holds. Say in the report that it was read.
2. **If she has said it, do not ask.** Quote it, apply it, and say where it was found.
3. **If it is small, decide it** (D89). Write the choice in the ledger as mine, and tell her in one line.
4. **If two things do not fit, square the circle** (D91). Build the version in which both are true, record it as mine in the ledger, and
   show it to her finished. Do not hand her the contradiction.
5. **Ask only what is hers:** what a person is, what the table is promised, what really happened at her table.
   Ask with the context, each option played out, and a recommendation. She has said that this makes a decision
   "quicker and easier".
6. **Never a bare question** (C18). She called a one-line question about Book Five "a perfect example of you asking me to make a decision or ruling without giving me enough context to understand any of it". So every question to her carries its brief: where it sits in the story, what is already fixed there, what each option does in the short and the long run, how it survives the players going another way, and a recommendation. If the brief would be longer than the question is worth, decide it myself under rule 3, and tell her in one line.

## 10. Reviewing the story

A review, such as a red team, is a separate file while it is being made and worked through. It changes nothing in
`DEPTH.md` until she decides. When it is finished with, what still stands goes into `DEPTH.md` (a later Book's list
of what is still to build), and the review goes to the archive (C30).

1. **Fingerprint first.** Take the sha1 of `DEPTH.md` before starting, and compare it at the end.
2. **Count by script, then read all of it.** Counts find what is thin. Only reading finds what does not follow,
   and what was planted and never picked up. A review that has only counted is not finished.
3. **Check every quotation:** `node tools/quotes.mjs <file>` must find each one in `DEPTH.md`, the ledger or her
   own words. Anything in quotation marks that is not a quotation comes out of quotation marks. Her spelling may
   be tidied in a quotation (section 11): the tool accepts that, and lists each one. It fails a quotation whose
   words were added, dropped or changed.
4. **Number and weigh each finding,** and end it with a direction marked as mine.
5. **Her notes in a review are harvested** like any others. A direction enters the story only through a decision
   of hers, and then by section 4.
6. **A review names the edition it read.** Before `DEPTH.md` is changed, that edition is copied into
   `archive/editions/`, so that the review's quotations can still be checked. Those copies are searched for
   quotations, and never read for facts. The review gets a short table of which findings have since been answered.

## 10a. A new edition of the story

When a set of her decisions is carried into `DEPTH.md`:

1. Copy the old edition into `archive/editions/`.
2. Change the ledger first: dates, then secrets, cards and plan.
3. Change the story with a script that makes every change or none.
4. **Read back from the file every paragraph that is new or changed.** A list of them is made by comparing the two
   editions paragraph by paragraph. The check's ripple warning then lists the copies that name the people and things
   in what changed (D183); `plot.mjs ripple --since <commit>` lists them for an edition made over several commits.
5. Change each decision from waiting to the sections that carry it out.
6. A large rewrite is assembled from templates. Passages that stay are copied from the old edition by a script,
   word for word, and never retyped. The script lists every old paragraph that was not carried over, so that each
   one dropped is a choice. The script is `tools/edition/assemble.mjs`. The editor that makes every
   change or none is `tools/edition/edlib.mjs`. `tools/edition/rewrap.mjs` wraps the story evenly afterwards, and cannot
   change a word.
7. **Snapshots** (C162). Before anything writes `DEPTH.md` through the tools (`writeSafe` in `tools/edition/edlib.mjs`,
   `tools/edition/assemble.mjs`, and `tools/plot.mjs` through `tools/lib.mjs`), it is snapshotted with the ledger,
   inside git, where no search reaches it:
   `tools/snapshot.mjs`, unchanged states skipped. Before handing the plot to any writer or model, take one by name:
   `npm run depth:snapshot -- "before the rewrite of Episode One"`. `npm run depth:list` lists them, newest first;
   `npm run depth:restore -- <name>` brings `DEPTH.md` back byte for byte (`--file story/ledger/<file>` for one ledger
   file), snapshotting what was there first, so that a restore can be undone. Never print a snapshot's text: restore
   it, or read it from git by its path.

## 11. Her spelling (D94)

She does not mind her spelling being changed: "I might get the wrong spelling, but the meaning is obvious."

- **Read for the meaning.** A misspelt name of hers is the name she meant. The country is Minkai, as published.
  The ledger's card for it refuses the other spelling, so it cannot enter a view.
- **In anything she reads,** her words are quoted with the spelling corrected: the story, the overview, the house
  style, a review, a report.
- **The records stay word for word:** `ledger/notes.md` and the rants archive, as her standing rule for the
  archive says. They are records, and nobody reads them for pleasure.
- **Only spelling.** A quotation never gains, loses or changes a word.

## 12. The reaction pass: the world answers (D100)

She asked for a world that responds: "The goal is to make the factions advocates for themselves, to make
individual characters even speak up to say that their character would or wouldn't do something". And for after
play begins: "I hope you will be very good at absorbing the fun things that the players do differently or the
things they grow attached to and continue to develop them." And of each reaction: "even if the players should not be allowed to prevent that from happening they should at least be able to gain some information".

**When.** After an episode is written, and before the next one is. Once play begins: after every evening at the
table, from what the players really did, and never from what was planned. The check warns, in one line, when the
last pass is older than an episode it covers: when `DEPTH.md` has changed there since the pass was added (D183).

1. **List what happened, and how public each thing was.** Who saw it, and what the city is saying by supper. A
   thing that nobody saw changes nothing. 2. **Ask every voice** in `ledger/voices.md` what it saw, what it makes
   of that, and what it does: in the first half hour, in the first day, and in the first week. Write what it says
   first, in its own voice. Then what it does. `node tools/plot.mjs brief <names>` prints the voices of the people
   named. 3. **Let it object.** If a person would not do what the plan needs, the plan changes, and the objection
   is written down. A pass that found no objection was not done properly. 4. **Ask what the six can see, change
   and sway** (D101). Each answer is asked at once: can the players witness it, can they change it, and does a
   choice or a word of theirs sway its outcome? `change` and `sway` may be No, with the reason. `see` may not:
   where they cannot prevent a thing, they can at least learn something from it. So the pass asks of every voice
   what the six see of its move, and a voice that shows them nothing is a finding of the pass. Somebody who
   watches what the six do can be noticed by them in that scene, even by a hard Perception check, and even if they
   do not yet know who it is. Where a window is missing, open one in a scene that exists: a lever, a thing to
   notice, or a landing that is read again. 5. **Give scenes their causes.** Every scene of the next episode
   should be something that somebody did because of the last one. New scenes come out of the answers. Old scenes
   gain a reason. 6. **Begin with the players, once there are any.** What they did differently, and what they grew
   fond of, goes at the top of the list, and the pass builds on it. 7. **Ledger first.** Each voice that moved
   gets a new `knows`, `next`, `see`, `change`, `sway`, `at` and `as-of`; what it says, in its own words, goes
   into `DEPTH.md`, in The world answers or its scene (D183). The pass gets an **R** record: `when`, `covers`,
   `assumes`, `found`, `objections`, `wrote`. Then the story is changed, by section 10a.

**Limits.** The six have no voice: they are their players' (D75). An answer is mine (◇) until she rules on it, and
she may argue with any of them as that person would. A voice knows only what its `knows` line gives it. And a pass
may make a Book deeper, and not longer (D98).

## 13. Her reading, and her marks (C32)

She reads `DEPTH.md` in the reader, never in the file: `Read the plot.cmd` (or `node tools/reader/server.mjs
--open`), at http://localhost:4196. It shows the story as a book, with its pictures, its asides for her, its scene
cards, and the faces of the people in each scene. It reads `DEPTH.md`, `ART.md` and the cards from disk at every
visit, and tells an open page when they change. Once D139 is built, it will also draw each scene's mechanics card,
and the gallery entries that a scene names (`SCENE-MECHANICS.md`).

**What she leaves there.** A bookmark, where she has read up to. And marks, each on words she selected or on a
picture, each with a note if she wants one:

- **Green: encourage.** Plot she likes. Read it for her taste (`HOUSE-STYLE.md`), and build on it.
- **Yellow: discuss.** Something to come back to. Bring it to her in the conversation, with its context.
- **Red: a problem.** Treat it as a note of hers (section 4): apply it, with its ripples.

**How they come in.** `notes harvest` numbers each new mark as an **N** record in `ledger/notes.md`, her words
word for word, with a `mark:` line; a later change of hers to a mark is brought into its record with what it was.
`node tools/plot.mjs marks` prints the open ones in reading order, each with the paragraph around it and its line
in `DEPTH.md`. `notes close <id> --did "..."` answers a mark as it answers a note: she sees the answer beside the
mark in the reader. A mark that is not numbered yet is a warning in the check, and never lost: it is in its own file.

**What she has read.** The reader keeps, for every section the bookmark has passed, its words as she read them.
When I change a section she has read, the reader tells her so and shows her what changed, word by word, until she
says she has read it again. So a change to a section she has read is never silent. Say in the report which read
sections a change touched. Her aim is to read the whole of Part One and Books One and Two before play; the reader
and `ledger/STATE.md` show how far she is.

**Pictures.** Each chosen picture in `ART.md` section 4 is shown in the section it names. A section with parts, or
several pictures, spreads them by their captions: to a part whose title carries a name from the caption, else after
the paragraph that opens with it, else after the first that names it. For an exact place, the Section column may
name a part (`P1.12/the-morning-after`). Portraits of Book One's people sit in its people table.

**Never** edit `ledger/reader*.json` by hand, and never leave a test mark in them: they hold her words. Test the
reader in a copy (`node --test "tools/reader/test/*.test.mjs"` makes its own). After changing anything the server
loads (`tools/reader/*.mjs`), restart the reader; the page itself (`tools/reader/public/`) needs only a reload.

## 14. Where the places stand (C35)

She asked for every place of the story to be stored in this folder and checked one at a time: "check what the
location is meant to be like, check where you are on the map, if you think the location is wrong find a better one,
if you think the location is fine then do anything else you need to check then validate it as good". And: "I don't
mind if this process takes time."

- **The store** is `ledger/places.md`: one record for each place a scene, a haunt or a card is set in. It says what
  the place is meant to be like (`meant`, from `DEPTH.md`), where it stands (`stands`: a building of the map's own
  index, a region of the map, an area, a point, or off the map), what I checked (`checked`), and its character for
  the table (`about`: what it is like to walk into, who is there, what it is good for; mine, unless it says otherwise).
  `node tools/plot.mjs places` lists them; its `show`, `look`, `set` and `valid` do the rest.
- **One at a time.** For each: read what `DEPTH.md` says of it; look at it on the painted map (`places look`); find
  a better building if it is wrong (the repo's Map Finder); check whatever else matters (its size, its district, its
  neighbours, the way there, what its scenes need of it); and only then call it valid, saying what was checked.
- **A room is a point** inside its building, so that two places never stand on one building.
- **The live map follows the line** (D152, D154). A record names a building by its id. A place reaches the live map
  when its first scene is built (`TEAM.md`, stage 5), by the Map Agent. Where the live map still has the old plot's
  place on a building, the record says so; the old place is retired with the old plot, and her own sitings there are
  kept as yardsticks (section 9).
- **A place of mine.** Since 22 November (C42) new places for Book One are mine to make, when they are "generically
  useful", "make logical sense" or "add story depth", each with an `about` that gives it character. Each is checked
  like any other and then valid; she sees them in the pictures and the report, and any she does not want goes.
- **The Map Agent** (22 November). She has made one session the Map Agent, to put the places of new scenes on the
  map; the others defer to it on "anything related to placing the scene into the map". A session whose work needs
  a new place, or a place moved, sends it to the Map Agent with the section id, what the place has to be like and
  whatever fixes where it stands, and does not site it itself. Every scene has a place, so a scene is not stamped
  (section 15) before its place stands on the map.
- **The check** fails a place on a building the map does not have, a card that is not one, two places on one
  building, and a place called valid with nothing said of what was checked. It warns of every place not checked yet.

## 15. A scene at a time, to ready to play (C61, D144)

She asked for `DEPTH.md` to be worked "a single scene at a time giving each scene lots of attention and love", and
for each scene, once the process is done and she has "a good in-depth description" of the work, to be "stamped for
approval and ready to play (it can still be edited later, but we both agree it's gone through enough thought that
it's good enough to play/run)" (C61). Before any of it, the other files of this folder were aligned with the
checklist (C61). Since 22 November (D153, C67) the stamp is the Boss Agent's, given once the scene is live and
confirmed, and the steps below are stages 1 to 3 and 7 of the line in `TEAM.md`, which says who does each.

**Once, before the first scene.**

1. **The card, built** (22 November, C62). The check reads the mechanics card (`tools/card.mjs`, with its tests), and
   `node tools/plot.mjs card <section>` shows one scene: its place, its picture, its numbers for six, and what is
   still missing. The reader draws the card with the same functions; that part is the Plot Agent's
   (`SCENE-MECHANICS.md`, How it is built).
2. **What no scene carries** (written 22 November). RECOMMENDATIONS.md, now in the attic
   (`../attic/story/RECOMMENDATIONS.md`, C137), held what belongs to the whole Book and to no single scene: the
   gallery as a whole, the handouts, each level's counts, the page before the Induction, the pace, the machines
   and the cast. It was built from the registers of `references/KINGMAKER.md` and `references/GM-CORE.md` and the
   checklist's Across a level, each finding filed under its pass (D133), so that the first scene does not decide
   for the whole Book. She decided its four questions the same day (D148 to D151), and the machines became a study
   of their own, `FRAME-SCALE.md`. What no scene carries now goes into How Book One is built, in `DEPTH.md`
   (C137).

**Then one scene at a time,** in play order, over as many turns as it needs: usually three, the two passes and then
the edition.

1. **Gather.** Name the scene, its kind and its level. Brief on everything it names (`plot.mjs brief`); read the
scene and every section it leans on; read its records in the ledger (plan, secrets, voices, cards, places, spine)
and her notes and marks on it; look at its pictures in `ART.md`; run `plot.mjs card` on it, for what it already
has in Foundry; take the fingerprint of the edition. A proposal still waiting for her answer that would change the
scene (the founders' additions to Book One, still waiting for her, in `../attic/story/FOUNDERS.md`) is put to her
with the scene's description, so that she decides both at once, and the scene is not stamped while it waits. The
scene's working file is `scenes/<section id>.md`, and it is kept: it is the record of why the scene is ready. 2.
**The narrative pass** (D133). The checklist's narrative questions, core and kind. Each force in the scene is read
against its voice (would they do this?); each secret it plants or lets out is read against `ledger/secrets.md`, so
that nothing comes out early; its place is read against `ledger/places.md`, and a new place, or one that must
move, is sent to the Map Agent (section 14), never sited here; what the six can see, change and sway is written.
The pass also reads for what code no longer counts (C155): a clue the story needs with only one road to it, or an
obstacle with only one way past; a secret the six could learn before the table does (its *the six learn* is never
earlier than its *players learn*); a choice that sets nothing, where every choice should set something that is
read again; a severe fight without its way out, its net, written; and a line for a player that names dice. A scene
whose objective is investigation, or which asks the players to resolve a complex problem, is keyed room by room
(C144), in the form agreed for `DEPTH.md`, the GM Book page and the stage (C145). "Lots of scenes won't need it"
(C144), and those are not keyed. Findings are numbered and weighed, each with a direction of mine (◇). What is
small I decide (section 9, rule 3); what is hers is asked, with its brief. 3. **The mechanics pass** (D133). The
checklist's mechanics questions, and the scene's mechanics card, in the syntax of `SCENE-MECHANICS.md`, with the
gallery entries it needs: checks with their skills, DCs from GM Core's table for the level, and their four
results; each person's attitude, what moves it, and what each step gives; fights with their foes by level, the
threat for six worked out by the check, the ground, the net; chases and other subsystems with numbers for six;
clues with their roads counted; handouts; what it pays; and a time. Creatures and rules are looked up, never
remembered. Every person, creature and hazard it names has a gallery entry with its Statblock line (D145). 4.
**The new edition** (section 10a). The old edition copied into `archive/editions/`; the ledger first; the scene
and its card changed by script; every new or changed paragraph read back from the file; the check passing; every
quotation found. 5. **The in-depth description.** A report written to be read on its own: what the scene is now,
from the ground up (who is there, what they want, what they do, and what it puts in front of the players); what
changed in each pass, and why; the checklist's verdict, question by question; the numbers for six; what it has in
Foundry, and what is still asked of whom; what is still hers to decide, each with its brief; and where to look in
the reader. It is kept in the scene's file too, thinned (D183): there it points to the scene in `DEPTH.md` for
what the scene is, and keeps only what `DEPTH.md` does not hold. 6. **The stamp** (D153). When the scene is on the
live server and the Boss has seen it there (`TEAM.md`, stage 7), the Boss runs `validate <section> --note C67`,
and the stamp is written into the scene's file. Her stamp is no longer needed: "I don't want anything to get in
the way of you being able to call a scene done" (C67). `validate` refuses a scene that is not complete: one with
anything still to finish, or still open in Foundry (D145). From then on the scene's words change only with a note:
hers, or a finding from her reading of the scene, which she still does for every scene before it is run at the
table; nothing in it changes silently. The reader shows the stamp as a seal, Ready to play (the Plot Agent, 22
November).

**What a scene needs in Foundry** (D145, from C62). A scene is complete only with its place on the map, its
background image, and a statblock for everybody and everything in it. Each is made by the agent whose job it is, and
asked for in the pass that finds it missing; each one still wanted is an open task, shown by the check and by
`plot.mjs card`, and written in the scene's file with the day it was asked for.

- **Its place:** the Map Agent (section 14): the section id, what the place has to be like, and what fixes where it
  stands.
- **Its picture:** the Midjourney Agent, once `ART.md` section 4 has been checked: the section id, the place, the
  time of day and what the scene needs of it; whether it is a stage picture (an open floor in the middle and front,
  lamps that can be seen, no figure where the cards stand), what must not show, and what must be countable. The
  Midjourney Agent and the Boss choose it (D153); she checks every image before the scene is run at the table.
- **Its statblocks:** the NPC Agent: the section id, who or what each is, its level, its job (a fight, a talk, a
  hazard) and what it has to be able to do. Its gallery entry says *Wanted* until it is made.

**After the last scene of an episode is ready,** the reaction pass (section 12) runs before the next episode.
**After the last scene of a level,** the level is read whole against the checklist's Across a level, and only its
gear is counted, by `plot.mjs level` (C155).
