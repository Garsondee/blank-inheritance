# The Forge: how a scene is argued into shape

A process for rewriting Book One's scenes with the API writer, at **$2 to $5 a scene**, as a real two-way argument
between the Boss (Claude Code: producer, critic and play-tester, free on her plan) and the writer (Opus 5.5 on her API
credits: designer and author). Asked for by Ingram on 2 December 2026; designed by the Boss alone. Not yet built or run:
it waits for her yes and her credits (about 14 December).

**The aim of every scene:** solid, well written, fun at the table, consistent people, interactive and branching where the
scene wants it, and serving the story she is telling.

**Why a conversation, not a commission.** Today the writer gets one package, writes once, and we fix what comes back. That
makes good prose but cannot make good *play*: nobody argues with the design. The Forge splits a scene into the decisions
that matter, in the order they should be made (what it is for, how it plays, who is in it, how it sounds), and argues
each one before the next is built on it. The writer may push back; the Boss arbitrates; Ingram decides what is hers.

---

## What every conversation carries

One thread per scene, kept in `reviews/forge/<scene>/` (every turn saved, both sides). Its opening is cached for an hour,
so each later turn pays only for what is new (cache reads cost a twentieth):

1. **The writer's brief** (WRITER.md), **the writing guide**, **LUDOLOGY.md** (the play check) and the house style.
2. **The Story Bible for the episode** (new, built and kept by the Boss, see below).
3. **The scene's package**, built in stage 0.

## The Story Bible (the consistency engine)

Kept per episode in `story/rethink/bible/`, built from DEPTH.md, and updated after every accepted scene:

- **Voice cards**, one per person: how they speak (rhythm, words they use and never use, tics), what they want, what they
  fear, what they would do next, and three to five lines they have already said in accepted scenes. The writer must sound
  like the card; the Boss checks every new line against it.
- **What everyone knows, and when**: a timeline of each person's knowledge, and the players', scene by scene. It stops a
  character knowing something before they could, and stops the prose leaking a secret early.
- **Threads and landings**: every open thread, who carries it, and which later scene reads it. A scene must pay what it
  owes and leave what the next one needs.
- **The tone map**: where the episode is light, tense, quiet or loud, so neighbouring scenes vary.

---

## The stages

Each stage has a goal, who does what, and what it must produce before the next begins. Costs assume Opus 5.5 with the
cache warm; a small scene skips stages (marked *skippable*).

### Stage 0 · Dossier (the Boss, free)
**Goal:** know everything the scene touches before anyone writes a word.
- The contract (comes in with, must leave with, is for, fixed, free), her words on it (rants archive, S002, notes).
- The whole brief of every person in it, their voice cards and knowledge state *at this moment*.
- The place, and what is on the screen (backdrop and cards, via the contact sheet).
- What the players carry in: the landings, tracks and choices from earlier scenes that this one may read.
- The old scene's ludology verdict: what failed and why.
**Produces:** `package.md` and a one-page "scene question": *what is this scene for, and what must the players feel,
decide and leave with?*

### Stage 1 · Pitch ($0.25 to $0.40)
**Goal:** choose the right idea before building anything.
- The writer pitches **three different scenes** that meet the contract, each in half a page: the situation, the dramatic
  question, what the players can *do*, where the fun is, how it ends, and what it risks.
- The Boss runs the ludology check on each (played or watched; real decisions; different characters change things
  differently; the situation answers back; six people, six reasons) and replies: pick one, merge two, or "none: here is
  why". One more turn if needed.
- *Her gate, optional:* for a scene she rates important, the three pitches go to her first.
**Produces:** one chosen pitch, with the reasons the others lost.

### Stage 2 · Play design ($0.60 to $1.20, two or three turns)
**Goal:** a situation that plays, not a script that is read.
- The writer builds the skeleton: beats; every person's agenda and what they do if nobody stops them (a clock); the
  choice points and their **two or three real branches**, which converge again on named landings; what each kind of
  character can contribute; the checks worth rolling (DCs from GM Core at the scene's level, groups and Lores as the
  Book writes them); failure that moves the scene on; Hero Point openings; which tracks it feeds.
- **The Boss play-tests it on paper**: six player personas (the bold one, the careful one, the talker, the quiet one, the
  rules-lawyer, the one who does something mad) each try the scene; the Boss reports dead ends, railroads, rolls that
  change nothing, a player left with nothing to do, and branches that never pay.
- The writer revises and answers each finding: **fixed / disagree, because… / question for her**.
**Produces:** a locked scene design, with every branch's landing named, inside her ten-lever page limit (automated tracks
don't count).

### Stage 3 · The cast ($0.30 to $0.50) *skippable for a scene with no new speaking person*
**Goal:** people who are themselves, here and in every other scene.
- The writer writes each speaking person's performance notes for this scene and five to eight sample lines, in their
  voice, at their knowledge state.
- The Boss checks each line against the voice card, the brief and the knowledge timeline (no early knowledge, no secret
  leaked, no person flattened: "people are not binary"), and sends back the misses.
**Produces:** approved performance notes, and the voice cards' new lines.

### Stage 4 · Draft ($0.40 to $0.70)
**Goal:** the whole scene, written to the design.
- Read-aloud at full length and true scale, by the writing guide; the GM's text (open, what each branch looks like,
  people, secrets, stage, landings); the writer's notes listing every invented detail.
**Produces:** the first full draft.

### Stage 5 · The table test (the Boss, free)
**Goal:** find what only playing would find.
- Facts and secrets against DEPTH.md and the Bible; continuity with the scene before and after.
- The ear: read aloud, READ-ALOUD's pass.
- **A simulated session**: the Boss runs the page as the GM, with the six personas as players, through at least two
  branches, and writes down where the GM had to improvise, where a player was idle, where the page was hard to find
  things in, and where the fun was.
- The ludology check again, on the draft rather than the plan.
**Produces:** a ranked findings list: *must fix, should fix, could fix*.

### Stage 6 · Argument rounds ($0.50 to $1.50, up to three turns)
**Goal:** bash it until it is solid.
- The findings go to the writer, who revises and answers each one (fixed / disagree with a reason / question). The Boss
  rules on each disagreement; real questions of story or taste go to her, briefed from the ground up.
- Stop when no *must fix* is left and the *should fix* list stops shrinking, or at the scene's budget cap.
**Produces:** the scene as the two of them can make it.

### Stage 7 · Polish and the GM's sheet ($0.20 to $0.40)
**Goal:** easy to run at the table.
- The writer's last pass for the ear, and a one-page GM sheet: the scene in a paragraph, each person in a line, the
  levers, the DCs, the branches and where they land.
- The Boss checks the Book can hold it (ten levers, tracks wired, check lines valid).
**Produces:** the finished scene and its sheet.

### Stage 8 · Her verdict, then in (free)
- She reads the GM sheet and the read-aloud. **Yes**, **notes** (one more argument round), or **again** (back to stage 1).
- On yes: a snapshot, the Plot Agent enters it into DEPTH.md word for word, the Bible is updated, the Book Agent makes the
  page, the QA rig plays it, it goes live and is sealed.

---

## The flow

```
 0 Dossier ──► 1 Pitch ──► [her gate, if important] ──► 2 Play design ⇄ paper play-test (2-3 turns)
                                                              │
                     ┌────────────────────────────────────────┘
                     ▼
              3 The cast ⇄ voice check ──► 4 Draft ──► 5 Table test ──► 6 Argument rounds ⇄ (up to 3)
                                                                              │
                                          ┌───────────────────────────────────┘
                                          ▼
                                   7 Polish + GM sheet ──► 8 Her verdict ──► DEPTH.md ► Bible ► Book ► rig ► live
                                                               │ notes: back to 6 · again: back to 1
```

## The budget, per scene

| Stage | Turns | Cost |
| --- | --- | --- |
| 1 Pitch | 1-2 | $0.25-0.40 |
| 2 Play design | 2-3 | $0.60-1.20 |
| 3 The cast | 1-2 | $0.30-0.50 |
| 4 Draft | 1 | $0.40-0.70 |
| 6 Argument | 1-3 | $0.50-1.50 |
| 7 Polish | 1 | $0.20-0.40 |
| **Total** | **7-12** | **about $2.25-4.70** |

A light scene (a short connective scene, a listening scene) skips stage 3, takes one design turn and one argument round:
about $1.50-2. A centrepiece takes the full run. Every scene has a hard cap, and the Boss stops and asks before passing it.

## How it serves her story

- **The contract comes first** in every stage: a scene that is fun but does not deliver what it must leave with fails.
- **Branches converge on named landings**, so the plot holds while play is free, and the choices are remembered (tracks,
  landings, the record) and paid later by name.
- **People act on their own agendas**, so the world answers back, and the Bible keeps them the same people throughout.
- **Her ideas are protected:** anything of hers a pitch would replace is shown to her before it goes.

## Her word, 2 December 2026: the process from now on

"Record that as the process that we use for scenes from now onwards." The first work when usage resets is building what
it needs (below).

- **The test cases are First Period and Second Period.** "I'm not precious about these scenes so they can be completely
  replaced with something completely new if the end result is that we teach the players about the world whilst they are
  getting to do something with their characters at the same time."
- **What must be kept** is what she told us directly: her ideas, and "the 'OH MY GOD' moments where two concepts combine
  and they produce a third fun concept for how things will fall out". Stage 0 gathers them (rants archive, S002, notes)
  and every pitch shows which of them it carries; everything else is free.
- **The Book arc, whole (the Arc Forge).** The same writer, given all of DEPTH.md, a research package and the guides,
  knowing roughly where Book One starts and how it must end, pitches **four ideas for how the whole of Book One plays
  out**: a story, an arc of its own, and support for the later Books. It is an expensive call by design (about $5 to $10
  for the whole plot cached and four pitches), with her yes on the spend. The Boss reads and play-tests each pitch, she
  picks or merges, and the chosen arc becomes the contracts the scene Forge then works to.

## Before it can run

1. `writer.mjs` grows into a general instrument the Boss can use however a job needs (her word: "expand how the API
   writer works quite a bit"): **conversation mode** (a thread per scene, a cached prefix, turns that carry only what is
   new); job types (pitch, design, cast, draft, argue, polish, arc); any set of files as context, the whole of DEPTH.md
   included; per-turn and per-job cost caps; and every turn saved (the streaming fix is already in).
2. The **Story Bible** built for Episode One (voice cards, knowledge timeline, threads, tone map).
3. The **play-test personas** written down once, so every table test is the same table.
4. A **pilot on one scene** (First Period, the scene that started this) to calibrate cost and quality before Book One.
