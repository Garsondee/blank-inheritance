"""Pass 2: Claude's corrections, applied to the machine's proposal. Pure.

A judgement file (`reviews/scene-geometry/judgements/<stage>.json`) lists corrections, each with a `reason`, which is
the point: the contact sheet prints every one beside what it changed, so Ingram can see what was the machine and what
was a person's eye. A correction is one of:

    {"what": "horizon", "value": 0.6, "reason": "..."}
    {"what": "vanish", "value": 0.5, "reason": "..."}   (and "depth", the lens, and "floorFront")
    {"what": "floor", "add": [[[fx, fy], ...]], "cut": [[[fx, fy], ...]], "reason": "..."}   (cut, then add)
    {"what": "floor", "replace": [[[fx, fy], ...]], "reason": "..."}   (the floor is exactly these polygons)
    {"what": "note", "reason": "..."}   (a reasoned non-change: what was checked and why it stands)
    {"what": "shape", "id": "S2", "action": "reject", "reason": "..."}
    {"what": "shape", "id": "S1", "action": "adjust", "box": {...partial box...}, "name": "counter", "reason": "..."}
    {"what": "shape", "action": "add", "box": {x, top, base, depth}, "name": "bench", "reason": "..."}
    {"what": "lamp", "id": "L3", "action": "reject", "reason": "..."}
    {"what": "lamp", "action": "add", "at": [fx, fy], "colour": [r, g, b], "kind": "lamp", "reason": "..."}
    (a lamp added or adjusted may also set "below", "key": true and "intensity")
    {"what": "eyeHeight", "value": 0.9, "reason": "..."}   (the painter's eye in metres: it sets the cards' real size)
    {"what": "mark", "id": "in-the-light", "at": [fx, fy], "label": "in the light", "reason": "..."}
    (a place to stand that tells the scene's story; with any judged marks, the machine's evenly spaced ones are dropped)

A correction without a reason is refused: an unexplained change is exactly what this pass exists to prevent.
"""

import copy

# eyeHeight: how high the painter's eye was, in metres (a standing eye 1.6, a seated one about 0.9); it sets real scale
CAMERA = ("horizon", "vanish", "depth", "floorFront", "eyeHeight")
KINDS = set(CAMERA) | {"floor", "shape", "lamp", "note", "mark", "shaft", "dust"}
# What a lamp correction may set: where it is, its colour and kind, the floor row under it (`below`), whether it is the
# key light (the one that casts a shadow), and how strong it is.
LAMP_KEYS = ("at", "colour", "kind", "below", "key", "intensity")
EVERYWHERE = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]


class JudgementError(ValueError):
    pass


def validate(judgement):
    for i, c in enumerate(judgement.get("corrections", [])):
        if c.get("what") not in KINDS:
            raise JudgementError(f"correction {i}: unknown kind {c.get('what')!r}")
        if not str(c.get("reason", "")).strip():
            raise JudgementError(f"correction {i} ({c['what']}): no reason given")
        if c["what"] in ("shape", "lamp") and c.get("action") not in ("reject", "adjust", "add"):
            raise JudgementError(f"correction {i}: action must be reject, adjust or add")
        if c["what"] in ("shape", "lamp") and c["action"] != "add" and not c.get("id"):
            raise JudgementError(f"correction {i}: {c['action']} needs the id of the {c['what']}")


def approval_of(judgement):
    """Pass 4: who approved this painting's geometry, and when, or None. A judgement's `approved` is
    {"by": "...", "date": "YYYY-MM-DD"}; an approval that does not say who gave it is no approval. Since D153
    (22 November 2026) Ingram's own gates are dropped and the Boss Agent approves ("the Boss, under D153");
    she still checks every image before play."""
    a = (judgement or {}).get("approved")
    if not isinstance(a, dict):
        return None
    by, date = str(a.get("by", "")).strip(), str(a.get("date", "")).strip()
    if not by or not date:
        return None
    return {"by": by, "date": date}


def may_write_stage(kind, judgement):
    """Whether run.py --stage may write this painting's stage: a test bed always (no story), a story scene's new
    painting only once it is approved (pass 4), never any other stage."""
    if kind == "test-bed":
        return True
    if kind == "new-painting":
        return approval_of(judgement) is not None
    return False


def apply(proposal, judgement):
    """The judged geometry: the proposal with every correction applied, each item marked machine or judged.

    `proposal` is {camera: {horizon, vanish}, shapes: [...], lamps: [...]}; floor polygons are returned in
    `floor_edits`, an ordered list of (op, polygon) with op "add" or "cut", for the caller to paint into the mask in
    that order (the mask itself is not pure data).
    """
    validate(judgement)
    out = copy.deepcopy(proposal)
    out["camera"]["by"] = {k: "machine" for k in CAMERA if out["camera"].get(k) is not None}
    for s in out["shapes"]:
        s["by"] = "machine"
    for l in out["lamps"]:
        l["by"] = "machine"
    out["floor_edits"] = []
    applied = []
    n_shape = n_lamp = 0
    for c in judgement.get("corrections", []):
        what = c["what"]
        if what in CAMERA:
            out["camera"][what] = c["value"]
            out["camera"]["by"][what] = "judged"
        elif what == "note":
            pass
        elif what == "mark":
            if not c.get("at") or not c.get("id"):
                raise JudgementError(f"mark {c.get('id')!r}: needs an id and a point")
            out.setdefault("marks", []).append({k: c[k] for k in ("id", "at", "label", "yaw", "faces") if k in c})
        elif what == "shaft":
            # a shaft of light: from where it comes in (a window, a gap) to its pool on the floor (Stagecraft core/air.mjs)
            if not c.get("from") or not c.get("to"):
                raise JudgementError(f"shaft {c.get('id')!r}: needs a from and a to")
            out.setdefault("shafts", []).append({k: c[k] for k in ("id", "from", "to", "width", "colour", "strength") if k in c})
        elif what == "dust":
            # how much dust the air holds: 0 none (a scene it would look wrong in), 1 the usual, up to 2
            out["dust"] = c["value"]
        elif what == "floor":
            if c.get("replace"):
                out["floor_edits"].append(("cut", EVERYWHERE))
                out["floor_edits"] += [("add", p) for p in c["replace"]]
            out["floor_edits"] += [("cut", p) for p in c.get("cut", [])]
            out["floor_edits"] += [("add", p) for p in c.get("add", [])]
        else:
            items = out["shapes"] if what == "shape" else out["lamps"]
            if c["action"] == "add":
                if what == "shape":
                    n_shape += 1
                    item = dict(c["box"], id=c.get("id") or f"J{n_shape}")
                else:
                    n_lamp += 1
                    item = {"colour": [255, 200, 150], "kind": "lamp", **{k: c[k] for k in LAMP_KEYS if k in c},
                            "id": c.get("id") or f"JL{n_lamp}"}
                item["by"] = "judged"
                if c.get("name"):
                    item["name"] = c["name"]
                items.append(item)
            else:
                match = [i for i in items if i["id"] == c["id"]]
                if not match:
                    raise JudgementError(f"{what} {c['id']} is not in the proposal")
                item = match[0]
                if c["action"] == "reject":
                    items.remove(item)
                else:
                    item.update(c.get("box", {}) if what == "shape" else {k: c[k] for k in LAMP_KEYS if k in c})
                    if c.get("name"):
                        item["name"] = c["name"]
                    item["by"] = "judged"
        applied.append(c)
    out["corrections"] = applied
    return out
