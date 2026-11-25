---
paths:
  - "tools/scene-geometry/**"
  - "reviews/scene-geometry/**"
  - "test/scene-geometry/**"
  - "design/stagecraft/scene-geometry.md"
---

# Scene geometry: every new scene painting is measured before the stage

Moved from the memory note `scene-geometry-process.md` (D187, ORGANISATION.md practice 3). It loads when a
scene-geometry file is read or edited. The decision is D117 (`reviews/plot-2.0/ART.md` section 2a;
`design/stagecraft/scene-geometry.md` §7).

Ingram, 21 November 2026, on the prototype's contact sheets: "This is perfect. This is the tool that we need to improve
scenes visually in Stagecraft." Every scene painting that gets new visuals is first measured for scale, perspective and
where the lights are, with care: "each scene deserves careful care and attention". The hand-set `rig` in `stages.json`
was wrong in two of three paintings tested (one horizon set at 0.62, measured at 0.80), so cards were drawn the wrong
size.

**The four passes,** before a chosen painting reaches the stage: the machine; a judgement with a reason for each change
(`reviews/scene-geometry/judgements/<stage>.json`); a bench proof; her approval.

**Running it.**
- `cmd /c start "" /belownormal /wait /b python tools/scene-geometry/run.py <stage ids>`: CPU only, OpenCL off, never the
  GPU (she games on it). Tests: `python -m unittest discover -s test/scene-geometry -t test/scene-geometry`.
- Stage ids and judgements live in `reviews/scene-geometry/`, never in the tool: no story names in tool files.
- Test beds: five story-free paintings in `reviews/scene-geometry/test-beds.json`, staged with `run.py <ids> --stage`
  (it writes only test beds into `stages.json`) and built on the live server as the scene-set group `stagecraft-tests`.
  Use them to try any Stagecraft change.
- Card scale (D122): `stage.py#card_scale` is life size (from the judgement's `eyeHeight`, standing by default) x 1.15,
  at least 0.45, capped by `crowd_cap` so that the party of six fits in the wings. The judgement names the marks "to
  tell the story".
- Still to build: pass 3 (bench proofs), the geometry block in the stage description, shadows only on the floor.
- A depth or surface model would fix the floor masks: ask her before any download (file, source, size).
