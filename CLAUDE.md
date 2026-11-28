# Blank Inheritance (空白相続, Kuuhaku Souzoku): notes for Claude Code

A Starfinder Second Edition campaign that Ingram (she/her) runs in Foundry VTT for six players. Each player runs a pilot
and their machine, a Frame or a vehicle, and the party levels by milestone only (D147). Play begins no earlier than the
end of January 2027.

**This file was rewritten for Blank Inheritance 2.0 on 22 and 23 November 2026.** The long version it replaced is kept
word for word in `attic/quarantine/CLAUDE-2026-11-22.md`. Search it for how a tool or a module part works; never for the
story, and never for how to work.

## Blank Inheritance 2.0: start here

- **The plot is `story/DEPTH.md`**, its one source of truth, with its ledger in `story/ledger/`.
  Ingram reads it in the reader (`Read the plot.cmd` in that folder, or `preview_start` "plot-reader").
- **How the work is done:** `story/HOW-WE-WRITE.md` first, the one page every writer reads before a job
  (C122). Its references, read when a task needs them: `story/TEAM.md` (how the agents work together),
  `story/ledger/PROTOCOL.md` (how the plot is written and changed) and `story/HOUSE-STYLE.md`
  (what she responds to).
- **A team of agent sessions under a Boss Agent** (D152 to D155). Each session titled "Blank Inheritance - … Agent"
  owns one job: Boss, Plot, Paizo Rules and Mechanics, Map, Midjourney, NPC, Stagecraft and Scene, SF2E Combat /
  Encounter Map, Book, QA. Each scene of DEPTH.md goes down one line, from the plan to the live server, and is done
  when the Boss has confirmed it there (D153). Questions for Ingram go to the Boss with their context, and plot is told
  to her from the ground up. Plot holes are hunted in every scene: small ones fixed and reported, big ones solved with
  her (C71, D157).
- **Old material is a possible pathogen** (D76): the old plot, in the attic since 26 November (`attic/canon/`, D189;
  the GM Book's pages left it first, for `gm-book/`), the story files in `data/`, the story documents in `design/`,
  the attic (`attic/`: everything that left the house, D189, `ideas/` and the old quarantine among it), and `story/archive/`. Don't open it by default, never copy its wording, and
  never let it correct DEPTH.md. Memory notes filed under "Old plot only" are the same. Technical documents about the
  modules and tools are not old material: they are the reference for how things work.
- **The six player characters belong to their players** (D75). Never invent their names, classes or stories.

## Words

- **Book, Chapter, Episode, Scene:** the plot's structure in DEPTH.md (five Books; Book One is played first).
- **Session:** a real evening at the table. One evening may cover several episodes, or part of one. Never in an id.

## The two Foundry modules (the Boss looks after both)

- **`module/blank-inheritance/`, the adventure.** Its README; `design/foundry-module-design.md` (and its Safety section:
  world documents change only through Foundry's Document API); `design/testing-strategy.md`, required reading before
  any module code (pure logic in `scripts/core/`, a thin Foundry layer, contract tests against the local sf2e and
  Foundry trees); `design/foundry-technical-reference.md` (cited findings from that source, so as not to dig twice).
- **Its parts each have a design document:** the GM Book (`design/gm-book.md`), handouts (`design/handouts.md`), the
  notebook (`design/notebook.md`), objectives (`design/objectives.md`), the admin panel (`design/admin-panel.md`:
  every world setting must be on `RESET_SETTINGS` or `KEPT_SETTINGS`, or a test fails), the Location Editor
  (`design/location-editor.md`), the Atlas (`design/atlas.md`), the map finder (`design/map-finder.md`), people,
  creatures and hazards (`design/npc-agent.md`), audio (`design/audio-system.md`), scenes made at the table
  (`design/improvised-scenes.md`, `design/improv-kit.md`), her edits made in Foundry (`design/scene-edits.md`) and the
  opening titles (`design/opening-titles.md`).
- **`module/stagecraft/`, the theatre-of-the-mind stage**, a standalone module that the adventure reaches through one
  bridge file. Start at `design/stagecraft/README.md` and `design/stagecraft/module.md`. Live checks run the bundle,
  so rebuild it first (`npm run build:stagecraft`).
- **The module's folder name must equal its manifest id** (`blank-inheritance`), or Foundry rejects it; a test holds it.
- **The world updates itself:** at a GM's login, and within 90 seconds of a deploy, the module syncs content into the
  world. What the build no longer has is retired, never deleted (bi-a67.1, `scripts/core/retire.mjs`): it moves to an
  "Old plot (retired)" folder of its type, hidden from players and left alone by every later sync. Only scratch scenes,
  empty duplicates and the sync's own map pins are still deleted. `npm run check:retire` proves it in the playtest rig.

## The live server

- **Everything reaches it by itself.** The auto-sync watcher, started at session start, deploys the module, Stagecraft
  and the shipped data a few seconds after edits settle (`npm run autosync -- status | pause | resume`). Never push a
  hand-picked subset. `npm run deploy` forces a deploy; `--prune` only after `npm run deploy:check`.
- **The Boss confirms each scene there** with its own GM login, "The Watcher", reached through the `live-foundry`
  tunnel in `.claude/launch.json` (nginx's password stands in front of the site). Only the Boss goes in. By her word of 25 November
  it may be in the world while she is, and may watch a whole session (D190): it is an Assistant GM, so the module's GM-only work stays in her browser (bi-lfb.15); otherwise it leaves once its check is done. `npm run deploy:probe` looks at the server read-only. Nobody else
  logs into her live world.
- **Her edits come first.** She rewrites GM Book pages on the server with Edit page; `npm run book:edits` brings them
  home, and is step 0 of every deploy. A clash is settled her way; never put back a line she replaced.
- **Two local Foundry servers for testing:** the local world on port 30000 (`preview_start` "foundry-local") and the
  playtest rig on port 30100 (`design/playtest-process.md`), which has one holder at a time (TEAM.md).

## Working rules

- **Every code feature ships with an automated test, in the same commit,** and every bug found in code becomes a
  regression test (`design/testing-strategy.md`). The story is never tested by code: a narrative concept is judged by
  reading it in context and attacking the idea, and a story finding is fixed where it is (C155). `npm test` takes
  about 25 to 30 seconds, runs the plot tools' own tests too (`story/tools`), and leaves out the battle simulator's
  fights; `npm run test:all` runs everything;
  `npm run test:stagecraft` runs Stagecraft's.
- **Only the Boss commits,** on this machine, and nobody pushes (D155).
- **The board is Beads** (`bd`). File new work as a card, never as a GitHub issue: GitHub issues are retired, and
  `bd search gh-NNN` finds the card that replaced issue #NNN. Claude acts as `Claude`; a card waiting on Ingram is
  assigned to `Ingram Blakelock` and labelled `human`. The 2.0 work is epic `bi-a67`. Memory stays in Claude's memory
  folder, not in `bd remember`.
- **Look rules up, never recall them:** `reference/srd/` (the SF2E SRD mirror, see `reference/README.md`) and
  `reference/tables/`; the sf2e system in `gamesystems/sf2e/` and Foundry in `foundryvtt/` (both gitignored, readable
  source). Elite and weak adjustments are applied by sf2e itself (`system.attributes.adjustment`). The Paizo Rules and
  Mechanics Agent is the team's decider on rules.
- **The machines are the adventure's own hybrid system** (D151, `story/FRAME-SCALE.md`), never SF2E's
  vehicle rules. Resonance, Bleed, Anchors, Suppression and the ground roles were cut in September 2026, and never
  come back.
- **Data files** (`data/`): one JSON file per entity, named by its `id`; every file has a `$schema`; `null` means not
  decided yet; cross-references are plain ids.
- **Bulk material is gitignored:** `artwork/`, `audio/` and `third-party/` (check `CREDITS.md` before shipping anything
  made from it), and the source trees above.
- **On this machine:** the Bash tool runs Git Bash, and a `cd` there moves the working directory for later calls, so
  use absolute paths; PowerShell 5.1 mangles UTF-8; an Edit or Write can turn an LF file into CRLF.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:1105d646 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->
