# Round 1: the brief every reader works from (C156)

*Written by the Boss Agent on 28 November 2026, from `story/IMPROVE.md`. Each reader's prompt names its part, its
letter and the snapshot of `DEPTH.md` it reads. Everything else is here.*

## What this is

Blank Inheritance is a Starfinder Second Edition campaign that Ingram (she/her) runs in Foundry VTT for six players.
Each player is a pilot with a machine, a Frame or a vehicle, and the party levels by milestone. `story/DEPTH.md` is the
one source of truth for the plot. Part One is the history. Part Two is the story: Episode 0, then Book One, which is
written to be run, then Books Two to Five, which are outlines kept light on purpose. Part Three is afterwards.

She asked for "a process of story improvement involving researching and iterative critiques in passes to get to the
best version" (C156). This is its first round. You are one reader on a panel, and you give notes, not prescriptions:
the pen stays with the Plot Agent, who answers each note. Your notes are worth what they change at the table.

## Your text

Read the snapshot named in your prompt, a copy of `DEPTH.md` at a named commit, so that nothing moves while you read.
Cite a place by its heading and a few of its words, never by a line number alone. Read your part whole.

## Research, before any note (keep it lean)

1. Read "Before you read" and "The whole plot on one page" at the top of the snapshot. Then read your part, whole.
2. Read her taste: `~/.claude/rants/taste/Blank Inheritance.md` (short; read it whole) and `story/HOW-WE-WRITE.md`
   (read it whole).
3. For the four to eight people who carry your part, run `node story/tools/plot.mjs brief <name>` from the repository
   root, and read each brief whole. People can lie, keep quiet and want things; "very honest" is not "never lies".
4. Her words on your part. Search, never read whole: her archive `~/.claude/rants/Blank Inheritance.md`,
   `story/sources/S002.md`, `story/ledger/notes.md`, the gem list `story/proposals/gems-2026-11-28.md`, and Kept for
   later in Part Three of the snapshot. Search by your episodes' and scenes' names and by your people's names.
5. The secrets your part names: `story/ledger/secrets.md`, searched by their ids, and when each comes out.
6. The Paizo references in `story/references/` only where a note needs a yardstick.

**Never open** `attic/`, `canon/`, `story/archive/`, the story files in `data/`, or the story documents in `design/`.
Old material is a possible pathogen (D76): it never corrects DEPTH.md. **The six player characters belong to their
players** (D75): never invent their names, classes or stories. **You are read-only:** write your two files and nothing
else, and never touch `story/ledger/reader*.json`.

## The five lenses

Every note carries one.

- **The players' journey.** What the six do, decide and feel here. Whether every player gets a moment, where the
  evening drags or rushes, and whether a choice pays off later, by name.
- **Logic.** Whether every event has a cause, and whether the dates, weekdays and hours hold. Whether the secrets come
  out in an order that works. The holes.
- **People.** Whether each person acts from their own story and wants something, whether the people in a scene spark
  off each other, and who knows what, when.
- **Her ideas and her taste.** Which of her ideas this part could carry, where it drifts from her tone, and whether an
  idea was replaced when it could have been added. Her rule: ideas are added, not swapped ("It doesn't have to be one
  or the other").
- **Clarity.** Anything ambiguous (to her, "the worse crime"), anything weird, and whether the GM's truth is plain.

## What is not a note

- **A choice marked "(On purpose."** It is deliberate, and the bracket says why. Note it only where the text breaks
  the reason given.
- **Her own lines.** Before calling a sentence weird, search S002 and the archive for it. Her lines stand.
- **What she has already decided.** Among the recent ones:
  - the Mind's Eye's long opening of exposition;
  - the Bell Street twist, with the Dawnflower as a source of truth about the past;
  - the Assembly as it is;
  - the Rock is black marble, like obsidian;
  - the Thursdays are the circle's evening, and the letter is struck on the 24th of Pharast;
  - the Lance stays home through Book One;
  - Cheliax's troopers are Baldwin's agents (Books Two to Four).
  You may note a hole inside a decision. Never argue the decision itself.
- **A test.** Narrative is judged by reading, never by code (C155). Never propose a check or a test.
- **A note the text already answers.** Attack every note before you keep it: look for the line that answers it. If
  you find one, drop the note, and list it under "Dropped" with the answering words.

## Wave 2

`reviews/feedback-wave-2-2026-11-28.md` is an outside reading of DEPTH.md for "LLM speech" (C152). Take its points
that fall in your part, if any. For each, say whether it is:
- mistaken (the line is hers);
- subjective;
- weird;
- or ambiguous.
For an ambiguous one, check that the sentence makes sense in the story, and write what it should say, plainly.
Part E takes the points about the front matter.

## Output 1: your notes

Write `reviews/improve/round-1/<letter>-<part>.md`:

1. **The three that matter most:** three sentences.
2. **The notes**, numbered `<letter>-1`, `<letter>-2` and so on. Give each:
   - a header line: `**<letter>-n · <lens> · <size>** · <heading> · "<a few quoted words>"`;
   - what is wrong, and why it matters at the table (two to five sentences);
   - one way it could be answered, and what that would ripple into;
   - its size:
     - **small:** a line or two, which the Plot Agent can just do;
     - **manageable:** a paragraph or part of a scene, still inside her story;
     - **hers:** it would change her story, so it is a question for her.
3. **Dropped:** one line each, with the words that answered it.
4. **Wave 2:** your verdicts.

Aim for the notes that matter, fifteen to thirty of them, not a hundred. Depth beats count.

## Output 2: the players' view of your part

Write `reviews/improve/players-view/<letter>-<part>.md`, the raw material for the players' document (C156).

- Go scene by scene, in play order: what the six do, decide and experience, and what they can carry out of it.
- Write in the plain present tense, from the players' side of the table.
- Leave out the history, and leave out the GM's secrets unless the players learn them there. If they do, say that
  they learn it.
- Mark **[thin]** where the players have little to do or decide.
- Mark **[open]** where the text leaves something undecided.
- Keep it to 1,000 to 2,000 words.

## When you finish

Reply in five lines:
- the three that matter most;
- how many notes, by size;
- anything that blocked you.
