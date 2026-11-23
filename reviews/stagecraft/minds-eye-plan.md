# The Mind's Eye on the stage: the Stagecraft and Scene Agent's plan

*B1.C1.E1.S1, working file `reviews/plot-2.0/scenes/B1.C1.E1.S1.md`. Written 23 November 2026 after Ingram's change,
relayed by the Boss Agent: "the initial slide of scenes shouldn't just be Midjourney images they should be full
stagecraft scenes with the cards in them". A plan only: nothing is built until the Mind's Eye has its edition (stage 3)
and its pictures are chosen (stage 4). My part is stage 5, with the Book Agent.*

## What each glimpse becomes

One Foundry scene and one Stagecraft stage per glimpse, six in all, plus the opening view:

- **A scene-set entry each**, in a group of their own (numbered, in play order, so the Book cuts dawn to night), each
  marked off the map on purpose with `offMap: { reason: "view-from-above" }` (C64): the Book cuts straight from stage to
  stage, with no map and no journey.
- **A stage each** in `module/blank-inheritance/stagecraft/stages.json`: the painting's rig and lights from scene
  geometry, zones only where a card goes or looks, marks for each card, and the cards' places, life and moments.
- **No party in the wings.** Nobody plays until the end, so each glimpse stage hides the party's rack (to be checked:
  whether a stage can say "no party" today, or this needs a small module change).
- **The opening** starts over From Up Here (D159), which is already the landing scene "Blank Inheritance"
  (`place-from-up-here`). It needs no stage of its own unless the edition wants cards on it.
- **The end, "it finds the six"**: each recruit is somewhere of the player's choosing tonight. Not a stage of mine
  unless the Plot Agent's edition makes it one (question 5 below).

## The six glimpses, as the narrative pass has them

| Glimpse | Picture (finding 7) | Cards it seems to need | Life and moments (first ideas) |
| --- | --- | --- | --- |
| Dawn, the count | the Bell Recorder or a Kurose kitchen | Miss Tanuma (clerk, unnamed on stage), skipping children, the woman with the bag | children `wander` with `hop` gestures to the rhyme; the clerk `still`, a `nod` at each pen; a moment "the count is read: nought"; the woman `visit`s her bag and door |
| Morning, the arm | the inside of Sarenrae's temple (missing) | a sister of Sarenrae (a sunflower), maybe Rand as a glimpse only | the sister `visit`s the statue and back; a moment "something pale in the loft": a quick card that crosses and is gone, if Rand is a card at all |
| Late morning, open for business | the fish market (her check: a crowd) | Mayor Okabe (the one named), the kitsune secretary, a fishmonger with eels, market crowd | mayor `bouncy`, on a crate mark, `hop` and wave; secretary `still`, a moment "the ears flicker" (blue fire: a new emote or light cue); moments "one bell rings", "O-ka-be!" with the crowd turning to him |
| Afternoon, the Day Board | the Day Board without the seal | Auntie Chalk, an automaton, two company captains, freelancers off the ferry | Auntie Chalk `pace`s the board; the automaton `march`es up, `still`, a moment "a receipt"; the two captains square up and settle (a moment each) |
| Evening, the Harbour Gnoll | the harbour square with the bronze gnoll (missing) | children, the bronze gnoll as a set piece, not a card | children `visit` the gnoll's toe; paper whales as an effect; far off, the falling machine: a distant moment, perhaps a light flicker on the range |
| Night, the open window | Shigure-an by night (best) | the old man, a flute player below, a night watchman | old man `still` by the window; watchman `patrol`s; a moment "a bell rings", where the watchman stops dead |

## For every picture (D117, the scene-geometry process)

1. The Midjourney Agent clears the picture as a stage picture: no person painted where a card will stand.
2. Scene geometry, CPU only: `python tools/scene-geometry/run.py <stage id>` (pass 1, the machine), then my judgement
   with a reason per change in `reviews/scene-geometry/judgements/<stage id>.json` (pass 2), a bench proof (pass 3),
   and the contact sheet to Ingram (pass 4). Card scale is life size times 1.15 (D122).
3. `--stage` writes the stage's description into `stages.json`; then the cards, life and moments by hand.
4. The picture registered in `data/campaign/asset-registry.json` under its `place-*` id, and staged with
   `tools/stage-scenes/stage_scenes.py`.

## What the cards need from others

- **Card art** (the Midjourney Agent): one figure per person, cut out for a card, in the OVA look. Children and the
  market crowd as a few generic figures, reused.
- **Who each card is** (the Plot Agent): questions below.
- **Names held back**: nobody is named but the mayor. Each card's caption is its called line ("a patient clerk"), never
  a name, and the stage must send no name to a player's browser (Law 11, `core/stage-names.mjs`).
- **No statblocks** (the mechanics pass: nothing is rolled or fought). A card with no actor stands as a basic figure,
  which is right here.

## The integration gap (for the Book Agent)

The bridge takes a stage's people from the scene brief its scene-set entry names (`briefRef`, through
`foundry/stage-cast.mjs#loadBrief` and `data/scene-briefs/`). The old briefs are retired and 2.0 scenes are Book pages,
whose `backdrop:` names a `briefRef`. So, for a 2.0 stage: where does its cast come from (the Book page's cast cards,
`canon/book/cast.md`), and what does `backdrop:` name when there is no brief? Agree this with the Book Agent before
stage 5.

**Settled with the Book Agent, 23 November.** (a) A 2.0 stage's cast is the live Book page's `cast:`, resolved through
its episode's `cast.md`, read from the compiled Book the module ships (`data/campaign/book/<episode>.json`), never from
`cast.md` itself, so the rig shows rig-only pages and the live server only live ones. Each member carries `called`,
`npc` (or none: a basic figure), `portrait` (card art) and `arrival`. The Book Agent writes one pure reader in
`core/book` returning members in the shape `summonDescriptorFor` takes; I swap `stage-cast.mjs#loadBrief` for it, keeping
stage-names, the wings and the bridge's "everyone placed is in the cast" test. (b) A 2.0 scene-set entry's `briefRef` is
its Book page's own id; a page that plays on another page's stage names that page's id in `backdrop:`, which the Book's
check holds to scene-set.json. **Page ids:** the section id plus a short slug (`b1c1e1s1-dawn`), never an old page's id
(the live Book state still holds the old run under old ids). **Six pages**, one per glimpse, at most six people each.
The Book Agent writes the reader with the first page that names a person and tells me.

## Answered by the Plot Agent, 23 November (also in the working file, "For the stage")

A card is somebody who does something the GM shows. Captions: the mayor is the only name; every other card shows what
the table would call them.

| Glimpse | Cards | Painting, words or sound only | Moments (GM buttons) |
| --- | --- | --- | --- |
| Opening | none | From Up Here | the drop from the From Up Here painting |
| Dawn | Miss Tanuma (the clerk); the woman repacking her bag (a face in the crowd); skipping children painted, or two small cards at most | the second clerk | the count read out; the bag repacked |
| Morning | Sister Marit; the small boy who asks about the arm | the man counting the towers; Rand only as a flick of pale at the eaves, never a card | something pale at the eaves |
| Late morning | Mayor Okabe; Mr. Ibuki; Mr. Pell with his envelope; the fishwife who asks | the market crowd; the porter and his eels (a moment, not a card) | the one bell; the ears' fire; the envelope handed up |
| Afternoon | Auntie Chalk; Brother Nine; the freelance she rings the bell at; the three brothers in matching armour (one card); the woman with the tall bow (one card) | the two companies; the rest of the twenty swords | the receipt |
| Evening | the man selling paper whales; one child rubbing the gnoll's toe, or painted | the bronze gnoll (a statue, in the painting); the far machine falling and the large shape climbing out, never a card | the island's lamps on, READY over the gate, with the far machine falling |
| Night | Manako; Hori at the depot | the flute (a sound only) | a bell rings, the watchman stops dead |
| The end | each recruit's card, small, where their player says they are tonight | the From Up Here painting again, at night if a night version can be made | the mind's eye rises back over the city |

**Correction, 23 November (Plot Agent, by D166 and her note that people who would be cards are not painted in):** a
crowd is never painted. It is a few cards, or it is felt through its sound and its shadows.
- Skipping children: two small cards, or only their rhyme (sound).
- The market: its roar (sound), and the shadows of awnings and crates, with Okabe, Ibuki, the fishwife and Pell as cards.
- The two companies at the Day Board: two or three cards a side, or only told.
- The children at the gnoll: one child card rubbing the toe.
- The man counting the towers: a card on his step, or only told.
- The far machine and the large shape: a stage moment, the shape a small silhouette, never a card with a face.
- Rand: a movement at the eaves.
The edition is in DEPTH.md: each glimpse ends with an "On the stage" line (its cast and the one moment that sells it).
**What this asks of the stage, to check before building:** a soundscape per glimpse (the market's roar, the rhyme), mine
since the Boss's decision of 23 November: `data/audio/soundscapes/<scene-set id>.json`, bound by id like the landing,
from tracks already in the library (it has children in a schoolyard, a market-like crowd walla and more; anything
missing, like a skipping rhyme, goes to the audio pipeline's owner as a request); shadows with no caster in view
(awnings, crates): today's lights cast shadows only from cards, so this may need a cast-shadow shape or a light effect
(`design/stagecraft/lighting.md`); a faceless silhouette that moves and is gone (a skin or a moment, never a card with a
caption); a movement at the eaves (the same).

**Faces that come back in Book One** (same card picture there): Miss Tanuma, Sister Marit, Mayor Okabe, Mr. Ibuki,
Mr. Pell, Auntie Chalk, Brother Nine, Manako, Hori (and the Test Pilot from the third morning; Rand in Book Two). So
their card art is made once and shared. Everyone else is a face in the crowd.

**New needs from the answers:** a night version of the From Up Here painting for the end (the Midjourney Agent, through
the Boss); card figures for the people above; a moment that brings the party's cards on, small, at chosen marks, on the
end stage (check whether the bridge can place the party's cards by moment today).

## Questions that were put to the Plot Agent

1. In each glimpse, which people are cards (they stand and move), and which are only in the painting or the words?
2. Is Rand, "something pale slipping into the loft", a card at all, or only told? The same for the large somebody
   climbing out of the fallen machine on the range.
3. The crowds (skipping children, the market, the twenty swords, the children at the gnoll): how many figures does each
   glimpse want, and are any of them people the six meet later, needing a face of their own?
4. Which beats does the GM want as buttons (moments) in each glimpse, for example the count read out, the one bell, the
   ears' fire, the receipt, the bell at night?
5. The end, "it finds the six": a stage, or told over the last glimpse or the From Up Here view?
6. Which of these faces come back later in Book One, so that their card art must be the same picture there?
