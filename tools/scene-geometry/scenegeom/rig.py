"""The stage's camera, ported from Stagecraft so the proposals are drawn with the same perspective the stage uses.

A line-for-line port of `module/stagecraft/scripts/core/diorama.mjs` (coverMap, makeCamera, project, unprojectFloor,
floorPoint) and `core/rigspace.mjs` (standing, fractionOf, screenOf). A rig is five numbers: `horizon` and
`floorFront` (fractions of the painting's height), `depth` (the focal length in reference-page widths), `vanish` (a
fraction of its width) and `lift`. The parity test holds these to numbers the JavaScript gives. Pure.
"""

REF_W, REF_H = 2560, 1440


def cover_map(img_w, img_h, screen_w=REF_W, screen_h=REF_H, pos_y=0.5, lift=0.0, pos_x=0.5):
    s = max(screen_w / img_w, screen_h / img_h)
    ox = (screen_w - img_w * s) * pos_x
    oy = (screen_h - img_h * s) * pos_y - lift
    return {"s": s, "ox": ox, "oy": oy, "img_w": img_w, "img_h": img_h}


def _mx(m, fx):
    return m["ox"] + fx * m["img_w"] * m["s"]


def _my(m, fy):
    return m["oy"] + fy * m["img_h"] * m["s"]


def depth_from_focal(focal_px, size, screen_w=REF_W, screen_h=REF_H):
    """A focal length in painting pixels as the rig's `depth` (the focal length in reference-page widths)."""
    s = cover_map(size[0], size[1], screen_w, screen_h)["s"]
    return focal_px * s / screen_w


class Rig:
    def __init__(self, size, rig, screen_w=REF_W, screen_h=REF_H):
        iw, ih = size
        self.size = (iw, ih)
        self.rig = dict(rig)
        self.map = cover_map(iw, ih, screen_w, screen_h, 0.5, rig.get("lift", 0) or 0, 0.5)
        self.f = rig["depth"] * screen_w
        self.cx = _mx(self.map, rig.get("vanish", 0.5) if rig.get("vanish") is not None else 0.5)
        self.cy = _my(self.map, rig["horizon"])
        self.floor_y = _my(self.map, rig["floorFront"])

    # diorama.mjs
    def project(self, x, y, z):
        k = self.f / (self.f - z)
        return self.cx + (x - self.cx) * k, self.cy + (y - self.cy) * k, k

    def unproject_floor(self, sx, sy):
        k = (sy - self.cy) / (self.floor_y - self.cy)
        if k <= 0:
            return None
        z = self.f - self.f / k
        return self.cx + (sx - self.cx) / k, z

    # rigspace.mjs
    def standing(self, at):
        p = self.unproject_floor(_mx(self.map, at[0]), _my(self.map, at[1]))
        return None if p is None else (p[0] - self.cx, p[1])

    def to_fraction(self, sx, sy):
        m = self.map
        return (sx - m["ox"]) / (m["img_w"] * m["s"]), (sy - m["oy"]) / (m["img_h"] * m["s"])

    def fraction_of(self, X, Z):
        sx, sy, _ = self.project(X + self.cx, self.floor_y, Z)
        return self.to_fraction(sx, sy)

    def screen_of(self, X, Y, Z):
        sx, sy, k = self.project(X + self.cx, self.floor_y - Y, Z)
        return sx, sy, k

    def fraction_of_point(self, X, Y, Z):
        """Anywhere in the world (Y up from the floor) to a fraction of the painting."""
        sx, sy, _ = self.screen_of(X, Y, Z)
        return self.to_fraction(sx, sy)


def depth_grow(rig, Z, ease=0.5, most=2.2):
    """rigspace.mjs#depthGrow: how much bigger the stage draws a card at depth Z than the camera alone would."""
    if not Z < 0:
        return 1.0
    k = rig.f / (rig.f - Z)
    return min(most, max(1.0, k ** -ease))


def box_corners(rig, box):
    """A shape box drawn on the painting: its eight corners as painting fractions, front face first.

    `box` is {x: [left, right], base, top, depth}: the left and right of its front face and the row its front stands
    on, as fractions of the painting, the row its front face's top edge is seen at, and how deep it runs back, in world
    units (a reference-page pixel at the front of the floor). Returns None when its base is above the horizon. The front
    face stands upright on the floor at the base's depth; the back face is `depth` further away.
    """
    left = rig.standing((box["x"][0], box["base"]))
    right = rig.standing((box["x"][1], box["base"]))
    if left is None or right is None:
        return None
    Z = (left[1] + right[1]) / 2
    # The front face's height in world units: its screen height at that depth, divided by the depth's scale.
    _, base_sy, k = rig.screen_of(0, 0, Z)
    top_sy = _my(rig.map, box["top"])
    H = max(0.0, (base_sy - top_sy) / k)
    D = box.get("depth", 0) or 0
    pts = []
    for z in (Z, Z - D):
        for X, Y in ((left[0], 0), (right[0], 0), (right[0], H), (left[0], H)):
            pts.append(rig.fraction_of_point(X, Y, z))
    return pts
