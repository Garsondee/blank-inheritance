# The session cycle and the Debrief

Ingram, 2026-11-01 (D119): *"This is where the engine of our cooperation has to work, you have to help me feel prepared
for the next session so that I can have fun being a GM."*

Sessions run on Mondays, online with voice. Between two Mondays the work goes round one loop. This document maps each
step of her loop to what the project already has, says what was built for it on 2026-11-01, and lists what is still
missing. Her words are in `attic/canon/decisions/D119.md`.

## 1. The loop, step by step

| | Her step (D119) | What carries it | State |
|---|---|---|---|
| a | Brainstorm fun ideas; sketch whole arcs | `/narrative`, `/lore`, `attic/canon/ideas/`, the Timeline | built |
| b | Outline scenes together; Claude adds the depth | `/plot`, the GM Book pages (`attic/canon/book/`), `design/gm-book.md` | built |
| c | She reads each scene: approve, or ask for changes. No changes left = **Ink** (a flag in the sand, still editable) | Seal this page (D097), the Timeline's ink/pencil | built |
| d | Claude keeps the context fresh and becomes a co-GM who writes ahead | The Core, `story research` / `ripple`, **the reports** | reports built 2026-11-01 |
| e | Systems that build the content in Foundry and save her setup time | `npm run book`, deploy/autosync, Location Editor, NPC generator | built; see §5 |
| f | Stagecraft stages; combats that serve the plot (the centipedes the rare exception, still with a little plot) | `module/stagecraft/`, encounters in canon | built |
| g | Prepare and drill; think through how it could derail | `/episode-confidence`, the playtest rig | built; see §5 |
| h | Run the session; improvise a new scene at a new place if needed | the GM Book's **New scene** ([improvised-scenes.md](improvised-scenes.md)) | built 2026-11-01 |
| h | Debrief: questions until both understand what must be remembered | **`/debrief`** (§3, §4) | built 2026-11-01 |

## 2. Recording the table

She won't usually give a transcript; her account after the session is the record, the same night and over the
following days. Recording is still possible later: Discord recorders such as Craig save **one audio track per speaker**,
so transcription never has to tell seven voices apart in one mixed channel. Run on each track, speech-to-text is accurate
and can run on her own GPU for nothing. It is only worth asking the players about if her account turns out to miss things
that matter. Nothing in the debrief depends on it: a transcript would be one more piece of evidence in step 1.

## 3. What comes home from the server

`tools/module-sync/sync-harvest.mjs` pulls the module's `storage/` into `harvest/` (`harvest/README.md`):

- `sessions/<date>.json`: the GM's log: every scene going live and closing (with its landing), papers given,
  objectives, clocks, haunt events, and anything she typed.
- `chat-<date>.json`: the chat log, with rolls.
- **`book-state-<date>.json` (new):** the GM Book's state (flags, each player's answers, landings, results, attitudes,
  clocks, met), written by `foundry/book.mjs` two seconds after every change (`core/book/state.mjs#bookStateExport`).
  Before this, the state lived only in a world setting and never came home.
- `haunts/`, `objectives/`, the Book's edits: brought home by their own commands.

Nothing pulls automatically after a session: the debrief pulls when she invokes it, which is the moment it is needed.

## 4. The Debrief

`/debrief` (`.claude/commands/debrief.md`) is the routine; `tools/debrief/debrief.mjs` is its tool.

1. **Bring it home:** `debrief.mjs start` pulls the harvest, writes a **digest** of the evening
   (`harvest/debrief/<date>.md`: scenes in order with how they landed, her typed notes, flags, answers, attitudes,
   clocks, rolls, and a list of what the harvest can't know), and the first time, a **draft report**.
2. **Ask in rounds:** at most ten questions a round, in play order, each with its context; short the first night,
   deeper the next day, through the week only what the next session needs.
3. **Write it down:** her words verbatim in the report; the summary in plain sentences; anything unclear stays a
   question, never a guess.
4. **File what is Finished** (the Core's fourth state): a fact from play is ink (`status: decided`) citing the report
   and carrying `finished: Rnnn`, and is listed in the report's `## Finished`. `story check` refuses one from a report
   with none of her words, or one the report doesn't list.
5. **Ripples:** the forces react (30 minutes, 24 hours, a week), what the Watcher saw, attitudes, choices paid off by
   name, what the plan needs now.
6. **Prepare:** the report's **For next session** list, each item a Beads card labelled `prep`.

### The report

`attic/canon/reports/Rnnn.md` (`attic/tools/story/reports.mjs`): a head (`session`, `played`, `episodes`, `scenes`, `players`,
`state: draft | confirmed`) and sections: At a glance · What happened (one `###` per scene) · The players · Choices ·
What worked · What didn't · Ingram · Finished · Ripples · For next session · Questions still open. A report is to play
what a decision record is to the plan: her words in it make what is filed from it ink. It is `confirmed` only on her word.

### On the Timeline

The **Reports** tab lists every report, newest first, and opens one to read whole (drafts are counted on the tab). A
scene a report covers is marked **played** on the Timeline. The page reads; she corrects a report by telling Claude.

## 5. What is still missing

- ~~The improvised scene tool~~: built 2026-11-01 (design/improvised-scenes.md), and the Map Finder with it
  (design/map-finder.md) for Claude to make any new place official.
- **Session X** (`attic/canon/ideas/session-x.md`): a fun, simple test session in Kurose for her and two playtesters, that
  exercises every system and is debriefed like a real one. The debrief's first real run. Beads card.
- ~~The roll interpreter~~: reads the GM Book since 2026-11-01 (`liveSceneAt`, `bookSkillsByScene`): each roll is
  checked against the page that was live when it was made.
- **A drill of the debrief itself** before Session X. Done in part on 2026-11-01: the Book's state lands in the rig's
  storage/ and `debrief.mjs evidence --harvest <rig storage>` reads the evening. Still to drill: a choice, a roll and a
  closed scene in one evening, debriefed end to end.
