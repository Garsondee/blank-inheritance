# The GM's notepad: end-of-session notes, and End the session

*Design, 25 November 2026, the Book Agent (bd bi-lfb.13). Built the same day.*

Ingram, 25 November 2026 (C117):

> I need a GM only macro button which is for bringing up a big notepad for me to record lots of information in for you.
> Just a text box which is large and probably a button to let me end the session once I take all the notes at the end
> about what players are wanting to do next and their thoughts. This is probably the best way for me to take end of
> session notes.

Scene Close asks about one scene. Nothing covered the end of an evening until this.

## The way in

- **Inside the GM Book, as a drawer: Notes.** It sits on the Book's header beside Stage, Episode, Bring on, Trackers and
  Record. Her screens open inside the Book (Stagecraft, Admin), and a drawer is not a modal window, which the Book never
  opens (design/gm-book.md §3, PAT-4).
- **A GM-only macro: "Session notes".** It opens the Book on that drawer, as she asked.
  - Created at a GM's login if it is missing, like the Admin macro.
  - Owned by the GM alone, so players never see it.
  - Put once into the first free slot of the GM's own hotbar (her first page), so it is there as a button. If the bar
    is full, it waits in the Macro Directory for her to drag.

## The notepad

- **One large text box,** big and plain: 18 px text, line height 1.6, the drawer's full height.
- **A quiet prompt** as its placeholder: "What do they want to do next? What did they think? Anything for Claude." It is
  a box, not a form.
- **Saved as she types.** About 0.6 seconds after she stops, and again when she leaves the box, the text is written to
  a world setting, `sessionNotes`, so it is on the server: a reload, a crash or another browser shows every word.
  - A small line under the box says "Saved 21:14" or "Saving…".
  - The setting is GM data, like the Book's own state: no player screen shows it.
- **A re-render never costs a word.** The Book redraws often (every tick, every roll). The text she is typing is held in
  the drawer while she types, and her place in it (focus and selection) is put back after each redraw.
- **The evening** begins with the first word she types. It is named by its date ("2026-11-25"), or "2026-11-25-2" for a
  second evening that day.

## End the session

- **A one-way button,** armed by the first press and done by the second, as every one-way action in the Book is (PAT-4):
  "Press again: end the session and save these notes for Claude".
- **What it does:**
  - It stamps the end of the evening.
  - It saves her notes with the evening's record as one file in the module's storage, `session-notes-<id>.json`. The
    record holds what went live, every tick and ending, and every roll, each only from while the evening ran:
    the session log's lines, and the Book's ticks, endings and results.
  - It tells her, in the drawer, in plain words: "Saved for Claude: the evening of 25 November, ended 22:41. Claude
    brings these notes home before planning the next evening."
- **What it never does:** it changes nothing in the world, and resets nothing. No scene moves, no state is cleared, and
  the session log goes on. The box is empty for the next evening, and the ended evening's notes stay in the setting (the
  last twenty) as well as in their file.
- **Before she presses it,** the same file is already written about two seconds after each save, marked not yet ended.
  So even an evening that never presses End reaches home.

## Home

- **`npm run notes`** brings each evening's notes from the live server's storage into the repo, read-only against the
  server, the way `npm run book:edits` brings her page edits. `-- --rig` reads the playtest rig, and `-- --from <dir>`
  any folder.
- **For each evening** it writes `harvest/session-notes/<id>.json` (the record as saved) and
  `harvest/session-notes/<id>.md`, which is the file to read first when planning the next evening:
  - her notes, word for word;
  - when it began and ended;
  - what went live, ticked and ended, and the rolls, in order.
  An evening still open is brought home too, and marked as open. It is brought again until it has ended.
- **Her words go to the rants archive,** word for word, as all her words do: once an evening has ended, the command
  appends her notes, under a dated heading, to `~/.claude/rants/Blank Inheritance.md`, once (it is not appended again).
  `--no-rants` skips this.

## Where it lives

- `scripts/core/session-notes.mjs`: the pure half (the store, an evening's id, End, the file, the readable page).
- `scripts/foundry/session-notes.mjs`: the setting, saving, the export, the macro.
- The drawer in `scripts/foundry/book.mjs` and `templates/book/book.hbs`.
- `tools/session-notes/home.mjs`: the command.
- `sessionNotes` is on `KEPT_SETTINGS` (core/admin.mjs): a reset never clears her notes.
- Tests: `test/session-notes.test.mjs`.
