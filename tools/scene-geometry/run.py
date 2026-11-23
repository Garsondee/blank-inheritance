"""Scene geometry, passes 1 and 2: measure a stage's painting, apply the judgement, draw the contact sheet.

    python tools/scene-geometry/run.py [stage id ...]

Name the stages to run (their ids in stages.json); with none, it runs those listed in
`reviews/scene-geometry/stages.txt`. Reads `module/blank-inheritance/stagecraft/stages.json` (never
writes it). Writes the contact sheet to `reviews/scene-geometry/<id>.jpg` and the judged geometry to
`tools/scene-geometry/out/<id>.json` (with the floor mask beside it). Runs on the processor at below-normal priority:
OpenCL is switched off so OpenCV never reaches for the graphics card.
"""

import argparse
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)

import cv2  # noqa: E402
import numpy as np  # noqa: E402

from scenegeom import floor, judge, lamps, lines, rig as rigmod, shapes, sheet, stage as stagemod, stagefile, vanishing  # noqa: E402

STAGES = os.path.join(ROOT, "module", "blank-inheritance", "stagecraft", "stages.json")
SHEETS = os.path.join(ROOT, "reviews", "scene-geometry")
OUT = os.path.join(HERE, "out")
JUDGEMENTS = os.path.join(SHEETS, "judgements")


def be_gentle():
    cv2.ocl.setUseOpenCL(False)
    cv2.setNumThreads(2)
    if sys.platform == "win32":
        import ctypes
        BELOW_NORMAL = 0x4000
        k = ctypes.windll.kernel32
        k.SetPriorityClass(k.GetCurrentProcess(), BELOW_NORMAL)


TEST_BEDS = os.path.join(SHEETS, "test-beds.json")
# A test bed starts from the stage's usual framing; the machine and the judgement replace what they can.
DEFAULT_RIG = {"horizon": 0.6, "floorFront": 0.99, "depth": 1.1, "vanish": 0.5, "lift": 250}


def load_test_beds():
    if not os.path.exists(TEST_BEDS):
        return {}
    with open(TEST_BEDS, encoding="utf-8") as f:
        return {b["id"]: b for b in json.load(f)["beds"]}


NEW_PAINTINGS = os.path.join(SHEETS, "new-paintings.json")


def load_new_paintings():
    """A story scene's painting with no stage yet (reviews/scene-geometry/new-paintings.json): measured from scratch like a
    test bed, but its stage is never written by this tool, since a real stage changes only on her approval (D117)."""
    if not os.path.exists(NEW_PAINTINGS):
        return {}
    with open(NEW_PAINTINGS, encoding="utf-8") as f:
        return {b["id"]: b for b in json.load(f)["paintings"]}


def load_stage(stage_id):
    """A stage of stages.json, a test bed, or a new story painting (no stage yet, measured from scratch)."""
    new = load_new_paintings().get(stage_id)
    bed = load_test_beds().get(stage_id) or new
    if bed:
        src = f"modules/blank-inheritance/assets/scenes/{bed['art']}.webp"
        img = cv2.imread(painting_path(src), cv2.IMREAD_COLOR)
        if img is None:
            raise SystemExit(f"cannot read {src}")
        return {"id": stage_id, "testBed": bed, "newPainting": bool(new), "description": {
            "painting": {"src": src, "size": [img.shape[1], img.shape[0]]}, "rig": dict(DEFAULT_RIG)}}
    with open(STAGES, encoding="utf-8") as f:
        data = json.load(f)
    stages = data["stages"]
    items = stages if isinstance(stages, list) else [dict(v, id=k) for k, v in stages.items()]
    for s in items:
        if s.get("id") == stage_id:
            return s
    raise SystemExit(f"no stage {stage_id!r} in stages.json")


def painting_path(src):
    # "modules/blank-inheritance/assets/..." on the server is "module/blank-inheritance/assets/..." here.
    rel = src.split("modules/", 1)[1] if src.startswith("modules/") else src
    return os.path.join(ROOT, "module", rel)


def measure(stage):
    """Pass 1: everything the machine proposes for one stage."""
    desc = stage["description"]
    img = cv2.imread(painting_path(desc["painting"]["src"]), cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit(f"cannot read the painting of {stage['id']}")
    h, w = img.shape[:2]
    hand = desc["rig"]
    segs = lines.segments(img)
    kinds = vanishing.classify(segs)
    vps = vanishing.find_vanishing_points(segs, w, h)
    lean = vanishing.upright_lean(segs, min_len=0.05 * h)
    cam = {"horizon": None, "vanish": None}
    vc = vanishing.camera_from(vps, w, h)
    if vc:
        cam = {"horizon": round(vc["horizon"], 4), "vanish": round(vc["vanish"], 4), "kind": vc["kind"],
               "roll": round(vc["roll"], 2)}
        if vc["focal"]:
            cam["depth"] = round(rigmod.depth_from_focal(vc["focal"], (w, h)), 3)
    # The floor first (a bright patch lying on it is a pool of light, not a lamp), then the lamps.
    horizon_for_floor = cam["horizon"] if cam["horizon"] is not None and 0.2 < cam["horizon"] < 0.95 else hand["horizon"]
    mask = floor.propose(img, horizon_for_floor)
    cands = lamps.candidates(img, floor=mask)
    givers = [c for c in cands if c["kind"] != "pool"]
    pairs, lone_c, lone_l = lamps.match(givers, desc.get("lights", []))
    far = floor.far_edge(mask, horizon_for_floor)
    shape_c = shapes.candidates(mask, far) if far is not None else []
    return {
        "img": img, "size": (w, h), "hand": hand, "segs": segs, "kinds": kinds, "vps": vps, "lean": lean,
        "camera": cam, "lamps": cands, "pairs": pairs, "lone_c": lone_c, "lone_l": lone_l,
        "mask": mask, "far": far, "shapes": shape_c,
        "lights": desc.get("lights", []), "occluders": desc.get("occluders", []),
        "testBed": stage.get("testBed"),
        "newPainting": stage.get("newPainting", False),
    }


def load_judgement(stage_id):
    p = os.path.join(JUDGEMENTS, f"{stage_id}.json")
    if not os.path.exists(p):
        return {"corrections": []}, False
    with open(p, encoding="utf-8") as f:
        return json.load(f), True


def rig_for(hand, camera):
    """The stage's camera with what was measured or judged (horizon, vanish, depth) replaced; the rest stays the hand's."""
    r = dict(hand)
    for k in judge.CAMERA:
        if camera.get(k) is not None:
            r[k] = camera[k]
    return r


def what_it_means(size, hand, measured, far):
    """What changing the camera would do to a card, in words: how deep a point of the floor is, and how big a card there."""
    out = []
    a, b = rigmod.Rig(size, hand), rigmod.Rig(size, measured)
    rows = [r for r in (far, (hand["floorFront"] + (far or hand["floorFront"])) / 2) if r]
    for row in rows:
        pa, pb = a.standing((0.5, row)), b.standing((0.5, row))
        if not pa or not pb:
            continue
        ka, kb = a.f / (a.f - pa[1]), b.f / (b.f - pb[1])
        out.append(f"  A card standing on painting row {row:.3f}: the hand rig puts it {-pa[1]:.0f} deep and the camera "
                   f"draws it at {ka:.2f} of its front size; the judged camera, {-pb[1]:.0f} deep, at {kb:.2f} "
                   "(before the stage eases part of that back).")
    return out


def notes_for(stage_id, m, judged, had_judgement, judged_far, judgement=None):
    hand, cam = m["hand"], m["camera"]
    who = "default" if m.get("testBed") else "hand"
    n = []
    n.append(f"Lines: {len(m['segs'])} segments; {int((m['kinds'] == 'o').sum())} slanted, {int((m['kinds'] == 'v').sum())} upright, "
             f"{int((m['kinds'] == 'h').sum())} level.")
    for k, v in enumerate(m["vps"]):
        n.append(f"VP{k + 1} at ({v['x'] / m['size'][0]:.3f}, {v['y'] / m['size'][1]:.3f}) of the painting, "
                 f"{v['count']} lines, {v['support']:.0f} px of line.")
    if not m["vps"]:
        n.append("No vanishing point found: too few slanted lines.")
    lean = m["lean"]
    n.append("Uprights: too few to judge." if lean is None else
             f"Uprights: median lean {lean:.2f} degrees ("
             + ("upright: no third vanishing point)." if lean < 1.0 else "leaning: a tilted camera the stage cannot match)."))
    if cam["horizon"] is not None:
        n.append(f"Camera ({cam['kind']}): horizon machine {cam['horizon']:.3f}, {who} {hand['horizon']:.3f} "
                 f"(difference {cam['horizon'] - hand['horizon']:+.3f}); vanish machine {cam['vanish']:.3f}, "
                 f"{who} {hand.get('vanish') or 0.5:.3f}; roll {cam['roll']:+.2f} degrees.")
        if cam.get("depth"):
            n.append(f"Lens from the two points: depth {cam['depth']:.2f}, {who} {hand['depth']} "
                     "(assuming the centre of view is the picture's middle).")
        else:
            n.append(f"Lens: one point cannot measure it; kept the {who} depth ({hand['depth']}).")
    else:
        n.append(f"Camera: not measured; the {who} rig stands.")
    n.append(f"floorFront is a choice (where the front of the stage is), not a measurement; {who}: {hand['floorFront']}.")
    fl = float(m["mask"].mean())
    n.append(f"Floor: {fl * 100:.0f}% of the painting; far edge at {m['far']:.3f}." if m["far"] else "Floor: none found.")
    pools = sum(1 for c in m["lamps"] if c["kind"] == "pool")
    n.append(f"Lamps: {len(m['lamps']) - pools} candidates (and {pools} pools of light on the floor); "
             f"{len(m['pairs'])} match a hand light; hand lights with no candidate: "
             f"{', '.join(l.get('id', '?') for l in m['lone_l']) or 'none'}.")
    n.append(f"Shapes: {len(m['shapes'])} candidates; hand occluders: {', '.join(o['id'] for o in m['occluders']) or 'none'}.")
    jc = judged["camera"]
    if any(jc.get(k) is not None and abs(jc[k] - hand[k]) > 0.005 for k in ("horizon", "depth")):
        n.append("")
        n.append(f"What the judged camera changes for a card, against the {who} rig:")
        n.extend(what_it_means(m["size"], hand, rig_for(hand, jc), judged_far))
    changes = []
    if not had_judgement:
        changes.append("No judgement yet (pass 2 not done for this painting).")
    else:
        approval = judge.approval_of(judgement)
        changes.append(f"Approved (pass 4) by {approval['by']}, {approval['date']}." if approval
                       else "Not yet approved (pass 4).")
        for c in judged["corrections"]:
            what = c["what"] + (f" {c.get('id')}" if c.get("id") else "") + (f" {c['action']}" if c.get("action") else "")
            if c.get("name"):
                what += f" ({c['name']})"
            if c["what"] in judge.CAMERA:
                what += f" -> {c['value']}"
            changes.append(f"{what}: {c['reason']}")
    return n, changes


def run(stage_id, write_stage=False):
    stage = load_stage(stage_id)
    m = measure(stage)
    hand = m["hand"]
    proposal = {"camera": dict(m["camera"]), "shapes": m["shapes"],
                "lamps": [{k: v for k, v in c.items() if k != "score"} for c in m["lamps"]]}
    if proposal["camera"]["horizon"] is None:
        proposal["camera"] = {"horizon": hand["horizon"], "vanish": hand.get("vanish") or 0.5}
    jdg, had = load_judgement(stage_id)
    judged = judge.apply(proposal, jdg)
    mask = m["mask"]
    for op, poly in judged["floor_edits"]:
        mask = floor.paint_polys(mask, [poly], 1 if op == "add" else 0)

    machine_rig = rigmod.Rig(m["size"], rig_for(hand, m["camera"]))
    judged_rig = rigmod.Rig(m["size"], rig_for(hand, judged["camera"]))
    base = cv2.resize(m["img"], (sheet.PW, sheet.PH), interpolation=cv2.INTER_AREA)
    panels = [
        (*sheet.panel_lines(base, m["segs"], m["kinds"], m["vps"], hand, m["camera"], m["size"]),
         "Lines and vanishing points (orange: the main point's lines; dashed magenta: the hand-set rig)"),
        (*sheet.panel_floor(base, m["mask"], m["far"], hand), "Floor mask, machine (teal), and its far edge"),
        (*sheet.panel_lamps(base, m["lamps"], m["lights"], m["pairs"]), "Lamp candidates (circles) and hand lights (crosses)"),
        (*sheet.panel_shapes(base, m["shapes"], m["occluders"], machine_rig), "Shape candidates as boxes, in the measured perspective"),
        (*sheet.panel_judged(base, judged, mask, judged_rig), "After my judgement: floor grid, shapes and lamps (green: changed by eye)"),
    ]
    date = datetime.date.today().isoformat()
    title = f"Scene geometry: {stage_id}"
    subtitle = f"{os.path.basename(stage['description']['painting']['src'])}  ·  passes 1 and 2  ·  {date}  ·  a proposal; nothing here touches the stage"
    sheet_path = os.path.join(SHEETS, f"{stage_id}.jpg")
    judged_far = floor.far_edge(mask, judged["camera"]["horizon"])
    jrig = rig_for(hand, judged["camera"])
    h_, w_ = mask.shape

    def on_floor(fx, fy):
        return bool(mask[min(h_ - 1, int(fy * h_)), min(w_ - 1, int(fx * w_))])

    entry = stagemod.stage_entry(stage["description"]["painting"]["src"], m["size"], jrig, judged, judged_far, on_floor)
    eye = jrig.get("eyeHeight") or stagemod.STANDING_EYE_M
    life = stagemod.life_size_scale(jrig, m["size"], eye)
    chosen = entry["description"]["cardScale"]
    panels[4] = (*sheet.panel_judged(base, judged, mask, judged_rig, entry["description"]["marks"], chosen, life),
                 panels[4][2])
    measured, changes = notes_for(stage_id, m, judged, had, judged_far, jdg)
    measured.append("")
    measured.append(f"Scale: with the painter's eye {eye} m over the floor, a {stagemod.PERSON_M} m person is a card of "
                    f"{life:.2f}; the stage uses {chosen} ({stagemod.BIG}x, 'slightly on the big side'; the old house size "
                    f"was {stagemod.HOUSE_CARD_SCALE}). Panel 5: solid outlines, the stage's cards; dashed, life size.")
    if chosen < round(life * stagemod.BIG, 2) - 0.005:
        measured.append(f"  Capped at {chosen}: the painter stood close, and real-size cards ({life * stagemod.BIG:.2f}) "
                        "would not let the party of six stand in the wings with the middle of the stage open.")
    if m.get("testBed"):
        measured.append(f"Stage: {len(entry['description']['lights'])} lights (the key one casts the only shadow), "
                        f"{len(entry['description']['occluders'])} cut-outs, {len(entry['description']['marks'])} marks.")
    sheet.compose(sheet_path, title, subtitle, panels, measured, changes)

    os.makedirs(OUT, exist_ok=True)
    mask_name = f"{stage_id}.floor.png"
    small = cv2.resize(mask * 255, (480, int(480 * m["size"][1] / m["size"][0])), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, mask_name), small)
    out = {
        "stage": stage_id, "date": date, "painting": stage["description"]["painting"]["src"],
        "camera": {**rig_for(hand, judged["camera"]), "by": judged["camera"]["by"]},
        "machine": {"camera": m["camera"], "handRig": hand},
        "floor": {"mask": mask_name, "farEdge": judged_far, "machineFarEdge": m["far"]},
        "shapes": judged["shapes"], "lamps": judged["lamps"], "corrections": judged["corrections"],
        "lifeSizeCardScale": round(life, 3), "stage": entry,
    }
    with open(os.path.join(OUT, f"{stage_id}.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, indent=1)
        f.write("\n")
    if write_stage:
        kind = "new-painting" if m.get("newPainting") else "test-bed" if m.get("testBed") else "stage"
        if not judge.may_write_stage(kind, jdg):
            raise SystemExit(f"{stage_id}: its stage is not written: a test bed's always is, a new story painting's only once its "
                             "judgement says who approved it (pass 4, \"approved\": {\"by\", \"date\"}), and an existing stage never")
        with open(STAGES, encoding="utf-8", newline="") as f:
            text = f.read()
        new = stagefile.upsert(text, {stage_id: entry})
        if new != text:
            with open(STAGES, "w", encoding="utf-8", newline="") as f:
                f.write(new)
        print(f"{stage_id}: stage written to stages.json" + ("" if new != text else " (unchanged)"))
    print(f"{stage_id}: horizon machine {m['camera']['horizon']} hand {hand['horizon']}; "
          f"{len(m['lamps'])} lamps, {len(m['shapes'])} shapes; sheet {os.path.relpath(sheet_path, ROOT)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--stage", action="store_true", help="write each test bed's stage into stages.json (test beds only)")
    args = ap.parse_args()
    ids = args.ids
    if not ids:
        with open(os.path.join(SHEETS, "stages.txt"), encoding="utf-8") as f:
            ids = [l.split("#")[0].strip() for l in f if l.split("#")[0].strip()]
    be_gentle()
    for i in ids:
        run(i, write_stage=args.stage)


if __name__ == "__main__":
    main()
