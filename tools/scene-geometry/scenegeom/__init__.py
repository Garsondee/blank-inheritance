"""Scene geometry: perspective, floor, shapes and lamps proposed from a painting.

The first step of design/stagecraft/scene-geometry.md section 6. Pass 1 (the machine) measures a painting; pass 2
(Claude, by eye) corrects it in a judgement file with a reason for every change; both are drawn on one contact sheet.
Nothing here writes to the stage: the output is a proposal for Ingram to look at.

Pure modules (no file or window access, testable): vanishing, rig, lamps, shapes, judge.
OpenCV-backed measuring: lines, floor. Drawing: sheet. The command: ../run.py.
"""
