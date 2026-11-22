# Scene geometry (prototype)

The first step of [design/stagecraft/scene-geometry.md](../../design/stagecraft/scene-geometry.md) §6: passes 1 and 2
of §4 on a stage's painting. **A proposal only: it reads `stages.json` and never writes it, nor anything in
`module/stagecraft/`.**

```
python tools/scene-geometry/run.py [stage id ...]
```

With no ids it runs the stages listed in `reviews/scene-geometry/stages.txt`. An id may also be a **test bed**
(`reviews/scene-geometry/test-beds.json`: a painting with no stage yet, measured from scratch); `--stage` then writes
its stage into `stages.json` by text (`scenegeom/stagefile.py`, nothing else in the file moves). The tool refuses to
write a real stage: those change only on Ingram's approval. The stage itself is made by `scenegeom/stage.py`: camera,
lights (the key light alone casts a shadow), shapes as cut-outs (`riser: false` hides, `hideAtMost` for a desk), marks
(named by the judgement to tell the story, else evenly spaced on the floor), the party's row sized to the cards, and
the card scale at real size, 1.15 times life, from the painter's eye height (judgement `eyeHeight`), capped where the
party of six would not fit (Plot 2.0 D122). On Windows run it at low priority:
`cmd /c start "" /belownormal /wait /b python tools/scene-geometry/run.py`. It also lowers its own priority, uses two
threads and switches OpenCL off, so the graphics card is never touched. About ten seconds a painting.

| Pass | Where | What |
|---|---|---|
| 1, the machine | `scenegeom/lines.py`, `vanishing.py`, `floor.py`, `lamps.py`, `shapes.py` | Line segments (OpenCV LSD) sorted into upright, level and slanted; vanishing points by a seeded, length-weighted vote; a camera (one-point: horizon and vanishing point; two-point: horizon, roll and the lens, `depth`); a floor mask (GrabCut seeded from the bottom of the picture); lamps, windows and pools of light; boxes for what stands on the floor |
| 2, by eye | `reviews/scene-geometry/judgements/<stage>.json`, applied by `scenegeom/judge.py` | Corrections, each with a reason (refused without one): horizon, vanish, depth, floor (add, cut, replace), shapes and lamps (reject, adjust, add), and notes for a reasoned non-change |

Out: the contact sheet `reviews/scene-geometry/<stage>.jpg` (seven panels: lines, floor, lamps, shapes, the judged
result with a floor grid in the judged camera, the measurements, every correction and its reason) and the judged
geometry `tools/scene-geometry/out/<stage>.json` with a small floor mask beside it (gitignored until she approves a
format).

`scenegeom/rig.py` is a line-for-line port of Stagecraft's camera (`core/diorama.mjs`, `core/rigspace.mjs`), held to the
JavaScript's own numbers by a parity test. What the machine cannot measure: `floorFront` (a choice of where the stage's
front is), the lens from one vanishing point, a light outside the frame, a box's depth.

Tests: `python -m unittest discover -s test/scene-geometry -t test/scene-geometry` (pure parts; no painting needed).
