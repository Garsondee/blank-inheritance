# Scene geometry: perspective first, then surfaces, shapes and soft light

*A proposal, 2026-11-21, answering Ingram's third point on the Stagecraft audit
(`reviews/stagecraft-audit-2026-11-21.md`). Claude's opinion, asked for. **Adopted the same day** (§7): the prototype of
passes 1 and 2 is built (`tools/scene-geometry/`), and every new 2.0 scene painting goes through it first.*

[← back to the hub](README.md)

---

## 1. What she asked

> In general I'd like to do a pass over improving the lighting and shadows in general. Look at the scene images. I think we need something like a 'Point of Perspective' three point perspective grid coming from roughly the middle of the frame (you could always move it if you see a horizon line or have a fancy way to work out roughly where lines converge on the image programmatically). First we need to get perspective right, then we need to get surfaces right, if it's a room we need a rough square shape to operate within, we need to define other shapes and their depth as simple 3D shapes. Hardest of all we then need to find a way to produce lighting with an aim towards diffuse lighting and soft shadows rather than super long and very dramatic ones. I would rather that shadows were subtle than obviously wrong looking. We would then need to design a process for running lots of thoughts across each scene image and producing the data required, perhaps this might be easier for you to do in a separate program and then it generates the files you then upload to Foundry to be the 3D data for each scene? What do you think? You are allowed to have an opinion. How can we improve the whole operation?

## 2. What the stage knows about a painting today

Every stage is described by hand in `stages.json`:

- **The camera**: five numbers (`rig`: where the horizon is, where the floor meets the front of the picture, how deep the
  floor runs, the one vanishing point's place across the picture, a lift). One-point perspective only.
- **Lamps**: placed by hand on the painting (about five a scene, all 28 stages), each with a point under it on the floor.
- **Occluders**: a polygon of the painting stood at its own depth, so a card can stand behind it. 8 of the 28 stages have
  one; none has two.
- **What takes a shadow**: one endless floor and one back wall. A card's shadow falls on them wherever the painting
  shows something else there (a counter's front, a doorway, a wall), which is the "obviously wrong" look.

The first pass (the audit's fixes, `module.md` §41) made every shadow soft, faint and short, which is the right default
while the stage still does not know where the floor really is. Everything below is how it comes to know.

## 3. My opinion

**Her order is right: perspective, then surfaces, then shapes, then light.** Light can only look right falling on the
right surfaces, and today the stage does not know which parts of a painting are floor. In order of what a player would
notice first:

1. **Shadows only where there is floor.** A floor mask per painting (which pixels are floor the cards can stand on) lets
   a shadow fade out where the floor ends. This alone removes most of what looks wrong, and it is the cheapest part.
2. **Cards lit from the right side.** A card's face already takes the painting's colour where it stands
   (`core/grade.mjs#lightAt`, a coarse grid of the painting: warm under a lantern, dim in a corner), and I think that
   does more for "the cards belong in the room" than any cast shadow can. What it cannot do yet is light a card from the
   side its light comes from; with the lamps placed in the room's real shape, the side of a card facing a lantern can
   be brighter than the side facing away.
3. **Shapes in front of the cards.** Counters, tables and benches as simple boxes with a depth, so a card walks behind
   a counter instead of over it. The stage can do this already (occluders); the pipeline makes them for every scene.
4. **The camera from the painting's own lines.** Vanishing points found in the painting give the horizon, the
   vanishing point and the lens; card sizes and places then match the painting's perspective rather than a guess.
   One-point is enough for most of our paintings; a second point, where a painting has one, gives the floor's turn.
5. **Lamps from the painting's own lights.** Its lanterns and windows proposed as lamps, with their colour; cast
   shadows from the strongest one or two only, soft and short, and only onto the floor and the shapes.

**The same geometry pays for itself several times.** Walks could go round the counter instead of through it,
formations could keep off the walls, marks could be proposed only where there is floor, and the walls could become
real chalk surfaces.

**Yes to a separate program.** The heavy looking is done once per painting, away from the table; Foundry only reads a
small file. It is the same shape as the map work (`tools/city-map`, `tools/map-finder`): the machine proposes, I look
and correct, she approves.

## 4. The process: lots of thoughts per painting

A Python tool, `tools/scene-geometry/` (not built), run per painting:

| Pass | Who | What |
|---|---|---|
| 1. Measure | the machine, seconds | Straight lines in the painting, grouped by where they meet (vanishing points), giving a proposed camera; a depth and surface-direction estimate from a small pretrained model, giving the floor mask and the wall planes; the brightest coloured patches as lamp candidates; regions standing on the floor as shape candidates, fitted as boxes along the room's own axes |
| 2. Judge | Claude | A contact sheet per painting with every proposal drawn over it (the lines, the vanishing points, the horizon, the floor mask, the boxes, the lamps). Corrected by eye, with a reason written down: paintings cheat perspective, and that is expected, not an error |
| 3. Prove | the bench | The scene drawn with cards at its marks, before and after, shadows and all, on the processor (as the checks are now) |
| 4. Approve | Ingram | A page of the proofs; a scene is approved, or sent back with a note |

**The output** is one small description per painting, carried in the stage's description like the rig and the lamps
today: the camera, the floor mask (a small picture, tens of kilobytes), the room's planes, the shapes, the lamps.
Stagecraft reads it as part of its public stage description (`API.md`), with nothing in it about this campaign.

## 5. What it needs, and what it cannot do

- **Python with OpenCV** for the lines, and **one or two small pretrained models** for depth and surface direction
  (a few hundred megabytes; downloading them needs her yes). They run on the processor: about 150 paintings in
  minutes, so the graphics card is never needed and never taken from a game.
- **Outdoor paintings** have few straight lines; there the depth estimate and the eye carry it.
- **Stylised paintings** can fool a depth model; the judging pass is there for that.
- **The painted light stays painted.** The lanterns in a painting do not move or dim; the stage's lamps light the
  cards and the shadows only. The lighting desk's looks already work this way.

## 6. A first step

A prototype on three paintings (the bench's own test room, lantern-lit with a counter; a hall; an outdoor scene): the contact
sheets of pass 1 and 2, and the bench proofs of pass 3, with only the first win wired into the stage (shadows only on
the floor). If they look right to her, the rest follows in the order of §3, one card at a time on the board (bd
`bi-yeu.6`, under epic `bi-yeu`).

## 7. Adopted: part of the 2.0 process (2026-11-21)

The prototype (§6, passes 1 and 2) was built and run on three paintings the same day: `tools/scene-geometry/` (its
README says how to run it), tests in `test/scene-geometry/`, contact sheets and judgements in
`reviews/scene-geometry/`. Ingram, on seeing the sheets (ledger Z1):

> This is perfect. This is the tool that we need to improve scenes visually in Stagecraft. [...] every scene when it gets new visuals (which all scenes will do when we go 2.0) will need to be carefully analysed by this system first to work out scale, perspective and the lighting positions and generally each scene deserves careful care and attention.

- **It is now a step of making a scene for 2.0** (Plot 2.0 D117, `reviews/plot-2.0/ART.md` section 2a): a new scene
  painting is measured, judged by eye with reasons, proved on the bench and approved by her before the stage uses it.
- **It waits for the new art.** The scene paintings are being remade in the 2.0 look, so today's paintings are not
  measured further; the prototype's three were a test of the method.
- **What the prototype showed:** the hand-set horizon was wrong in two of three (the hall: 0.62 set, 0.80 measured,
  confirmed by the sea's horizon through its doors; the lantern room: 0.56 set, 0.69 measured, a two-point view whose
  two points also gave the lens, 1.17 against 1.1). The machine's floors, shapes and lamps all needed the eye, which is
  the case for a depth and surface model (its download needs her yes) and for keeping the judging pass.
- **Still to build when the art comes:** pass 3 (bench proofs, before and after), the geometry block in the stage's
  description, and the first win wired into Stagecraft: shadows only where there is floor (§3). Board card
  `bi-yeu.8`.

## 8. The test beds (2026-11-21)

Ingram, the same day (ledger Z2): "Pick 5 scenes and I want you to do this process [...] build them as new Stagecraft
active scenes and put them onto the Oracle foundry server [...] (in their own Stagecraft folder) to test the new improved
approach and we use them to test Stagecraft in general."

- **Five paintings with no stage yet, for variety** (`reviews/scene-geometry/test-beds.json`): a small office seen straight
  on with a desk in front; a deep warehouse with a shaft of sun; a wet street at night with a tram's headlight; a neon
  front at night with almost no floor (the hard case, on purpose); a hall of concrete columns in cool daylight, letterboxed.
- **Each went through passes 1 and 2** (contact sheets and judgements in `reviews/scene-geometry/`), then
  `run.py <id> --stage` wrote its stage into `stages.json` (test beds only; a real stage is never written by the tool).
  What today's Stagecraft can read is used: the camera, the lights (the key light alone casts a shadow), the shapes as
  cut-outs (a column or a tram hides a card, `riser: false`; a desk lifts it), three marks on the floor, the party's row.
  The floor mask waits for Stagecraft to read it (§7).
- **In Foundry** they are scenes of the scene set's group `stagecraft-tests`, a folder of their own, kind `sub` (off the
  navigation bar), no brief and no cast: the party and the wings' finder bring cards on.
- **What the machine learned from them:** the lens is refused when one vanishing point sits near the middle (it gave a lens
  four times too wide in the hall of columns); a horizon below the floor's far edge cannot be, and the eye catches it.
- **Scale is real, a little big (her word the same day, ledger Z3, Plot 2.0 D122):** "I would love to see all scenes
  from now on attempt to keep some semblance of real scale. Err slightly on the big side, but overall use this process to
  make some sort of attempt to guess correct scale and placement of cards to tell the story." A card is a 1.65 m person,
  sized from the painter's eye height over the floor (the horizon to the front of the floor; 1.55 m standing unless the
  judgement says otherwise, as for the office's seated eye), then 1.15 times bigger (`stage.py#card_scale`). Two limits:
  never so small a face cannot be read (0.45), and never so big that the party of six cannot stand in the wings with the
  middle open (`crowd_cap`, 1.32 on a 2:1 painting; the office and the wet street meet it). The party's row is sized to
  the cards. The test beds' scales: office 1.32 (capped), warehouse 1.22, wet street 1.32 (capped), neon front 0.49,
  atrium 0.53. Panel 5 draws the stage's cards solid and life size dashed.
- **Marks tell the story:** the judgement places named marks (behind the desk, in the headlight, at the foot of the
  stair); the machine's evenly spaced marks are only the fallback.
- **A sixth bed, the tatami room (the same day):** the improv kit's backdrop `homes-09` as scene art of its own
  (`stagecraft-test--tatami-room`), measured and judged the same way, for a last look at Stagecraft as a whole before
  Ingram's own (`module.md` §42): a sunlit room with open floor at several depths, a low table that hides a little of
  whoever kneels behind it, the low sun through the screens as the one shadow-casting light. Its story marks keep to the
  open middle of the stage, which always shows: the party waits in the rack at the front corners until the players bring
  their cards on. A council chamber was tried first and set aside: its camera is low and its floor a thin strip, so cards
  could stand nowhere but the very front.
