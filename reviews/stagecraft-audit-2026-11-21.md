# Stagecraft audit: performance, light and shadow, the GM interface

**Date:** 2026-11-21. **Asked by:** Ingram ("fact finding mission ... the step afterwards will be actually fixing problems"; her words are in
`~/.claude/rants/Blank Inheritance.md`, same date). **Module:** Stagecraft 0.18.0, `module/stagecraft/` (86 script files, about 14,000 lines),
the Oct 25 bundle, which is what the server serves. **Nothing in the module was changed.** The readable version of this is the Artifact
"Stagecraft Audit" (private, made the same day); this file is the record with file and line references for whoever does the fixing.

## How it was checked, and how far to trust each line

| Chip | Meaning |
|---|---|
| **PROVEN** | tested in this audit by rendering or probing the real code |
| **MEASURED (Oct 4)** | a real-GPU timing from the earlier chalk-lag audit (RX 6800 XT, 3840 x 1906); not repeated |
| **READ** | read in the source, not run |
| **ESTIMATE** | arithmetic from a proven fact |

**No graphics card was used.** A game (ZeroParades) held about 57% of the GPU the whole time, and `chalk-lag-audit` says to ask first. So
every picture and probe here was rendered on the CPU (headless Chrome with SwiftShader, at below-normal priority) through the module's own
bench pages (`tools/stagecraft/bench/index.html` for the stage alone, `host.html` for the real GM furniture). SwiftShader runs the same
shaders, so *what* is drawn is right; *how fast* is not measurable this way. **There are no new frame-time numbers in this audit.**
Probes: `reviews/stagecraft-audit-2026-11-21-probes/`.

## 1. Performance

Her window is 2560 x 1271 at 1.5x, so the stage draws 3840 x 1907 = **7.3 million pixels** (the high tier allows 8.5 million:
`render/contract.mjs:50-66`).

| # | Finding | Chip |
|---|---|---|
| P1 | **The post-processing chain keeps two full-size multisampled buffers where one would do.** `Post` hands the composer a target (`render/three/post.mjs:67-68`); the composer clones it, so there are two, each 4x MSAA half-float colour plus multisampled depth plus a resolve texture. The composer swaps the two after its last pass (`ShaderPass` inherits `needsSwap = true`), so frames take turns between them. The last pass draws to the screen, so the swap buys nothing: with `needsSwap = false` on it one buffer serves every frame, and the other is never allocated as long as `#compileFor` (`render/three/backend.mjs:181`) binds the one in use. By arithmetic each is 56 bytes a pixel, about **410 MB** at her window. *Corrected the same day: a first single-frame probe saw only one buffer bound and called the other unused; a two-frame probe shows them alternating.* | PROVEN (alternation, two-frame probe); ESTIMATE (the size) |
| P2 | **The buffer that is used is expensive.** 4x MSAA on 16-bit float colour at up to 8.5 MP, for a picture that is mostly a flat painting with few geometric edges. Last real timing: **7.2 ms of GPU a frame at 3840 x 1906** idle (grain 1.3, bloom 2.1, shadows 0.6, scene + MSAA + output about 3.3), 9-10 ms while painting; uncapped, the card's process was 94% busy at 72 fps. About 3.4 ms of savings (grain and output in one pass, half-size bloom) were shipped Oct 4-5 and **never re-measured**; the lighting-desk grade was added to the same pass Oct 24, also unmeasured. | MEASURED (Oct 4); READ |
| P3 | **Quality is a cliff, not a ladder.** `high` (post, shadows, 4x MSAA, up to 8.5 MP, footlights) drops to `low` (no post, no shadows, no MSAA, up to 4 MP, no footlights) and then `flat` (`render/contract.mjs:50-53`). The speed test only moves down, needs two slow readings 45 s apart (`core/speed.mjs`), and nothing ever adapts the pixel ratio. A middling laptop has nothing between 7 MP of 4x MSAA and "no lighting at all". | READ |
| P4 | **The idle stage never rests.** When nothing moves it still draws the whole pipeline at 30 fps (`core/pace.mjs:15-22`); lamp flicker, drifting dust (420 points, updated and re-uploaded every frame, `world.mjs:241-270`) and film grain that changes at 24 Hz (`post.mjs:114`) keep it live. Calm mode turns the grain off but is not the default. | READ |
| P5 | **Every scene change builds a new GPU context.** A fresh WebGL context, shaders compiled (the stage waits up to 4 s, `backend.mjs:28`), an environment map made from the painting, textures uploaded; the old context is force-lost (`backend.mjs:404-417`, `foundry/manager.mjs`). Not timed. Plausibly a few seconds for a GM who jumps scenes. | READ (cost UNMEASURED) |
| P6 | **Small things.** Three `backdrop-filter: blur()` panels over the live canvas (`styles/stagecraft.css:168, 548, 1035`); anisotropy 8 on head-on textures (`world.mjs:42`, `support.mjs:58`); the health meter's timers. Each minor. | READ |
| P7 | **Already handled, do not redo.** Foundry's own canvas is stopped under a stage (`manager.mjs`); shadow maps redraw only when a caster moves (`shadows.mjs`); held cards sync at most 30 a second (`core/sync.mjs:21`); chalk ink, warm-up and keep-on-pause (`chalk.md` 11.4); a seven-card scene with three shadow lamps is 148 draw calls and 29,000 triangles a frame (about a dozen calls a card, the rest the room and the bloom), so the load is fill-rate, not geometry. | READ / PROVEN |

**Likely fix order (hypotheses to check against a free GPU):** P1 first (small, no visible change); then re-measure; then P4 (idle cadence)
and P2/P3 together (MSAA and target format, a lower pixel cap, adaptive resolution or a `medium` tier). P5 only after timing it.

## 2. Light and shadow

**What was done.** The bench stage, rendered on the CPU, with the painting flattened to grey so only the cast shadows show, changing one
setting at a time at runtime (`shadow-probe.mjs`). Scenes: one with the "Lamplight" look (the only built-in look that turns the footlights
on, `core/looks.mjs:144`) and one with the default look. Of 28 staged scenes, **all 28 have at least one shadow-casting lamp** (24 have exactly
one, 3 have two, 1 has three) and **none** author footlights; spot lights on every pixel range from 1 to 6.

| # | Finding | Chip |
|---|---|---|
| L1 | **The razor 1-pixel staircase is the light's far plane.** The footlight shadow cameras end at 2800 units (`world.mjs:186`) and the back wall is 2,660+ away, so a shadow is simply cut off, unfiltered. Moving that one number to 12,000 removed the diagonal wedge and showed the true, far larger, silhouettes. The lamps' own cameras end at 3000 (`world.mjs:157`). | PROVEN |
| L2 | **The footlights sit 26 units above the floor** (`world.mjs:176`, position (+-640, 26, 360)). A lamp at floor height throws every card's shadow as a very long thin wedge across the floor and several times life size up the wall. Only the Lamplight look switches them on, so this is the harshest case and it is one key press from the lamp panel. | READ (shapes PROVEN) |
| L3 | **Soft edges are a five-tap noise dither.** In three.js r186 `PCFShadowMap` takes 5 samples on a rotating disc with a fixed radius in map texels (`shadowmap_pars_fragment.glsl.js:148-177`), rotated per pixel by interleaved-gradient noise: a narrow stippled band, not a penumbra. `PCFSoftShadowMap` was **removed** in this version (it falls back to PCF). Lamps use 1024 maps with radius 5 over a 137 degree frustum; footlights 1024 and radius 4 (`world.mjs:151-158, 180-187`). | PROVEN |
| L4 | **A softer setting alone does not fix it.** A 2048 map changes little; VSM with radius 24 and 25 blur samples gave ragged, light-bleeding edges and still-hard large shapes (the blur is in map texels, and the long throw magnifies the shadow several times). So it is a design problem, not a switch. | PROVEN |
| L5 | **Shadows are painted on at full strength.** The floor and wall are `ShadowMaterial` (opacity 0.62 and 0.72, `world.mjs:90, 191`), which outputs `opacity x (1 - product of every lamp's shadow)` and takes **nothing** from how much light a lamp gives there or from its cone, so a lamp's shadow is as dark at the edge of its glow as at the centre, and shadows from different lamps stack as separate full-strength shapes (`shadowmask_pars_fragment.glsl.js`). r186 has a per-light `shadow.intensity` that is unused. | READ (three source verified) |
| L6 | **The default look is subtler but still stippled.** With no footlights the shadows are long thin slivers beside and behind cards, mostly lost against the painting, with the same dither at their tails. The soft contact blob under each card (`cards.mjs:113`) is the one genuinely diffuse shadow and already works. | PROVEN |
| L7 | **Two lighting models disagree.** Real inverse-square spot lights (3.2 million candela per unit of authored intensity, penumbra 0.9, `world.mjs:18, 147`) sit over a painting that already contains its own light, while each card is also tinted from the painting's colours (`core/grade.mjs`). A generally diffuse stage means letting the painting be the light and keeping the 3D lamps for accent. Card faces are clearcoated physical materials (`cards.mjs:82`), which add sharp glints under any lamp; not isolated here. | READ |

**Likely fix order:** L1 + L2 + L5 together are small and remove the worst (far plane well past the wall, footlights raised, per-light shadow
intensity about half, shadow opacity down). Then choose the soft model: a wider, distance-scaled kernel on the floor only (PCSS-style, a
chunk patch because r186's PCF reads a comparison sampler), or blurred projected contact shadows (no map resolution at all, fully diffuse
by construction, loses directional wall shadows). L7 is a look decision for Ingram.

## 3. The GM interface

**Measured on the real furniture** (`host.html`, 2560 x 1271, `ui-probe.mjs`): 65 controls under the stage root. Folded (the default) 4 are
on screen; open, 35; the lamp panel adds 18, the chalk kit 15 (27 with its colour pop-out), the card menu 34.

| Block | Controls | Size at 2560 wide | When it is used |
|---|---|---|---|
| Top row: fold key, table-health pill, lamp key | 3 | 205 x 26 at (1178, 54) | glance / lighting |
| Chalk strip: Hands off, Chalk mode, Freeze, Undo, Wipe, Wipe one, Hide wall | 7 | 561-599 x 32 at (980-1000, 84) | moderation, rare but urgent |
| Blocking strip: Life, Board, 11 formations, Tidy, Places, Keep places, Box here, Edit stage, plus the scene's moments (0-5, median 3) | 18 + moments | 1180 x 56 at (690, 118) | live and prep, mixed |
| Wings tray: label, faces of who waits, eye, find box | 2 + faces | 450 x 36 | bringing someone on |
| Lamp panel (opens over the strips) | 18 | 280 x 345 | lighting |
| Chalk kit (a painter's icon rail) | 30 | 85 x 349 at (96, 96) | players and GM while chalk is out |

Open, the four strips cover 105,562 px² of furniture (**3.2%** of the view) inside a 1180 x 164 box at the top centre (**5.9%**), over the
part of the painting people look at. Text is 12-13 px, buttons 22-26 px tall.

| # | Finding |
|---|---|
| U1 | Four strips stacked in the top centre. They fold by default because they once covered a wall someone wanted to draw on (`host.mjs:748-753`); the fold is the symptom. |
| U2 | Live and prep controls share a strip: Keep places, Box here and Edit stage sit between Places and the formations. |
| U3 | Order does not follow use: the scene's own moments, the thing a GM runs, are the smallest, italic, last row; eleven formations take the prime row. |
| U4 | Text is 12-13 px with 22-26 px buttons. Her GM Book rule is body text at 18 px or more; these are well below it. |
| U5 | Things that cannot be used are shown (`ux-doctrine.md` Law 6): the fight Board toggle in the 27 of 28 scenes with no board, the tray when nobody waits, five chalk-moderation buttons when chalk is off. |
| U6 | Destructive actions open modal dialogs (Wipe, Keep places: `bar.mjs:88`, `blocking-bar.mjs:172`); her Book pattern is arm on the first press, act on the second, never a modal. |
| U7 | Two surfaces already show the better pattern: the lamp key (a small key, type to summon, a panel) and the chalk kit (a compact icon rail). The strips are the outliers. |

### Three ways to rearrange it

All three keep every control reachable (all 65 map somewhere), raise text to about 17 px, move prep tools (Keep places, Box here, Edit
stage, Record look) behind a "more" door, make Wipe and Keep arm-then-confirm in place, show a control only when its scene can use it
(Board only where a board exists; Bring on only with a badge when someone waits), and keep the existing rule that every GM control steps
aside while chalk is in hand. Sizes are design targets, not measured.

**A. The slim bar.** One bar, 48 px tall, about 1000 px wide, at the top centre: `Scene (n)` · `Formations` · `Lights` · `Chalk` · `Hands off` ·
`Bring on (n)` · `Table 5/6` · `More`. Each opens a drawer under it using the lamp panel's own popover: Scene = the moments as 48 px rows
plus Life, Board, Tidy, Places; Formations = a 4 x 3 grid of tiles; Chalk = mode, Freeze, Hide wall, Undo, Wipe; Bring on = the faces; More = prep.
*Rest: 8 controls, 1.5% of the view (was 35 and 3.2%), envelope 1000 x 48 (was 1180 x 164). Effort: small-medium; reuses the lamp panel's
popover. Risk: moments are two presses (open the drawer, choose).*

**B. Summon.** A small search key (`/` to open) plus up to six pins you choose (default Huddle, Lights, Hands off), and the table dot. Type
what you want ("hud", "dusk", a moment's name, "bring ...", "wipe") into a palette of 760 px with 18 px rows, grouped Scene / Formation /
Light / Cast / Table / Prep, with recent first and each row's hotkey. Her own lighting brief (S002, 2026-10-24: a tiny button that summons
things by name, plus a larger mode) is this shape, and `core/light-desk.mjs#matchLooks` already does the matching.
*Rest: 5-8 controls, 0.5-0.9% of the view. Effort: medium (a command index over every action; focus handling against Foundry's keys).
Risk: you must know the name; weakest for a first-time GM, strongest for the long tail and for features still to come.*

**C. The wing rail.** A 72 px icon rail at the left, clear of Foundry's controls, where the chalk kit already stands: Scene · Cast · Light ·
Chalk · Table · More, each opening a 360 px side panel. Formations move to a floating toolbar that appears above whatever cards you have
selected (Huddle, Line, Talk, Circle, Gang-up, Places, Tidy, Knock down, Floor). The top centre is completely clear.
*Rest: 6 controls, 0.85% of the view, at the edge. Effort: large (a selection toolbar, six panels). Risk: formations need cards
selected first; most to build, best for formations.*

**Recommendation:** build **A** (it fixes the complaint at the lowest risk), put **B's** search key on it afterwards (it answers "where did
that go" and scales to the music desk and effects), and keep **C's** selection toolbar as a later extension. A and B together are the
shape of her own lighting brief.

## 4. Questions for Ingram

1. **Which layout?** A, B, C, or A then B (recommended). Blocks the interface work.
2. **Text size.** Your GM Book rule is 18 px and up; the strips are 12-13 px; the options use about 17 px. Keep 17-18 px (so "compact" comes
   from showing fewer things, not smaller ones)?
3. **Footlights.** Keep the Lamplight look's wall shadows but soft and higher, or drop wall shadows and keep only soft ones at the feet?
4. **Where did the slowness bite?** Scene load, dragging cards, chalk, fans spinning while idle, or a player's machine? Decides what to fix first.
5. **GPU time.** A game holds the card. Tell me when it is free, or to go ahead for two minutes, and I will take the real before numbers
   (`node tools/stagecraft/foundry-chalk-perf.mjs --breakdown --trace`, or the bench with GPU timer queries) so the fixes can be proved.

## 5. Not done, and limits

No GPU timing (above). No login to the live server. SwiftShader proves what is drawn, not how fast. The UI sizes for the three options are
mock-ups, not built. The chalk wall, the flat 2D fallback and the card menu's contents were read for performance but not inspected for
design. L7's glints and P5's scene-load cost are flagged, not measured.

## 6. Reproduce

Static server and bench pages (the repo's own): `py tools/induction-terminal/serve.py 4197`, then
`http://127.0.0.1:4197/tools/stagecraft/bench/?stage=haunt-the-paper-lantern&party=4&panel=0&deck=0&tier=high` (stage) and
`.../host.html?stage=e1-flood-tunnel&tier=high` (GM furniture). Probes in `reviews/stagecraft-audit-2026-11-21-probes/` (see its README).
