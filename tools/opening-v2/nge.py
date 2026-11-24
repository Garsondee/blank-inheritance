"""The bridge to the old opening's engine (tools/title-sequence/titleseq).

Ingram asked to keep three things from the old opening (2026-11-24): "the NGE bubble splash animation" as the intro,
its "VHS tracking animation stuff", and its title ("I preferred the NGE animation's font/title"), made huge, with
"NGE animations". So they are not imitated here: the old timeline's own clips are taken by id and moved in time,
and the old engine draws them, so every ring, beam and flare is the one she approved.

The old engine draws a 4:3 picture, 1440 x 1080; `fit` lays it into our 16:9 frame.
"""
import copy
import os
import sys
from functools import lru_cache

import cv2
import numpy as np

import kit as K

OLD = os.path.join(K.ROOT, "tools", "title-sequence")
if OLD not in sys.path:
    sys.path.insert(0, OLD)
from titleseq import clock as OCLOCK      # noqa: E402
from titleseq import fx as OFX            # noqa: E402
from titleseq import logo as OLOGO        # noqa: E402
from titleseq import raster as ORASTER    # noqa: E402
from titleseq import timeline as OT       # noqa: E402

OLD_TIMELINE = os.path.join(K.ROOT, "data", "title-sequences", "opening.json")
OW, OH = ORASTER.W, ORASTER.H             # 1440 x 1080


@lru_cache(maxsize=1)
def _old_doc():
    return OT.load(OLD_TIMELINE)


def old_t(frame):
    """An old frame number's time on the old opening's clock."""
    return OCLOCK.frame_to_time(frame)


@lru_cache(maxsize=1)
def old_finish():
    """The old opening's tape finish (fx.vhs settings), the one she approved in its seventh round."""
    return dict(_old_doc().get("finish", {}).get("vhs", {}))


def clips(ids, old_anchor, new_anchor):
    """Copies of the old timeline's clips, moved so that old time `old_anchor` lands on our time `new_anchor`."""
    by = {c["id"]: c for c in _old_doc()["clips"]}
    d = new_anchor - old_anchor
    out = []
    for i in ids:
        c = copy.deepcopy(by[i])
        c["start"] += d
        c["end"] += d
        for k in c.get("keys", []):
            k["t"] += d
        out.append(c)
    return out


def compose(clip_list, t):
    """Draw the clips at time t with the old engine: (picture 1440x1080 RGB, caption or None).

    The VCR's captions (`above_finish`) come back apart, as (rgb, alpha), so they can go on after our tape finish,
    as the deck laid them over the tape. Their alpha is solved by drawing them over black and over white."""
    pic = [c for c in clip_list if not c["layer"].get("above_finish")]
    cap = [c for c in clip_list if c["layer"].get("above_finish") and OT.active(c, t)]
    img = OT.compose({"clips": pic}, t)
    caption = None
    if cap:
        a = OT.compose({"clips": cap}, t)
        white = {"id": "_white", "start": -1e9, "end": 1e9, "z": -1e9, "layer": {"type": "solid", "color": [255, 255, 255]}}
        b = OT.compose({"clips": [white] + cap}, t)
        alpha = np.clip(1.0 - (b - a).min(axis=2), 0, 1)
        rgb = np.where(alpha[..., None] > 1e-4, a / np.maximum(alpha[..., None], 1e-4), 0)
        caption = (rgb.astype(np.float32), alpha.astype(np.float32))
    return img, caption


def fit(img43, W, H, cover=True, zoom=1.0, cx=0.5, cy=0.5, interp=cv2.INTER_LINEAR):
    """Lay an old 4:3 frame into our W x H frame: `cover` fills the width (top and bottom cropped), otherwise it is
    fitted to the height between black sides."""
    s = (max(W / OW, H / OH) if cover else H / OH) * zoom
    M = np.float32([[s, 0, W / 2 - cx * OW * s], [0, s, H / 2 - cy * OH * s]])
    return cv2.warpAffine(img43, M, (W, H), flags=interp, borderMode=cv2.BORDER_CONSTANT)


def fit_caption(caption, W, H):
    rgb, a = caption
    return fit(rgb, W, H, cover=False, interp=cv2.INTER_NEAREST), fit(a, W, H, cover=False, interp=cv2.INTER_NEAREST)


def vhs(img, frame, strength=1.0, **over):
    """The old opening's tape finish over our frame, scaled to our height. `over` changes any of its settings."""
    s = old_finish()
    s.update(over)
    k = img.shape[0] / 1080.0
    s["bleed"] = s.get("bleed", 3.5) * k
    s["jitter"] = s.get("jitter", 0.6) * k
    s["strength"] = s.get("strength", 1.0) * strength
    out = np.ascontiguousarray(img, np.float32).copy()
    OFX.vhs(out, frame, **s)
    return out


def vhs_damage(img, frame, band_y=0.5, band_h=0.075, tear=0.033, fizz=0.4, dropouts=8, strength=1.0, seed=0):
    """A burst of tape damage (the old fx.vhs_damage), its band and tear given as fractions of our frame."""
    h, w = img.shape[:2]
    out = np.ascontiguousarray(img, np.float32).copy()
    OFX.vhs_damage(out, frame, band_y * h, band_h * h, tear * w, fizz, dropouts, strength, seed)
    return out


# ---------------------------------------------------------------- the title, at any size

NGE_WORDMARK = "BLΛNK INHERITΛNCE"

# LEMON MILK's capitals stand taller than the old serif's at the same width, so the blade kanji's tops covered half
# the words (draft 4's first critique pass). Its wordmark, and 第一部 above it, sit this much higher (layout px).
LIFT = {"lemon": -16.0, "lemon-xb": -30.0, "lemon-xbi": -30.0}


def wordmark_y(face):
    """Where a face's wordmark is centred, in the old 1440 x 1080 layout."""
    return OLOGO.WORDMARK_Y + LIFT.get(face, 0.0)


@lru_cache(maxsize=6)
def title_parts(scale, face="nge"):
    """The old logo's parts, drawn afresh at `scale` times its 1440x1080 layout so a huge title stays sharp:
    {"wordmark": alpha, "kanji": (rgb, alpha), "kanji_alpha": alpha, "book": (rgb, alpha)}, each on a canvas of
    (1080 * scale) x (1440 * scale). `face` is "nge" (the old wide serif, A's as lambdas), "lemon" (LEMON MILK
    Bold Italic, draft 3's other title), or "lemon-xb" and "lemon-xbi" (LEMON MILK made extra bold, upright and
    italic: her word on draft 3b)."""
    W, H = int(round(OW * scale)), int(round(OH * scale))
    fonts = os.path.join(K.ROOT, "third-party", "fonts")
    # the wordmark, as wide as the old one: 1300 px of the 1440 layout
    if face == "nge":
        wm = OLOGO._text_mask(NGE_WORDMARK, os.path.join(fonts, "NotoSerifCJKjp-Black.otf"), int(104 * scale * 1.4),
                              stretch=1.08, tracking=int(3 * scale))
    elif face in ("lemon-xb", "lemon-xbi"):
        # Ingram on draft 3b: "I personally like the Lemon Milk font in extra bold but I'm not sure about italic".
        # The free LEMON MILK stops at Bold, so extra bold is Bold grown evenly, its spacing kept (type_ref.py).
        import type_ref as TR
        from PIL import ImageFont
        name, grow = TR.WEIGHTS["extrabold" if face == "lemon-xb" else "extrabolditalic"]
        f = ImageFont.truetype(os.path.join(TR.LEMON, name), int(104 * scale * 1.4))
        wm = TR.draw_spaced("BLANK INHERITANCE", f, int(round(grow * TR.cap_height(f))))
    else:
        wm = OLOGO._text_mask("BLANK INHERITANCE", os.path.join(fonts, "lemon-milk", "LEMONMILK-BoldItalic.otf"),
                              int(104 * scale * 1.4), stretch=1.0, tracking=int(2 * scale))
    target = 1300 * scale
    wm = cv2.resize(wm, (int(target), max(1, int(wm.shape[0] * target / wm.shape[1]))), interpolation=cv2.INTER_AREA)
    a = np.zeros((H, W), np.float32)
    OLOGO._place(a, wm, W / 2, wordmark_y(face) * scale)
    parts = {"wordmark": a}
    # the blade kanji, laid out as the old logo lays them, then leaned forward
    ka = np.zeros((H, W), np.float32)
    for ch, cx, cy, size, rot in OLOGO.LAYOUT:
        m = OLOGO.glyph_mask(ch, int(round(size * scale)))
        h, w = m.shape
        rm = cv2.getRotationMatrix2D((w / 2, h / 2), rot, 1.0)
        m = cv2.warpAffine(m, rm, (w, h), flags=cv2.INTER_LINEAR)
        OLOGO._place(ka, m, cx * scale, cy * scale)
    shear = np.array([[1, OLOGO.SHEAR, -OLOGO.SHEAR * H * 0.55], [0, 1, 0]], np.float64)
    ka = cv2.warpAffine(ka, shear, (W, H), flags=cv2.INTER_LINEAR)
    ys = np.nonzero(ka.max(axis=1) > 0.5)[0]
    top, bot = (ys.min(), ys.max()) if len(ys) else (0, H)
    tt = np.clip((np.arange(H, dtype=np.float32) - top) / max(1, bot - top), 0, 1)[:, None, None]
    fill = (np.array(OLOGO.FILL_TOP, np.float32) * (1 - tt) + np.array(OLOGO.FILL_BOTTOM, np.float32) * tt) / 255.0
    r = max(2, int(round(2.5 * scale)))
    kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    outline = np.clip(cv2.dilate(ka, kern), 0, 1)
    rgb = fill * ka[..., None] + (np.array(OLOGO.OUTLINE, np.float32) / 255) * np.clip(outline - ka, 0, 1)[..., None]
    alpha = np.maximum(ka, outline)
    rgb = np.where(alpha[..., None] > 0, rgb / np.maximum(alpha[..., None], 1e-6), 0)
    parts["kanji"] = (rgb.astype(np.float32), alpha.astype(np.float32))
    parts["kanji_alpha"] = ka.astype(np.float32)
    # 第一部 above the wordmark
    bk = OLOGO._text_mask("第一部", os.path.join(fonts, "NotoSerifCJKjp-Bold.otf"), int(OLOGO.BOOK_SIZE * scale),
                          stretch=1.4, tracking=int(4 * scale))
    m = np.zeros((H, W), np.float32)
    OLOGO._place(m, bk, W / 2, (OLOGO.BOOK_Y + LIFT.get(face, 0.0)) * scale)
    grown = cv2.dilate(m, kern)
    alpha = 1.0 - (1.0 - m) * (1.0 - grown)
    prem = (np.array(OLOGO.BOOK_FILL, np.float32) / 255 * m[..., None]
            + np.array(OLOGO.OUTLINE, np.float32) / 255 * (grown * (1.0 - m))[..., None])
    brgb = np.where(alpha[..., None] > 0, prem / np.maximum(alpha[..., None], 1e-6), 0)
    parts["book"] = (brgb.astype(np.float32), alpha.astype(np.float32))
    return parts


def place_layout(img_layout, W, H, scale, dy=0.0, interp=cv2.INTER_LINEAR):
    """Put a canvas drawn in the old layout at `scale` into our frame, centred (the old 1440x1080 centre on ours)."""
    lh, lw = img_layout.shape[:2]
    M = np.float32([[1, 0, W / 2 - lw / 2], [0, 1, H / 2 - lh / 2 + dy]])
    return cv2.warpAffine(img_layout, M, (W, H), flags=interp, borderMode=cv2.BORDER_CONSTANT)


def light_layer(clip_list, t, W, H, scale, dy=0.0):
    """The old title's light effects (beams, flares, rings, the kanji's blue light) at time t, drawn by the old
    engine at 1440x1080 and scaled to sit exactly over our huge title."""
    img, _ = compose(clip_list, t)
    s = scale
    M = np.float32([[s, 0, W / 2 - OW * s / 2], [0, s, H / 2 - OH * s / 2 + dy]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
