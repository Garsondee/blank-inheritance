# Stagecraft as a module of its own

*Drafted 2026-10-01 at Ingram's request. Part of [Stagecraft: Puppet Show](README.md). **Started the same day**: the
module exists in [`module/stagecraft/`](../../module/stagecraft/), is enabled in the local Foundry and passes its tests and
a live check; §17 says what is built and what is still only a plan. The rest of this document is the design it follows,
and §16 lists the calls that are hers. Read [`renderer.md`](renderer.md) first for why the system is drawn with three.js,
and [`feel.md`](feel.md) for what the module must never lose.*

*Words. A **card** is a person on the stage; a **name caption** the label beside a first appearance; a **stick** the
handle that appears when a card is picked up. "The adventure" is Blank Inheritance (`module/blank-inheritance/`).
"Stagecraft" is the new module. "Frame" appears only in its drawing sense.*

---

## 0. In one page

> This could have serious value as a stand alone Foundry VTT module so that is how I'd prefer to build it. This system
> is going to be tested as part of this adventure, but I want to build it as its own separate and very cleanly built
> module which just happens to interface 100% with the adventure we're making here.

**The plan.** Build Stagecraft from the first line as a separate Foundry module that knows nothing about Blank
Inheritance, and have the adventure use it only through a public interface. Develop it inside this repository, in
`module/stagecraft/`, because that is where it can be tested against the adventure every day; keep it extractable, so
that moving it to its own repository later is a copy, not a rewrite.

**What makes it clean.** Four rules (§3), each enforced by a test rather than by good intentions: the module never
mentions the campaign; the adventure reaches the module through one file; the module's public interface is a written
contract that a test compares against; and the module's own tests run without the adventure.

**What it offers a stranger.** Theatre-of-the-mind scenes where the *players* hold physical puppets (cards on sticks
that wiggle and bang), lit and layered like a diorama, built from a single painting, with blocking, zones, a blueprint
and automatic first appearances. §1 says how that differs from what is already on the registry.

**What it costs.** A public module is support, documentation and a release for as long as it lives. That is why the
extraction (§14) is a decision of its own and not a consequence of the architecture: the architecture makes it
*possible* without making it *compulsory*.

---

## 1. What it is, and who it is for

**Stagecraft** (subtitle **Puppet Show**) is a Foundry VTT module for running scenes without a battle map.

- **The GM** sets a scene up from one painting: marks the horizon and the floor, places the lights and a few set pieces,
  and the painting becomes a stage. Cards (people) arrive with a first-appearance flourish, are arranged in formations,
  and can be put in zones that lead to other scenes.
- **The players** each have a card in the wings. They pick it up by its stick, move it onto the stage, wiggle it, bump
  it into others, and make it hop, nod, bow, shake its head or turn its back. Everyone sees it move, in step.
- **The picture** is drawn by the Stage Renderer (`renderer.md`): lit, layered, with air and weather, or, on a weak
  machine, a plain flat version.

**Prior art, so the claim is honest.** As of 2026-10-01 the registry has several modules for theatre-of-the-mind play,
and none that I found does this:

| Module | What it does | How Stagecraft differs |
|---|---|---|
| [Storyteller's Cinema](https://foundryvtt.com/packages/storyteller-cinema) | Turns the battle map into a "visual novel" stage with portraits and dialogue subtitles | A presenter the GM drives; players do not hold anything |
| [ViNo](https://foundryvtt.com/packages/vino) (successor to Theatre Inserts) | Portraits with text underneath, low-click | Same |
| [Cast & Scene](https://github.com/DungeonMaxter/cast-and-scene) | A GM toolkit: prepared casts, camera focus, quick access | Same |
| [Theater of the Mind Manager](https://foundryvtt.com/packages/totm-manager) | Visual and thematic elements for theatre-of-the-mind play | Same |
| [3D Canvas](https://foundryvtt.com/packages/levels-3d-preview) | Replaces Foundry's canvas with a three.js scene driven by tokens as 3D models (Foundry 11 to 14) | Built round tokens and models; no painted standees, no puppets |
| [Dice So Nice](https://foundryvtt.com/packages/dice-so-nice/) | A transparent three.js canvas over the board for physical dice | The precedent for three.js on Foundry's page, not a stage |

The difference is the thing Ingram named: **a shared stage of physical puppets that the players hold.** That is also a
risk (it is a bigger thing to build and to support than a presenter), and §2 weighs it.

---

## 2. Why separate, and what it costs

**For.**

- **It forces the clean design she asked for.** A module that cannot mention the campaign cannot quietly depend on it.
  Every line is either Stagecraft's or the adventure's.
- **It can be tested alone.** The pure core runs under `node --test` with no Foundry at all; the module's own tests
  never need the adventure's data.
- **It is reusable.** The Paper Lantern is one painting; every table has paintings. The feel, the blocking and the
  renderer do not care what the painting is.
- **It might be worth sharing.** Her own words: "serious value as a stand alone Foundry VTT module".

**Against, honestly.**

- **A promise of stability.** Once other people use a public interface, changing it is a breaking change with a version
  number and a changelog.
- **Two release trains.** The adventure and the module each have versions and a compatibility range.
- **Support.** People will ask for features, report bugs on browsers and graphics cards we have never seen, and expect
  an answer.
- **Generality has a price.** Things the adventure wants (a brass card, a typewriter name caption) must be *skins*
  (§7), which is more work than hard-coding them.

**Recommendation.** Do the separation now, because it is cheap at the start and ruinous to retrofit; make the
publication a later, separate decision (§14). Until then the module is "separate" in every way that matters to the code
and "in this repository" in the one way that matters to her workflow.

---

## 3. The boundary

**The golden rule: Stagecraft knows nothing about Blank Inheritance. Blank Inheritance reaches Stagecraft only through
Stagecraft's public interface, from one file.**

| # | Rule | How a test enforces it |
|---|---|---|
| 1 | Nothing in `module/stagecraft/` names the campaign: no `blank-inheritance`, no `Directorate`, no character, no `--bi-` style token, no Midjourney path | `test/stagecraft-boundary.test.mjs` scans the module for a denylist of campaign words (it already scans the pure files that will become its core) |
| 2 | The pure core touches no Foundry global, no DOM and no three.js, and imports nothing outside itself | The same test, over `scripts/core/` (today, over the lab's pure files) |
| 3 | The adventure imports from Stagecraft in exactly one place, `module/blank-inheritance/scripts/foundry/stagecraft-bridge.mjs`, and through `game.modules.get("stagecraft").api`, never by file path | The same test scans the adventure for any other reference |
| 4 | The public interface is a written contract: adding, renaming or removing anything in it is a deliberate act | An interface snapshot, `api.schema.json`, compared with `Object.keys(api)` and the hook names; the test fails until the snapshot and `API.md` are updated together |
| 5 | The module's tests run without the adventure | `node --test module/stagecraft/test` from a copy of the folder alone (a script, run at extraction time, §14) |
| 6 | Secrets stay on the adventure's side of the line (the vault of authored people); the module is only ever handed *published* data | The redaction property test (`renderer.md` §6.5) |

**The bridge.** Everything the adventure wants from Stagecraft, and everything Stagecraft tells the adventure, passes
through `stagecraft-bridge.mjs`. It registers the adventure's skin (§7), feeds scene data from the adventure's scene
briefs, and listens to Stagecraft's hooks (§6) to do campaign things: file a photograph in Papers, play a knock through
the audio system, open a card's notebook page. If the bridge were deleted the adventure would lose its stage and
nothing else.

**A real finding from checking this today.** The debut-family code in the lab (`flourish.mjs`) described its "official"
arrival as "Directorate business" in two comments. The behaviour was already generic; the wording was not. Both are now
"official business", and the boundary test would have caught it. This is exactly the leak the rule is for.

---

## 4. The layout

*The tree below is the plan. The tree as built on 2026-10-01 is in §17; it differs in small ways (no `ui/` or `systems/`
yet, and the pure core has `scene`, `zones`, `marks`, `rigspace`, `stage` and `chalk` besides the lab's files).*

```
module/stagecraft/
  module.json  README.md  LICENSE  CHANGELOG.md  API.md  api.schema.json
  scripts/
    core/            PURE. No Foundry, no DOM, no three.js. The bulk of the tests.
      model.mjs        the stage: cards, positions, lanes, published-state shape
      puppets.mjs      the spring model: follow, lean, wobble, bonk, verbs, grip buffer   (the lab's puppets.mjs)
      blocking.mjs     the stage grid, formations, magnets                                 (the lab's blocking.mjs)
      diorama.mjs      the camera rig, floor points, deck lip, poses, idle life           (the lab's diorama.mjs)
      flourish.mjs     the debut composer                                                  (the lab's flourish.mjs)
      blueprint.mjs    the blueprint drawing                                               (the lab's blueprint.mjs)
      zones.mjs        zones, subscenes, range bands
      redact.mjs       the allow-list: published data in, nothing else out
      snapshot.mjs     the stage's state to what a renderer needs
      mirror.mjs       the accessible mirror's content and announcements
      sync.mjs         the grip protocol and arbitration
    render/
      contract.mjs   what every backend provides (renderer.md §8.1)
      three/         the Stage Renderer
      flat/          the fallback: a plain 2D canvas (geometry, box, backend)
    foundry/         the ONLY place that touches Foundry
      manager.mjs      the scene manager: takes a scene over and gives it back
      scene-data.mjs   reading and writing flags
      socket.mjs       the grip stream
      settings.mjs     quality, calm mode, keybindings
      systems/         adapters: sf2e, pf2e, dnd5e, generic (§8)
    ui/              ApplicationV2 windows: stage bar, scene set-up, rig editor
    skins/default/   the plain skin, CC0 (§7)
    api.mjs          the public interface (§6)
  templates/  styles/  lang/  assets/
  tools/             build (esbuild), validators, the rig and mask helpers
  test/              tier 0 (architecture) to tier 3 (contract with Foundry), as the adventure's
```

The `core/` files marked with the lab's names already exist and are already pure; they were written to move. **The CSS-3D
diorama stays in the lab**, a contingency backend (`renderer.md` §8.2).

Everything that touches Foundry is under `foundry/`, so an upgrade of Foundry is a change to one folder, and everything
that draws is under `render/`, so a change of renderer is a change to one folder. The architecture test already in the
adventure (`test/tier0-architecture.test.mjs`) is the pattern: core stays pure, adapters stay thin.

---

## 5. Where the data lives

| Thing | Where | Who sees it |
|---|---|---|
| **A scene's stage description**: the rig (horizon, floor, depth), lights, set pieces, zones, blueprint, standard | `scene.flags.stagecraft.stage` (authored, in the scene) | Everyone who can see the scene; contains nothing secret |
| **The authored cast**, including people not yet revealed | A GM-only journal entry in a Stagecraft folder (the vault) | GM only |
| **The published stage**: who is on stage now, where, doing what | `scene.flags.stagecraft.published`, written only by the publish step | Everyone; the only cast data a player's browser ever receives |
| **Who holds what, right now** | The module socket (`module.stagecraft`), not saved | Everyone in the scene, for as long as it lasts |
| **Per-player settings** (quality tier, calm mode, zone outlines, keybindings) | Client settings | That player |
| **Chalk** (`chalk.md`) | One world journal entry, "Stagecraft chalk", owned by every player, a page per scene and drawer. Hidden from players' Journal lists | Everyone in the scene; nothing secret by design |
| **The GM's live overrides** (chalk mode, freeze, hide the wall) | `scene.flags.stagecraft.live` | Everyone; they persist until the GM changes them |
| **Resting places** (where a card stands when nobody holds it) | In the published stage; changed only by a deliberate drop | Everyone |

**Publishing is redaction.** The publish step takes authored data and produces the published stage through an allow-list
(`core/redact.mjs`): a field not on the list does not reach the scene, so a person who has not been revealed is absent,
not hidden. This is the same law the adventure already follows (`stage.md` §10, Law 11) generalised, and the property
test (`renderer.md` §6.5) holds it.

---

## 6. The public interface

**The real, current interface is [`API.md`](../../module/stagecraft/API.md) — read that, not this section.** It is a
test-enforced contract (`api.schema.json`, `test/api-contract.test.mjs`), kept exactly current by construction; this
section is the ORIGINAL SKETCH, frozen as a record of the first thinking, same as `attic/design/design-bible.md` is for the
adventure. It is wrong about the actual shape in nearly every particular: the real interface grew as
`blocking`/`wings`/`tokens`/`view`/`lights`/`desk`, not the `cards`/`camera`/`zones`/`capture` imagined below, because
each addition answered a real request rather than filling in this plan. **Found 2026-10-24, while looking at the whole
module with an eye to releasing it:** the "as built" paragraph that used to follow this sketch (checking it against
the code) had itself gone stale at 0.1.0 while the real interface passed 0.16.0 — a second place claiming to say
"what's built" is a second place that can lie. Nothing here is removed, since the sketch is worth keeping as a record
of the original shape; nothing here is updated either, since that is exactly the job `API.md` already does properly.

Names below are a sketch to be fixed in phase 1; the point is its shape.

**Calls.**

| Area | Calls |
|---|---|
| **Scenes** | `scenes.enable(scene, description)`, `scenes.disable(scene)`, `scenes.describe(scene)` |
| **Cards** | `cards.add(scene, person)`, `cards.remove`, `cards.move(card, to)`, `cards.arrange(scene, formation)`, `cards.debut(card, options)` |
| **Puppets** | `puppets.hold(card, user)`, `puppets.release(card)`, `puppets.perform(card, verb)` |
| **Zones** | `zones.define(scene, zone)`, `zones.enter(card, zone)` |
| **Camera and light** | `camera.cut(shot)`, `camera.push(card)`, `camera.shake(amount)`, `light.spot(card)`, `light.board(preset)` (needs the three.js backend; a backend without them ignores the call) |
| **Capture** | `capture(scene, options)` returns a still image (the photograph) |
| **Extension** | `skins.register(skin)`, `systems.register(adapter)`, `renderers.register(backend)` |

**Hooks** (Foundry's convention: `Hooks.call` for things that can be cancelled, `Hooks.callAll` for notices). All are
prefixed `stagecraft.`.

| Hook | Kind | Meaning |
|---|---|---|
| `stagecraft.ready` | notice | The module is up; the api is usable |
| `stagecraft.preDebut` / `stagecraft.debut` | cancel / notice | A card is about to make a first appearance / has |
| `stagecraft.preMove` / `stagecraft.move` | cancel / notice | A card is about to be dropped somewhere / was |
| `stagecraft.bonk` | notice | Two cards bumped: who, where, how hard (the audio hook of `feel.md` §4) |
| `stagecraft.zoneEnter` | notice | A card entered a zone |
| `stagecraft.preSubscene` | cancel | The group is about to go through a door |
| `stagecraft.publish` | notice | The published stage changed |
| `stagecraft.photograph` | notice | A still was taken |
| `stagecraft.tier` | notice | The quality tier changed (for a module that wants to know) |

Anything the adventure does that is campaign-specific is a listener on one of these in the bridge.

**The shape every system actually follows, made explicit 2026-10-24.** Nothing below was decided up front; it is
what the systems that existed that day (`blocking`, `wings`, `tokens`, `view`, `lights`, `desk`, `skins`, `scenes`)
turned out to have in common, written down so the next one follows it on purpose instead of by luck. A system is
some mix of four parts, and almost none need all four:

1. **Author.** What a scene's own description says about it (lighting's `lighting.looks`, blocking's marks and
   zones). Nothing to author, nothing here — `tokens` and `view` have no authored shape at all.
2. **Do.** The calls that change something: always a plain function, always resolving to whether it actually wrote
   anything where that is knowable (`lights.play`, `blocking.setBadges`), GM-gated wherever only the GM may act.
3. **Know.** A `stagecraft.*` hook raised once a `do` call lands, for anything else that wants to react
   (`stagecraft.light`, `stagecraft.keep`). Not every `do` needs one — `view.home` changes nothing anyone else could
   care about.
4. **Extend.** A `setXProvider`/`setProvider` the adventure answers because the module cannot know the answer
   itself (who waits in the wings, who a card's token stands for, what your own interface covers on screen).
   **Providers are not all one shape, on purpose, not by oversight:** `setCardActions`'s provider must answer
   synchronously, because it fills a context menu that cannot wait on a promise; `wings.setProvider` and
   `tokens.setActorProvider` may return a promise, because both are asked ahead of actual need (when a stage starts
   or a card is first made, not at the moment of a click). A provider that gates an instant UI action is sync; one
   asked ahead of time may be async. Getting this backwards — an async card-menu provider, say — is the mistake
   this paragraph exists to prevent.

Every one of those is additive: a new system can always be built this way without needing a new top-level api call
for the parts it does not have. The rack (§40) is the clean proof — do and know only, through calls and a hook
`blocking` and `stage.mjs` already had, and nothing published anywhere had to change shape to carry it.

**One real inconsistency this did find, and did fix (0.18.0): `api.blocking` was six different things in one
noun** — vocabulary (`formations`, `gaits`, `routines`), movement (`move`, `arrange`, `backToPlaces`, `keepPlaces`,
`tidy`), whole-stage switches (`setLife`, `setBoard`), per-card state (`setSpeaker`, `setTurn`, `setBadges`,
`setDown`, `setEmote`), staging tools (`setChalkBox`, `editStage`) and three of the four extension points above
(`registerMoments`, `setCover`, `setCardActions`). Every one of its eighteen members made sense added where it was;
a stranger reading the interface cold would not guess the grouping. Checked against the only real consumer (the
adventure's own bridge has exactly six calls into it, in one file) before deciding: cheap enough, and the module is
still major version 0 with nobody outside this repository depending on it, so a clean break beat carrying an alias
forever. Movement, its own vocabulary and the staging tools stay `blocking` (theatre's own word for where people
stand and how they get there); the whole-stage switches joined `scenes` (already "facts about the scene as a
whole"); the per-card state and the card menu's own extension point became `cards` — reviving the name the very
first sketch above used for a family that was never built, now meaning something real. See `API.md` for the exact
shape; nothing here duplicates it, on purpose (that duplication is what broke the first time, see above).

---

## 7. Skins

A **skin** is everything that makes the stage *look like something*: a function from a person to the pictures on their
card (face, back, foot), the stick, the owner's band, the name caption, the emotes, the impact marks, the fonts. It is
plain data and functions, registered through `skins.register`.

- **The module ships one skin**, plain and fully licensed (CC0), so it works out of the box: a paper card, a wooden
  stick, a neutral caption.
- **The adventure ships its own**: brass and enamel, the typewriter name caption, the emotes in the campaign's
  print style. It is the adventure's art and stays in the adventure.
- A skin may draw in canvas (the three.js backend turns the canvas into a texture) and supplies an HTML version for the
  flat backend. The spike's `paintFace` and `paintBack` are the shape of the first.

---

## 8. Systems and other modules

- **System adapters** map a Foundry actor to a card (name, portrait, a few status marks, an HP hairline), conditions to
  ways of standing, and combat to turn markers. The module ships `generic`; the adventure's bridge registers `sf2e`
  (the conditions and the Hero Point keys of `stage.md` §4), and a public module would add `pf2e` and `dnd5e`.
- **Tokens.** The module's own state is the source of truth for the stage. An optional **token bridge** can create a
  real Token per card so a system's token-based tools work (`renderer.md` §6.4); it is off by default.
- **Compatibility list** (to be filled by testing, never guessed): Dice So Nice (its canvas must stay above ours),
  modules that read `canvas.*`, modules that screenshot the canvas (they will see nothing of ours), and any module that
  replaces the sidebar or the chat.

---

## 9. What the adventure supplies

| It supplies | Through |
|---|---|
| The brass skin | `skins.register` in the bridge |
| The Papers filing of a photograph, the audio knock, the notebook page on a click | Listeners on `stagecraft.photograph`, `stagecraft.bonk` and card events |
| Scene descriptions: rigs, lights, set pieces, zones | A writer that turns each scene brief's stage data into `scenes.enable` calls |
| The vault: who is authored and when they are revealed | `cards.add` at the reveal; the reveal is the adventure's rule, not the module's |
| The sf2e adapter | `systems.register` |
| The admin panel's test players and autopilot | Calls to `puppets.hold` and `cards.move` like any other client |

---

## 10. Packaging, versions, compatibility

A sketch of the manifest. Nothing here is registered. (The real one is `module/stagecraft/module.json`: the bundle is
`dist/stagecraft.js`, with a `dist/BUILD.json` recording the hash of the sources it was built from.)

```json
{
  "id": "stagecraft",
  "title": "Stagecraft: Puppet Show",
  "description": "Theatre-of-the-mind scenes where the players hold the puppets.",
  "version": "0.1.0",
  "compatibility": { "minimum": "14", "verified": "14.367" },
  "esmodules": ["scripts/stagecraft.bundle.js"],
  "styles": ["styles/stagecraft.css"],
  "languages": [{ "lang": "en", "name": "English", "path": "lang/en.json" }],
  "socket": true,
  "relationships": { "requires": [], "recommends": [], "conflicts": [] },
  "license": "LICENSE"
}
```

- **Semantic versioning** for both the module and its interface (`api.version`), with a changelog.
- **The bundle** is built by esbuild from `scripts/`; the preflight of `npm run deploy` refuses a bundle older than its
  sources (`renderer.md` §6.6).
- **The adventure's manifest** gains `relationships.requires: [stagecraft]` once the module is separate, and the
  adventure's preflight checks it.
- **Foundry v14 and later only.** The scene manager is a v14 mechanism, and nothing here is back-ported.

---

## 11. Name, licence, ownership

- **Name.** "Stagecraft" with the subtitle "Puppet Show" are hers. The package id `stagecraft` looked free on 2026-10-01
  (the registry page for it returned 404), but that is a hint, not a reservation; check in the package administration
  before relying on it. Fallbacks: `stagecraft-vtt`, `stagecraft-puppet-show`.
- **Licence.** Suggested: MIT for the code, CC0 for the default skin, with three.js's MIT notice kept in the bundle.
  Hers to choose; a public module needs a licence file.
- **Ownership of art.** Her paintings, portraits and the brass skin belong to the adventure. The module must never ship
  them, and the boundary test (rule 1) would catch a path to one.

---

## 12. Building and testing

The adventure's rule applies unchanged: **every feature ships a test in the same commit** (`design/testing-strategy.md`).

| Tier | What | Where |
|---|---|---|
| **0. Architecture** | The boundary rules of §3; core stays pure; adapters stay thin | `test/stagecraft-boundary.test.mjs` |
| **1. Core logic** | Springs, blocking, zones, marks, chalk rules, the scene description, the stage engine (redaction, the sync protocol and the accessible mirror are still to come) | `module/stagecraft/test/`, `node --test`, no Foundry |
| **1c. Foundry adapters, against stand-ins** | The scene manager's lifecycle (draw, tear down, fail, twenty in a row); the chalk store and controller on a stand-in journal (`test/fake-foundry.mjs`); the box's picking with real three.js; the language file | `module/stagecraft/test/` |
| **1d. The contract** | The api and the hooks equal `api.schema.json` and `API.md`; the bundle is built from the sources as they are now | `api-contract.test.mjs`, `build.test.mjs` |
| **1b. The feel** | The golden tables of `feel.md` | `test/stagecraft-feel.test.mjs` (today, against the lab) |
| **2. Rendering** | A frozen moment looks as it should | Headless Chrome with the software renderer (same pixels on every machine), perceptual diff |
| **3. Contract with Foundry** | The scene-manager doorway and the performance setting still exist in the local source | Reads `foundryvtt/` and `gamesystems/sf2e/`; fails loudly on an upgrade |
| **4. In Foundry** | The takeover works, switches cleanly and Dice So Nice still shows | The local licensed Foundry (port 30000); first as `renderer.md` §10 phase 0b |
| **Docs** | The idea ledger is true; every link and section exists | `test/stagecraft-docs.test.mjs` |

**Build.** `npm run build:stagecraft` runs esbuild; `npm run deploy` runs it first and refuses a stale bundle.

---

## 13. Deploying

`tools/module-sync/` already pushes the adventure with checksums and a build stamp (`npm run deploy`). Stagecraft joins it
as a second module: the preflight validates both manifests, both are pushed in one run, and neither is ever pushed alone
(the rule of `feedback_remote_is_source_of_truth`: a subset push once broke the live server for a day). The world-sync
that keeps the adventure's content current is the adventure's; Stagecraft keeps no world content of its own beyond scene
flags.

---

## 14. Becoming a public module

**Until she says so, nothing is published.** The extraction is a checklist, run once, only on her go-ahead:

1. The boundary test passes and `module/stagecraft/` has had no reference to the adventure for a full phase.
2. `git subtree split` (or a copy) into a fresh repository; its tests pass there, alone.
3. README with pictures (the lab's plates are the source), `API.md`, `LICENSE`, `CHANGELOG.md`.
4. The default skin is complete, and no file in the repository is hers by art.
5. Manifest and download URLs; a tagged release; a registry listing.
6. The adventure switches to `relationships.requires` and loses its local copy.
7. A compatibility list from real testing, and a statement of what is supported.

**Roadmap** (the renderer's phases, `renderer.md` §10, seen from the module): **0b** the in-Foundry takeover spike
(**done 2026-10-01**); **1** the core and two backends with the feel, the mirror, calm mode and tiers (the core, the
three.js backend, the flat backend, calm mode and tiers are built; the mirror is not); **2** the adventure uses it
(the bridge file is not written); **3** the extras she picks (chalk is done); **4** extraction.

---

## 15. Open questions that are not hers

Things to settle while building, recorded so they are not forgotten: the exact shape of `api.schema.json`; how a scene
without a painting (a plain colour) is described; keyboard bindings that do not collide with Foundry's; whether the
accessible mirror's announcements are configurable per player; and how a table that plays in person puts the stage on a
shared screen.

---

## 16. Ingram's calls

1. **Build it separate from the first line**, in `module/stagecraft/`, extractable? *Default: yes.*
2. **Publish it?** Not now; decide at the end of phase 2. *Default: later.*
3. **Name and id**: "Stagecraft: Puppet Show" and `stagecraft`?
4. **Licence**: MIT for code and CC0 for the default skin?
5. **What does the default skin look like?** (She will want a say: it is the face of the module to strangers.)
6. **Which systems, if it goes public?** sf2e is needed; pf2e and dnd5e are the obvious next two.

---

## 17. What exists (2026-10-01)

*The module is started, not finished. This section is the honest list; update it when the code changes.*

**The tree as built** (`module/stagecraft/`):

```
  module.json  package.json  README.md  LICENSE  API.md  api.schema.json
  dist/stagecraft.js  dist/BUILD.json       the bundle, built by tools/build.mjs; BUILD.json holds the hash of its sources
  lang/en.json  styles/stagecraft.css
  scripts/
    stagecraft.mjs        entry: settings, keys, the chalk store, the scene manager, the api
    api.mjs               the public interface
    skins/                registry + the plain "paper" skin
    core/                 PURE (no Foundry, no DOM, no three.js)
      puppets  diorama  blocking  flourish  blueprint  emotes     the lab's files, moved
      scene      a stage description, normalised and checked
      zones      zones, outlines, floor strips, enter and leave
      marks      resting places offered to a held card
      rigspace   the room a stage lives in (painting fractions <-> floor <-> screen)
      stage      the engine: cards, hands, grips, bonks, marks, zones, tidy
      chalk      strokes, the policy, clipping, merging, rubbing out, the caps
      sync       held cards on every screen: the hand's path, who wins a clash, the drop, the silent
      frame-guard  one bad pass of the draw loop must not end the show
    render/
      contract.mjs  canvas-art  images  choose         what both backends share, and which one draws
      three/{support,cards,world,fx,overlay,post,chalk,backend}.mjs
      flat/{geometry,box,backend}.mjs                  the plain 2D fallback
    foundry/                the ONLY place that touches Foundry
      manager  host  scene-data  settings  keys  socket  chalk-store  chalk  bar  journal-tidy
  tools/build.mjs  test/    (219 tests)
```

**Works, proved in the local Foundry with a real graphics card and real pointer events** (`tools/stagecraft/foundry-check.mjs`;
the adventure's Blank Inheritance world, a stage scene with eight cards):

- A stage scene (one that carries `flags.stagecraft.stage`) is taken over through `CONFIG.Canvas.managedScenes` and the
  `SceneManager` lifecycle, Foundry's own canvas is hidden and idle, and a plain scene is untouched. Twenty switches
  leave one stage root, the same GPU object counts and no leak; the browser never warns of too many contexts.
- A real press picks a card up by its stick, a real wiggle leans it, a real swing bonks another; letting go puts the stick away;
  marks appear near a held card, at most five.
- Foundry's own sidebar and chat work over the stage.
- **Held cards on every screen** (`stage.md` §6.5, "As built"): a card a player picks up is held, with its stick out, on the
  GM's screen too; it follows the hand; put down it rests in the identical place on both; the GM's screen saves where it
  landed in the scene, so a reload keeps it; the GM's "Hands off" stops a player picking one up. Two grabs at once, silent
  holders and late joiners are covered by simulated-network tests (`test/sync.test.mjs`), and two real browsers grabbing the same card at once agree on who has it and only the winner's hand carries it (live check).
- **The card keys** (Space hop, N nod, B bow, X shake, T turn): real key presses make a held card do each, the other screen sees each, and with nothing held a key does nothing to the stage.
- **The flat stage** (`renderer.md` §8.5): the player's "Flat" setting draws the stage on a plain 2D canvas with no graphics context at all; a real press picks a card up with its stick, a furious wiggle leans it, a swing into another card bonks, chalk is drawn and kept; with the graphics context taken away on purpose, the stage is drawn flat instead of not at all. Left on Automatic, a browser whose WebGL is software gets the flat stage by itself (`tools/stagecraft/weak-machine.mjs`: a frame rate of about 30 flat against 2 for the lit stage, on a machine with no graphics card; with a real card every tier holds the full rate, even with the processor slowed to a quarter).
- The box of chalk (`chalk.md` §10): a GM and a real second player in a separate browser, drawing, rubbing out, persisting
  across a reload, and the GM's strip overriding the scene for everyone at once.

**Not built.**

- The accessible mirror, camera moves, `capture`, the cancelling hooks, `cards.*` and `scenes.enable`
  (a scene is made a stage scene by writing its flags).
- The scene set-up and rig editor windows; the token bridge; systems adapters.
- (The adventure's bridge and the deploy are built: see §19.)

**Findings that should be remembered.**

1. **Foundry must be restarted to discover a new module folder**, even one added through a junction while it runs. Reloading
   the page does not do it.
2. **Foundry draws the first scene before it calls `ready`**, so everything a stage needs is made at `init`.
3. **`Scene#view()` is refused while a canvas is loading** ("You cannot switch Scenes until resources finish loading"), so
   a script that switches scenes must wait for `!canvas.loading`.
4. **A language file is expanded into nested objects**, so a word that is also the start of another key is lost. A test now
   guards the file.
5. **Escape is also Foundry's key** (the game menu). Chalk in hand takes it in the capture phase.
6. **The adventure's closed Scene Runner was an invisible box that swallowed clicks** over the top left of every scene
   (verified on a plain Foundry canvas too). That was the adventure's CSS, and it was fixed on 2026-10-03 (dca93ae):
   the host is click-through, and the open shell and the toggle opt back in. Only the GM's screen ever had the box:
   a player's client never builds the Runner. A stage scene must still keep what has to be clicked clear of the deck
   (`rig.lift` raises the whole painting; the live scene uses 250).
7. **The occluders of a scene hide whatever stands behind them**, including the box of chalk; a scene sets `chalk.box`.
8. **Foundry's page ownership is inherited from the entry**, so "a player writes only their own pages" is a convention the
   module keeps, not a rule Foundry enforces.
9. **A hand that stops must say so**, or the screens that guess a little past the last sample carry the card past it until the
   next heartbeat; and **a drop must be rounded before it is used**, or two screens disagree in the fourth decimal.
10. **Two GM connections race.** Anything done by "a GM's screen" (saving a drop, making or clearing the chalk journal) is
   done by the acting GM only (the lowest-id active one); a second connection of the same user still races, and Foundry then
   logs "does not exist" for the second delete, which is harmless.
11. **The game already uses some of the card keys.** The adventure's Notes key is N, Foundry's Target key is T and its Pause key is
   Space, and the first real key presses found that N and T never reached a held card. The card keys are now asked first
   (`PRIORITY`) and pass the key on untouched whenever nothing is held, so they cost the game nothing. Calling the handler
   directly would never have shown it; the live check presses the real keys.
12. **A Windows junction into the module's folder also exposes `node_modules/`** to Foundry's file server. Harmless, but not
   something to publish; a release is built from `dist/`, `lang/`, `styles/`, `module.json` and the licence.

---

## 18. How much to guard: not much (her call, 2026-10-01)

> No need to worry about spoofing or strong security measures. This is a relaxed game with friends. If people do things
> that complicated to attack the system that is an acceptable risk but not a real concern.

**The rule.** Stagecraft trusts the table. Nobody spends effort making a message, a page or a flag tamper-proof, and a
feature is never made heavier or later to defend against someone who would have to go out of their way to abuse it.

**What it changes.**

- Held-card sync does not get extra checks against a browser lying about where a hand is or whose card it holds. The
  server already tells the listener who sent a message, and that stays because it costs nothing; no more is built on it.
- Chalk pages stay as they are: "a player writes only their own pages" is a convention the module keeps, not a rule
  Foundry enforces (`chalk.md` §4.2), and it is not made a rule.
- Anything that comes up while building that is only a defence against a determined attacker is noted and left.

**What it does not change.** Hiding a story reveal is a different thing from defending against an attack, and it stays: a
person who has not been revealed is absent from what a player's browser receives (Law 11, `README.md`), and the same goes
for a face-down draft card (`draft.md` §4). That is a rule about the story, and it is cheap because the data is simply
never sent. The GM's moderation tools (wipe, hide the wall, hands off) stay as well, because they are for friends getting
carried away, which is the likelier problem.

---

## 19. The adventure uses it: Episode One (2026-10-02)

Her goal: "Get Episode 1 on the remote server to the point where three important scenes are fully upgraded into this wonderful
sock puppet theatre and have this feature turn on automatically. Ideally do the centipede fight and two other scenes."

**The three scenes.** *Flood Tunnel Clearance* (the centipede fight), *Kit Issue* (the quartermaster stands behind his bench,
which hides his feet) and *The Canteen*. Each has an entry in `module/blank-inheritance/stagecraft/stages.json`: Stagecraft's
own stage description (rig, lamps, cut-outs, marks, chalk) plus the adventure's part (where each person stands when they arrive,
the row the party stands in, who a fired trigger calls). A deploy that changes an entry changes the scene.

**The bridge** is one file in two halves, plus a gate and a skin, all named `stagecraft-*.mjs`:
`scripts/core/stagecraft-bridge.mjs` (pure: which cards a published cast makes, and where they stand),
`scripts/foundry/stagecraft-bridge.mjs` (everything that touches Foundry), `stagecraft-gate.mjs` (the one question the older
overlay asks) and `stagecraft-brass-skin.mjs` (the campaign's own look, handed over at `stagecraft.init`, which Stagecraft
now raises so a skin is there for the first scene, drawn before `ready`). It is automatic:

- a GM's screen switches the module on in the world if it is installed and off, and the page reloads once;
- each built scene with an entry gets its stage description (by the scene-set id the builder stamped on it);
- **who is on the stage is still the theatre-of-the-mind stage's published cast**, mirrored into cards. Reveals, concealment
  and names the table has not been told all work as before (Law 11 is unchanged: a concealed person is on no card);
- the party's characters get cards, held by their players; the story's people are held by the GMs (a card that names no one
  is anyone's in Stagecraft, so the bridge names the GMs);
- the Scene Runner announces a fired trigger (`blankInheritance.triggerFired`); **"The nest wakes" calls six giant
  centipedes** onto the stage (one real click on the chip), their card cut from the art in the in-tray;
- on a scene Stagecraft draws, the older overlay of portraits is not mounted.

**The deploy** (`npm run deploy`) now has a fourth channel for Stagecraft's release files (manifest, licence, the built
bundle, language, style), refuses if the bundle is older than its sources, and prints the reminder that Foundry finds a new
module folder only when it starts. Done on the live server on 2026-10-02: verified file by file, Foundry restarted (nobody
was connected), and the server serves the bundle, `stages.json`, the centipede card and the painting.

**Checked live** (`tools/stagecraft/episode-check.mjs`, 20 checks, local Foundry, real pointer events, a real player in
another browser): the module off in the world → on by itself; all three scenes carry their stages; the fight scene is drawn by
Stagecraft with none of the older overlay; the party's card is there unasked; a real click on "The nest wakes" brings six centipedes; a
player holds their own card by a real press, cannot hold a centipede, and is sent nothing about someone not yet revealed.
`tools/stagecraft/preview-episode.mjs` takes pictures of each scene; `launch-world.mjs` starts the local Foundry.

**Not done.** The remote world itself has not been joined: its URL and the GM sign-in are not something I have, so the first
GM to load it switches the module on and stages the scenes, as the local cold start showed. The other scenes of Episode One
are not stages yet (the entry in `stages.json` is all one needs, plus a painting rig). The centipedes have one card each,
so their stats still live in the encounter, not on the stage.

---

## 20. Blocking, life and the fight board (2026-10-03)

Her goal: place people for fun and roleplay, split a scene into zones that make a fight easy to read and run, and give
life to where cards stand and how they move. What is in the module now (the design as built is `stage.md` §5.8 and
§8.12):

- **Pure core:** `core/walks.mjs` (gaits, a walk as numbers on the shared clock, entrances), `core/life.mjs` (routines from
  the shared clock and a seed: no messages), `core/formations.mjs` (nine formations on the floor), and in `core/stage.mjs`
  `walkTo`, routines, `still`/`packed`, entrances (from a side, or rising out of the floor), heads that turn to a carried
  card or a bump, magnets that part overlapping cards, risers behind cut-outs, `formationMoves`, the board's counts and
  `bandBetween`. `core/zones.mjs` gained `rangeBands`; `core/sync.mjs` gained `commitMoves` and `homeMoves`.
- **Foundry:** `foundry/blocking.mjs` (every GM write, queued with the saving of drops so neither overwrites the other) and
  `foundry/blocking-bar.mjs` (the strip under the chalk strip). The host applies a published move on every screen when it
  sees a new `move.t0`, runs everything on Foundry's server time, lets the GM shift-click to choose who a formation moves,
  and shows the board's key to everyone.
- **Drawing:** the board in `canvas-art.mjs` (`drawBoard`, `boardLabelCanvas`), `BoardLabels` in the three.js overlay
  (labels stand on their floor over the cards), the selection glow, and the floor that no longer hides the zones.
- **Interface 0.2.0:** `api.blocking` (formations, gaits, routines, move, arrange, backToPlaces, tidy, setLife, setBoard,
  registerMoments) and the hooks `stagecraft.walk` and `stagecraft.arrive`. `API.md` documents the card fields.
- **The adventure** (`stages.json` version 2): per person `life`, `enter`, `emotes`, `yaws`; per scene `moments` and a
  trigger's `moment`; the party row's `gap`. The bridge carries them onto cards (Law 11 unchanged: everything is looked up by
  the real id on the GM's side), keeps what Stagecraft wrote when it mirrors again, and plays moments.
- **Scenes staged:** Flood Tunnel Clearance (fight board, rising and swarming centipedes, three moments), Kit Issue (Nobu
  works his bench, the queue), the Canteen, and the first three haunts: the Paper Lantern, the Crew Mess (the slate is a
  chalk zone), the Bathhouse.
- **The bench** (`tools/stagecraft/bench/`): the real engine and renderer with the real stage entries in a plain page, to
  see and photograph any of it without Foundry (`shoot.mjs` takes the pictures headless at 1920 x 1080).

Tests: `walks`, `life`, `formations`, `blocking`, `three-world` in the module (258 in all), and the bridge's own in
`test/stagecraft-bridge.test.mjs`. Deployed to the live server on 2026-10-03.

**Later the same day:** whoever has the floor (Alt-click, `api.blocking.setSpeaker`: a pool of light and every head turned
to them), docking in fight positions while the board is up, an audience formation, `away` (backs to the table), and the
host bench with its two-screen check (`npm run bench:stagecraft`, all passing with real clicks). Then: regulars who talk to
each other and gesture now and then; nobody left hidden behind a cut-out (taller risers; formations step in front); circles
sized to what they gather round (`size`); knocked down (Ctrl-click, `api.blocking.setDown`, the `stagecraft.fall` hook, and in
the adventure a character at 0 HP falls by themself), with the board counting the fallen apart; the Position formation
(spread into a zone's free places); board labels that hang above heads; and people who glance round at someone falling or
arriving.

**Not done yet.** A live check of the strip on the real Foundry with two screens (the remote world needs a GM signed in;
the host bench covers the module's side); stacks of foes (§5.6); the speaking bars and the Runner lighting the speaker by
itself (§5.3).

## 21. Every face in view, and chalk that marks (2026-10-03, later)

Her eighth message asked for cards half as big again, backs of rooms that do not shrink people away, no more collisions,
nothing hiding more than the bottom 15% of a card, characterful staging of every scene, and chalk that leaves a mark. What
changed in the module (the design as built is `stage.md` §5.8.1 and `chalk.md` §10.1):

- **`core/visibility.mjs`**: how much of each card can be seen (`hiddenShares`, sampled over each card's rectangle on the
  page), and `spreadApart`, which loosens a formation just enough that nobody is hidden more than 15% by anybody;
  `formationMoves` runs every formation through it. The circle is an arc open to the table; the gang-up has two flanks.
- **`core/rigspace.mjs`**: `depthGrow` (a card at depth drawn bigger, so the back of a room keeps it readable),
  `BACKDROP_DEPTH` and `DEEPEST` (the painting's depth is the core's to say, and `rig.place` never puts a card behind it;
  the three.js world takes the depth from here).
- **`core/scene.mjs`**: a cut-out hides at most 15% of a card by default (`HIDE_AT_MOST`).
- **The `stagecraft.visit` hook** (interface 0.3.0): a card put down at a door or a spot raises it, and the host shows who
  went where over the place for a few seconds. Zone outlines are hidden at rest by default (the player's setting), and lit
  with their name and purpose when a card comes near.
- **Chalk**: the stick fades over a place it cannot mark, with a line by the pointer saying where chalk goes; chalk zones
  are drawn only while chalk is in hand; the GM's strips fold behind one key and step aside while chalk is in hand.
- **A routine given a new home** (`setRoutine(id, life, home)`) goes about its business round it, and the host redraws a
  stage whose description changes under it.
- **The adventure**: every party stands in the wings (`partyRow.wings`, `split`) and has a home there; every scene and
  haunt re-staged; four new stages (the tram back, the canteen's long tables, the generator and machine rooms, 28 in all);
  a deploy that changes how a scene places people walks them to their new places (`layoutOf`, kept on the scene as
  `stageLayout`).
- **Checks**: `chalk-check.mjs` (13 real-mouse checks on the bench: a stick taken, a mark left in a zone and anywhere,
  nothing left outside a zone, and the stick saying so), and the bridge's tests that every scene, moment, routine stop and
  zone keeps everyone fully in view with six in the party.

Tests: 275 in the module, 31 in `test/stagecraft-bridge.test.mjs`. Deployed to the live server the same day.

**Then, checked on the live server** (the GM's page reloaded, read and photographed through the browser), four things
the bench could not show:

1. **Foundry's shared clock is the server's uptime**, not the time of day (`game.time.serverTime` was 13.6 hours: the
   server restarts at 03:00 every night). Every screen still agrees, but after a restart each time stamped the day before
   is hours "ahead", so a card that walked on yesterday would have waited at the side of the stage, and one that rose out
   of the floor lain flat. A stamp more than a minute ahead of the clock is now long over (`CLOCK_SLACK`).
2. **A change that lands while the stage is loading was lost**: the deploy's new layout was written as the GM's page
   loaded, before the stage listened, so it showed everyone where they had been. The host takes the scene up once more
   when it is ready; `host-check.mjs` changes a card mid-build and fails without the fix.
3. **A Stagecraft-only deploy never reached anyone**: the build stamp fingerprinted the adventure, its data and its
   videos but not Stagecraft, so the stamp did not change and no open page was asked to reload. Stagecraft's files are
   now part of the stamp's id and of its code fingerprint.
4. **The deck's orb hid whoever stood front and centre** (`stage.md` §5.8.1): `api.blocking.setCover` (interface
   0.4.0), the adventure's `deckCover`, and the middle of every stage staged a step further back.

Tests: 278 in the module, 33 in the bridge's.

## 22. Chalk, painted (2026-10-03, last)

Her ninth message asked for chalk to be rethought: no vector lines, a smooth art experience, magic chalk in any colour,
more precise and less clunky, a range of tools, and the storage rethought (`chalk.md` §11 has her words and what each
became). What changed in the module:

- **`core/brush.mjs`** (new, pure): the tools (`TOOLS`: chalk, magic, pencil, brush, spray, smudge, eraser, fill, each a
  kind, a tip, sizes, spacing, flow, opacity, grain, scatter, jitter, pressure and taper), the tips' shapes (`tipAlpha`),
  steady hand (`Steady`, `STEADY`), pressure from a pen or from a mouse's speed (`Feel`), a stroke as dabs along a smooth
  curve (`Stroke`, seeded, so every screen paints the same stroke), straight lines (`lineDabs`) and colours (`hexToHsv`,
  `hsvToHex`, `rainbowAt`, `cleanHex`).
- **`core/chalk.mjs`** (rewritten): the wall's grid (`wallGrid`, `WALL`), tiles (`tileKey`, `tileRect`, `tilesFor`),
  layers and their history (`layerOrder`, `newestStep`, `overflowSteps`, `HISTORY`, `stepId`), the box's measures with
  the magic stick, and the policy with `paintMask`. The first edition's strokes are gone from it.
- **`render/paint/wall.mjs`** (new): `RasterWall`, every painter's layer as tile canvases, strokes painted into buffers
  (grain fixed to the wall, the zones mask), erasing, the smudge, magic chalk's glow, sparkle and rainbow, the fill
  (`fill`), the dropper (`pick`), the whole wall laid together tile by tile (`composite`); `encodeTile` (WebP) and
  `samplePainting`.
- **`foundry/chalk-store.mjs`** (rewritten): a page per scene and painter holding the layer's tiles and history, each key
  written and taken away on its own (`_del` on Foundry 14), `layers`, `save`, `undo` (own steps, or the whole wall's),
  `wipe`, `painters`; it removes the first edition's pages.
- **`foundry/chalk.mjs`** (rewritten): the controller, the hand (tool, colour, recent colours, sizes, steady hand, magic's
  tricks, kept on the player's machine), strokes from pointer samples, the live messages on the stage's channel and their
  settling, keeping, undo and redo, Shift-click, the fill, the dropper and a pen's eraser end.
- **`foundry/chalk-kit.mjs`** (new): the kit of tools beside the stage, with its colour picker, size, steady hand, dropper,
  undo, redo and close, the keys ([, ], Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, Alt) and the ring round the pointer. Draggable;
  where it was left is kept on the machine.
- **The pictures**: the 3D picture shows the wall as one plane per painted tile (`ChalkTiles`, with `paintingPlane` now
  able to cover part of the painting) and the box has the magic stick (coloured at its corners, so no picture is needed);
  the plain picture draws the tiles into its backdrop and redraws only their places while someone paints; both answer
  `paintingColour`. The held stick in the pointer's place is gone: the kit's ring replaces it.
- **The host**: every coalesced pointer sample with its pressure and kind, Alt and Shift, a pen's eraser end, Escape that
  throws away a stroke before it puts the chalk away, the ring going when the pointer leaves, and the channel carrying
  chalk as well as cards.
- **The interface (0.5.0)**: the `stagecraft.chalk` hook says `{ type, scene, by, tool, colour, bounds }`, and
  `api.chalkTools` lists the tools.
- **The box finds its own place** (`boxSpot`, `boxClear`, `boxOnPage` in `core/chalk.mjs`; `Stage#cardShapes`;
  `setChalkBoxAt` in both pictures): found on the live server, where the adventure's deck and Foundry's macro bar lay
  over it. The host places it clear of what covers the stage, once a second and when the window changes (`chalk.md` §11).
- **The bench**: its in-memory store keeps layers like the real one and shares them between the page's tabs;
  `chalk-check.mjs` reads the wall's own pixels after real strokes, clicks and keys, and lays a deck over the box (42
  checks).

Tests: 288 in the module (new: `brush.test.mjs`, `fake-wall.mjs`; rewritten: the chalk, store, controller, box and plain
picture tests).

## 23. A fade, not a cut (2026-10-03, last of all)

Her tenth message: *"Where we occlude cards let's use a nice fade instead of a harsh cut."* `core/visibility.mjs` gains
`cutoutFade` (how solid each pixel of a cut-out is: clear at its top edge, solid `CUTOUT_FADE`, 44 reference pixels, below
it, and never over more than `CUTOUT_FADE_MOST`, two fifths, of its height). The 3D picture gives each cut-out a fade mask
on a second set of texture coordinates and draws it after the cards (`renderOrder` 3), so the ones behind show through the
fade; the plain picture cuts the same fade into its cut-out pictures. `stage.md` §5.8.1. Tests: 290 in the module.

Two things found on the live server the same evening: a stroke that left nothing (painted outside the chalk zones) still
made a page and a step, and now keeps nothing (`#changesOf` in `foundry/chalk.mjs`, and the `end` message names only the
layers that really change); and the box of chalk moves clear of the deck and the macro bar (§22).

## 24. Chalk, made quick (2026-10-03)

Her message: *"Chalk is really good but very laggy. What can we do about that?"* `chalk.md` §11.1 has the measurements
and the changes. In the module: `render/paint/wall.mjs` lays the wall together once per frame (`flush`, called by the host
before it draws), only the parts that changed, on canvases kept rather than made every frame, skips dabs that cannot reach the
chalk zones, blurs the glow at a quarter of the size, makes the tips and the grain while the browser is idle (`warmUp`),
and encodes tiles in a worker (`encodeTile(canvas, sure)`); `foundry/chalk.mjs` keeps strokes in order (`#keepStroke`)
from pictures taken the moment a stroke ends; the kit's ring is a few small elements; the 3D picture keeps its raycaster
and builds the chalk tiles' program at load. The bench has `chalk-perf.mjs` (no pass or fail: a table to compare against).

## 25. The table measures itself (2026-10-04)

From her goal that evening ("Proceed through as much as possible"), the second item of the priority list in `README.md`.
`renderer.md` §9.1 has the design and the measurements. In the module: `core/speed.mjs` (the probe of the gaps between
delivered pictures, the display's own pace, the verdicts judged against it, the rule that a tier only drops on two readings
that agree and never rises, and how long a drop is believed), `core/health.mjs` (what a screen reports, what an incoming
report is trusted to be, what the board says), `foundry/speed-store.mjs` (what the test found, kept in the browser for that
graphics card, a drop for half a day), `foundry/speed.mjs` (the test the host runs on the first stage of a session: it
samples the display while the picture is being built, waits for Foundry to be ready, and starts over if the page is put
away), `foundry/health.mjs` (`HealthMeter` on every screen, `HealthBoard` on the GM's), and the stored limit in
`chosenTier()`. The module's channel now carries three kinds of message (cards in hand, strokes of chalk, health), told
apart by their `type`. Tests: `speed.test.mjs` (11), `health.test.mjs` (8) and `tools/stagecraft/bench/health-check.mjs` (25
checks about the board and the test: the board as a GM and a player in two pages, the test finding a fast machine fine and
leaving it alone, a "slow" machine moved down after two readings, a first crawl only a doubt and a second one the plain
stage, the finding remembered by the next page, a drop thirteen hours old forgotten, a player who chose a tier never tested).
The limits can be laid over in the bench (`globalThis.__stagecraftSpeed`), so a fast machine can be "slow" on demand;
nothing sets it at a table. **It was redone the night it was built:** the first version measured how long the graphics card
took to finish a draw, and the first run in a real Foundry (§27) found a game on the same card made a good machine look slow.
## 26. Drawing only as often as it is needed, and nothing built at the first touch (2026-10-04)

From the same goal, the third item of the priority list in `README.md`. `renderer.md` §9.2 has the design, the measurements and
the finding about a card's creep on its spring. In the module: `core/pace.mjs` (pure: Foundry's cap, the wake time, what counts
as moving, and the frame rate read against the pace), `foundry/host.mjs` (lets a picture the browser offers go before one is
due, and wakes the pace on every real movement: `#notice` for the cards, and the pointer, the scene changing and strokes of
chalk), `foundry/settings.mjs` (the player's `power` setting, *Ease off when still*, on by default; `foundryCap()` reads
Foundry's own `core.maxFPS` and performance mode), `foundry/health.mjs` (the health meter reads its frame rate through the
pace), and `#compileFor` in the three.js backend (every shader built at load for the target it will be drawn into, and again
for each card as it arrives; the wait is bounded at four seconds). Tests: `pace.test.mjs` (11, including a replay of the
spring's tail) and the seven pace checks in `health-check.mjs` (32 in all: easing to about 30 a second, the first grab not
stalling, the full rate when a pointer is pressed, easy again once a card has landed, the player's cap obeyed with easing off
turned off). The pace checks compare pictures drawn with pictures offered rather than counting against a fixed number, so a
machine busy with something else cannot fail them; the one that finds a fast machine fine is given generous limits for the
same reason. The bench's web server (`tools/induction-terminal/serve.py`) now listens with a backlog of 128: with Python's
default of five, Windows refused one connection in about ten pages, and a module that fails to load kills the page.

## 27. A real Foundry for the checks, and what it found (2026-10-04)

Ingram licensed the local copy of Foundry that night ("feel free to create worlds to test in"), so the live check
(`tools/stagecraft/foundry-check.mjs`, 114 checks) has somewhere to run again. How it is set up, so the next session does not
rediscover it: `.claude/launch.json` has a `foundry-local` entry (a headless server on port 30000, started with
`preview_start`); its data folder is `%LOCALAPPDATA%\FoundryVTT`; the sf2e system, `module/stagecraft` and
`module/blank-inheritance` are linked into its `Data/systems` and `Data/modules` as junctions (a new module folder needs
a restart of Foundry); the world `blank-inheritance-kuuhaku-souzoku` was made through Foundry's Setup screen in headless
Chrome, with the Gamemaster user left without a password. The desktop app gives the programs it starts a private view of
`%LOCALAPPDATA%`, which is why the local Foundry once looked unlicensed: everything about it is done from that same shell.

**What the first real run found.**

- **Chalk was never kept.** The chalk store's writes had been made quiet (no redraw) with one shared, frozen options object,
  and Foundry writes into the options it is given, so every create threw "Cannot add property parent, object is not
  extensible": strokes showed while they were painted and were never kept, on the live server too, for the hours between
  that deploy and this run. Each write now gets its own object (`quiet()` in `foundry/chalk-store.mjs`). The bench could not
  see it (its chalk store is in memory) and the stand-in Foundry the unit tests use took options without touching them; the
  stand-in now writes into them and refuses ones that were used before, as the real thing effectively does, and with the old
  constant put back a dozen chalk tests fail.
- **The speed test dropped a good machine** (§25, `renderer.md` §9.1): a game was using 97% of the graphics card.
- **The check's own pages** are kept out of the speed test through the bench seam (`globalThis.__stagecraftSpeed`), console
  errors from Foundry's own code are now printed in full (they are not `instanceof Error` in the page), and the comparison
  after a reload allows 3% (the world keeps lossy pictures, the painter's own wall is lossless until it is reloaded).

Where it stands: 111 to 113 of 114 pass, and what varies from run to run is timing (the two screens agreeing on where a card
was put down, the Ctrl+Z settling, the plain stage's count of draws) while a game uses the same graphics card. Look at the
card's load (`Get-Counter '\GPU Engine(*engtype_3D)\Utilization Percentage'`) before reading a failure as a regression.

## 28. Card title blocks (2026-10-04)

Her note, that night: *"The cards have title blocks, but these don't work very intelligently. They can't handle large amounts of
text, they handle line breaks poorly. They need a lot of work and improvement. A bolder font, a nice arrangement would allow us
to display both their name and line of text underneath without issue."* What was wrong, from the code: the plate under a
portrait was one line at a fixed size, drawn with `fillText`, so a long name ran off the card, a line break was drawn as a
space, and there was nowhere to put a second line. The whole plate is now a layout, not a string.

**What it does** (`ledger.md` group Q; the picture is `lab/shots/bench/title-blocks.png`, made by `bench/titles-check.mjs`):

- **A name and a line of text under it.** A card's `name` and its `title` (a role, a description). With no `title`, a line break
  in the name is the split: the first line is the name, the rest the line of text, which is how a second line has always been
  given to a card, so labels already written that way just work. Breaks the author typed (a break, a typed `\n`, a `<br>`) are
  kept.
- **Fitted, not cut.** A name stays on as few lines as it can and still be large (one line at 0.7 of the largest size beats two
  at the largest, so "Kiku Enomoto" is not stacked), then takes up to three; the line of text takes as few lines as it can; if
  the text could be whole with the name a little smaller (never under 0.62 of its largest size), the name gives way; a text that
  could not be whole at any size, a paragraph, is cut with an ellipsis and the name is not made smaller for it. A word wider than
  the plate is broken where it must be.
- **Lines broken as a reader would.** Between words, after a hyphen, and **balanced** (as CSS `text-wrap: balance`), so no short
  word hangs alone. Japanese is broken between *words* where the browser's dictionary knows them (`Intl.Segmenter`: a line does not
  end inside 放課後) and between characters where it does not, with **kinsoku**: never a closing mark, full stop or the long
  vowel mark at the start of a line, never an opening bracket at the end.
- **A plate as tall as its words need.** The skin asks the helper how tall the plate must be and gives the portrait what is left,
  so "Tama" has a small plate and a long name with a line of text a taller one. The back's label does the same.
- **A bolder face.** The default skin sets the name in Foundry's own Modesto Condensed and the text in Signika (both are in every
  Foundry, nothing is shipped); the adventure's brass skin in Antonio and Rajdhani with Noto Sans JP behind them for Japanese
  (all bundled with the adventure, OFL), and a stroke in the ink makes the name bolder than its font.
- **Read in full on hover.** A card that has a line of text, or a name long enough to have been made small, shows all of it in a
  small tip after the pointer has rested on it for a moment (`foundry/hover-tip.mjs`; never while a card is carried or chalk is in
  hand). A card the size of a thumbnail cannot show a paragraph; this is where it is read.
- **A changed name is drawn again.** A card's face was built once, so a name learned later (or a line edited) never showed until
  a rebuild. The host now notices a changed `name` or `title` and the backend redraws that card's face and back on the same
  textures (`refreshCard`).

**Where it lives.** `core/titleblock.mjs` (pure: cleaning, the break rules, fitting; it is given a way to measure), `render/
titleblock.mjs` (measures with the canvas and draws: the helper a skin is handed as `helpers.titleBlock`, interface 0.6.0),
`foundry/hover-tip.mjs`, the default skin (`skins/paper.mjs`), the adventure's skin (`stagecraft-brass-skin.mjs`, which uses the
helper where there is one and keeps its plain single line where there is not), and the adventure's bridge, which gives a card its
text from the stage entry's `titles` (`{ "nobu": "Quartermaster" }`, beside `demeanours`) or from a cast member's own `title`.
No lore was written for it: no card has a line of text until the GM writes one.

**Tests.** `titleblock.test.mjs` (29: what was typed, the break rules, Japanese, fitting, and a seeded fuzz over awkward text
that checks no line is wider than the plate, none is over the line limit, nothing is invented and nothing is out of order),
`titleblock-render.test.mjs` (9), two in `flat-backend.test.mjs`, one in `test/stagecraft-bridge.test.mjs`, six more checks in
`bench/host-check.mjs` (25: a rename redraws the real 3D texture; the tip waits, speaks, goes, comes back and goes when a card
is taken hold of), and `bench/titles-check.mjs` (32: both skins, real fonts, nine awkward cards, the ink of what is drawn
measured on the pixels so nothing can run off a plate and unmeasured fonts cannot hide).

**Found on the way.** (1) The editor tool this was written with turns a plain `\uXXXX` in a file into the character itself: U+2028
is a line end in a regular expression and broke one; every invisible or line-ending character in these files is written
`\u{...}`. (2) The first look at the cards showed what the numbers had not: names stacked on two lines at the full size
when one line a little smaller was better, a paragraph too small to read at the size the table sees, and a long name cut in
the default skin where a third line would have shown it. (3) The tests found that a Japanese opening bracket could be left at
the end of a line when the word it opens would not fit: a bracket and its word are now one unit, split only when the unit itself
is wider than the plate, and the balancing search will not go narrower than the widest unit.

## 29. The stage at player sizes, and chalk moderation (2026-10-04)

**Sizes.** `tools/stagecraft/bench/sizes-check.mjs` opens the host bench at five window sizes (down to 1366 by 768), takes the chalk, and asserts that every panel (the kit, the GM toggle, the blocking strip, the health report, the board key, the chalk hint) is inside the window and that none overlaps another. 15 checks, real browser.

**Moderation.** For the GM only: with no card held and no chalk in hand, a pointer resting on paint says "Painted by <name>" (`Wall#whoAt` reads the topmost layer whose pixel there is solid; `Chalk#painterAt` turns the id into a name). The strip gained **Wipe one…**: a dialog listing each painter with their tile count (`Chalk#painters`), which calls the store's existing `wipe(scene, { by })`, so one person's layer goes and the rest stays. The hover tip is now generic (`hover` for cards, `hoverWall` for paint). Checks: `bench/chalk-check.mjs` (48), `tools/stagecraft/chalk-checks.mjs` (strip now has seven buttons, for the live Foundry).

## 30. The token bridge: conditions as badges, the turn lit (2026-10-04)

SF2E data drives the cards, in the adventure's bridge, with Stagecraft knowing nothing of SF2E. **0 HP** knocking a card down was built earlier (`downByHp`, `fallByHp`). New, interface 0.7.0:

- **Badges.** `api.blocking.setBadges(scene, id, badges)`: up to four short labels (`core/badges.mjs`: text only, 16 characters, repeats dropped), written on the card in the published cast like `down`, so a reload finds them and nothing is written when nothing changed. `render/badges.mjs` lays them over whatever face a skin drew (`faceOf`, used at all four places a face is drawn, 3D and plain), down the top-left corner, so a skin need know nothing about them. The face key (`titleKey`) includes them, so a changed list redraws the face on the same texture. The adventure reads a party member's condition items (`badgesByConditions`: "Frightened 2", "Prone", "Dying 1") on create/update/delete of a condition item, for the card that carries their actor. `mirrorCards` keeps badges across a re-mirror.
- **The turn.** `api.blocking.setTurn(scene, id)`: lit exactly as the speaker is, but nobody turns to look (`Stage#setTurn`, `live.turn`). The adventure lights whoever's turn the fight tracker says it is on `updateCombat` (a party member by actor, anyone else by the name their card carries: `cardOfCombatant`), and puts the light out when the fight ends.

Checks: `module/stagecraft/test/badges.test.mjs` (6), a bridge test in `test/stagecraft-bridge.test.mjs`, and a real-browser check in `bench/host-check.mjs` (badges change the real face texture, the turn lights, both go again). The condition fields it reads (`system.value.isValued`, `.value`) are the ones the sf2e system itself uses (`gamesystems/sf2e/sf2e.mjs`); it has not yet been run in a real Foundry against a real afflicted character.

## 31. The staging editor, first slice: Keep places (2026-10-04)

Scenes are staged by hand in `stages.json`; the editor is how that moves into Foundry, in slices. The first is the cheapest useful one: **stage the cards by hand (drag them, a formation, anything), then press Keep places.** Where the cards stand (the selected ones, or everyone, after a confirmation) becomes their `home` and `homeYaw` in the published cast, so "Places" now goes back to there. `core/sync.mjs#commitHomes` is the pure part (nothing changes, and nothing is written, for a card already home); `foundry/blocking.mjs#keepPlaces` writes it; `api.blocking.keepPlaces(scene, ids?)` is the public face (interface 0.8.0). Checks: a unit test of `commitHomes`, the interface test, and `bench/sizes-check.mjs` (the wider strip still fits at every size).

(Bringing kept homes home is §32; the chalk box's spot is §33; dragging marks and zones is §35.)

## 32. Kept places come home (2026-10-04)

A kept home lives in the scene's published cast on the server, so on its own a redeploy that lays the scene out afresh would have overwritten it. So Keep places is filed, and brought home, the way her Scene Runner edits are:

1. Stagecraft raises `stagecraft.keep` (`{ scene, changed, homes }`; interface 0.8.0).
2. The adventure's bridge (`fileKept`) turns the scene's own people's homes into a stage entry's `places` and `yaws` by their raw keys (`placesRecord`; the party's row is the entry's `partyRow`, so the party is not filed) and files them in the module's `storage/stage-places.json` (`withKept`), which no deploy touches.
3. `npm run stages` (`tools/stage-places/pull.mjs`) reads it (read-only), keeps the record in `harvest/stage-places/`, and folds it into `module/blank-inheritance/stagecraft/kept-places.json` (`foldKept`: per scene and key, the newer keep wins; it prints what moved).
4. The bridge lays that file over `stages.json` when it reads it (`applyKept`: hers win key by key, the rest stays), so the next deploy lays the scene out by her places. `stages.json` itself is not rewritten (it is hand-formatted, and the overlay keeps what she did apart from what was authored).

Checks: `test/stagecraft-bridge.test.mjs` (the record, the filing, the overlay, the fold), `test/stage-places.test.mjs` (the tool). Not yet run against a real server: the write to `storage/` uses the same `writeStorageJson` the haunts use, and the pull the same inbox the haunts and scene edits use.

## 33. The chalk box's spot (2026-10-04)

"Box here" on the GM strip, then a click on the floor, puts the box of chalk there (`api.blocking.setChalkBox(scene, [fx, fy])`, interface 0.9.0). It is written into the scene's description (`chalk.box`, where an author would have put it), the stage is drawn again from it, and `stagecraft.keepBox` is raised. It comes home exactly as kept places do (§32): the bridge files it in `storage/stage-places.json` beside them (a keep of the places and a move of the box each leave the other alone), `npm run stages` folds it into `kept-places.json` (`box`), and the bridge lays it over the entry's `description.chalk.box`, so a redeploy no longer puts the box back. Checks: `badges.test.mjs` (the write, the refusals, the hook), the bridge test (filed, laid over, folded), the interface test, and `bench/sizes-check.mjs` (the strip still fits).

## 34. Cards stand in the painting's light (2026-10-04)

A lighting pass over every scene (shot with `tools/stagecraft/bench/shoot.mjs --rest` and laid out with `tools/stagecraft/contact-sheet.py`) found one thing wrong in all of them: a card was lit the same everywhere, a cream plate at one brightness in a sunlit classroom and in a dark tunnel, so it looked pasted on. Rather than hand-tune twenty-eight scenes' lights, a card now takes the light of the painting under its feet:

- `core/grade.mjs` (pure): the painting as a 48-column grid of colours; `lightAt(grid, fx, fy, { strength })` gives what to multiply the card's face by, from how bright the painting is where it stands (never below 0.4, so a card in the blackest corner can still be read) and which way its colour leans (cold in a teal tunnel, warm under a lantern, and nothing for almost-black, which has no colour). `easeLight` moves it a share at a time, so a card walking across a painting never flickers.
- `render/grade.mjs` shrinks the painting once into the grid (null if it cannot be read: then nothing is graded). The 3D picture sets the face material's colour from it (raised to a power, because the material multiplies in linear light and the scene's lights are bright: without it a quarter of the light was invisible); the plain picture multiplies a tint over the face.
- A scene may say `grade` in its description: 0 turns it off, 1 is the default, up to 1.5.

Before and after pictures are in `lab/shots/light-before` and `light-after` (gitignored: they show Ingram's art). Checks: `grade.test.mjs` (7), and the existing real-browser checks still pass. **A judgement call for her:** how dark the dark scenes' cards go is one number (`GRADE.floor`, 0.4) and one power (`GAMMA`, 1.5); the pictures are in the folder.

## 35. Dragging marks and zones: Edit stage (2026-10-04)

The last of the hand-staging pieces. **Edit stage** on the GM strip shows every mark as a ring, every corner of every zone as a square, each zone's middle as a dot and each edge's middle as a diamond, drawn over the painting (`foundry/stage-editor.mjs`; plain elements, so the 3D picture and the plain one are the same, and only a GM has them). Drag a ring to move a mark; a square to reshape a zone, with its outline following the pointer and one write on letting go; a dot to move the whole zone (it is cut short at the painting's edge rather than leaving it); double-click a diamond to add a corner there, a square to take one away (a zone keeps three).

- **Pure part:** `core/staging.mjs` (`moveMark`, `moveVertex`, `moveZone`, `addVertex`, `removeVertex`, `handlesOf`): each takes the scene's raw `marks` or `zones` and returns a new array, or the very same one when nothing changed, so nothing is written for a drag that went nowhere. Points are kept inside the painting and to three places.
- **Written** by `api.blocking.editStage(scene, edit)` into the scene's description (interface 0.10.0), where an author would have put it; `stagecraft.keepStage` says what every mark and zone is now. The stage is drawn afresh by a changed description, so the editor remembers it is on (`editorMemory`) and the GM is not thrown out of editing by their own drop; the handles read the scene itself, not the host''s copy, so they are right in the moment between.
- **Comes home** with the kept places (§32): the bridge files only the marks and zones that differ from the stages file as it was written (`stageRecord`: put a mark back where its author had it and it leaves the file); `npm run stages` folds them into `kept-places.json` (replacing what was kept: a mark put back is gone), and `applyKept` lays them over the entry''s description by id (an unnamed one is numbered by its place, as `scene.mjs` does).

Checks: `staging.test.mjs` (7), the bridge test, the interface test, and `bench/editor-check.mjs` (16, real mouse events: a player has none, the handles appear, a ring is dragged and ends where the pointer let go, a corner reshapes live and writes once, a zone is dragged to the corner of the painting and stays in, corners added and removed, never below three, editing survives the redraw). **Found on the way:** a handle redrawn when a click went nowhere never received the second click of a double-click.
## 36. A card's menu: right-click a card (2026-10-04)

Ingram: *"How do I trigger specific emojis on cards? If we don't have something for this maybe a right click context menu for
cards would be the perfect way to let me change things about them."* There was no way but writing them into `stages.json`
beforehand; now a right-click on a card opens its menu (`foundry/card-menu.mjs`, what it offers in `core/card-menu.mjs`).

- **Emotes**, for anyone who may put one on the card: a GM any card, a player one of theirs (hands off or not: an emote moves
  nothing). All thirty, faces, balloons and marks. Picked, one is shown once, as a reaction; with **Keep it up** on (remembered
  on that machine) it comes round every few seconds until **Clear**, as a regular's habit does. Clear takes off a scene's own
  habit too.
- **For the GM**: **Give them the floor** / **Take back the floor**, **Knock down** / **Stand up**, **Choose for a formation**
  (what Alt-, Ctrl- and Shift-click already did, now in plain sight), and **Open their sheet** for a card that names an
  `actor` its viewer may see (the party's cards do).
- **Written** on the card in the published cast (`api.blocking.setEmote`, interface 0.11.0; `api.emotes` lists them), stamped a
  quarter of a second ahead on the shared clock so every screen shows it together; a kept one survives a reload. Only a GM may
  write the scene, so a player's pick goes over the module's socket to the acting GM's screen, which checks the card is theirs
  and writes it; with no GM on, the player is told so.
- **The adventure's bridge keeps a chosen emote** (`chosen: true`) when it lays a scene out again, and puts a scene's habit back
  only where nobody chose otherwise.
- **A bug found doing it:** the stage timed emotes on its own clock, not the one every screen shares. A scene's habits only
  worked because their `t0` is just where in the round they start; one stamped on the shared clock never showed. Emotes are now
  timed on the shared clock, as walks are.
- The 3D picture fetches a card's new emote picture when its emote changes (before, only the one it was built with).
- **On top of everything** (Ingram, the same day: *"The right click menu appears behind the other UI - we need this right click
  context menu to be on top of everything else."*). The stage sits at the bottom of the page, under every window and panel, so
  a menu put in it was drawn under the adventure's deck and the rest. It now goes on the page itself, in the browser's top layer
  (a popover), with a z-index above Foundry's notifications as a fallback. `bench/menu-check.mjs` and the live check prove it
  the way a pointer would: at the menu's middle and near each corner, the topmost thing on the page is the menu, even with a
  page-wide cover added after it at Foundry's notification layer.

Checks: `card-menu.test.mjs` (12: who is offered what, where it opens, the stage showing a chosen emote once or kept, the GM's
write, the GM's screen taking a player's pick and refusing one on someone else's card, a player's screen sending rather than
writing), the bridge test, the interface test, `bench/menu-check.mjs` (26, real right-clicks on the bench as a GM and a player
on two screens), and a card-menu section in `foundry-check.mjs` 7d (a real player in a real Foundry). The other real-pointer
benches (host 26, editor 16, sizes 15, chalk 56) still pass.

## 37. A free view: pan and zoom, and room beside the drawer (2026-10-04)

Ingram: *"We currently lock the camera position and zoom during scenes but that's a bad idea. Let's free the user to pan and
zoom in and out again. Also, when the scene runner is opened it would be great if the camera zoomed out and repositioned the
scene so that it fits as best as possible in the width remaining. Scene which is under the scene runner is inaccessible."*

- **Every screen has its own view** (`core/look.mjs`): a look `{ s, cx, cy }`, never sent and never saved in the scene. Both
  pictures already drew through one `view`, so a look only has to become a view (`viewOf`) and the backends take it
  (`setView`, now part of the renderer contract). Picking, the floor under the pointer, chalk, marks, captions and the stage
  editor's handles all read that view, so they follow it without changes of their own.
- **The hands:** the wheel zooms about the pointer (the point under it stays under it); a left-drag on the bare stage, a
  right-drag anywhere but a card (a right-click on a card is still its menu), or a middle-drag pans; a double-click on the bare
  stage or the **Home** key (a Foundry keybinding, so it can be changed) glides home. A press is a click until it has moved four
  pixels. Zoom runs from half the size that shows the whole page to four times the cover, and a pan always leaves a fifth of the
  page on the screen.
- **Home** is the cover the stage always had, unless another module says its interface takes an edge of the window
  (`api.view.setMargins`, interface 0.12.0). Then the page's whole width is fitted into what is left and centred there:
  nothing lies under the interface, at the cost of a band above and below. `api.view.home()` glides there (420 ms, the scale
  by ratio so a long zoom does not rush). The adventure's bridge gives the Scene Runner's drawer as the left margin and calls
  `home()` whenever the drawer opens, shuts or is dragged; a player has no drawer and keeps the plain cover.
- **What stays put while a screen pans:** the box of chalk's place and the cover a formation keeps faces clear of are worked out
  at the home view, so the box does not hop about and a zoomed-in GM still lays a formation out for the table's screens.
- The adventure's older staged scenes (drawn by Foundry, not Stagecraft) were pinned by replacing `Canvas#_constrainView`. That
  override is gone: they are framed once when drawn and glide to fit beside the drawer through Foundry's public `pan` and
  `animatePan`, and Foundry's own wheel and drag work on them as on any map.

Checks: `look.test.mjs` (9: home is the old cover with no margins and fits the width beside one, the point under the pointer
stays put, the limits, the pan never loses the page, the wheel, the glide), a `flat-backend.test.mjs` case (picking and
projection follow a new view), the keys and interface tests, the adventure's camera tests (`tier1-camera-fit`, the Scene
Runner and Canvas contracts). Live, in the local Foundry on Kit Issue with real wheel, drags and keys: zoom about the pointer,
left- and right-drag pans, no card menu from a right-drag, double-click and Home go home, and with the drawer open the page
spans exactly from the drawer's edge (825.6 px) to the window's (1920), still zoomable there, back to the cover when shut. The
real-pointer benches (host 26, editor 16, menu 29, sizes 15) still pass.

## 38. The wings: who could still come on, on the GM's screen (2026-10-04)

Ingram, with a screenshot of the Scene Runner's side column: *"At the moment I have to fold the scene runner out to see it
(which takes effort each time) and we use a huge amount of space to do very little that is useful. Could scenes start with
NPCs already in place, then reveal them in the main scene viewer content?"* Bringing people on had lived in the Runner's
drawer (an On stage row and a Summon fold), away from the stage it changes. Now it is done on the stage itself
(`foundry/wings.mjs`, what it shows in `core/wings.mjs`; interface 0.13.0).

- **Who waits is the adventure's to say, not the stage's** (`api.wings.setProvider`): `{ people: [{ id, name, title?,
  portrait?, at?, size?, way?, note? }], ways?: [{ id, label }] }`, asked when a stage starts, whenever its scene changes,
  and on `api.wings.refresh()`. Someone with a card on the stage already is not shown: the card is them.
- **The tray**, for a GM only, along the top of the stage under whatever strips are showing (it moves down when they
  unfold) and centred in the part of the window the margins leave: a face for everyone waiting, a **Show on stage** key,
  and a box that finds anyone else (`api.wings.setFinder`, eight at most).
- **A faded card** stands where each waiting person with a place would stand, at the size their card would be (the stage's
  own card size, depth growth and riser for that point), dashed and translucent, the nearer drawn over the farther. Seen
  on that screen alone; never written to the scene and never sent. They step aside while chalk is in hand, a formation
  waits for the floor or the stage is being edited, and the eye hides them (remembered on that machine).
- **The same three hands everywhere** (a face, a faded card, something found): a **click** brings them on their own way;
  a **right-click** asks how (the provider's ways, their own first); a **drag** onto the stage brings them on where they
  are dropped, as a point of the painting. A drag let go anywhere but the stage, or put down with Escape, brings nobody.
  Each raises `stagecraft.bring` `{ scene, id, way, at, found }` on the GM's screen; the stage puts nobody on itself, and
  the person leaves the wings when the provider stops naming them (dimmed meanwhile).
- **An actor dragged from Foundry's own Actors list** and dropped on the stage (0.29.0; her word, 2026-12-01: "drag a token
  from the Foundry VTT actors area onto the Stagecraft scene and have it's Card appear in the scene right") raises the
  same `stagecraft.bring`, with the actor's `uuid` added and `found: true`, at the point of the painting it landed on. A
  GM's screen only; anything else dragged, or dropped off the picture, is left to Foundry, and a drop on the stage never
  also makes a token on the board under it. The adventure answers it: an actor that stands for a scene's person (the one
  the world sync made, or their stage figure) comes on as that person, this scene's own entry first, a held-back name
  kept; any other character or NPC as itself; a compendium's actor or anything that is not a person is refused with a
  word why. Dropping someone already on the stage moves them there.
- **A character put on by hand stays** (0.30.0; her word, 2026-12-01: "I tried to use the Stagecraft stuff to summon a PC to
  the stage Chk Chk but nothing appeared"): a party card the GM dropped or brought from the wings carries `byHand`, and a
  stage the party is not in (`party: "none"`) still draws it; the adventure's Book never takes it off when it moves the
  party.
- **Delete sends a card off** (0.30.0; "if I hit delete on a character on stage that should get rid of them from the scene
  (though we should remember who is specified as being in the scene in case we want to reset that)"): on a GM's screen,
  Delete or Backspace over a card (or with one card chosen) raises `stagecraft.sendOff` `{ scene, id }`; with no such card
  the key is Foundry's own. The adventure takes the card off; a party card the Book put there is left, with a word why.
  Who a scene begins with stays in its brief: the adventure's **Scene's people back** on the moments strip takes everyone
  but the party off and puts the scene's present people back, as when it was first opened.
- **The card menu takes another module's own things** (`api.blocking.setCardActions`): `provider(scene, cardId, card)`
  returns `[{ id, label, run() }]`, asked when a GM opens a card's menu and listed after the stage's own. A player's menu
  never shows them.
- **The adventure's answer** (`blank-inheritance/scripts/foundry/stagecraft-bridge.mjs`, D060): the people its scene's
  brief names, at the stage entry's places, their own way their authored arrival (walk on, announced, splash); anyone in
  any scene's cast, or any character or NPC in the world, from the finder; on a card's menu, **Send off** and **Tell the
  table their name**; and a brief's `present` people are already standing there the first time its scene is opened. A
  drop point is kept GM-side on the authored member (`stageAt`) and stands the new card there.

Checks: `wings.test.mjs` (9: who waits made safe, several providers put together, the limits, someone on the stage no longer
waiting, a faded card's box, a press becoming a carry, where the tray stands, what `stagecraft.bring` carries, the providers
and finders as registered), a `card-menu.test.mjs` case (another module's things, the GM's alone), the interface test, and
`tools/stagecraft/bench/wings-check.mjs` (33, real presses, right-clicks, drags and keys on the bench as a GM and a player:
the tray and the faded card for the GM only and in their places, each hand raising what it means, a drop elsewhere and
Escape raising nothing, the finder, the eye, someone whose card arrives leaving the wings, and another module's thing on a
card's menu run for that card). The adventure's side: `tier1-stage-wings`, `tier2-present-corpus`,
`tier3-stage-wings-contract`, and the bridge test.

## 39. Click to select, T to aim: every card has a token (2026-10-05)

Ingram: *"In order to reproduce the Foundry VTT behaviour better we need two things. Left clicking on a card should 'select' the
token of that NPC or PC. Pressing T whilst having your / a token card selected should allow me to target other things. Each scene
will need NPC tokens for it to work, just create very basic ones for now."* Foundry's own systems think in tokens: the one you
control is the one your rolls and sheet speak for, and the ones you target are what an attack is aimed at. So every card on a
stage now has a **real token** on its scene, never drawn (the stage is the picture), and a click and a T go through Foundry's own
`Token#control` and `Token#setTarget`, so `canvas.tokens.controlled` and `game.user.targets` are exactly what Foundry's own canvas
would give. Interface 0.14.0 (`api.tokens`); the files are `core/tokens.mjs` (pure) and `foundry/tokens.mjs`.

- **Tokens, made by the acting GM's screen** (`CardTokens#ensure`, at a stage's start and at every change of its cast): one per card,
  flagged `flags.stagecraft.card`, named and pictured as the card is (so only what the table may see: Law 11 holds by construction),
  linked to their actor, never hidden (so a scene given back to Foundry's canvas shows its people), put where the card stands as
  a fraction of the scene's rectangle. A card with a token whose card is gone loses it, a second token for one card goes, a changed
  name or picture follows, and **a token taken away by hand is made again at once**. Tokens without our flag (the adventure's hidden
  reference tokens, anything a GM placed) are never looked at. Nothing is written when nothing changed.
- **Whose actor.** The party's cards already name their character (`actor`). For everyone else the adventure answers through
  `api.tokens.setActorProvider`: a **basic NPC actor** per card id (`foundry/stage-figures.mjs` in the adventure): the generators' own empty
  sf2e npc (nothing authored is invented), a ring round its token, in a folder called *Stage figures*, owned by no player, flagged
  `stagecraftBasic` (and never carrying a `sourceId`, so the world sync's retirement of old documents can never mistake it for its own),
  **named and pictured from the card alone** (a world's actors reach every player's browser whatever their ownership says), renamed when
  the card is, one actor for a person in every scene. The finder and the Director palette leave them out. A card nobody answers for gets a
  token with no actor.
- **A click on a card controls its token** (a player only their own, as on Foundry's canvas; Shift adds for a player; a GM's Shift-click
  still chooses for a formation, and Ctrl-click and Alt-click are still the knock-down and the floor), then takes hold of the card as it
  always did. A click on the bare stage lets go (a drag that moves the view does not). Foundry only controls the active layer's tokens,
  so the token layer is activated first. **What is drawn:** a gold outline round the card (Foundry's border round a controlled token) and
  a ring on the floor; in the plain picture the same, as strokes.
- **T** (registered under our own key, before the game's, with Shift let through as Foundry does; with a card in the hand the key is still
  "turn its back"): on a card the pointer rests on that is not the one chosen, it **aims at that card** (Foundry's own T: the only target,
  or one more with Shift, or let go if already aimed at); anywhere else (the bare stage, or the card just clicked, which is where the
  pointer is) it **starts aiming**: a line at the top of the stage says so, a click on a card aims at it (Shift adds, a second click lets
  it go) and takes hold of nothing, a click on the bare stage clears every aim, and **T or Escape stops** (a further Escape clears who is
  aimed at). **What is drawn:** Foundry's four arrows round the card in the aimer's colour, with a pip for each aimer (so two players
  aiming at one card show both), at the card's own proportions, in front of cards behind it.
- **Read back at every frame.** Foundry 14 has no hook for a target changing (`targetToken` is gone), so what is controlled and who is
  aimed at, by every user, is read from the tokens each frame; a choice made anywhere else (the sidebar, another module, a key) shows on
  the stage, and the adventure's deck, which follows the controlled token, shows the card's HP and cast row the moment it is clicked
  (seen live). With no token to reach (no GM has opened the scene, or its canvas is not the one on screen) the stage still answers on
  that screen alone, with the same rule for who may choose which card.
- **Not built, on purpose:** a double-click opening the actor's sheet (Foundry's own double-click on a token); a card's token following
  the card as it is moved (the token is only where the card first stood: nothing reads it); unifying the GM's formation choice with the
  controlled set (a GM's Shift-click is still the formation's); real stats for the basic actors (none were ever authored).

**Who a token stands for, later the same day (the NPC Generator, `design/npc-generator.md`, interface 0.15.0).** The basic figure is now
the last resort. A provider may answer `{ id, link: false }` (each token its own copy of the actor, so each of a pack has its own hit points),
and the adventure's answer is, most real first: a creature that already has a finished statblock (the six giant centipedes are the sf2e
compendium's own: imported once, unlinked, nothing generated), the person's **real synced actor** (which carries the stat block the
generator wrote from the roster), else the basic figure. Seen live: six centipede tokens, one imported actor, hurting one leaves five whole;
Nobu's token, clicked, stands for an actor with his generated hit points.

Checks: `module/stagecraft/test/tokens.test.mjs` (22: the plan for which tokens a stage's cards need, what a click and a T do to the aim,
what T means where the pointer is, and the bridge against a stand-in that follows Foundry 14's own rules for control and aim), the
interface and key tests, `test/stagecraft-basic-actors.test.mjs` (the adventure's half: what a basic actor is made of and that it is made
once), `tools/stagecraft/bench/target-check.mjs` (32, real mouse and key presses on the bench as a GM and a player, through a stand-in for
Foundry's keybinding layer), and **`tools/stagecraft/foundry-token-check.mjs` (31, in the real Foundry with a real second player: the
tokens and their actors, a real click controlling the token, a real T reaching ours and not Foundry's own, aiming through
`game.user.targets` and seen on the other screen, a player controlling only their own, a deleted token made again, a renamed card
renaming its token and actor, and what is really drawn on the card's 3D views).** Run it after `npm run build:stagecraft`: **a live
check runs the built bundle, not the sources**, and a stale one passed everything it could and failed the rest in ways that looked
like bugs in the new code.

## 40. The party's rack, built (interface 0.17.0)

Stage.md §4.2 and diorama.md §11.3 had this designed since the first day (**decision G1**: "players always start in a
group, in the wings, and bring their own cards into the scene") but what actually shipped was `partyRow`, the
adventure's own on-stage corner formation — every party card standing on the painting from the very start, just
pushed to the edges. Found 2026-10-24, asked for in almost these words: six players' own cards were crowding the
stage. Built the same day as a core feature, not an adventure one, since any table with a party needs it:

- **Six fixed slots** (`core/rack.mjs`), three a side, as points of the 2560 x 1440 reference page — "the screen, not
  the painting" (diorama.md §11.3) — turned into real floor positions once per scene through the same unprojection
  the floor itself already uses (`diorama.mjs#unprojectFloor`), so nothing downstream needs to know the rack is not
  really part of the room. **First-draft pixel numbers, not yet checked against a real screen**: the geometry does
  not care what they are, and a live look may move them.
- **A racked card is a real card standing at a fixed place**, nothing more: half scale (`puppets.mjs#FEEL.parked`,
  defined on day one and never wired to anything until now), its handle out (`grip` pinned rather than sprung to 0),
  `home: "wings"` (`puppets.mjs#collide`'s own bump exemption, likewise built from the start and unused until now),
  and left out of magnets, Tidy and a formation's own sweep. Picking it up is the existing `hold()` — it grows to
  full size and comes off every exemption; letting go near a free slot is a new branch of `landingFor()`/`release()`
  that snaps it back in, exactly as letting go near a mark already did. Nothing in either renderer changed: a card
  at a fixed point, at a fixed scale, is exactly what both already know how to draw.
- **A scene never places the party** (the decision, finally built to match): `placeFor` returns no place at all for
  a `pc` card with nowhere explicit to go, so it has no `at`, and the rack is simply where a card with no `at` and
  `pc: true` starts. A party card already standing somewhere — the rack included, since its own position round-trips
  through the published `at` fraction exactly like any other — keeps it, a relayout or not, since a relayout is the
  scene's own authored places changing and that was never true of the party.
- **No new call was needed.** `stagecraft.drop`'s own event carries a new `rack` field (a slot id, or `null`); every
  other system (grab, bonk, formations, the renderer) already ran through code the rack only had to plug into.

Checks: `module/stagecraft/test/rack.test.mjs` (the slots, pure), `module/stagecraft/test/stage-rack.test.mjs` (11:
starts racked, an NPC does not, six fill six slots, holding un-racks, releasing near and far, a taken slot is
skipped, no bump between two racked cards, Tidy leaves it alone, a reload round-trips, a formation never sweeps it
up), and the adventure's own `test/stagecraft-bridge.test.mjs` (a party card gets no place at all, an NPC still
does, a relayout never un-places an already-placed one). **Not yet done:** a live or bench check of the actual
pixel geometry — whether the six slots really do sit clear of the deck on a real screen — and the "two bands of
three" shape of the rack itself (a fixed row today, not drawn as any kind of rack furniture).

## 41. The wing rail, and a first pass over speed and shadows (2026-11-21)

The audit of 2026-11-21 (`reviews/stagecraft-audit-2026-11-21.md`) found the GM's controls had grown into four strips
stacked in the top middle of the stage (35 controls at 12 px, over the part of the painting people look at), found
where the time and the memory went, and found why the shadows looked wrong. Ingram chose the wing rail of its three
layouts and answered the rest (ledger group X):

> 1.) I prefer wingrail and I'd like it to sit on the side of the Scene Runner itself in the Blank Inheritance module. 2.) It could go as small as 14 px.

**The wing rail** (`core/rail.mjs` pure: where the rail, its panel and the chosen cards' toolbar go; `foundry/rail.mjs`;
`foundry/arm.mjs`). Six keys stand against the right edge of whatever another module keeps down the left of the screen
(the adventure's GM Book, the Scene Runner's successor, reports its edge through `api.view.setMargins`), or clear of
Foundry's own controls when that is shut. Each key opens one panel beside the rail; one at a time; the same key, Escape
or a click on the bare stage puts it away.

| Key | Its panel | It shows on the key |
|---|---|---|
| Scene | the scene's moments first, then its switches (Life; Board, only where the scene has a fight board; Hands off), the formations, Tidy and Places | |
| Cast | the wings: who could still come on, and the finder (cleared each time the panel shuts) | how many are waiting |
| Light | the lighting desk, docked (lighting.md) | the colour of the light |
| Chalk | who may draw (as the scene says, off, zones, anywhere: pressed, not cycled), Freeze, Hide, Undo, Box here, Wipe, Wipe one | |
| Table | how every screen at the table is coping | a dot when someone is slow (amber) or struggling (red) |
| More | Keep places, Edit stage | a gold dot while Edit stage is on |

- **The components did not change**: the rail owns where things are and which panel is open, and the same blocking,
  chalk, wings, health and lighting-desk components are mounted into its panels.
- **The cards the GM shift-clicks get a toolbar of their own**, standing over them as the picture moves: how many,
  Down, Keep here, Clear, and the formations.
- **One-way things ask for a second press instead of a dialog** (Wipe, Wipe one, Keep places): the button says "Press
  again to…" for a few seconds, and goes back to itself if no second press comes.
- **Nothing is smaller than 14 px.** The line that says what a press is waiting for stands at the top of the stage only
  while something waits, and takes no click.
- **Escape closes the innermost thing.** The host listens on the document as the key is captured, after the window;
  what opens over the stage for a moment (a card's menu, the wings' ways, a face being carried) listens on the window
  and keeps the key, so Escape closes it and not the panel under it as well. Foundry's own keys still come last.
- **Edit stage puts the panel away**, since the handles are drawn all over the painting.
- **Every control steps aside while chalk is in hand**, as before.
- **The GM's stage starts past the rail** (`core/rail.mjs#viewMargins`), as it already started past the GM Book: the GM's
  view is fitted beside both, so the page that holds the marks, the zones and the party's rack is not under a key (found
  in the first pictures: the left rack stood half behind the rail). A painting wider than the page still runs on under the
  rail, and so does a sliver of a card standing at the page's very edge. Only the GM's framing changes; where people stand
  is the same on every screen. The cost, at her window: with the Book open the GM's stage loses the rail's 94 px of width
  (about 5% with a 520 px Book); with it shut, it stands right of the rail instead of filling the window.

**Speed** (asked: "FPS and slight lag when rapidly moving the characters around"):

- **One buffer instead of two** for the effects pass at the end of each frame: its last pass draws to the screen, so it
  no longer swaps between two full-size, 4x multisampled buffers (`render/three/post.mjs`): about 410 MB of the
  graphics card's memory at her window, by arithmetic.
- **Fewer pixels**: the high tier's budget is 5.6 million (8.5 before): at her window, about 1.31 pixels for each of
  the page's (`render/contract.mjs`).
- **A held card is drawn at the display's own rate**, up to 120 a second on the high tier when the display is faster
  than Foundry's cap (`core/pace.mjs#boostFor`); at rest the stage eases off to 20 a second (30 before).
- **Zone outlines are drawn one zone at a time** (`render/three/overlay.mjs`): a card dragged over the zones redraws only
  the outlines it changes, not the whole board. Measured on the processor during a fast drag: 3,168 KB sent to the
  graphics card per frame before, 502 after.
- **Not changed, by design:** a held card trails the hand by about 45 ms (feel.md K3). That trail is the wiggle; it can
  be made shorter, at the wiggle's expense, only if she says so.

**Shadows** (asked: "I would rather that shadows were subtle than obviously wrong looking"):

- **Soft edges**: every lamp's shadow is sampled 16 times across a soft disc (`render/three/soft-shadows.mjs`; three.js
  r186 takes 5), and fades out towards the sides of the lamp's view instead of ending in a straight cut.
- **Faint**: a lamp's shadow darkens at most 0.55 of what it did, a footlight's 0.35 (`render/three/world.mjs`,
  `SHADOWS`); the edges blur over 9 and 12 texels.
- **Short**: the footlights stand 210 units up and aim at the back of the stage (26 before, which laid every card's
  shadow along the floor as a long spike and threw a giant one up the back wall).
- **What it cannot fix yet:** the stage does not know where a painting's floor really is, so a shadow can still fall
  where the painting shows a wall or a counter; it is only faint enough not to shout. The way to fix that properly is
  the proposal in [scene-geometry.md](scene-geometry.md) (ledger X4), not built.

**The owners' marks** (asked the same day: "can we find a nicer more subtle way to show which card is owned by what player,
the neon donuts aren't a great fit for the visuals"): the glowing ring round the foot of a player's stick is now a band of
lacquer painted round the grip in that player's colour (`render/stick.mjs`, the same in both pictures). It gives off about a
fifth of its own colour, enough to read in a dark scene and too little to glow; the enamel strip on the card's foot says the
same. A card nobody owns has neither. Checks: `three-resources.test.mjs` (the band, its colour, no glow, none for a card
nobody owns) and `flat-backend.test.mjs` (the plain picture paints it, and draws no ring).

Checks: `module/stagecraft/test/rail.test.mjs` (8: where the rail, panel and toolbar go, the GM's view starting past the rail, the six keys and their words,
every size in the rail's styles 14 px or more, the second press), `pace.test.mjs` (the idle rate, the boost, a held card
counted as moving, the health meter not fooled by a boosted draw), `three-resources.test.mjs` (one buffer bound across
five draws; the pixel budget), `zone-outlines.test.mjs` (7), `soft-shadows.test.mjs` (4: the patch fits three's
shader, once, and says so loudly if three changes). In a real browser, on SwiftShader so no graphics card is taken:
`host-check.mjs` 65 (the rail at rest and beside a 520 px drawer, every panel, the 14 px floor in each, the chosen cards' toolbar, the stage starting past the rail; at 1x and 2x), `bench/live-chalk-check.mjs` 54 (the live check's chalk checks, moved onto the rail; the two-press Wipe), `sizes-check.mjs` 40 (five window sizes), `wings-check.mjs` 39 (Escape closes the innermost thing), `light-desk-check.mjs` 21, `editor-check.mjs` 18 and `health-check.mjs` 12 (its speed test and frame rates need `--gpu`), all passing. They now share `tools/stagecraft/bench/kit.mjs` (Chrome's flags, the rail's keys, a bare point of the
stage). **Not yet done:** the live check against the real Foundry (`foundry-check.mjs`, its chalk checks moved to the
rail but not run there), and frame times measured on her graphics card.

## 42. A last look before hers: a new test bed, pictures and fixes (2026-11-21)

> You have a last pass here where you can improve the Stagecraft visuals before I take a look. Look at Stagecraft in a nicely authored new scene, take screenshots, critique them and then improve the code one last time before I take a look at them.

**The scene.** A sixth test bed, the tatami room (`scene-geometry.md` §8): a sunlit room seen straight on, measured by the
scene-geometry tool and judged by eye, with its story marks in the open middle of the stage. It was pictured on the bench,
on the processor, with a stand-in cast on its marks (served to the bench only: the scene itself has no cast), from both
seats, with a card held, one throw of each die (the dice's prototype, `?dice`), and two of the lighting desk's looks.

**What the pictures showed, worst first.**

1. **The party's rack cut its outer cards a quarter off the window** and left two faces as slivers behind the third, at
   the real scale cards now have (1.32 here). Fixed: the rack is laid out for the scene's own cards
   (`core/rack.mjs#rackLayout`): the outer card a margin and half a card in from the edge, each card overlapping the
   next by no more than 42%, and the inner card no further in than 30% of the page, so the middle stays open. The
   bridge's on-screen check (`test/stagecraft-bridge.test.mjs`) measured the party's row, which the party no longer
   stands in since the rack (§40), and so passed; it now measures the rack too.
2. **The lighting desk's looks coloured the black round the stage**: Dusk made a red slab of the band under the painting,
   Night a navy one, because the grade's colour pushes are offsets. Fixed (`render/three/post.mjs`): every push waits on
   light, and exactly black is what nothing was drawn on, so the painting is graded as before.
3. **The ring under a card its player controls was a glowing gold ellipse**, another of the "neon donuts" (§41). Fixed:
   a slim brass line drawn over the picture, not added to its light (`CONTROL_GOLD`), and the outline round the card the
   same.
4. **Two of the scene's own marks stood where the party's rack covers them, and one straight behind another.** Fixed in
   the scene's judgement: the story marks keep to the open middle, and the marks in the corners are for after the
   players bring their cards on.

**Not fixed, for her to decide.**

- A card behind a low table loses its name plate: the table hides the bottom of the card, where the name is. A name shown
  above such a card would be one way.
- The shadows are soft and faint, as she asked, but on a dark floor they barely show, and the soft dot under each card is
  too faint to see, so a card can look pasted on. A firmer contact shadow at each card's foot would ground it without any
  long shadow.
- Dusk on an already golden painting reads as an orange filter.
- The risen dice stand over a front card's name plate. That is the dice's own build (`bi-4nv`, its step 3).

**Checks.** Stagecraft's own tests (669): `rack.test.mjs` (every card of the party wholly on the page at four card
sizes, each face showing, the middle open; the layout's numbers) and `three-resources.test.mjs` (the grade leaves black
alone; the control ring and outline are brass, not a glow). The bridge's on-screen check, now covering the rack.

## 43. Her look on the live server: the drag, the controls in the Book, grain, framing (2026-11-21, interface 0.19.0)

She looked at the test beds on the live server the same afternoon (ledger group AA). Every one of her points is mended,
each with a test; pictures from a real Foundry (the playtest rig's, at her window's size, on the processor) are in the
report she was sent.

**The drag.** "When I drag a card towards the back of the 'the atrium' scene instead of going towards the back it ends up
moving right." Three causes (`core/hand.mjs`): the hand followed the pointer on a level plane at the height the card was
taken by, which in a painting seen from low down stands near or above the eye; the back of the floor was the same fixed
depth on every stage (-2300), short of the atrium's own mark at the foot of the stair; and past it the floor under the
hand ran away from the vanishing point. Now the card's foot is kept under the hand on the screen (the host's drag,
`Stage#floorUnderHand`); the back is as deep as the scene's own marks and the foot of its cut-outs, with room behind
(`floorReach`, never shallower than before); past either end the card stops under the hand; across, it keeps to the
painting at its depth. A party card may be carried down to its rack wherever the rack stands (in the atrium it stood out of
any hand's reach). The atrium's front-left column was judged standing at the picture's very foot (0.945); its foot is at
0.88, where its lit face meets the polished floor, so a card can now stand in front of it as well as behind it. Checks:
`test/hand.test.mjs`, and `tools/stagecraft/bench/drag-check.mjs` with the real mouse.

**The controls in the Book.** "The Stagecraft UI needs to be smaller and when I said it should be attached to the scene
runner I meant it should be a button inside that Scene Runner perhaps at the top to open it." The wing rail (§41) is gone.
The GM's controls are one compact panel, a row of small keys along its top (`foundry/rail.mjs`, `StageControls`), and
another module gives them a home of its own (`api.controls.setHome`): the adventure's GM Book has a Stage key first on its
top row, and its Stage drawer is where the panel stands, off the stage and under nothing. With no home given, a small
Stage key on the stage opens the panel under it. Every rule that styles the panel is scoped to `#stagecraft-stage` and
`#stagecraft-dock` alike, so it keeps its look in the home (`:is(...)`, id-strength, so the home's own button rules cannot
reach in). The Stage key in the Book wears a dot when the controls call for the GM's eye (`stagecraft.controls`).

**Grain.** "It's more like a scrolling texture than evolving grain." The old grain hashed a sine of the time: changing the
time moved the whole pattern. Now each frame of film (24 a second) is a fresh field from a hash of the pixel and a seed that
jumps (`render/three/post.mjs`, `GRAIN`, `grainSeed`), added in the light the eye sees, strongest in the middle tones,
never on the black round the stage. Tested on single-precision arithmetic, as a graphics card does it.

**The view.** "...show as much of the scene as possible with a margin around the edge to give a little breathing room. If
things are covered by the UI they become harder to use." Home is now the whole page fitted inside what the interface leaves, with breathing room (`core/look.mjs`,
`BREATHE`); Foundry's own scene controls, sidebar and hotbar are counted without being asked (`foundry/margins.mjs`,
`foundryMargins`), the adventure reports the Book, its session rail and the deck; the host watches the margins on a clock
of its own, four times a second, and glides home when they move (a still stage draws seldom, so a watch tied to drawing
missed a drawer being dragged). And only the page is drawn: the margin round it is black, the edge soft, the vignette measured
from the picture's own edges (`pageFrame`; the last pass's mask, a scissor on the lowest tier, black paint on the flat
stage), so the scene's edges show and nothing of it runs on under the interface.

**Not Stagecraft's, done beside it** (the adventure's GM Book and deck, `design/gm-book.md`, `design/objectives.md`): the
Book's width is its own edge, with a grip on it; A- and A+ for its words, on its top line ("losing height... a whole row
with very little on it"); the Admin key on the same line, wide and bold; the objectives on the deck's left shoulder, by
default, with a switch.

**Checks.** Stagecraft's own tests (605), including `hand.test.mjs`, the page's black margin and the grain in `three-resources.test.mjs`,
`look.test.mjs`, `rail.test.mjs` and the interface contract; the bench's host check (71, the controls on the stage and in a
home, the view refitting by itself beside a drawer), its other checks, and `drag-check.mjs`; the main suite. Not measured on
her graphics card.
