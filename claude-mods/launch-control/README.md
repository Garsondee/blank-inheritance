# Launch Control

Ingram's control panel for Blank Inheritance, as a Claude Code mod. A pane beside the conversation that answers the
questions the launch keeps raising: what needs me, what is ready to run, what is safe, what is Claude doing, how far
behind am I. The whole design, and why each screen exists, is [design/control-panel.md](../../design/control-panel.md).
The numbers come from the engine in [tools/launch-control/](../../tools/launch-control/); this folder only draws them
and presses buttons.

**The split:** the engine decides, the mod draws. Nothing in `hooks/` works out a number, ranks a card or reads a scene;
it asks `node tools/launch-control/lc.mjs` and shows the answer. That is also why the engine can be tested without a
Claude Code, and why Claude can read the same snapshot through a tool.

## What you get

| Where | What |
|---|---|
| **The pane** (opens by itself at session start; `/launch` brings it back) | Six tabs: **Home** (the one next move, Today's three, the safety lights, the runway to Session 0 and Session 1), **Queue** (everything waiting on you, most useful first, with what each one costs in minutes and why it ranks there), **Scenes** (each scene's Ladder: written, re-read, checks, placed, seams, read, unchanged; a reader view with what changed since you read it), **Plot** (decisions due, weak questions, merges waiting, the chapter shape), **Board** (the seven epics, what Claude can start, what is blocked, what is iced), **Notes** (say it, park it, find it, and the briefs Claude has put in front of you) |
| **The band above the prompt** | One line that is always there: days to Session 0, how many things wait on you, the safety light, and what Claude is doing now with **Open** and **Stop and report** |
| **Commands** | `/launch [tab]`, `/next` (talks your next move through, with the full context), `/today` (and `/today plan`), `/park <thought>`, `/where <words>` |
| **Tools for Claude** (`mcp__launch-control__*`) | `state` (the same snapshot you see), `post_brief` (a decision or a set of questions, refused unless it carries its full context), `set_focus`, `today`, `note` |

## What it reads, writes and never does

- Reads: Beads, canon (the plan, scenes, questions, merges), the Sign-Off board, git, the deploy and auto-sync state,
  the Timeline server if it is running.
- Writes: `harvest/launch-control/state.json` (the engine only, atomically) and Beads cards through `bd` as an
  explicit action: as `Ingram Blakelock` when you pressed the button, as `Claude` when Claude did.
- Never: edits canon, scene briefs, challenges or `data/`; commits, pushes or deploys; accepts a merge or inks a
  scene; closes a card for a reason you did not give; rewords anything you typed. A button that needs Claude sends a
  message that says plainly it came from the plugin, and your own words in it are quoted and flagged as yours.

## Install

**On this machine it is already switched on for the repository.** `.claude/settings.local.json` (personal and
git-ignored, so the folder path in it stays on the machine) names the `claude-mods` folder as a marketplace and enables
`launch-control` from it:

```json
{
  "extraKnownMarketplaces": {
    "blank-inheritance-mods": { "source": { "source": "directory", "path": "<this repository>\\claude-mods" } }
  },
  "enabledPlugins": { "launch-control@blank-inheritance-mods": true }
}
```

Every session opened in this folder (the terminal, the Desktop Code tab, one started from a subfolder) loads it, once
the workspace is trusted, which it is. In any other project the mod does nothing: no commands, no tools, no pane. To
turn it off, delete that file or its `enabledPlugins` line. On a new machine, make the same file with that machine's path.

The mod's own folder is `claude-mods/launch-control`; the marketplace file is one level up
([.claude-plugin/marketplace.json](../.claude-plugin/marketplace.json)), so the *folder you add is `claude-mods`*.

**Or through the Claude desktop app (Code tab):** click **+** beside the prompt box, then **Plugins**, then **Add
marketplace**, and give it the full path of this repository's `claude-mods` folder. Then **Add plugin** and choose
`launch-control`.

**From a terminal:**

```
claude plugin marketplace add "<this repository>\claude-mods"
claude plugin install launch-control@blank-inheritance-mods
```

(`claude` is not on the PATH of this machine; the bundled one is
`%LOCALAPPDATA%\Claude-Data\claude_*\claude-code\<version>\claude.exe`.)

The marketplace points at the folder, so after the first install an edit to the mod takes one `/reload-plugins`, with
no new version and no reinstall. To turn it off, use the Installed tab; nothing else depends on it.

**For a single session, without installing:** `claude --plugin-dir "<this repository>\claude-mods\launch-control"`.

## Working on it

Run these from the repository root. There is no `claude` on the PATH, so the commands below use `$claude` for the
bundled executable.

```
node --test "test/launch-control/*.test.mjs"            # the engine (also part of npm test)
node tools/launch-control/lc.mjs doctor                 # which sources answer, and how fast
node tools/launch-control/lc.mjs snapshot               # the JSON the pane draws
$claude plugin validate claude-mods/launch-control      # the mod, read the way the engine will
$claude plugin validate claude-mods                     # and its marketplace file
$claude plugin test claude-mods/launch-control         # the mod's tests, on both surfaces
powershell -File claude-mods/launch-control/tests/preview/dump-and-render.ps1
```

The last one prints every screen as a tree and draws it to `tests/preview/preview.html`, an approximation of the
Desktop paint to judge layout, colour and weight by (`#wide:scenes` shows one frame, `?theme=dark` the dark set).
The tests run the real engine against fixtures on the `terminal` and `desktop` surfaces; they check what is drawn,
what each key asks of `$.process` and `$.prompt`, and that the worst data (three hundred cards, long words, any
script, nothing at all) still draws. They do not see pixels: the paint is the host's.

## Things this platform taught us

- **The app draws everything inside a button in the button's own colours** (seen on the real pane: the dots inside
  buttons came out white). A button holds its words as its `label`; a coloured dot, a tick or a dim aside goes beside it
  in a row (`Line` in `hooks/kit.tsx`). A test holds this for every tab.
- The pane's own title bar already says "Launch Control"; the pane does not repeat it.
- **Colour that must survive a button is an emoji.** The Scenes matrix's dots are 🟢🟡🔴⚪ because a coloured character's colour is flattened inside a button, an emoji's is not. Spaces (non-breaking) either side make each dot an easier target to press.
- The docked pane's width changes with her window: the body was 106 columns, then 91. Lay out for both, and fall back (the compact rows) below 84.
- The app draws the first 100,000 characters of what a pane draws. A row of the matrix is about three thousand, so it shows the first 18 and offers the rest.
- The docked pane was 116 columns by 82 rows on the first real draw (body 106). The `state` tool's last line reports the
  size it was last drawn at, and any screen that failed to draw.

- `$` may be passed only to **function declarations** (not to a name bound to a function expression), and a hook must be
  a literal function or the name of one: a factory like `serveTool('state')` is refused by `validate`.
- Never name a local `h`: it shadows the JSX factory and every tree after it fails with "h is not a function".
- An invalid prop (even `<Text hidden>`) voids the whole tree and the host draws its own. Check props against the types.
- `$.prompt.submit` cannot run inside a `command.run` hook (it would wait on the turn the hook is holding); schedule it
  with `$.clock.after`.
- `Svg` draws only on non-terminal surfaces; the kit takes the surface and falls back to text blocks.
- `$.ui.copy` fails on the desktop; the pane shows the text in its notice instead.
- Use spacing step names (`xs sm md lg xl`) on boxes, not numbers: numbers are character cells on a terminal.
- A test file cannot import `node:fs`; the preview dump prints trees with `console.log('@@TREE …')` and the script
  collects them.
