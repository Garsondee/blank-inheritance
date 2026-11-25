# The Book follows the table: ticks, a stage that moves with them, and every roll recorded

*A plan, 25 November 2026, by the Stagecraft and Scene Agent, for the Boss and the Book Agent. Not built yet.*

Ingram, 25 November 2026 (her words, from the rants archive):

> Do we have an automatic thing that happens when I move from section to section of the Book (scene runner) that means
> the animations change as the scene progresses? If not that would be a lot of fun and would add a lot visually, but it
> would ideally have to be done automatically. I need a tickbox for each section of the Book (scene runner) so that I can
> tick things off as I present them to the group. Do we also have a way to record crit success, success, neutral, fails
> and crit fails for any skill tasks that happen in scenes? Because if I can record that during skill checks (or much
> better, we make it an automatic system too) then you will be able to see a much better record of session and
> understand what happened better hopefully.

Asked whether to plan all three, she chose "Yes, plan all three".

## What there is today

- **The stage.** A page's `## Stage` lists cues, `- <cue id> [@lever]: what happens`. A cue on a fight card fires when
  the fight is set up. Every other cue is a button the GM presses in the Open (`foundry/book.mjs#onStageCue`). The
  Book's Open / Play / Land tabs are this screen's own state, and fire nothing.
- **Ticks.** None. Levers keep their results and their "It happened" marks, but there is no general "I have presented
  this".
- **Rolls.**
  - A check asked through a lever's "Ask for the roll" is recorded when its console closes (`core/book/state.mjs#recordResult`:
    who, the degree, when), and the GM can mark a result by hand.
  - A roll a player makes from their own sheet is tied to nothing.
  - "Neutral" has no place. SF2E has four degrees; the Book's "It happened" mark is the nearest thing.

## 1. A tickbox on every section (the Book Agent)

- **Where the boxes are.** A box at the head of each section the GM presents: the Open's read-aloud and its "Then say",
  each lever's card, each person, and the Land's landings. A ticked section dims a little, so what is left stands out.
- **Where it is kept.** In the Book's shared state, per page and section (`ticks[pageId][sectionKey] = at`). A reload
  keeps it, the episode reset clears it, and each tick goes into the session log ("Ticked: Behind the screen, 21:14").
- **Who.** The GM only. Players never see the boxes.
- **Section keys** (the Book Agent, 25 November). The parser already gives each section a stable id, and the key carries
  its kind, because ids of two kinds can collide on one page: `open:read-1` … `open:read-n` (each read-aloud block),
  `open:say`, `lever:<id>`, `person:<id>`, `landing:<id>`.
- **Two traps.**
  - `normalizeBookState` keeps only the keys `emptyBookState` has, so `ticks` (and `rolls`, for part 3) must be added
    there, or a reload drops them.
  - A read block's "Mark as read" (`markRead`, `state.read`) puts it into The Story So Far for the players. A tick has
    no such consequence, so the two stay separate.

## 1b. A tick that can end several ways asks what the players did (the Book Agent, bi-a67.73)

Ingram, 25 November 2026 (C117): "We could also make it so that some of the check boxes for the Book automatically
bring up a dialogue to let me record what the players did if that checkbox could end in multiple ways." The Boss's
calls, the same day: only sections the page gives two or more endings ask, and a press records through the card's own
buttons (one record, one truth).

- **Which ticks ask** (core/book/endings.mjs `asksForEnding`, read from the page, never guessed). A lever's card, when
  its page names two or more endings:
  - a check's outcomes (critical success, success, failure, critical failure: those the card writes);
  - a choice's options, or a fight's endings.
- **Which never ask.**
  - A read-aloud, Then say, a person or a landing.
  - A lever with one ending or none.
  - A per-player question (`each: yes`, or a check every recruit rolls): its own picks panel asks each player, and one
    press cannot say what six people each did.
  - A lever the Book already has an answer for (a result or picks recorded, or a note): it is answered.
  - Unticking.
  - On the live pages today, only Mordant's Known by asks.
- **The question, in place.** The ticked card opens a strip, "How did it end?", under its head. It is in place and never
  a modal window, because the Book never opens one (design/gm-book.md §3, PAT-4: the old Runner's modals stacked four deep,
  G7). On it: one big button per ending, in the page's own words, and "Something else" with a line for a note.
  - One press records it, and the strip goes. "Just the tick", or Escape, records nothing more: the tick is made before
    the strip opens, so it never blocks the tick (Scene Close's lesson, core/scene-close.mjs).
  - Nothing is a default: a stray Enter records no ending. Enter in the note is "Something else".
  - Reading another page, or unticking the section, closes the strip.
  - Big and plain: 18 px and up, with room between the buttons.
- **The record.** A named ending goes through exactly the path of the card's own buttons:
  - a degree goes to `recordResult` (who: the table), as the card's "Success" button does;
  - an option goes to `recordPicks` as the table's answer, as the option's pick button does.
  - So its effects fire as they would from the card, and the card's Undo, or the pick pressed again, takes it back the
    same way. The dialogue adds no one-way door.
  - "Something else" fires nothing. Its note is kept in `endings[page][sectionKey] = { note, at }` (on `emptyBookState`,
    so a reload keeps it). Unticking the section clears the note, and closing a haunt's night drops it with the ticks.
- **The log.** One line in the session log, after the tick's own line: "Ended: What the island knows of him · Success."
  or "Ended: What the island knows of him · Something else: <her note>." The Book's own record (`events`) gets the
  card's usual line from `recordResult` or `recordPicks`, so the debrief reads it in order with the ticks.

## 2. The stage moves with the Book, by itself (the Stagecraft and Scene Agent; the cue syntax with the Book Agent)

A page's `## Stage` cue gains anchors that the Book's own progress fires, with no press:

- `@open`, `@play`, `@land`: fired the first time the GM opens that tab while the page is live.
- `@<section id>`: fired when that section is ticked, written as the bare id (`@ask-mordant`, `@read-2`). `validate.mjs`
  resolves it against the page, and refuses an id no section has, or two do. `open`, `play` and `land` are reserved, and
  no section may take one as its id. The existing `@lever` keeps its meaning on a fight card.
- **Unticking fires nothing.** The GM's "Places" puts the stage back if wanted.
- **Once, by the acting GM**, through the same hook as today (`blankInheritance.triggerFired`), so the bridge answers it
  unchanged and the session log says what moved.

**What a cue can change** (`stagecraft/stages.json`, `onTrigger` → a moment):

- places and facing (today);
- who comes on and who goes off (the page's `comes on:` / `goes off:`, today);
- and, new, **each person's routine and emote**: a moment's `life` gives someone a new routine (the clerk starts pacing,
  Section Eight grow restless), and its `emotes` a reaction. Played through Stagecraft's own `api.blocking.setLife` and
  `api.cards.setEmote`, so nothing new is drawn.

So as Ingram ticks her way down a page, the cards' life changes with the story. Every live stage then gets its own
section moments, by her standing order ("give plenty of life to the scenes"), starting with Intake Medicals and
working back through The Road In and the Mind's Eye.

## 3. Every roll recorded, automatically (the Book Agent, or the Stagecraft and Scene Agent if the Boss prefers)

- **Catching them.** On the acting GM's screen, every skill check, Perception check and saving throw made while a page
  is live is caught from its chat message (`flags.pf2e.context`: the type, the skill, the DC when there is one, and the
  `outcome`, the degree the system worked out; the check console already reads the outcome this way).
- **Recording them.** Each is written into the live page's record as a roll: who, what, against what, and which of the
  four degrees. It is filed under the last section ticked, else under the page.
- **No double counting.** A roll the console already records (asked through "Ask for the roll") is left to it.
- **"Neutral".** For something that comes off with no roll, the GM's "It happened" mark is the neutral. Shown beside
  the four degrees in the record.
- **For Claude.** No new command is needed (the Book Agent, 25 November).
  - `foundry/book.mjs#exportBookStateSoon` writes `storage/book-state-<day>.json` two seconds after every change.
  - `tools/module-sync/sync-harvest.mjs` brings `storage/` home.
  - `npm run debrief -- start` digests the evening (design/session-cycle.md §3). The debrief already lists every chat
    roll with its degree (`tools/debrief/core.mjs`), but can't say which page or section it belonged to.
  - So part 3's value is that tie, and the ticks in order. Its job includes teaching `tools/debrief/core.mjs` to print
    each page's ticks and rolls in order, and to stop listing those rolls a second time from the chat log.

## Order, tests and size

1. **Ticks** (Book Agent): pure state with unit tests, the boxes, the log line, and the reset. About half a day.
2. **The stage following the ticks and tabs** (Stagecraft and Scene Agent): the cue anchors, parse and validate (with
   the Book Agent), firing from the Book's state, moments that set routines and emotes, the bridge's tests, and a bench
   and rig check (tick a section, watch the cards change on a player's screen). About a day.
3. **The roll catcher**: a pure classifier of a chat message's check context, with tests against sf2e's own source; the
   hook; the page's record; a rig check (a player rolls Athletics from their sheet, and the record has it). About half
   a day.
4. **Then the content**: section moments for every live stage, a scene at a time, with the life pass.

Each lands on its own, tested, and goes to the Boss to commit. QA proves 1 to 3 in the rig after the last of them.
