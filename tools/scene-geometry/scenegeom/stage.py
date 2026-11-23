"""The judged geometry as a Stagecraft stage description, in the shape stages.json carries. Pure.

What today's Stagecraft can read (`module/stagecraft/scripts/core/scene.mjs#describeScene`): the camera (`rig`), the
lamps (`lights`, each with the floor row under it, `below`) and the shapes a card can stand behind (`occluders`, each a
front face with the row it stands on, `base`). What it cannot read yet, the floor mask, stays in the tool's own output
until Stagecraft learns it (design/stagecraft/scene-geometry.md §7).

Light, by her taste ("diffuse... subtle shadows"): only the key light casts a shadow; every other lamp lights the cards
softly. Card size, by her word of 2026-11-21 ("some semblance of real scale. Err slightly on the big side"): a card is a
person, sized from the camera's height over the floor (the horizon to the front of the floor on the page, which is the
painter's eye height, `eyeHeight` metres), then made `BIG` times larger.
"""

import re

HOUSE_CARD_SCALE = 0.93      # the size every stage used until 2026-11-21 (her "roughly 50% larger", 2026-10-03)
CARD_H = 468                 # a card's height at scale 1, in reference pixels (stagecraft core/stage.mjs)
PERSON_M = 1.65              # a card stands for a person this tall, in metres
STANDING_EYE_M = 1.55        # a standing painter's eye: the default when the judgement says nothing else
BIG = 1.15                   # "err slightly on the big side"
SCALE_RANGE = (0.45, 2.0)    # what Stagecraft accepts goes to 2 (core/scene.mjs); below 0.45 a face cannot be read
MAX_LIGHTS = 6               # more lamps cost frame time and add nothing a player sees
CHALK_BOX = [0.405, 0.978]   # where the chalk box sits on every stage


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-") or "item"


def r3(x):
    return round(float(x), 3)


def life_size_scale(rig, size, eye_m=STANDING_EYE_M, person_m=PERSON_M):
    """The card scale at which a card is as tall as a real person standing on this floor.

    The camera's height above the floor, in reference pixels at the front, is the distance from the horizon down to
    the front of the floor on the page; that distance is `eye_m` metres, so a person of `person_m` spans
    that distance times `person_m / eye_m`.
    """
    from .rig import Rig
    r = Rig(size, rig)
    return (r.floor_y - r.cy) * (person_m / eye_m) / CARD_H


PARTY_OVERLAP = 0.08         # a party card may hide this much of the next in the wings
WINGS_MARGIN = 0.02          # between the outermost card and the window's edge
MIDDLE_OPEN = 0.12           # the middle of the front left open between the two wings, for the scene's own people


def _page(size):
    painting_w = size[0] * max(2560 / size[0], 1440 / size[1])     # the painting's width on the reference page
    crop = (painting_w - 2560) / 2 / painting_w                     # how much of each side the window does not show
    return painting_w, crop


def crowd_cap(size):
    """The largest card scale at which the party of six still fits in the two wings at the front, the middle open."""
    painting_w, crop = _page(size)
    room = 0.5 - MIDDLE_OPEN / 2 - crop - WINGS_MARGIN             # one wing's width, as a fraction of the painting
    card_w = room / (1 + 2 * (1 - PARTY_OVERLAP))                   # three cards, each stepped in by 92% of a card
    return card_w * painting_w / 280


def card_scale(rig, size, eye_m=None):
    """The card scale a stage uses: life size, a little bigger (BIG), no bigger than the party can fit (crowd_cap),
    kept to what Stagecraft can draw and a face can be read at."""
    life = life_size_scale(rig, size, eye_m or STANDING_EYE_M)
    return round(min(SCALE_RANGE[1], crowd_cap(size), max(SCALE_RANGE[0], life * BIG)), 2)


def lights_of(lamps, below_default):
    """The lamps worth lighting with, strongest first; the key light (judged, else the strongest) casts the one shadow."""
    givers = [l for l in lamps if l.get("kind") in ("lamp", "window")]
    givers.sort(key=lambda l: (not l.get("key"), -float(l.get("area", 0) or 0)))
    givers = givers[:MAX_LIGHTS]
    if not givers:
        return []
    biggest = max(float(l.get("area", 0) or 0) for l in givers) or 1.0
    out, seen = [], set()
    for i, l in enumerate(givers):
        # a lamp the judgement named keeps its name; one the machine found is called by its kind ("window-2")
        named = l.get("name") or (l.get("id") if l.get("by") == "judged" and not str(l.get("id", "")).startswith(("L", "JL")) else None)
        lid = slug(named or f"{l.get('kind', 'lamp')}-{i + 1}")
        while lid in seen:
            lid += "-b"
        seen.add(lid)
        strength = l.get("intensity")
        if strength is None:
            strength = 1.0 if i == 0 else 0.45 + 0.45 * (float(l.get("area", 0) or 0) / biggest) ** 0.5
        light = {
            "id": lid, "at": [r3(l["at"][0]), r3(l["at"][1])],
            "below": r3(l.get("below", below_default)),
            "colour": [int(c) for c in l.get("colour", [255, 200, 150])],
            "intensity": r3(strength),
            "flicker": 0.01 if l.get("kind") == "window" else 0.05,
        }
        if i == 0:
            light["shadow"] = True
        out.append(light)
    return out


def occluders_of(shapes):
    """Every shape's front face as a cut-out a card can stand behind (raised as on a box behind a bar)."""
    out, seen = [], set()
    for s in shapes:
        oid = slug(s.get("name") or s.get("id"))
        while oid in seen:
            oid += "-b"
        seen.add(oid)
        x0, x1 = s["x"]
        occ = {"id": oid, "poly": [[r3(x0), r3(s["top"])], [r3(x1), r3(s["top"])], [r3(x1), r3(s["base"])], [r3(x0), r3(s["base"])]],
               "base": r3(s["base"]), "x": r3((x0 + x1) / 2)}
        # a counter lifts a card standing behind it into view; a column or a tram hides it (`riser: false`)
        if s.get("riser") is False:
            occ["riser"] = False
        # how much of a card behind it may be hidden before it is lifted: a desk hides a person's legs, about half
        if s.get("hideAtMost") is not None:
            occ["hideAtMost"] = r3(s["hideAtMost"])
        out.append(occ)
    return out


def marks_of(on_floor, far, front, xs=(0.32, 0.5, 0.68), into=0.3, orb_row=0.9):
    """Marks across the floor, each `into` of the way from where the floor starts in its own column to the front.

    Column by column, because a floor is not a band: in a room seen over a desk it is only the strip in front of the
    desk (found 2026-11-21: one row for the whole floor put every mark on the desk, and so none at all). The middle
    mark is left out where it would stand lower than `orb_row`, behind the deck's orb at the bottom middle of the screen.
    """
    out = []
    for i, x in enumerate(xs):
        start = next((far + k * 0.005 for k in range(int((front - far) / 0.005) + 1) if on_floor(x, far + k * 0.005)), None)
        if start is None:
            continue
        row = start + into * (front - start)
        if x == 0.5 and row > orb_row:
            continue
        out.append({"id": f"test-mark-{i + 1}", "at": [r3(x), r3(row)], "label": "a place to stand"})
    return out


def stage_entry(src, size, rig, judged, far_edge, on_floor):
    """The whole stages.json entry for a test-bed scene: its description, and nothing of the adventure's (no cast)."""
    front = rig["floorFront"]
    far = far_edge if far_edge is not None else rig["horizon"] + 0.6 * (front - rig["horizon"])
    mid = far + 0.55 * (front - far)
    below = far + 0.35 * (front - far)
    scale = card_scale(rig, size, rig.get("eyeHeight"))
    description = {
        "painting": {"src": src, "size": list(size)},
        "rig": {k: r3(rig[k]) if k != "lift" else rig[k] for k in ("horizon", "floorFront", "depth", "vanish", "lift")},
        "cardScale": scale,
        "ambient": 1.6,
        "focus": [0.5, r3(mid)],
        "lights": lights_of(judged["lamps"], below),
        "occluders": occluders_of(judged["shapes"]),
        # marks placed by eye to tell the scene's story win; else evenly spaced ones where there is floor
        "marks": [dict(m, at=[r3(m["at"][0]), r3(m["at"][1])]) for m in judged.get("marks", [])] or marks_of(on_floor, far, front),
        # shafts of light and how dusty the air is, as judged by eye (Stagecraft core/air.mjs)
        **({"shafts": judged["shafts"]} if judged.get("shafts") else {}),
        **({"dust": judged["dust"]} if judged.get("dust") is not None else {}),
        "chalk": {"mode": "anywhere", "box": [CHALK_BOX[0], r3(min(CHALK_BOX[1], front - 0.01))]},
    }
    return {"description": description, "partyRow": party_row(scale, size, front)}


def party_row(scale, size, front, overlap=PARTY_OVERLAP, margin=WINGS_MARGIN):
    """The party in the wings, sized to the cards: each outer card half a card in from the window's edge (a 2:1
    painting runs past both sides of a 16:9 window), each next one a card's width less `overlap` further in, standing on
    the floor even where it ends early (black bars). At the old house size this is the hand-set stages' step (0.079)."""
    painting_w, crop = _page(size)
    card_w = 280 * scale / painting_w                               # a card at the front, as a fraction of the painting
    half = card_w / 2
    return {"y": r3(min(0.975, front - 0.012)), "wings": [r3(crop + margin + half), r3(1 - crop - margin - half)],
            "step": r3(card_w * (1 - overlap)), "back": 0.012, "of": 6}
