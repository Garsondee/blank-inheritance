---
paths:
  - "module/stagecraft/**"
  - "design/stagecraft/**"
  - "tools/stagecraft/**"
  - "reviews/stagecraft-audit-2026-11-21.md"
---

# Stagecraft: what the audit of 21 November 2026 taught

Moved from the memory note `stagecraft-audit-2026-11.md` (D187, ORGANISATION.md practice 3). It loads when a Stagecraft
file is read or edited. The record is `reviews/stagecraft-audit-2026-11-21.md`; the board's epic is **bi-yeu**.

**What Ingram asked (21 November):** Stagecraft is "fairly good" but slow; light "a good deal more diffuse", with no
"sharp pixel line shadows"; the interface "has grown very large". Her answers: a 14 px floor; shadows "subtle than
obviously wrong"; "any improvement at all".

**What was built** (`design/stagecraft/module.md` §41 to §43):
- One composer buffer (`needsSwap = false`, about 410 MB); a pixel budget of 5.6M; idle at 20 frames a second, a held
  card boosted to 120 (`core/pace.mjs#boostFor`); per-zone outlines (a drag frame's uploads went from 3,168 to 502 KB);
  16-tap soft shadows with an edge fade (`render/three/soft-shadows.mjs`); faint shadows for each light; footlights
  raised.
- A held card trails the hand by about 45 ms **by design** (feel.md K3, the wiggle): her call.
- The GM controls are `StageControls` (`foundry/rail.mjs`): one panel, tabs on top, docked in the GM Book's Stage drawer
  through `api.controls.setHome(provider)` (bridge `stageControlsHome`; the Book's `_onRender` calls
  `refreshStageControls`). The provider returns an element (docked), null (parked, no key) or undefined (a floating
  Stage key). All panel CSS is `:is(#stagecraft-stage, #stagecraft-dock) ...`, since an id beats `#bi-book button`.
- The view: home is the whole page, contained, with a `BREATHE` gap, and only the page is drawn (`pageFrame`). Stagecraft
  measures Foundry's controls, sidebar and hotbar itself; the adventure reports the Book, the session rail and the deck
  (`furnitureMargins`). Margins are watched on a 250 ms **timer**: a still stage draws seldom, so a watch tied to frames
  missed drawer drags.
- Drag: `core/hand.mjs` (`floorReach`, `floorUnder`) and `Stage#floorUnderHand` (a second method named `handOver`
  silently replaced the first). Checks: `test/hand.test.mjs`, `bench/drag-check.mjs`.
- The party's rack (`core/rack.mjs#rackLayout`, not `partyRow`) is where the party starts, laid out by card size. Story
  marks belong in the open middle: the racked party covers the front corners.

**Bench checks.** `tools/stagecraft/bench/*-check.mjs` share `bench/kit.mjs`, and run on SwiftShader (the CPU) by
default. `--gpu` only where frame rates matter, and only with her OK: she games on the same GPU. Run low-priority jobs
from PowerShell: `cmd /c start "" /belownormal /wait /b node ...`. From Git Bash, `cmd //c "start /belownormal /wait ..."`
hangs. To picture a cast-free scene with people, serve the bench a modified `stages.json` by request interception.

**The traps** (each cost a round of debugging):
- The host's Escape handler listens on `document` (capture), not `window`: menus and carry listen on window capture and
  must win, and Foundry's KeyboardManager is window bubble.
- On SwiftShader a card face drawn while the stage is built differs from any later redraw by about 44 px of corner
  antialiasing: compare a face against a redraw (`view.refresh({})`), never against the start-up picture.
- Harness timing lies on a slow renderer: read hover and tip timing with timers set in the page, and wait until no card
  has `walk` before clicking a spot found on a card.
- Stagecraft's docs test reserves the word "frame" (machines, code, drawing): say "fit", or "the page's edge".

**Looking at the real GM screen without her live world:** refresh the playtest rig (`node tools/book/push-rig.mjs`, then
copy `module/stagecraft/{dist,lang,styles,module.json}` and the stages file into
`tools/playtest/foundry-data/Data/modules/`), `preview_start foundry-playtest`, close the in-app tab (it would render on
her GPU), and join as "Gamemaster" (a username field) from puppeteer on SwiftShader at 2560x1271.

**Before any live Foundry check, rebuild the bundle** (`npm run build:stagecraft`): Foundry loads `dist/stagecraft.js`,
the bench loads the sources.
