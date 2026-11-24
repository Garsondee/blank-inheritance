"""The title as black marble: huge letters, polished stone, veins made of censored text, a looming perspective.

Ingram (2026-11-24): "Blank Inheritance HUGE ... distort it so that it's looming a little ... a visual metaphore of
the black marble the island was made from."

The pieces, each a numpy float32 array in 0..1:
  letter_mask  - the words, set in Bodoni Moda Black at a size that fills the frame
  vein_field   - fractal noise folded into thin bright bands (the marble's veins)
  vein_text    - lines of small type, warped by the same noise so the words flow along the stone
  marble()     - stone colour + veins + text-in-veins + a moving specular sheen + a bevel catch-light
  loom()       - a perspective warp: the bottom wide and near, the top receding, as if seen from below
"""
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
FONTS = os.path.join(ROOT, "third-party", "fonts")


def font(name, size, **axes):
    f = ImageFont.truetype(os.path.join(FONTS, name), int(size))
    if axes:
        names = {"Weight": "wght", "Optical size": "opsz", "Optical Size": "opsz"}
        vals = []
        for a in f.get_variation_axes():
            n = a["name"].decode() if isinstance(a["name"], bytes) else a["name"]
            vals.append(axes.get(names.get(n, n), a["default"]))
        f.set_variation_by_axes(vals)
    return f


def title_font(size):
    """LEMON MILK Bold Italic: Ingram's choice for the title (2026-11-24, "Bold and italic")."""
    return font(os.path.join("lemon-milk", "LEMONMILK-BoldItalic.otf"), size)


def fbm(h, w, seed=0, octaves=5, base=4):
    """Fractal value noise, 0..1, built from upscaled random grids (CPU-cheap, deterministic)."""
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gh, gw = base * 2 ** o + 1, int((base * 2 ** o) * w / h) + 1
        g = rng.random((gh, gw)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def letter_mask(lines, w, h, fill=0.96):
    """Set each line so it spans `fill` of the width; stack them to fill the height. Returns mask and boxes."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    sized = []
    for text in lines:
        f = title_font(200)
        bw = d.textbbox((0, 0), text, font=f)[2]
        size = 200 * fill * w / bw
        f = title_font(size)
        bb = d.textbbox((0, 0), text, font=f)
        sized.append((text, f, bb))
    total = sum(bb[3] - bb[1] for _, _, bb in sized)
    gap = (h * 0.92 - total) / max(1, len(sized) - 1) if len(sized) > 1 else 0
    gap = min(gap, h * 0.04)
    y = (h - total - gap * (len(sized) - 1)) / 2
    for text, f, bb in sized:
        x = (w - (bb[2] - bb[0])) / 2 - bb[0]
        d.text((x, y - bb[1]), text, font=f, fill=255)
        y += bb[3] - bb[1] + gap
    return np.asarray(img, np.float32) / 255.0


def flow(h, w, seed):
    """Displacement maps that make straight things wander like marble."""
    n1, n2 = fbm(h, w, seed, 5, 2), fbm(h, w, seed + 7, 5, 2)
    return (n1 - 0.5) * h * 0.35, (n2 - 0.5) * h * 0.12


def warp(img, dx, dy):
    h, w = img.shape[:2]
    xs, ys = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(img, xs + dx.astype(np.float32), ys + dy.astype(np.float32), cv2.INTER_LINEAR,
                     borderMode=cv2.BORDER_REFLECT)


def vein_field(h, w, seed=3):
    """Thin folded bands: |sin| of a noise-bent diagonal, sharpened."""
    n = fbm(h, w, seed, 4, 2)
    xs, ys = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    phase = (xs * 0.9 + ys * 0.5) * 3.4 + n * 3.6
    band = np.abs(np.sin(phase * np.pi)).astype(np.float32)
    thin = np.clip(1 - band / 0.09, 0, 1) ** 1.5
    return thin.astype(np.float32)


def vein_text(h, w, lines, seed=5, size=None):
    """Rows of small type, then bent by the marble's flow so the words follow the stone."""
    size = size or max(9, h // 70)
    f = font("IBMPlexMono-Regular.ttf", size)
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    y, i = 0, 0
    while y < h:
        s = ("   ".join(lines[(i + k) % len(lines)] for k in range(12)))
        d.text((-(i * 37) % 400, y), s, font=f, fill=255)
        y += int(size * 1.35)
        i += 1
    a = np.asarray(img, np.float32) / 255.0
    dx, dy = flow(h, w, seed)
    return warp(a, dx * 0.5, dy)


def bevel(mask, light=(-0.4, -1.0), soft=6):
    """Catch-light on the edges that face the light, and a dark rim on the far ones."""
    m = cv2.GaussianBlur(mask, (0, 0), soft)
    gy, gx = np.gradient(m)
    lx, ly = light
    l = -(gx * lx + gy * ly)
    l = l / (np.abs(l).max() + 1e-6)
    return np.clip(l, 0, 1) * mask, np.clip(-l, 0, 1) * mask


def marble(mask, t=0.0, lines=("[REDACTED]",), seed=11):
    """Colour the masked letters as polished black marble. `t` in 0..1 sweeps the sheen across."""
    h, w = mask.shape
    base = 0.035 + 0.05 * fbm(h, w, seed, 5, 2)
    cloud = fbm(h, w, seed + 1, 6, 4)
    stone = base + 0.03 * cloud
    # the veins ARE the censored text: a few long flowing bands where the words surface, soft white halos round them
    txt = vein_text(h, w, list(lines), seed + 3)
    band = vein_field(h, w, seed + 2)
    soft = cv2.GaussianBlur(band, (0, 0), max(4, h / 120))
    soft = soft / (soft.max() + 1e-6)
    vein_lum = 0.30 * soft + 0.34 * band
    text_lum = 0.85 * txt * np.clip(soft * 2.6, 0, 1) + 0.06 * txt
    lum = stone + vein_lum + text_lum
    # polished stone mirrors a pale sky: a little lighter near the top of each letter
    ys1 = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    lum = lum + 0.05 * (1 - ys1)
    # specular sheen: a soft diagonal band travelling with t
    xs, ys = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    d = (xs * 0.8 - ys * 0.6) - (t * 2.2 - 0.9)
    sheen = np.exp(-(d / 0.05) ** 2) * 0.16 + np.exp(-(d / 0.30) ** 2) * 0.05
    hi, lo = bevel(mask)
    lum = lum + sheen + 0.55 * hi - 0.3 * lo
    rgb = np.stack([lum * 0.95, lum * 0.98, lum * 1.06], -1)   # a cool, slightly blue-black stone
    return np.clip(rgb, 0, 1).astype(np.float32)


# ---------------------------------------------------------------- draft 3: subtler stone, veins of gold

def contour(field, level, width):
    """A line of constant width (in pixels) along the contour where `field` crosses `level`: the distance to the
    contour is the field's difference over its slope, so the line keeps its width wherever it wanders."""
    gy, gx = np.gradient(field)
    slope = np.sqrt(gx * gx + gy * gy) + 1e-6
    d = np.abs(field - level) / slope
    return np.clip(1.0 - d / width, 0.0, 1.0).astype(np.float32)


_MATERIALS = {}


def black_marble(key, mask, seed=21):
    """Black marble for the title's letters, built once per mask (Ingram, 2026-11-24: "more subtle and complex,
    perhaps with thin veins of gold running through it which catch the light").

    Returns a dict of layers, all h x w float32:
      albedo  the stone: near-black, a faint cool cloudiness at two scales
      micro   pale hairline veins, many and faint, along noise contours
      gold    a few thin gold veins of constant width, broken here and there as real veins are
      hi, lo  the bevel: edges facing the light, and those facing away
    """
    if key in _MATERIALS:
        return _MATERIALS[key]
    h, w = mask.shape
    k = h / 1000.0
    cloud = fbm(h, w, seed, 5, 2)
    fine = fbm(h, w, seed + 1, 6, 7)
    albedo = (0.024 + 0.026 * cloud + 0.008 * fine).astype(np.float32)
    micro_field = fbm(h, w, seed + 2, 6, 3)
    micro = np.zeros((h, w), np.float32)
    for lv in (0.28, 0.41, 0.55, 0.69):
        micro = np.maximum(micro, contour(micro_field, lv, max(0.7, 0.9 * k)))
    micro *= 0.35 + 0.65 * fbm(h, w, seed + 3, 3, 3)            # some hairlines fade away
    g1 = contour(fbm(h, w, seed + 4, 4, 3), 0.50, max(1.4, 2.4 * k))
    g2 = contour(fbm(h, w, seed + 5, 4, 3), 0.44, max(1.1, 1.7 * k))
    g3 = contour(fbm(h, w, seed + 7, 5, 4), 0.56, max(0.9, 1.3 * k))
    breaks = np.clip((fbm(h, w, seed + 6, 3, 2) - 0.22) / 0.25, 0, 1)
    gold = np.maximum(np.maximum(g1, 0.85 * g2), 0.6 * g3) * breaks
    hi, lo = bevel(mask, light=(-0.25, -1.0), soft=max(1.5, 2.2 * k))
    m = {"albedo": albedo, "micro": micro.astype(np.float32), "gold": (gold * mask).astype(np.float32),
         "hi": hi.astype(np.float32), "lo": lo.astype(np.float32)}
    _MATERIALS[key] = m
    return m


GOLD = np.array([0.95, 0.72, 0.33], np.float32)


def shade_marble(mat, spot, sheen):
    """Light the marble: `spot` is the soft spotlight falling on the letters (h x w, 0..1), `sheen` a slow band of
    reflected light passing over them (0..1). The stone stays darker than the light behind it; its polished faces
    take a soft reflection, the bevels catch a bright edge, and the gold veins catch the light."""
    lum = (mat["albedo"] * (0.45 + 0.9 * spot) + mat["micro"] * (0.03 + 0.12 * spot) + 0.025 * spot
           + 0.08 * sheen)
    rgb = lum[..., None] * np.array([0.93, 0.97, 1.05], np.float32)
    rgb = rgb + (mat["hi"] * (0.30 + 1.15 * spot + 0.40 * sheen))[..., None] * np.array([0.92, 0.94, 1.0], np.float32)
    rgb = rgb - (mat["lo"] * 0.02)[..., None]
    glint = mat["gold"] * (0.60 + 2.0 * spot + 2.4 * sheen)
    rgb = rgb + glint[..., None] * GOLD
    return np.clip(rgb, 0, 1).astype(np.float32)


# ---------------------------------------------------------------- draft 4: the Midjourney Agent's marble, masked by the type
# Ingram on draft 3b: "Get Midjourney to produce a whole screen black marble with gold veins texture for you, don't
# just use squiggly lines. Then use the text shape to mask it."

def gold_of(tex):
    """Where a marble photograph's veins are gold: warm, saturated and not dark. 0..1, h x w."""
    mx, mn = tex.max(axis=2), tex.min(axis=2)
    sat = (mx - mn) / (mx + 1e-4)
    warm = np.clip((tex[..., 0] - tex[..., 2] - 0.03) / 0.12, 0, 1)
    lit = np.clip((mx - 0.10) / 0.25, 0, 1)
    return (np.clip((sat - 0.20) / 0.25, 0, 1) * warm * lit).astype(np.float32)


def texture_marble(key, mask, tex):
    """The title's stone from a texture (h x w x 3, 0..1): laid over the whole canvas of the letters (cover-fit), so
    the letters cut it as a stencil cuts a slab; its gold found by colour; and the bevel from the letters' shape.
    Cached per key, like black_marble."""
    if key in _MATERIALS:
        return _MATERIALS[key]
    tex = tex() if callable(tex) else tex          # loaded only when the material is first built
    h, w = mask.shape
    th, tw = tex.shape[:2]
    s = max(w / tw, h / th)
    nw, nh = int(np.ceil(tw * s)), int(np.ceil(th * s))
    t = cv2.resize(tex, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    x0, y0 = (nw - w) // 2, (nh - h) // 2
    t = np.clip(t[y0:y0 + h, x0:x0 + w], 0, 1).astype(np.float32)
    k = h / 1000.0
    # a carved edge, not a pillow: a narrow chamfer (a short blur), its lit side a fine bright line
    hi, lo = bevel(mask, light=(-0.25, -1.0), soft=max(0.8, 0.9 * k))
    edge = np.clip(mask - cv2.erode(mask, np.ones((3, 3), np.uint8), iterations=max(1, int(round(1.2 * k)))), 0, 1)
    m = {"tex": t, "gold": gold_of(t) * mask, "hi": hi.astype(np.float32), "lo": lo.astype(np.float32),
         "edge": edge.astype(np.float32)}
    _MATERIALS[key] = m
    return m


def _soft_clip(rgb, knee=0.75):
    """Bright colours roll off towards 1 instead of clipping flat: the brightest channel is compressed and the others
    scaled with it, so a lit gold vein keeps its hue and stays gold, not white."""
    m = rgb.max(axis=-1, keepdims=True)
    over = np.maximum(m - knee, 0)
    m2 = np.where(m > knee, knee + (1 - knee) * (1 - np.exp(-over / (1 - knee))), m)
    return rgb * (m2 / np.maximum(m, 1e-6))


def shade_texture(mat, spot, sheen):
    """Light the textured stone as `shade_marble` lights the drawn one: darker than the light behind it, a soft
    reflection on its polish, a fine lit edge where it was cut, and gold that catches the spotlight and the sheen."""
    t = mat["tex"]
    rgb = t * (0.55 + 0.75 * spot)[..., None] + (0.06 * sheen + 0.02 * spot)[..., None]
    lit = mat["hi"] * (0.10 + 0.55 * spot + 0.35 * sheen) + mat["edge"] * (0.05 + 0.25 * spot)
    rgb = rgb + lit[..., None] * np.array([0.90, 0.92, 1.0], np.float32)
    rgb = rgb - (mat["lo"] * 0.03)[..., None]
    glint = mat["gold"] * (0.10 + 0.60 * spot + 1.2 * sheen)
    rgb = rgb + glint[..., None] * t
    return np.clip(_soft_clip(rgb), 0, 1).astype(np.float32)


# ---------------------------------------------------------------- draft 4: the letters dressed by Midjourney
# Her doubt on draft 3b: "I tried using Midjourney for the text and didn't have much luck, maybe you will have better
# luck? But Midjourney doesn't do a good job of keep consistent Font kerning and spacing." The Midjourney Agent
# solved it by not letting Midjourney set the type: an edit of our own set title (type_ref.py), which it dresses as
# carved black marble with a polished bevel, every letter staying on our outline. Here that picture is laid back onto
# the title's letters by matching the set type's bounds, and cut out with our own letters, grown by the bevel.

def dressed_marble(key, mask, dressed, ref_box, rim=0.055):
    """The Midjourney-dressed title laid onto the title's own letters. `mask` is the wordmark (h x w) the title
    draws; `dressed` the picture (h' x w' x 3) made from the set type whose ink box was `ref_box` (x0, y0, x1, y1,
    in that picture's pixels); `rim` the bevel's width beyond the letters, as a share of the letters' height.
    Returns layers like texture_marble's, and an "alpha": the letters grown by the bevel."""
    if key in _MATERIALS:
        return _MATERIALS[key]
    dressed = dressed() if callable(dressed) else dressed
    h, w = mask.shape
    ys, xs = np.nonzero(mask > 0.5)
    X0, Y0, X1, Y1 = xs.min(), ys.min(), xs.max(), ys.max()
    x0, y0, x1, y1 = ref_box
    sx, sy = (X1 - X0) / (x1 - x0), (Y1 - Y0) / (y1 - y0)
    M = np.float32([[sx, 0, X0 - x0 * sx], [0, sy, Y0 - y0 * sy]])
    t = cv2.warpAffine(dressed, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    t = np.clip(t, 0, 1).astype(np.float32)
    r = max(1, int(round(rim * (Y1 - Y0))))
    grown = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    alpha = np.clip(cv2.GaussianBlur(grown, (0, 0), max(0.8, r * 0.15)), 0, 1).astype(np.float32)
    m = {"tex": t, "gold": gold_of(t) * alpha, "alpha": alpha}
    _MATERIALS[key] = m
    return m


def shade_dressed(mat, spot, sheen):
    """Light the dressed letters: Midjourney already carved and lit them, so the spotlight only lifts them a little
    where it falls, and the sheen passes over their polish and catches the gold."""
    t = mat["tex"]
    rgb = t * (0.82 + 0.40 * spot)[..., None] + (0.05 * sheen)[..., None] * np.array([0.92, 0.94, 1.0], np.float32)
    rgb = rgb + (mat["gold"] * (0.15 * spot + 1.0 * sheen))[..., None] * t
    return np.clip(_soft_clip(rgb), 0, 1).astype(np.float32)


def loom(img, amount=0.22, lift=0.0):
    """Perspective as if looking up at it: the top edge pulled in and down-scaled, the bottom pushed wide."""
    h, w = img.shape[:2]
    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    a = amount * w
    dst = np.float32([[a, h * (0.04 + lift)], [w - a, h * (0.04 + lift)], [w + a * 0.5, h * 1.02], [-a * 0.5, h * 1.02]])
    M = cv2.getPerspectiveTransform(src, dst)
    return cv2.warpPerspective(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
