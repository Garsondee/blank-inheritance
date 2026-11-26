# The lighting desk

Built 2026-10-24, alongside [`design/dynamic-music.md`](../dynamic-music.md) (one brief, two systems — see
"Her words" below). A stage's lighting is a named, storable **look**, played with a crossfade over the shared
clock the same way everything else on a stage already agrees on timing. This document describes what exists and
runs. [← back to the hub](README.md)

---

## Her words (story/sources/S002.md, 2026-10-24)

> *Two major notes, big features we need to discuss in depth: One, it's a stage system so we need to give me
> control of lighting as if I were at a theatre lighting rig. We create tons of moods, we basically give me a way
> to control the lighting of every scene. This will involve creating a way to store scene lighting setup and a
> bunch of supporting systems. The goal of the lighting desk should be that it gives me two modes, one designed
> to be small and sit as a tiny button on the screen most of the time but with a big context menu to summon
> things by name and a larger UI mode where I can select lighting with full control. We can eventually add
> special effects to this panel too.*

Three things that brief asks for and this build does not yet give her: a **large UI mode with full fader/colour-
wheel control** (today, the one mode is type-to-summon — pick a look by name — not a programmer she can tune by
hand), a **Blind preview before GO** (a look plays live the instant it is chosen), and a **cue list** (several
looks queued in order). All three are named, on purpose, in ledger group W below, as what to build once she has
actually used the one mode that exists.

---

## The model (`module/stagecraft/scripts/core/looks.mjs`, pure)

A look is relative to the painting **as painted** — "As painted" is the identity look, changing nothing.
`identityLook()` gives every field its neutral value; `withLook(base, changes)` deep-merges a look over a base,
so a built-in only has to say what it changes (`night` reads as "darker, cooler, no footlights," not a restated
copy of every field); `mixLooks(a, b, u)` is the look partway between two, for a crossfade.

| Field | Means |
|---|---|
| `master` | An overall level multiplier on everything light touches (0 is a true blackout) |
| `grade.exposure/contrast/saturation/warmth/tint` | A straight colour grade: stops, contrast curve, saturation, a tilt warm↔cool, a tilt green↔magenta |
| `grade.shadowColour/highlightColour` (+ strength) | A split-tone laid into the dark half and the light half of the grade separately |
| `grade.gelColour` (+ strength) | A colour laid over literally everything, as a real gel over a lamp would |
| `vignette` / `bloom` | The post pass's own darkening-at-the-edges amount, and a multiplier on its own bloom strength |
| `lanterns.level/colour/flicker` | A multiplier on every painted lantern's own authored intensity; `colour` null (each keeps its own) or one override for all; a multiplier on authored flicker |
| `cards.ambient/ambientColour` | A multiplier on the scene's own authored ambient light, and an optional colour override |
| `cards.footlights` | null (leave the scene's own authored default alone) or true/false to force the two warm footlights on or off |
| `cards.rim` | 0..1, a cool back-light's strength — the number is defined; the renderer does not draw it yet |
| `spot` | null, or `{ cardId, strength }` — a follow spot's pool of light on one card, everyone else dimmed |
| `haze.dust` | A multiplier on the scene's own authored dust-particle count |
| `haze.fog` | 0..1, a depth fog's density — defined, not yet drawn, same as `cards.rim` |
| `effect` | null, or the id of one of five built-in effects (below) |

**Eleven built-in looks** ship with every stage: As painted, Dusk, Night, Moonlight, Lamplight, Noir, Emergency
(red), Memory (sepia), Storm, Neon, Blackout. A scene's own looks, authored or **recorded** live (below), sit
alongside them in `flags.stagecraft.stage.lighting.looks` — "where the scene's own author would have put it,"
the same bucket `editStage` already writes marks and zones into.

**Five built-in effects**, each a short, repeating thing layered on top of a look, none exceeding three flashes a
second (checked against each effect's own `flashesPerSec`, well under the WCAG 2.3.1 ceiling the opening titles'
own flash-check already enforces elsewhere): Failing power (a flicker, 2.2/s), Lightning (irregular, ~0.15/s),
Alarm beacon (a steady pulse, 1/s), Fire glow (no flash at all — a slow, continuous noise-driven drift), TV glow
(2/s). A player's own "calm" Stagecraft setting always reads an effect's strength as zero — nothing here decides
whether an effect is *allowed*, only ever what is actually playing right now; the calm check happens once, where
every client reads the live look.

**A crossfade snaps what cannot honestly blend.** Most fields blend continuously — a plain number, or a colour
where both sides of the fade name one. `lanterns.colour`, `cards.ambientColour`, `cards.footlights`, `spot` and
`effect` are different: there is no honest halfway point between "each lantern keeps its own colour" and "every
lantern is red," or between footlights on and off. `mixLooks` snaps these at the fade's own halfway mark, the way
a real desk's non-dimmable practical fixtures snap mid-crossfade rather than dim through a meaningless
intermediate state.

---

## The live cue (`core/light-cue.mjs`, pure)

A played cue is `{ from, to, t0, fade, rev }`. `from`/`to` are each a look id (resolved against the built-ins and
the scene's own) **or an inline look object** — pressing GO mid-fade snapshots exactly what is showing at that
instant as the new `from`, so a second GO before the first fade finishes crossfades onward smoothly rather than
jumping back to wherever the interrupted fade began. `t0` is when the fade started on the shared clock; `fade` is
how long it takes — 0 is a snap, 30 to 120 seconds is a sneak nobody notices happening; `rev` is a plain counter
so a screen can tell "a newer cue arrived" from "the same one sent again." `liveLook(cue, authoredLooks, t)` is
the one function every renderer calls: the crossfade between `from` and `to` at time `t`, independent of what is
drawing it.

---

## In Foundry (`foundry/lighting.mjs`, GM only)

Playing a look is a write to `flags.stagecraft.live.light`, which Foundry replicates to every screen; each then
crossfades from the same two looks over the same shared clock, so the whole table sees the same stage at the same
moment, including a late joiner. `playLook`, `blackout` (every light out, instantly unless told otherwise),
`restore` (back to as painted), and `recordLook` (the look showing right now, kept under a name of its own,
written into the scene's own description so it survives a reload the same way a kept place does — the same name
again overwrites it in place rather than piling up duplicates) are the whole surface; `stagecraft.light` and
`stagecraft.keepLook` are the hooks another module could listen for.

---

## The interface (`foundry/light-desk.mjs`), the one mode that exists

**The lamp key**: a small round key up on the stage, among the GM's other furniture, showing a swatch of
whatever is lit right now. A click opens a floating panel — a popover on the page itself, not drawn into the
stage, the same reasoning a card's own menu already uses — with **type-to-summon first**: a search box over
every look, built-in and the scene's own, three fade presets (a snap, an ordinary 4-second cross, a 60-second
sneak nobody notices), **Record**, and a slot other modules dock a strip into (`api.desk.addStrip` — the dynamic-
music desk's own strip docks here). Blackout and As painted are reached through that same search, not separate
dedicated keys — typing either name is pressing the button.

**Not built, by design** (ledger group W, below): the full fader/colour-wheel programmer, a Blind preview before
GO, and a cue list. The type-to-summon key is the primary surface she asked for; these are the "larger UI mode"
extras to grow into once she has actually used this one.

Verified live, no Foundry needed: `tools/stagecraft/bench/light-desk-check.mjs`.

---

## Rendering (both backends)

`render/three/post.mjs` and `render/three/world.mjs` apply `liveLook`'s own grade, vignette, bloom, lantern and
footlight fields on top of the existing bloom/vignette post pass; `render/flat/backend.mjs` applies the same look
through a CSS filter and colour overlay on the plain 2D canvas — rougher, never broken, the same "a basic
fallback exists" rule every other Stagecraft system already follows.

---

## The API (interface 0.16.0)

`api.lights.builtIn`, `api.lights.of(scene)`, `api.lights.current(scene)`, `api.lights.play(scene, id, { fade })`,
`api.lights.blackout(scene, { fade })`, `api.lights.restore(scene, { fade })`, `api.lights.record(scene, id,
label, look)`, `api.desk.addStrip(provider)`. Hooks: `stagecraft.light`, `stagecraft.keepLook`. Full shape and
every field: [`module/stagecraft/API.md`](../../module/stagecraft/API.md).

---

## Tests

`module/stagecraft/test/{look,looks,light-cue,light-desk,lighting,three-world-look}.test.mjs` (the pure core, the
desk's own UI, the Foundry writes, and the three.js rendering pass), `test/stagecraft-docs.test.mjs` (the ledger,
words and section links below), plus the module's own build/boundary/feel tests, which this feature does not
touch differently from anything else in `module/stagecraft/`.
