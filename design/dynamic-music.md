# Dynamic Music

Built 2026-10-24 onward, alongside [`design/stagecraft/lighting.md`](stagecraft/lighting.md) (one brief, two
systems — see "Her words" below). This document describes what exists and runs, in the same spirit as
[`design/audio-system.md`](audio-system.md): the pipeline, the shared state, the engine, and the research the
design actually leans on. Where something is deliberately not built, it says so under §9.

The short version: **eighteen modular songs, each a set of layerable stems rather than one fixed track, are
loaded onto every player's machine ahead of time; a GM's mood dropdown and six-step slider cut cleanly between
prepared combinations, on the beat, never crossfading two arrangements into mush; a character or faction owns
specific stems, so their presence on the stage brings their part of the song forward and holding their card spot-
lights it further; an absent character's own theme can still be evoked, gently; and two themes can meet, either
layered together (if a rubberband copy exists) or handed off at the next musical phrase.**

---

## 1. Her words (story/sources/S002.md, 2026-10-24)

> *Two major notes, big features we need to discuss in depth: One, it's a stage system so we need to give me
> control of lighting as if I were at a theatre lighting rig. [...] Second, we need to think about music and
> dynamic music at that. I have downloaded into the audio intray some 'modular music' — the goal here is to queue
> up players/users machines with all the music for a scene and then give the GM a single slider in the lighting
> panel at the side which allows the GM to ramp up the intensity of the music in a scene. [...] I imagine the
> slider for intensity to click to certain positions because we're looking to create distinct moods then
> intelligently cut between them to avoid the problems of blending music. All the modular music chunks are the
> same BPM and designed to be layered together, I can't wait to see what you achieve.*
>
> *One way to empower the music and do it automatically is to give certain characters in scenes parts of the
> song and when the character is visible (not hidden) in stage craft we fade in their contribution to the overall
> song, when they are selected and being moved around we boost that part of the song louder [...]. We treat the
> music itself as a leitmotif system where we try to keep the appearance of dynamic tracks linked to specific
> groups [...]. [...] even in scenes where they are not present we can pick a quieter gentle version of their
> track to [bring] in in scenes where they are not present but we wish to evoke the memory of them.*
>
> *The best way to test it [is to] prerender some songs which are designed to show off how different moods for
> different scenes could be made [...] or that allow us to highlight say different people within the same
> organisation by highlighting one instrument over the others, then when multiple NPCs come together we combine
> them, you could create a whole test bed of case studies [...].*

Two things in that brief are hers to decide, not mine: who and what the quoted paragraphs' own examples name (the
exact groups and people, which set fits which) is **story-adjacent and belongs with the rest of her words, in
story/sources/S002.md, this same entry** — a hint for later casting, not a reservation; nothing in
`data/campaign/asset-registry.json` is reserved on it, the same discipline the Music Lab's own case studies
follow (their casting is an example she reassigns in the Lab, never built content). And *"Eventually we may even
start generating music procedurally"* is recorded here as an aspiration, not a plan — nothing below works
toward it.

---

## 2. Words

| Word | Means |
|---|---|
| **Set** | One modular song: `audio/in-tray/music/modular_music/`'s own files, grouped by pack code and BPM (`tools/audio-pipeline/core/music-sets.mjs#groupStems`) |
| **Stem** | One loop of a set — a single instrument or layer, 4, 8 or 16 bars long at the set's own tempo |
| **Mood** | A named ladder within a set's own stems ("default" is the only one the pipeline proposes; her own real moods, once decided, go in `data/audio/music/sets/<slug>.json`) |
| **Step** | One of six shared positions on the intensity slider: Hush, Hint, Undercurrent, Tension, Drive, Full (`core/music-transport.mjs#MUSIC_STEPS`) |
| **Voice** | The stem or stems one card owns within the currently playing score (`musicState.voices`, fileName → cardKey) |
| **Memory** | The one stem that stands for an absent card or faction's own theme, gently (`musicState.memory`, cardKey → fileName) |
| **Score** | One scene's dynamic music as it is actually playing right now: which set, its tempo, its mood/step, who owns what (`musicState`, the shared world setting every client reads) |
| **Meeting** | A second set, already retimed onto the score's own grid, layered over it — or the score handing off to it outright (`musicState.meeting`) |
| **Conform** | A rubberband copy of one set's stems at another set's own tempo and key (`tools/audio-pipeline/conform-music.mjs`) |

---

## 3. The pipeline (`tools/audio-pipeline/`)

Three tools, read together in [the pipeline's own README](../tools/audio-pipeline/README.md#dynamic-music-a-separate-set-of-tools):

- **`analyse-music.mjs`** — reads the 270 files in `audio/in-tray/music/modular_music/` (never modifying them),
  groups them into 18 sets by pack code and BPM, confirms each stem's bar count from its own decoded duration, and
  proposes one gain for the whole set from its own reference stem (never a stem's own loudness — the composer's
  own balance between stems is what must survive, not each stem's own absolute level). Writes
  `data/audio/music/analysis.json` (every set, every stem, measured) and one `proposed/<slug>.json` ladder per
  set, each stem placed by what role it plays (bass/pad/drone → Hush, chord/pluck → Undercurrent, drums/lead/
  vocal → Drive, a full-mix or songstarter section → Full). **A proposal, not a decision** — Ingram's own moods,
  once she has heard them in the Music Lab, go in `data/audio/music/sets/<slug>.json`, a file this tool never
  writes or reads.
- **`encode-music.mjs`** — encodes every set's own loop stems to Ogg Opus (never trimmed, never loop-folded: a
  stem is not a library asset, and the loop point IS the whole file), every stem of a set at that set's own one
  shared gain. Writes `audio/library/music/<slug>/<stem>.ogg` (served exactly like every other processed audio,
  `blank-inheritance-audio/music/…`) and `data/audio/music/encoded.json` (which stem encoded to which served
  path, read by the engine instead of re-deriving ids from filenames client-side).
- **`conform-music.mjs`** (built 2026-10-24) — the pair of sets a theme needs to be able to meet another in. Always
  rewrites `data/audio/music/conform-proposed.json`, every pair close enough in tempo (about 4%) and key (about 2
  semitones) to be worth conforming, from the analyser's own compatibility matrix re-filtered to that tighter
  tolerance — nearest first. Only actually retimes a pair once it is named in `data/audio/music/conform-pairs.json`
  (Ingram's own call, a file this tool never writes — conforming is real processing for a real file, worth doing
  only where the story wants two themes able to meet). Needs ffmpeg's `rubberband` filter specifically, checked
  before anything runs (`adapters/ffmpeg.mjs#ensureRubberband`) — not every build has it, since it is GPL and
  often left out of distributable ones. Verified for real against the project's own ffmpeg build: a 32-stem pair
  (Grand Master/Ki, both directions) retimed clean, every output decoding correctly and landing on its expected
  bar count at the destination tempo.

§8 below records a real correctness question this pipeline's own numbers raised but did not resolve.

---

## 4. The shared state (`core/music-director.mjs`)

One world setting, `musicState`, written by a GM and read by every client — Foundry's own `game.settings`
replication, the same "generate the real document, never broadcast and rebuild" principle `audio-system.md` §1
already settled on for everything else.

```
score      which set is playing (a slug), or null
epoch      the shared clock's own time (seconds) of this score's bar 0
bpm        the score's own tempo
mood/step  the TARGET mood and step
fromMood/fromStep, changeAt   what was playing before a quantised change, and when the new one actually takes over
rev        a plain counter, bumped on every write
voices     fileName -> cardKey, fixed for the life of the score
memory     cardKey -> fileName, also fixed for the life of the score
remembering   the one cardKey currently being gently recalled, or null — survives a mood/step change, resets on a score change
meeting    { score, mood, step } | null — a second set layered in, conformed FOR this specific host; resets on a score change
```

**Score changes are instant** (bar 0 is now — there is no old grid left to land a change on). **Mood and step
changes are quantised** to the next 4-bar phrase of the score's OWN grid (`core/music-transport.mjs#nextChangeBoundary`),
so every client switches on the same bar rather than each applying it the moment its own message arrives — the
half-second minimum lead is the same rule a late marker or a sting's duck already follows. **Memory and a fresh
meeting layer need no quantising at all**: starting a stem nobody was playing has no existing loop to stay in
phase with, the same reasoning that already covers a stem's own first entrance into the main mix.

Every client derives its own schedule from this one record (`foundry/music-engine.mjs`): the look-ahead scheduler
ticks every 25ms and schedules up to 200ms ahead on the AUDIO clock, never a JS timer alone (§7's "two clocks"),
through the same duck/bus/limiter chain playlist beds already use (`audio-engine.mjs#musicDestination` — the
GM's music fader, a sting's duck and the limiter all already apply).

---

## 5. Leitmotifs: voices, the grab boost, memory, meetings

**Voices.** A score's own `voices` map says which stem each card owns. `core/music-score.mjs#targetMix` silences
an owned stem the moment its card leaves the stage (Law 11's own reasoning the other way round: nobody not
present is heard either) and brings it back the instant the card returns — no fade-up choreography, the stem
simply joins the mix like any other that the current step calls for.

**The grab boost.** A card actually held — picked up, in Stagecraft's own terms — reads `+4 dB` within 150ms;
every other owned, audible stem ducks `-1.5 dB` while something is held, so the hand on the stage always reads as
the loudest thing in the mix. Wired to Stagecraft's own real `stagecraft.grab`/`stagecraft.drop` hooks (not a
simulation of them), which fire identically on every screen through the same socket that already moves a held
card for everyone — `setPresence()`'s `present`/`held` fields are set independently, so the published cast
changing never resets the grip, and the grip changing never resets who's on stage.

**Memory.** The `voice`/`voice-stop` cue steps ask every client to gently remember one absent card or faction's
own theme: their own stem, low-passed (800 Hz) and given a short synthetic reverb (`core/audio-mix.mjs#reverbImpulseSamples`
— a deterministic noise tail feeding a real `ConvolverNode`, not a shipped impulse-response file), well under the
real mix. **Only for the case the design itself calls "compatible"**: the stem has to belong to the score already
loaded, so nothing new needs decoding and the same clock already applies. It yields automatically the moment the
remembered card is actually present — the real mix already speaks for them by then.

**Meetings.** The `meet`/`meet-stop` cue steps name a visiting set. If a conformed copy exists (§3), the visitor
layers into the host's own mix, driven by its OWN mood/step ladder exactly the way the host's is, with no extra
gain applied — the conformed file already carries the visitor's own composer-balanced level, the same way every
native stem does. If no conformed copy exists, the host hands off to the visitor's theme at the next phrase of
the host's own grid, rather than cutting it off mid-bar or risking a layer that would audibly drift — built as a
deferred, perfectly ordinary score change (there is no second, parallel transition state to keep in sync; the
wait itself is the quantising), timed on the acting GM's own client.

What memory and meetings both deliberately leave unbuilt: a memory phrase from a set that is NOT the one
currently playing (the design's own "otherwise" case), and a true crossfaded handoff that keeps the old score
audibly dying away while the new one rises — the implemented handoff is a clean cut at the boundary, not a
cross-fade of two different tempos. Both need either the conform pipeline extended to render short, standalone
phrases, or the same two-score-at-once architecture meetings already does for the compatible case, with no clock
shared between them. Real future work, not started.

---

## 6. The six-step slider and talk-safety

Every mood's own ladder fills the same six slots (`stemsForStep`): Hush, Hint, Undercurrent, Tension, Drive,
Full. A louder step keeps every quieter step's own stems playing and adds more on top — it never swaps the mix
out from under itself. Hush and Hint are meant to stay talk-safe (pads, bass, no lead melody) so dialogue can run
over them; nothing in the pipeline enforces this yet — it is `proposeStep`'s own heuristic (bass/pad/drone →
Hush) and Ingram's own ear once she is in the Lab, not a checked rule.

---

## 7. Research this leans on

Claims below are what the cited source actually says, checked, not recalled from memory — see each source for
the full picture; summaries here are deliberately short.

- **iMUSE (Michael Land and Peter McConnell, LucasArts, patented 1994; first used in *Monkey Island 2*, 1991).**
  McConnell's own account: the system's real innovation was in **beat-synchronous horizontal transitions** —
  moving between pre-composed branches at particular beat or measure markers — plus **vertical layering**,
  several parallel streams mixed at once, the layer audible at a given moment decided by what is happening in the
  game. **A genuine terminology trap, worth repeating rather than silently resolving:** McConnell notes Wwise's
  own documentation uses "horizontal" and "vertical" the OTHER way round from iMUSE's own usage — there is no
  universal convention across middleware, and this document's own "the mood dropdown picks the ladder, the
  slider walks it" is closer to iMUSE's vertical sense (several layers, which one is audible) than its horizontal
  one (branching the timeline itself), which this system does not do at all: a score's own bar grid never
  branches, it only ever gains or loses layers.
  [IMUSE (Wikipedia)](https://en.wikipedia.org/wiki/IMUSE),
  [interview with Peter McConnell](https://www.audiogang.org/interview-with-brutal-game-composer-legend-peter-mcconnell/).
- **Winifred Phillips, *A Composer's Guide to Game Music*, and her GDC 2020/2021 talks ("From Spyder to
  Sackboy").** Horizontal re-sequencing rearranges a composition's own sections while the music keeps moving
  forward through time, every segment flowing into the next without announcing that anything changed; vertical
  layering adds and removes layers in response to game events. Her own later work is explicitly about
  **hybridising** the two rather than picking one — this system is a vertical-layering design through and
  through (nothing here re-sequences a composition's own section order), which is an honest, narrower slice of
  what her own practice covers, not a rejection of the rest of it.
  [GDC talk summary](https://www.gamedeveloper.com/audio/hybrid-horizontal-vertical-structure-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-).
- **Wwise (Audiokinetic) and FMOD (Firelight).** Both middleware packages implement the same shape this system
  does by hand: a parameter (Wwise's RTPC, FMOD's labeled/discrete parameter) drives which layers of a Music
  Switch Container or a Transition Timeline are audible, and a transition is quantised to a grid rather than
  cutting or fading at an arbitrary instant — Wwise's own Transition tab sets how long to wait before a switch
  actually takes effect; FMOD's Transition Timeline added quantized transition regions snapped to the pulse of
  the music specifically so a change never lands off the beat. This system's own `nextChangeBoundary` is the same
  idea, built by hand because nothing here runs inside either engine.
  [Wwise Q&A on state-change timing](https://blog.audiokinetic.com/qa/273/changing-states-in-music-switch-container),
  [FMOD Studio parameters documentation](https://www.fmod.com/docs/2.03/studio/parameters.html).
- **Wagner's leitmotif, and the older reminiscence motif it is routinely confused with.** Late-18th-century
  French opera (Gluck, Grétry, Méhul) already used a **reminiscence motif**: a theme that returns once, at a key
  plot moment, to link back to an earlier one — used occasionally, not systematically. Wagner's own innovation
  (his own term was *Hauptmotiv*, "principal motif," 1877; "Leitmotiv" is Hans von Wolzogen's word, from his 1876
  guide to the *Ring*) was to make the technique **systematic**: hundreds of motifs across the *Ring* cycle, each
  tied to a specific character, object or idea, combined and transformed as the drama itself develops. The two
  concepts in this system map cleanly onto that historical split: **voices** (a card's own stem, present only
  while they are, boosted while held) is the fuller, Wagnerian sense — a standing association, always potentially
  active. **Memory** (the gentle recall of someone absent) is closer to the older, simpler reminiscence motif —
  one quiet callback to a specific person, not a combinable system of its own.
  [Leitmotif (Wikipedia)](https://en.wikipedia.org/wiki/Leitmotif).
- **"A Tale of Two Clocks" (Chris Wilson, web.dev — a web-audio-programming article, not a GDC talk, a
  correction against this project's own earlier shorthand for it).** The Web Audio API's own clock
  (`AudioContext.currentTime`) and JavaScript's own timers drift apart under load; the fix it recommends is to
  schedule slightly ahead of actually needing it, on the audio clock, re-checking on a steady tick rather than
  trusting a `setTimeout` to fire exactly on time. `core/music-transport.mjs`'s own 25ms tick and 200ms
  look-ahead window is exactly this pattern, and the module's own code comments already cite the article by this
  name — this document corrects the earlier assumption that it was a GDC talk.
  [A Tale of Two Clocks (web.dev)](https://web.dev/articles/audio-scheduling).
- **Loudness practice (EBU R128 / LUFS).** Already the subject of `design/audio-system.md` §2.1 in full; this
  system's own gain is computed by the exact same `planGain` the rest of the pipeline uses, from one reference
  stem per set rather than each stem's own measured loudness (§3 above) — the one genuinely new wrinkle for
  dynamic music, not a new loudness rule.

---

## 8. A real finding, found and fixed the same day

Measured while building meetings (2026-10-24): a set's own gain correction (`analysis.json`'s `gain.gainDb`) was
applied **twice** for the main score's own stems — once baked into the file at encode time (`encode-music.mjs`,
confirmed by measuring a real encoded file: exactly -18 LUFS, the correct target), and again at playback
(`music-engine.mjs#tick`'s own `engine.setDef.setGain`). Every corrected set was playing back quieter than
intended by roughly double its own correction. The meeting-layer code written the same day never repeated the
mistake (a conformed stem's gain is applied once, at encode time only) — which is also the fix: `music-engine.mjs`
no longer computes or applies a set-level gain at playback at all, trusting the encoded file's own baked-in
correction the same way the meeting layer always has. A regression test (`test/tier4-music-engine.test.mjs`)
plays a set whose analysed gain is a dramatic -20 dB and checks that its stem's own node gain still reads a
plain 1 — proving the correction no longer touches playback, however large it is.

---

## 9. Deliberately not built (yet)

- **The Lab's remaining case studies** (two groups meeting, memory under a scene, a campaign-long theme arc, one
  pack's own regional flavour against a named NPC, talk-safety demonstrated): the engine behind all of them now
  exists (conform, memory, meetings); rendering them against real casting is Ingram's own call once she has used
  the Lab (§1).
- **Procedural generation** — her own "eventually," recorded, not planned.
- **A memory phrase, or a meeting's layer, from a set that is not the one loaded** — the design's own "otherwise"
  case for both (§5), needing either an extended conform step or a second simultaneous clock.
- **A true crossfaded handoff** between two different tempos — the built handoff is a clean cut at the next
  phrase, not a cross-fade (§5).
- **Enforcing talk-safety** at Hush/Hint (§6) — a heuristic and her own ear today, not a checked rule.
- **Choosing the first Episode One scene to actually run dynamic** — hers to pick (the plan's own build order's
  final step).

---

## 10. Where the code lives

| Piece | Pure (`scripts/core/`) | Adapter (`scripts/foundry/`) |
|---|---|---|
| The shared state, its transitions | `music-director.mjs` | `music-director.mjs` |
| The bar grid, the two clocks | `music-transport.mjs` | — |
| The target mix (voices, presence, held) | `music-score.mjs` | — |
| The scheduler, memory's chain, meetings' layer | — | `music-engine.mjs` |
| The meet/meet-stop decision (layer vs. handoff) | — | `music-meetings.mjs` |
| Cue verbs (`score`, `mood`, `intensity`, `voice`, `meet`, …) | `audio-director.mjs` | `audio-director.mjs` |
| Reverb synthesis, gain math | `audio-mix.mjs` | — |
| Conform: eligibility, ratios, ffmpeg args | `tools/audio-pipeline/core/conform-plan.mjs` | `tools/audio-pipeline/adapters/ffmpeg.mjs` |
| Set grouping, compatibility, keys | `tools/audio-pipeline/core/music-sets.mjs` | — |
| The Music Lab | `attic/tools/music-lab/` (offline renderer + browser harness, shares the pure core above) | |

Tests: `test/tier1-{audio-mix,audio-director,music-director,music-score}.test.mjs`,
`test/tier4-{music-engine,dynamic-music-cues}.test.mjs`, `test/audio-pipeline/{music-sets,conform-plan}.test.mjs`.
