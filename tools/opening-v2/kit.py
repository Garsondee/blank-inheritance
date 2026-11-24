"""The opening's drawing kit: timing, easing, type, type-filled masks, redaction, stamps, typewriting, film finish.

Every layer is a numpy float32 array in 0..1 (H x W for masks, H x W x 3 for colour). Sizes are given as fractions
of the frame height, so one cut renders at any resolution.
"""
import os
from functools import lru_cache
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
FONTS = os.path.join(ROOT, "third-party", "fonts")

BPM = 78.0
BAR = 4 * 60.0 / BPM          # 3.0769 s
BEAT = BAR / 4
_MIX = [BAR]                  # track time of the song's bar 1; the cut sets it ("mixStart")


def set_mix_start(t):
    _MIX[0] = float(t)


def mix_start():
    return _MIX[0]


def bar_time(bar, beat=0.0):
    """Track time of a song bar (1-based; bar 1 is the mix's own first bar) and beat (0-based)."""
    return _MIX[0] + (bar - 1) * BAR + beat * BEAT


def bar_of(t):
    """(bar, beat) of a track time; before the song, bars count down through 0 and below."""
    x = (t - _MIX[0]) / BAR
    b = int(np.floor(x))
    return b + 1, (x - b) * 4


# ---------- easing ----------
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ramp(t, t0, t1):
    return clamp((t - t0) / (t1 - t0)) if t1 > t0 else float(t >= t0)


def ease_out(x):
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    return x * x * (3 - 2 * x)


# ---------- colours ----------
PAPER = np.array([0.905, 0.875, 0.800], np.float32)
INK = np.array([0.075, 0.07, 0.07], np.float32)
REDACT = np.array([0.025, 0.025, 0.03], np.float32)
VERMILION = np.array([0.72, 0.13, 0.10], np.float32)
HEAT = np.array([0.98, 0.66, 0.30], np.float32)


# ---------- fonts ----------
FACE = {
    "title": ("lemon-milk/LEMONMILK-BoldItalic.otf", None),
    "lemon": ("lemon-milk/LEMONMILK-Medium.otf", None),
    "bodoni": ("BodoniModa[opsz,wght].ttf", {"wght": 500, "opsz": 28}),
    "playfair": ("PlayfairDisplay[wght].ttf", {"wght": 900}),
    "serif": ("CormorantGaramond[wght].ttf", {"wght": 600}),
    "type": ("TT2020StyleE-Regular.ttf", None),
    "mono": ("IBMPlexMono-Regular.ttf", None),
    "monob": ("IBMPlexMono-Bold.ttf", None),
    "cond": ("Oswald[wght].ttf", {"wght": 700}),
    "condl": ("Oswald[wght].ttf", {"wght": 300}),
    "stencil": ("StardosStencil-Bold.ttf", None),
    "pen": ("Caveat[wght].ttf", {"wght": 600}),
    "mincho": ("NotoSerifJP[wght].ttf", {"wght": 900}),
    "minchol": ("NotoSerifJP[wght].ttf", {"wght": 300}),
    "shippori": ("ShipporiMinchoB1-ExtraBold.ttf", None),
    "brush": ("YujiBoku-Regular.ttf", None),
    "dela": ("DelaGothicOne-Regular.ttf", None),
}


@lru_cache(maxsize=256)
def font(face, px):
    name, axes = FACE[face]
    f = ImageFont.truetype(os.path.join(FONTS, name), max(4, int(px)))
    if axes:
        alias = {"Weight": "wght", "Optical size": "opsz", "Optical Size": "opsz"}
        vals = []
        for a in f.get_variation_axes():
            n = a["name"].decode() if isinstance(a["name"], bytes) else a["name"]
            vals.append(axes.get(alias.get(n, n), a["default"]))
        f.set_variation_by_axes(vals)
    return f


# ---------- layers ----------
def blank(h, w, c=0.0):
    return np.full((h, w), c, np.float32)


def solid(h, w, colour):
    return np.broadcast_to(np.asarray(colour, np.float32), (h, w, 3)).copy()


def over(base, colour, alpha):
    """Composite a flat colour through an alpha mask onto an RGB base."""
    a = alpha[..., None] if alpha.ndim == 2 else alpha
    c = np.asarray(colour, np.float32)
    return base * (1 - a) + c * a


def over_rgb(base, rgb, alpha):
    a = alpha[..., None] if alpha.ndim == 2 else alpha
    return base * (1 - a) + rgb * a


def is_cjk(text):
    return any(0x3000 <= ord(c) <= 0x9FFF or 0xF900 <= ord(c) <= 0xFAFF for c in text)


JP_FOR = {"condl": "minchol", "minchol": "minchol", "serif": "minchol", "type": "minchol", "mono": "minchol"}


def face_for(face, text):
    """A Latin face has no kanji: give CJK words the Japanese face of matching weight."""
    if is_cjk(text) and FACE[face][0].find("JP") < 0 and "Mincho" not in FACE[face][0] and face not in ("brush", "dela"):
        return JP_FOR.get(face, "mincho")
    return face


BLOCK = "█"


def draw_text(d, x, y, txt, f, fill, anchor="la"):
    """Draw text where runs of the block character become drawn black bars (real redaction, not a glyph)."""
    if BLOCK not in txt:
        d.text((x, y), txt, font=f, fill=fill, anchor=anchor)
        return
    import re
    parts = re.split("(" + BLOCK + "+)", txt)
    unit = f.getlength("M") * 0.92
    widths = [len(p) * unit if p.startswith(BLOCK) else f.getlength(p) for p in parts]
    total = sum(widths)
    h_anchor, v_anchor = anchor[0], anchor[1]
    x0 = x - {"l": 0, "m": total / 2, "r": total}[h_anchor]
    asc, desc = f.getmetrics()
    top = {"a": y, "t": y, "m": y - (asc + desc) / 2, "s": y - asc, "b": y - asc - desc, "d": y - asc - desc}[v_anchor]
    for p, wd in zip(parts, widths):
        if not p:
            continue
        if p.startswith(BLOCK):
            d.rectangle((x0, top + asc * 0.12, x0 + wd - unit * 0.15, top + asc * 1.05), fill=fill)
        else:
            d.text((x0, top), p, font=f, fill=fill, anchor="la")
        x0 += wd


def text_layer(h, w, items):
    """Draw text items onto one alpha layer. item: dict(text, face, size (frac of h), x, y (frac), anchor, alpha,
    vertical (bool), spacing (frac of size), max_chars (int, typewriter cut))."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    for it in items:
        txt = it["text"]
        if it.get("max_chars") is not None:
            txt = txt[: max(0, int(it["max_chars"]))]
        if not txt:
            continue
        f = font(face_for(it["face"], txt), it["size"] * h)
        fill = int(255 * it.get("alpha", 1.0))
        x, y = it["x"] * w, it["y"] * h
        if it.get("vertical"):
            step = it["size"] * h * it.get("spacing", 1.08)
            for i, ch in enumerate(txt):
                d.text((x, y + i * step), ch, font=f, fill=fill, anchor="mt")
        else:
            draw_text(d, x, y, txt, f, fill, it.get("anchor", "la"))
    return np.asarray(img, np.float32) / 255.0


@lru_cache(maxsize=512)
def caption(h, w, text, face, size, x, y, anchor="ma", tracking=0.0):
    """One line of text drawn once and kept: (alpha h x w, right edge of each character, left edge of the line).
    The line's place is fixed by the whole line, so a typed reveal never moves it."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    f = font(face_for(face, text), size * h)
    track = tracking * size * h
    if track:
        widths = [f.getlength(c) for c in text]
        total = sum(widths) + track * max(0, len(text) - 1)
    else:
        total = f.getlength(text)
    x0 = x * w - {"l": 0, "m": total / 2, "r": total}[anchor[0]]
    asc, desc = f.getmetrics()
    top = {"a": y * h, "t": y * h, "m": y * h - (asc + desc) / 2, "s": y * h - asc, "b": y * h - asc - desc,
           "d": y * h - asc - desc}[anchor[1]]
    edges = []
    if track:
        cx = x0
        for c, wd in zip(text, widths):
            d.text((cx, top), c, font=f, fill=255)
            cx += wd + track
            edges.append(cx)
    else:
        d.text((x0, top), text, font=f, fill=255)
        edges = [x0 + f.getlength(text[:i + 1]) for i in range(len(text))]
    return np.asarray(img, np.float32) / 255.0, tuple(edges), x0


def reveal(cap, n):
    """The first n characters of a caption, cut at the right edge of the nth (the line itself never moves)."""
    alpha, edges, x0 = cap
    if n <= 0:
        return np.zeros_like(alpha)
    if n >= len(edges):
        return alpha
    cut = int(np.ceil(edges[n - 1])) + 1
    out = alpha.copy()
    out[:, max(0, cut):] = 0
    return out


def text_width(text, face, size_px):
    f = font(face, size_px)
    bb = f.getbbox(text)
    return bb[2] - bb[0]


def fit_size(text, face, width_px, ref=200):
    return ref * width_px / max(1, text_width(text, face, ref))


def type_fill(h, w, words, faces, sizes, seed=0, offset=(0, 0), lead=1.05):
    """'Layers of stylized fonts filling the space with actual words': rows of words in mixed faces and sizes,
    packed edge to edge. Returns an alpha layer the size of the frame (mask it afterwards)."""
    rng = np.random.default_rng(seed)
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    y = -h * 0.02 + offset[1]
    i = 0
    while y < h:
        size = sizes[i % len(sizes)] * h
        face = faces[i % len(faces)]
        f = font(face, size)
        x = -rng.random() * size * 4 + offset[0]
        while x < w:
            word = words[int(rng.integers(len(words)))]
            fill = int(255 * (0.55 + 0.45 * rng.random()))
            fw = font(face_for(face, word), size)
            d.text((x, y), word, font=fw, fill=fill)
            x += fw.getlength(word + " ") + size * 0.25
        y += size * lead
        i += 1
    return np.asarray(img, np.float32) / 255.0


def redaction_bar(h, w, x0, y0, x1, y1, progress, seed=0):
    """A marker-black bar swept left to right; ragged, slightly uneven edges. Fractions of the frame."""
    m = np.zeros((h, w), np.float32)
    if progress <= 0:
        return m
    X0, Y0, X1, Y1 = int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)
    xe = int(X0 + (X1 - X0) * clamp(progress))
    X0, xe = max(0, X0), min(w, xe)                 # a bar may start or end off the frame
    Y0, Y1 = max(0, Y0), min(h, Y1)
    if xe <= X0 or Y1 <= Y0:
        return m
    m[Y0:Y1, X0:xe] = 1.0
    rng = np.random.default_rng(seed)
    jag = rng.normal(0, 1.0, (Y1 - Y0 + 8, 1)).astype(np.float32)
    edge = cv2.GaussianBlur(m, (0, 0), 0.8)
    # rough the top and bottom edges a pixel or two
    shift = int(max(1, (Y1 - Y0) * 0.06))
    if Y0 - shift >= 0:
        rough = (np.random.default_rng(seed + 1).random((shift, xe - X0)) < 0.5).astype(np.float32)
        edge[Y0 - shift:Y0, X0:xe] = np.maximum(edge[Y0 - shift:Y0, X0:xe], rough)
    return np.clip(edge, 0, 1)


def stamp(h, w, text, cx, cy, size, angle, land, seed=0, kanji=None):
    """A red rubber stamp: bordered caps, rotated, with uneven ink. `land` 0..1: drop in, overshoot, settle."""
    if land <= 0:
        return np.zeros((h, w), np.float32), (0, 0)
    px = size * h
    f = font("cond", px)
    tw = f.getbbox(text)[2]
    kw = 0
    if kanji:
        fk = font("mincho", px * 0.95)
        kw = fk.getbbox(kanji)[2] + px * 0.5
    bw, bh = int(tw + kw + px * 0.9), int(px * 1.7)
    img = Image.new("L", (bw, bh), 0)
    d = ImageDraw.Draw(img)
    lw = max(2, int(px * 0.09))
    d.rounded_rectangle((lw, lw, bw - lw, bh - lw), radius=int(px * 0.18), outline=255, width=lw)
    x = px * 0.45
    if kanji:
        d.text((x, bh / 2), kanji, font=fk, fill=255, anchor="lm")
        x += kw
    d.text((x, bh / 2), text, font=f, fill=255, anchor="lm")
    a = np.asarray(img, np.float32) / 255.0
    rng = np.random.default_rng(seed)
    grit = cv2.resize(rng.random((bh // 3 + 1, bw // 3 + 1)).astype(np.float32), (bw, bh))
    a = a * np.clip(0.55 + grit, 0, 1) * (grit > 0.12)
    s = 1.0 + 0.35 * (1 - ease_out(clamp(land * 3)))   # drops from slightly larger
    M = cv2.getRotationMatrix2D((bw / 2, bh / 2), angle, s)
    M[0, 2] += cx * w - bw / 2
    M[1, 2] += cy * h - bh / 2
    out = cv2.warpAffine(a, M, (w, h))
    kick = (1 - clamp(land * 6)) * px * 0.08   # a little camera kick on impact
    return out * clamp(land * 4), (kick, kick * 0.6)


def typed(text, t, t0, cps=18.0):
    """How many characters a typewriter has struck by time t."""
    return int(max(0, (t - t0) * cps)) if t >= t0 else 0


# ---------- shapes ----------
@lru_cache(maxsize=32)
def bell_shape(h, w, seed=0):
    """A temple bell, drawn from its profile: crown loop, shoulder, waist, flared lip."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    cx = w / 2
    prof = []
    for i in range(41):
        y = i / 40
        r = 0.20 + 0.10 * y + 0.24 * max(0, y - 0.62) ** 1.4 * 5 + 0.05 * np.sin(y * np.pi) * (y < 0.5)
        r = min(r, 0.48)
        prof.append((y, r))
    top, bot = h * 0.18, h * 0.97
    left = [(cx - r * w, top + y * (bot - top)) for y, r in prof]
    right = [(cx + r * w, top + y * (bot - top)) for y, r in reversed(prof)]
    d.polygon(left + right, fill=255)
    d.rounded_rectangle((cx - 0.20 * w, top - h * 0.03, cx + 0.20 * w, top + h * 0.05), radius=int(w * 0.05), fill=255)
    d.ellipse((cx - 0.09 * w, h * 0.04, cx + 0.09 * w, h * 0.19), outline=255, width=max(2, int(w * 0.045)))
    return np.asarray(img, np.float32) / 255.0


def frame_machine(h, w):
    """PLACEHOLDER silhouette after Ingram's digger Frame (frame-section-nine-digger.png): a tall boxy two-storey body,
    a boiler dome with a smokestack, two column legs on tracks; no gun, no claw. The Midjourney Agent's mask replaces it."""
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    s = h
    cx = w * 0.5
    d.rounded_rectangle((cx - 0.20 * s, 0.20 * s, cx + 0.20 * s, 0.60 * s), radius=int(0.02 * s), fill=255)   # body
    d.rectangle((cx - 0.22 * s, 0.38 * s, cx + 0.22 * s, 0.41 * s), fill=255)                                # the deck between storeys
    d.pieslice((cx - 0.13 * s, 0.10 * s, cx + 0.07 * s, 0.30 * s), 180, 360, fill=255)                       # boiler dome
    d.rectangle((cx + 0.08 * s, 0.02 * s, cx + 0.12 * s, 0.21 * s), fill=255)                                # smokestack
    for lx in (-0.17, 0.07):                                                                                 # column legs
        d.rectangle((cx + lx * s, 0.60 * s, cx + (lx + 0.10) * s, 0.86 * s), fill=255)
        d.rounded_rectangle((cx + (lx - 0.04) * s, 0.85 * s, cx + (lx + 0.14) * s, 0.93 * s), radius=int(0.02 * s), fill=255)
    return np.asarray(img, np.float32) / 255.0


MASKS = os.path.join(ROOT, "artwork", "title-sequences", "opening", "v2", "masks")


@lru_cache(maxsize=64)
def mask_image(path, h, w, fit="contain"):
    """A Midjourney Agent mask (black shape on white) as an alpha layer h x w: 'contain' keeps it whole and centred,
    'cover' fills the frame. Returns None if the file is not there, so a placeholder can stand in."""
    if not os.path.exists(path):
        return None
    im = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    a = 1.0 - im.astype(np.float32) / 255.0
    ih, iw = a.shape
    s = (min if fit == "contain" else max)(w / iw, h / ih)
    nw, nh = max(1, int(iw * s)), max(1, int(ih * s))
    a = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_AREA)
    out = np.zeros((h, w), np.float32)
    x0, y0 = (w - nw) // 2, (h - nh) // 2
    sx0, sy0 = max(0, -x0), max(0, -y0)
    dx0, dy0 = max(0, x0), max(0, y0)
    cw, ch = min(nw - sx0, w - dx0), min(nh - sy0, h - dy0)
    out[dy0:dy0 + ch, dx0:dx0 + cw] = a[sy0:sy0 + ch, sx0:sx0 + cw]
    return out


@lru_cache(maxsize=4)
def heat_mask(h, w, path):
    """Key the dark silhouette out of a sunset picture: the dark is the mask, the sky is left."""
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
    lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    m = np.clip((0.33 - lum) / 0.12, 0, 1)
    return cv2.GaussianBlur(m, (0, 0), 0.7)


# ---------- noise ----------
@lru_cache(maxsize=16)
def fbm(h, w, seed=0, octaves=5, base=4):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gh, gw = base * 2 ** o + 1, int((base * 2 ** o) * w / h) + 1
        out += amp * cv2.resize(rng.random((gh, gw)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


@lru_cache(maxsize=4)
def paper(h, w, seed=2):
    n = fbm(h, w, seed, 6, 6)
    fib = fbm(h, w, seed + 1, 3, 40)
    p = PAPER[None, None, :] * (0.95 + 0.06 * n[..., None] + 0.02 * fib[..., None])
    return np.clip(p, 0, 1).astype(np.float32)


def heat_shimmer(img, t, amount):
    """Rising heat haze: a vertical-travelling sine displacement, stronger low in the frame."""
    if amount <= 0:
        return img
    h, w = img.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    k = amount * h * 0.008 * (0.3 + 0.7 * ys / h)      # her note on the old haze: "higher frequency and amplitude"
    dx = k * np.sin(ys / h * 90 + t * 7.0 + np.sin(xs / w * 14 + t) * 1.5)
    dy = k * 0.5 * np.sin(xs / w * 21 - t * 3.0)
    return cv2.remap(img, xs + dx, ys + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


# ---------- film finish ----------
def finish(img, t, grain=0.012, vignette=0.30, bloom=0.0, seed=0):
    """Vignette, a little evolving grain, and optional bloom. No gate weave: it made text shiver. The tape's own
    finish (colour bleed, scan-line noise, head switching) is the old opening's, laid on afterwards (nge.vhs)."""
    h, w = img.shape[:2]
    if bloom > 0:
        br = np.clip(img - 0.7, 0, 1)
        br = cv2.GaussianBlur(br, (0, 0), h / 60)
        img = img + bloom * br * np.array([1.0, 0.75, 0.55], np.float32)
    if vignette > 0:
        ys, xs = np.ogrid[0:h, 0:w]
        r = ((xs - w / 2) / (w / 2)) ** 2 + ((ys - h / 2) / (h / 2)) ** 2
        img = img * (1 - vignette * np.clip(r - 0.35, 0, 1)[..., None] * 0.6)
    if grain > 0:
        rng = np.random.default_rng(int(round(t * 24)) + seed * 100003)
        g = rng.normal(0, grain, (h // 2 + 1, w // 2 + 1)).astype(np.float32)
        g = cv2.resize(g, (w, h), interpolation=cv2.INTER_LINEAR)[..., None]
        img = img + g
    return np.clip(img, 0, 1).astype(np.float32)


def label_strip(w, hstrip, lines):
    """The review strip under a draft frame: shot id, time, bar and beat, and what is a placeholder."""
    img = Image.new("RGB", (w, hstrip), (12, 12, 14))
    d = ImageDraw.Draw(img)
    f = font("monob", hstrip * 0.42)
    f2 = font("mono", hstrip * 0.32)
    d.text((hstrip * 0.3, hstrip * 0.5), lines[0], font=f, fill=(240, 200, 90), anchor="lm")
    if len(lines) > 1:
        d.text((w - hstrip * 0.3, hstrip * 0.5), lines[1], font=f2, fill=(190, 190, 190), anchor="rm")
    return np.asarray(img, np.float32) / 255.0
