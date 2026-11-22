---
description: Debrief an evening at the table with Ingram: bring the session home, ask until we both understand what happened, write the report, file what is now Finished, and turn it into the next session's preparation
argument-hint: "[session number or x] [date, if not the latest]"
---

# Debrief — `$ARGUMENTS`

The design is `design/session-cycle.md` (D119). Ingram plays online with voice, with no transcript: **her words are the record.**
The harvest gives the skeleton (which scenes went live, how they landed, what the Book flagged, the rolls); only she can
say what it meant. The debrief starts the same night and carries on over the week. Its goal is the next Monday: she
should feel prepared and have fun as GM.

Run it again on any later day: it finds the evening's report and continues it.

## 0. Read first

- `canon/core.md`, the whole of it.
- `node tools/debrief/debrief.mjs status`: every report, what is still open, evenings with no report.
- The last confirmed report's **For next session** and **Questions still open**: what we said we'd watch for.

## 1. Bring the evening home

- `node tools/debrief/debrief.mjs start --session <n|x> [--date YYYY-MM-DD]`. It pulls the harvest from the server,
  writes the digest (`harvest/debrief/<date>.md`) and, the first time, a draft report (`canon/reports/Rnnn.md`).
  On a later day, run it with `--no-pull` unless she has played again or edited in Foundry.
- `start` also files every page made at the table (`book-improv-*.json`) as `canon/book/improvised/<id>.md`; the digest's
  **Made at the table** lists each with its place and people (design/improvised-scenes.md). A building the Book picked is made
  official with `/find-place`'s `places adopt <building>`; a place left for later is found with `places find`.
- Also bring home what the table changed: `npm run haunts`, `npm run objectives`, `npm run book:edits`.
- `node tools/module-sync/review-harvest.mjs --date <date>` names the Book page each roll was made on, and flags a roll
  that is not one of that page's checks.
- Read the digest whole. Tell her in three or four lines what came home and what didn't (a scene never closed, no Book
  state, no notes typed): that sets the first questions.

## 2. Ask, in rounds

Ask in chat, numbered so she can answer in shorthand. **At most ten questions a round, the most important first**, in
play order. Each question carries its context: the scene, what the Book recorded, what was planned. Never ask what the
harvest already answers. Ask about:

1. **What happened that the Book can't know:** an improvised scene or place, a ruling, a player's idea she said yes to,
   a scene skipped or cut short.
2. **Each choice and why:** every flag and answer in the digest; the reason a player gave counts more than the choice.
3. **Each character's moment:** what each player did, wanted and enjoyed. Don't guess names: ask who played whom.
4. **What the players now believe:** their theories, who they trust or suspect, what they think they know.
5. **What they set in motion:** promises made, people angered or befriended, things they want next.
6. **What worked and what didn't:** pacing, the fights, Stagecraft, the Book and the other tools, any lag or confusion.

The first night, keep it short: one round on what happened. The next day, go deeper. Over the week, ask only what the
next session needs.

## 3. Write it down, every round

- **Her words, verbatim**, in the report's `## Ingram`, under `### YYYY-MM-DD · <the round>`, typos kept. Add one line
  to `canon/sources/S002.md` pointing at the report ("Debrief round, filed in Rnnn"), not a second copy.
- Rewrite the summary sections (**At a glance**, **What happened** scene by scene, **The players**, **Choices**,
  **What worked**, **What didn't**) in plain sentences (D115). Every line must be something she said or the harvest
  shows. Anything unclear becomes a question under **Questions still open**, never a guess.
- When she corrects the report, quote her correction under `## Ingram`, fix the words, and say what changed.

## 4. File what is now Finished

What happened at the table is canon's fourth state, **Finished** (the Core). For each thing the story must remember:

- A **fact** in the right `canon/world/<entity>.md`, above `## Pencil`: `status: decided`, `source: Rnnn`,
  `finished: Rnnn`, with `known`/`told` as for any fact; list it under the report's `## Finished`. Use
  `tools/story/edit.mjs`. Only from her words: a report with none of them can't make anything Finished (`story check`).
- A pencil or planned fact the table made true: ink it the same way (`finished: Rnnn`). One that play made impossible:
  say so in **Ripples** and propose the cut or change to her; never cut it on your own.
- A new person or place met in play gets its own world file, like any other (`/lore`'s rules).
- `node tools/story/story.mjs check` must show 0 errors.

## 5. Ripples: what the evening changes

- **The forces react** (R40-R42): for each force the evening touched, what it does in 30 minutes, 24 hours and a week.
- **What the Watcher saw**, and what it will do with it.
- **Attitudes**: where each person they met stands now (the harvest's haunts and the Book's attitudes, plus her words).
- **Choices paid off by name**: find the later pages and scenes that should name what they chose
  (`story research`, `story ripple <id>`), and list each one to change.
- **The plan:** if they went somewhere the plan didn't expect, say what the next session needs instead. Propose any Core
  change to her: her lines are hers.

## 6. Prepare the next session

- **For next session**, as `- [ ]` items: scenes to adjust, scenes to write because they went elsewhere, places to set up
  in Foundry, drills (how could it derail?). Make each a Beads card (`bd create`, label `prep`, `discovered-from` the
  Episode's card where there is one); tick the item when its card closes.
- Then work the list with her through the week: outlines together, Claude adds the depth, she reads, Ink when she has
  no more changes.

## 7. Close

- `state: confirmed` only when she says she has nothing left to correct.
- `node tools/story/story.mjs build`, `node --test test/debrief.test.mjs test/canon.test.mjs`.
- Republish the Plot Timeline copy so the report is in the same interface as the rest of the story:
  `npm run timeline -- export`, `Artifact read` the published URL, publish `tools/timeline/out/index.html` with every file
  in `tools/timeline/out`, then `node tools/timeline/serve.mjs published <url>`.
