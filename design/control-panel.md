# Launch Control: Ingram's control panel (a Claude Code mod)

*Designed 2026-10-19 from Ingram's `/goal`: "a control panel interface that is perfectly suited to the tasks I've been trying to do up to this point", worked on "with your assistance", reading the Timeline and the scene files "directly or as closely as possible", and working with Beads. Tracked as bd epic `bi-2tu`. This is the plan; the build status is in section 12.*

It is a **mod**: a plugin whose JavaScript runs inside Claude Code and can draw a live pane beside our conversation. It lives in this repo, so it is versioned, tested and shared like everything else:

- `claude-mods/launch-control/`: the mod itself (the pane, the band above the prompt, the slash commands, the tools I can call). Thin: it draws and it clicks.
- `tools/launch-control/`: the engine it asks. Plain Node, zero dependencies, tested with `node --test`. It reads canon, the Timeline, the Sign-Off board, Beads, git and the deploy record, and answers with one JSON document.
- `harvest/launch-control/`: the small amount of state that is hers and ours (today's three, read receipts, parked thoughts, decision briefs). Written only through the engine.

The name is the repo's own vocabulary ("the launch board", Gate A / Gate B). It is not "the Desk": that word already means the Foundry Approvals Desk here.

---

## 1. Why: what she said, and what the panel does about it

These are Ingram's words from the session transcripts (dates are when she said them). The right-hand column is the feature that answers each.

| What she told us | What Launch Control does |
|---|---|
| "I have no idea what DONE looks or feels like." (2026-10-18) | **The Ladder** (section 4): every scene shows the same eight rungs, each plain yes/no, and the one thing missing. "Table-ready" means the rungs she chose are lit and nothing has changed since she read it. The definition is hers to set (card `bi-bm3.1`, her P0). |
| "I start a session and come across a badly written scene... then that scene leads into another scene which doesn't work... nothing can accidentally happen in a scene which ruins a later scene." (2026-10-18) | **Seams**: every hand-off between scenes is checked (routing, time of day, the facts a scene relies on, the travel cut) and drawn as a chain. **Drift**: if a scene she read changes afterwards, it says so, with the lines that changed. |
| "I'll get trapped rushing every week to produce new content... burned out before... a second job." (2026-10-18) | **Runway and buffer**: her own minutes remaining (honest estimates, not card counts), "sessions of content ahead of the table", and **Today's three**, a plan with a finish line so there is a point where she is done. |
| "Often you will ask my opinion on a decision narratively but you won't give me enough context." (2026-10-17) | **Briefs**: I can put a decision in front of her only as a brief with the full context fields (where it sits, what is fixed, why now, each option played out short to long, how it survives players going elsewhere, a recommendation). The pane draws it; her answer comes back verbatim. |
| "Run just one at a time. You blew through the credit limit." (2026-10-07) "You've been at this for five hours. Report." (2026-10-06) | **Claude strip**: what I am doing, for how long, how many tool calls, how much of her usage is gone, and a **Stop and report** button. One lane, always visible. |
| "This session is being continued from a previous conversation that ran out of context." (about twenty times) | **Shared working memory**: focus, Today's three, briefs and parked thoughts live in the repo and in the pane, not in the chat. I read them at the start of any session with one call. |
| "Could you remind me where the scene content... is kept?" (2026-10-14) "keep this sprawling project from getting uncontrollable." (2026-10-07) | **Home line on everything**: each item says where it lives and has a button that opens that place (the Timeline at that id, the file, the Foundry scene, the card). Plus **Find**. |
| "Can you please confirm that the repo is fully updated." (2026-10-14) "Continue - the PC died." (2026-10-04) | **Safe lights**: files not committed, commits not pushed, server in step with the tree, her Scene Runner edits home, the board backed up. One glance, no questions. |
| "Bring the number down to a more manageable amount." (2026-10-07) 155 merges, 45 cards, 55 told-unused. | **Queue**: only what needs her, grouped by kind with minutes against each, the thing it unblocks, snooze, and one **Next move**. Counts never appear without the time they cost. |
| The Timeline critique (2026-10-12): "the dots are useless", "too many rows", "overlapping makes no sense". | The Timeline stays the gold standard (D079). Launch Control does not copy it; it **points at it** (`/api/point`), shows what she has open there, and carries a small progress strip of its own. |
| "Ask me four questions at a time." (2026-10-18) | Briefs have a **questions** kind: four boxes, one submit, answers recorded verbatim in her rants file by me. |

Her two stated fears (2026-10-18) are the brief for the whole thing: **(a)** a bad scene or a bad seam exposed at the table, with no idea what done looks like; **(b)** the weekly treadmill of feeding the table. Everything on the Home screen answers one of those two or the question "is anything unsafe?".

## 2. What a mod can do (the research)

Source: the Claude Code mods documentation (`code.claude.com/docs/en/plugins/mods/*`) and the declaration file the engine wrote for this build (2.1.299). Mods are early access; the declarations are the authority.

- **A pane** (`$.ui.open`) is a framed region docked beside the transcript (inline above the prompt when narrow), with tabs when several are open. It is drawn by a `ui.render` hook returning an element tree.
- **Elements on the Desktop app**: `Box` (flex layout, gaps, padding, borders, background colour), `Text` (colour, size from caption to title, weight, mono, tabular digits), `Button` (can hold styled `Text`, so a list row is one press), `Input`, `Select`, `Link`, `Markdown` (tables, lists, fences), `Code`, `Svg` (vector graphics: charts, rings, strips) and `Client` (a second module with pointer events). Colours follow the person's theme by key (`success`, `error`, `warning`, `claude`, `inactive`, `subtle`).
- **The band above the prompt** (`AbovePrompt`), **status line**, **toast**, **slash commands** (`/launch`, run with no model turn, even mid-turn), **tools the model can call** (`$.tool.register`, listed as `mcp__launch-control__<name>`), **prompts submitted by code** (`$.prompt.submit`), **context added to a prompt** (`prompt.submit` with `context`), **timers**, **files**, **processes**, **HTTP to localhost**, **a persistent store**, **session usage** (`$.session.usage()` gives the usage windows and context fill) and **aborting a turn** (`$.turn.abort`).
- **Limits that shape the design**: a redraw is throttled to 10 a second; a hook has 10 seconds of its own time per event (a process call does not count); a process call defaults to 30 seconds; a tree draws its first 100,000 characters; an `Svg` is an image (it cannot be clicked, so buttons sit beside it); a `Link` in the Desktop app opens only `https:` or `http://localhost` addresses; the mod has no DOM and no Node, so every file and process goes through `$`.
- **Trust**: a mod runs with her permissions and is not sandboxed. This one reads the repo, runs `node` and `bd` and talks to localhost, and its writes are limited as in section 9.
- **Where it runs**: the Code tab of the Desktop app (this is where she works), the terminal, and the VS Code extension. It does not run in a WSL session or in a cloud session.

## 3. The shape

```
claude-mods/launch-control/   the mod: hooks/register.tsx wires events; hooks/ui/*.tsx draws screens
        |  $.process.run(["node", "tools/launch-control/lc.mjs", ...])      $.http.fetch("http://localhost:4193/api/...")
        v
tools/launch-control/         the engine: sources/* read the world; core/* decides; lc.mjs is the command line
        |  reads
        v
canon/ (plan, scenes, reread, decisions)   data/ (scene briefs, sign-off)   bd (Beads)   git   deploy record   the Timeline server
        ^
        |  writes, and only here
harvest/launch-control/state.json   today's three, read receipts, parked thoughts, briefs, snoozes
```

Rules that keep it honest:

1. **The engine decides, the mod draws.** Every number on screen comes from `lc.mjs snapshot`, so I can print the same numbers in the chat and a test can pin them.
2. **Canon is never written by the panel.** A button that would change the story hands me the request with full context (a framed prompt) and I file it by the filing rules (`/lore`, `story ink`). Her typed words are passed on verbatim, flagged as hers.
3. **Beads is written only by explicit, labelled actions** (claim, close, comment, defer, create), each as the person who pressed (`Ingram Blakelock`).
4. **Nothing is a second source of truth.** The Ladder is a view over canon's states, the Sign-Off board, the re-read, Beads labels and the read receipt. When they disagree, the panel shows the disagreement.

## 4. The Ladder: what DONE looks like (a proposal for her to accept or change)

Scene state in canon is `unwritten`, `old-draft`, `awaiting-read` or `approved`. That says who is waiting, not whether the scene is *good to run*. Launch Control lays the existing signals into one ladder, the same eight rungs for every scene, each a plain answer:

| # | Rung | Answered by | Lit when |
|---|---|---|---|
| 1 | **Written** | the plan row's state | the scene is rebuilt in canon (not `unwritten`, not `old-draft`) |
| 2 | **Re-read** | `canon/scenes/<id>.reread.md` against `canon/reread.md` | a re-read exists and is against the current question set |
| 3 | **Checks** | the Sign-Off board's mechanical checks | no required check failing |
| 4 | **Placed** | the Sign-Off board and `scene-set.json` | sited on the map (or off it on purpose) |
| 5 | **Seams** | the plan's After/Next links, travel legs, and `story check` notes naming the scene | it has an entrance and an exit, its travel cut is not silent, and no fact it relies on is "told later" |
| 6 | **Run** | a playtest or confidence run that played it in Foundry | played at least once since it last changed |
| 7 | **Read** | her read receipt, or canon `approved` | she read this version |
| 8 | **Unchanged** | the receipt's content hash against the scene now | nothing has changed since she read it |

**Table-ready = the rungs she requires are all lit.** The proposed default requires 1, 2, 3, 4, 5, 7, 8 (6 is "recommended for plot and fight scenes, once, before Session 1"). Changing that set is her decision (`bi-bm3.1`): the panel stores the choice in `harvest/launch-control/config.json`, shows the effect of each option ("with Run required, Session 1 is 3 weeks further off"), and I file her decision in canon the usual way. Until she decides, the panel says plainly that the definition is a proposal.

**Seams** are drawn as a chain in play order, with branches and groups as the plan has them (`After`, `Branch`, `Group`). Each link is green (checked), amber (a note) or red (a break), and a tap shows the reason in a sentence.

**Drift** is the guard for her nervousness about editing and re-editing: when she presses **Mark read**, the engine stores a hash and the flattened text of that version. Any later change turns rung 8 amber and **Changes since you read** shows the lines (added, removed) in a few seconds' reading instead of a re-read.

## 5. The screens

One pane, titled **Launch Control**, with six tabs. It draws to the width it is given (about 40 to 120 columns) and the whole pane scrolls.

```
 Launch Control                                      updated 12s ago  [Refresh]
 [Home] [Queue 45] [Scenes] [Plot] [Board] [Notes]
```

**Home** (opens here)
- *Clock*: Session 0 and Session 1 as countdown chips with dates, and a runway strip (today, Session 0, Session 1) with the work still to do drawn along it.
- *Next move*: one card. The title, why it is first ("it decides how far away Session 1 is, and 13 scene reads wait behind it"), the minutes it takes, and buttons: **Open**, **Brief me**, **Later**.
- *Today's three*: three slots, tick when done. When all three are ticked the card says so and stops asking. **Plan my day** proposes three (one short, one important, one for momentum); she swaps any.
- *Safe?*: lights for Saved (git), Deployed, Her edits home, Board backed up, Tests. Amber and red ones carry a sentence.
- *What I'm worried about*: her list (seeded from her own words, plus anything she adds) with a light and an evidence line each. Section 7.
- *Claude*: the strip in section 6.

**Queue** ("waiting on you")
- Groups: **Decide**, **Read**, **Make**, **Check**. Each item: title, epic, minutes, what it unblocks, its home. Actions: **Open**, **Brief me** (I assemble the full brief and post it), **Done**, **Later** (snooze 1 day, 3 days, until Monday), **Not mine** (hands it to Claude with a note).
- A header line: "45 items, about 11 hours of you. 7 are under 10 minutes."
- Merges: "155 of Claude's merges wait for you. The oldest is 11 days old" with **Open the merges on the Timeline**. (She accepts, edits or undoes merges there; the panel never accepts for her.)

**Scenes**
- **A readiness matrix** (2026-10-20, her words: "columns for each scene showing state of readiness... both attractive to look at and informative... click on the actual problematic part of a scene and it would take me directly to the place where I could best fix that issue"). One row per written scene in play order, one column per rung of the Ladder (Written, Re-read, Checks, Placed, Seams, Run, Read, Same), a coloured dot in each cell (🟢 done, 🟡 look, 🔴 broken, ⚪ not yet, · waits for an earlier step; emoji, because the app draws the text inside a button in the button's own colour but not an emoji's), a stripe down the left edge in the scene's overall health, a footer counting how many scenes have each rung lit (so the column with the most still to do is where the work is), and, in a wide pane, who has the next step ("Claude: re-read", "You: read it"). Filters: All, Needs you, Needs Claude, Broken. The scenes nobody has written are folded into one line. A pane under 84 columns, and the terminal, keep the older compact rows (the dots as coloured text).
- **Press a dot, and it says what is wrong and where to mend it.** The panel under the row is about that one rung: the sentence, then each thing wrong in the records' own words (a failing Sign-Off check with its id, a hand-off that does not hold, a fact the scene promises and does not tell), each with its file path and its own buttons: **Show the file** (asks me to open it in the app's Files pane at the line), **On the Timeline** (a fact, or the scene's row), **Go to <scene>** (the other end of a hand-off, in this pane); and for the rung as a whole **Fix with Claude** (sends me exactly what is wrong, where it lives and how to go about it, and reminds me her Scene Runner wording is hers), **Ask Claude to re-read it**, **Ask Claude for candidate places** (siting is hers; the panel says where in Foundry's Location Editor she chooses), **I played it in Foundry**, **Mark read**. The engine supplies the specifics (`rungs[x].items`, `files`) from the Sign-Off board, the plan and canon (`tools/launch-control/core/where.mjs`); the pure plan of buttons is `hooks/fixes.ts`.
- *Detail* (a scene's row opened out): the scene in two lines, the panel for the pressed rung, a switch between the **Ladder** (all eight rungs as lines she can press), **Read it here** (the scene as Markdown, because reading is the bottleneck) and **What changed**, then **On the Timeline**, **Mark read**, **Looks right**, and **Needs work...** (a box for her notes, passed to me with the scene's context).

**Plot**
- Book I at a glance: chapters, how many beats are settled (ink) or sketched (pencil), the decisions due, the questions with too few roads, the facts told and never used, the open merges. Each line opens the Timeline at its id or asks me to talk it through.
- *On the Timeline now*: what she has open there, with **Talk about this**.

**Board**
- The seven epics with progress, her minutes and Claude's ready work. Ready for Claude (21) with **Start this** (claims it and sends me the card). Blocked (20) with what blocks each. Iced (8) with dates. **Add a card** (title, epic, who).

**Notes**
- **Say it** (one box): whatever she types is saved, flagged as hers, and handed to me to file by the filing rules; nothing is reworded.
- **Parked**: thoughts she does not want to lose or act on yet. **Find**: "where does X live" (people, places, facts, scenes, cards).
- **Briefs**: decisions and questions I have posted, open and answered.

## 6. The band, the commands and the tools

**The band above the prompt** is one line that is always there:

`Session 0 in 81 d · Waiting on you 45 (≈11 h) · Safe ● · Claude: working 1 h 12 m, 83 tools, usage 41 %   [Open] [Stop and report]`

When idle it shows the Next move instead of the Claude clause. It hides itself while a survey is up.

**Slash commands** (run at once, no model turn): `/launch` opens the pane (`/launch queue`, `/launch scenes` pick a tab); `/next` asks me to talk the Next move through (framed with the full context); `/today` shows and edits Today's three; `/park <thought>` parks it; `/where <thing>` finds it.

**Tools I can call** (listed as `mcp__launch-control__*`):

| Tool | What it does |
|---|---|
| `state` | the same snapshot she sees, by section, so I start any session oriented without reading twenty files |
| `post_brief` | puts a decision, a set of questions or a notice in front of her, with the required context fields (a call without them is refused with the missing field named) |
| `set_focus` | marks what we are working on, so the pane and the next session know |
| `today` | proposes or ticks Today's three |
| `note` | leaves a short hand-off note ("where we stopped") in the working memory |

**Context I get with her prompts**: when she has a scene or item selected in the pane, her next typed prompt carries one line of context ("Launch Control: Ingram is looking at Assembly, Scenes tab"). Never the whole state; the `state` tool is for that. Nothing is added to the system prompt, so the prompt cache stays warm.

## 7. What I'm worried about

Her list, seeded from the 2026-10-18 message and added to by her. Each worry has a light, an evidence sentence the engine computes, and a button that opens the evidence.

| Worry | Light comes from |
|---|---|
| I don't know what DONE looks like | green once the definition is decided and applied; amber while `bi-bm3.1` is open |
| A bad scene or seam will wreck a session | the share of Episode One scenes with all required rungs lit; red for any seam break |
| I'll burn out feeding the table | sessions of finished content ahead of the first session, against the target she sets (default 3) |
| My own edits get overwritten | her Scene Runner edits waiting or clashing, and the reversion guard |
| Work will be lost | files not committed, commits not pushed, whether the board has an off-machine backup |
| The server is not what I think it is | build stamp against the tree, auto-sync state |
| Players get lost between scenes | scenes with no entrance or no exit, silent travel cuts |
| It is just too much | her minutes remaining against the days left at her pace |

## 8. Data, state and speed

Sources and what is read from each (all read-only):

| Source | Read by | Cost |
|---|---|---|
| Beads | `bd list --all --json`, `bd ready --json` | about 0.5 s |
| Canon plan, scenes, questions, merges, health | `tools/story/snapshot.mjs`, `lib.mjs`, `context.mjs` (imported) | about 0.7 s |
| Sign-Off board | `tools/scene-signoff/corpus.mjs` + `board.mjs` (imported) | about 1 s |
| Story check notes per scene | `story check` logic (imported) | about 0.7 s |
| git | `git status --porcelain`, ahead/behind, last commit | 0.4 s |
| Deploy and auto-sync | `deploy-status.mjs`, `autosync.mjs status` | 1.3 s, 0.2 s |
| The Timeline | `GET http://localhost:4193/api/focus` (800 ms cap; absent if it is not running) | local |

A full snapshot is about 3 s and is refreshed when the pane opens, every 60 s while it is open, after any action, and on **Refresh**. A quick snapshot (Beads, clock, git) is under 1.5 s. Slow probes (the server's Scene Runner edits) are cached for 10 minutes.

Her state, in `harvest/launch-control/state.json`, written atomically only by the engine: `today` (date, three ids, ticks), `receipts` (scene id to hash, date, text for diffs), `parked`, `snoozed`, `briefs` (with their answers), `focus`, `handoff`, and `config` (the Ladder's required rungs, minutes per day, the buffer target). Session-only UI state (the tab, the selected item) is in `$.state` so a hot reload keeps it.

## 9. What it writes, and what it never does

- Writes: `harvest/launch-control/state.json` (engine only); Beads cards through `bd` (claim, close, comment, defer, create), as `Ingram Blakelock` when she pressed, as `Claude` when I did.
- Never: edits canon, scene briefs, challenges or `data/`; runs git commits, pushes or deploys; closes a card for a reason she did not give; rewords anything she typed; acts on a Next move without her press.
- A button that needs me sends a framed prompt ("The launch-control plugin sent a message..."), never one dressed as her own words, so I cannot mistake a press for something she typed. Words she typed in the pane are quoted and flagged.
- Every action is an allow-listed name in `lc.mjs act`; the mod never builds a shell string.

## 10. Testing

- Engine: `node --test test/launch-control/` against fixtures (a Beads dump, a canon snapshot, a board). Pure rules (ranking, minutes, the ladder, seams, drift, pace) have table tests; adapters have tests with stubbed commands. Joined to `npm test`.
- Mod: `claude plugin validate` and `claude plugin test` (the embedded binary at `%LOCALAPPDATA%\Claude-Data\claude_*\claude-code\<version>\claude.exe`; no `claude` is on PATH). Tests mount each screen on both the `terminal` and `desktop` surfaces, press the real buttons by key and check what was asked of `$.process`, `$.prompt` and `$.http`.
- Look: a tree-to-HTML preview of each screen (`claude-mods/launch-control/tests/preview/`) for design review in the browser pane, then the live pane in this session (hot reload) for the real thing.
- Live: the panel is loaded into the session that built it, opened, driven and compared with the engine's numbers.

## 11. Installing it

1. **Switched on for this repository (2026-10-20).** `.claude/settings.local.json` (personal and git-ignored, because the folder path in it belongs to this machine) names `claude-mods` as a marketplace (a `directory` source) and enables `launch-control@blank-inheritance-mods`. Checked in a throwaway Claude config with the workspace trusted: a fresh `claude -p "/where <name>"` loads the mod from that file alone and answers from the real engine, from the repository root, from a subfolder of it, and (for the absolute path; a relative one only took effect from the second start) first time. Every session started in this folder from now on loads it; the session that built it needs a restart or `/reload-plugins`. **In any other project it registers nothing, opens nothing and runs nothing.** A session that starts in a subfolder finds the engine in the nearest folder above.
2. **While building**, the mod folder is linked into the session's mods folder so the app can offer "Enable hot reloading for this session?" (hers to answer) and reload each edit when the turn ends.
3. **Other ways**: in the Code tab click + beside the prompt box, then Plugins, Add marketplace, and give the folder `claude-mods` of this repo, then Add plugin `launch-control`; or from a terminal `claude plugin marketplace add "<repo>\claude-mods"` then `claude plugin install launch-control@blank-inheritance-mods` (also verified, in a throwaway config: it installs and reports `Read from: <the folder>`, so an edit plus `/reload-plugins` needs no reinstall); or `claude --plugin-dir` for one session.
4. Off: delete `.claude/settings.local.json` (or its `enabledPlugins` line). Nothing else depends on the mod.

## 12. Build status

Updated as work lands. `[x]` built and tested; `[~]` partly; `[ ]` not started.

- [x] Plan (this document) and bd epic `bi-2tu`
- [x] Engine: sources (Beads, canon, Sign-Off, git, deploy, Timeline), snapshot, ranking, minutes (`bi-2tu.1`; `tools/launch-control/`)
- [x] Engine: state file, receipts and diffs, Today's three, parked, briefs, snooze (`bi-2tu.2`)
- [x] Engine: the Ladder, seams, worries, pace and runway (`bi-2tu.3`)
- [x] Mod: pane shell, tabs, Home, Queue, Scenes, Plot, Board, Notes (`bi-2tu.4`; `claude-mods/launch-control/hooks/screens/`)
- [x] Mod: the band, commands, tools, context line, and the SessionStart summary (`bi-2tu.5`)
- [x] Mod: actions (open on the Timeline, discuss, claim, close, comment, defer, add card, read, ran, snooze, park, brief answers, config): the engine's allow-list `lc.mjs act`
- [x] Tests (`bi-2tu.6`): the engine (94 tests, `node --test "test/launch-control/*.test.mjs"`, in `npm test`) and the mod (46 tests in five files, `claude plugin test`, every screen mounted on both the `terminal` and `desktop` surfaces, plus the worst cases: three hundred cards, long words in any script, and nothing at all); `claude plugin validate` passes for the mod and its marketplace; a headless `claude -p "/where <name>"` against the real repository answers from the real engine in about five seconds
- [x] Preview: `claude-mods/launch-control/tests/preview/` draws every screen's tree as HTML in both themes; the design was reviewed there
- [~] **Live check in the Desktop app.** The app cannot be handed to Claude for screenshots (it refuses its own window), so the real look comes from Ingram: on 2026-10-20 she sent screenshots of Home and Scenes. What they showed, and what changed: it drew cleanly in the dock (116 columns by 82 rows, the body 106 wide), but (1) **the traffic-light dots were white**, because the app draws everything inside a button in the button's own colours, so every dot, tick and dim aside now sits beside its button (`Line` in `hooks/kit.tsx`, and a test that no button holds anything but words); (2) the pane repeated the app's own title bar, so its own title is gone; (3) the runway bars covered under half the card, so they are wider; (4) the scene marks sat a hundred columns from their titles, so the title column is narrower and the marks follow it. Still open: her answers to the four questions (brief b1, card `bi-2tu.7`), and the Queue, Plot, Board and Notes tabs have not been seen on the real surface. The pane's draw record (`state` tool, last line) reports the real surface and size.
- [~] **The Scenes matrix (2026-10-20, from her second screenshot).** Built and tested (engine 103, mod 66): the readiness matrix, the dots that lead to what is wrong and where to mend it, the filters, the health stripe, the totals, the folded unwritten scenes; fix targets from the engine (`where.mjs`). Not yet seen by her on the real pane. The pane's width varies (106, then 91 columns of body), so the matrix draws from 84 columns and the next-step column from 105. "Show the file" goes through me (the app cannot be told by a plugin to open a file), so it takes a turn.
- [ ] Not wired: the Ladder's *Run* rung is only set by the "I played it" action; the playtest rig's runs (`tools/playtest/`) are not read yet.

## 13. Not building (yet), and why

- **A second timeline.** The Timeline is the gold standard (D079); this points at it.
- **Accepting merges or inking scenes from a button.** Both are decisions made in her words; the panel hands them to me with context.
- **Auto-commit, auto-push, auto-deploy.** Auto-sync already deploys; commits and pushes stay hers to ask for.
- **Parallel agents.** One lane, by her rule. The panel shows the lane; it does not widen it.
- **A web twin of the pane.** The Desktop pane is where she works. If she ever wants one, the engine already speaks JSON.

## 14. Her calls (the panel works without them, and says so)

1. **What "ready" means.** The default proposed in section 4, or her own set of rungs (card `bi-bm3.1`).
2. **Her pace.** Minutes a day she wants to give this (default 60, five days a week), and the buffer of finished content she wants ahead of the table (default three sessions' worth).
3. **Whether a button press can approve a scene**, or only mark it read and leave the blessing to her words in the chat. Default: mark read; approval is her words.
