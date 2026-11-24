"""The shots of the new opening, draft 4 (after Ingram's notes on draft 3b, 24 November 2026).

Each shot is fn(T, u, sh, W, H) -> RGB float32, or (RGB, caption) when it carries a VCR caption to lay over the tape
finish. T is track time, u is seconds since the shot began (below zero, or past the shot's end, while a dissolve shows
it), `sh` its entry in cut.json.

Her notes on draft 3b shaped draft 4:
- "more Midjourney graphics and less masks/text shapes": the shots are paintings, the Midjourney Agent's and her own
  approved ones from the Artwork Bible, with a few large words over them.
- "the same wiggly lines and use the new improved 'From Up Here' image": the intro is the old opening's push into
  Kurose with its hand-drawn speed lines, now on her From Up Here painting, landing on the island as the splash bursts.
- camera moves that "ease in and out" lose energy: every move runs at one speed from cut to cut, zooms at one ratio
  (motion.py), and the hits are kicks, shakes and flashes on the music's strokes.
- "a whole range of transitions": render.py dissolves, dips and flashes between shots (cut.json says which).
Her earlier notes still hold: few words, in at once and held to the end, never jumping; the camera always moving.

A painting the Midjourney Agent has not delivered yet is stood in for by the nearest approved one, or by a drawn
placeholder, so the cut always renders; `art_path` looks in the opening's own art folder first.
"""
import math
import os
from functools import lru_cache

import cv2
import numpy as np

import kit as K
import marble as MB
import motion as MO
import nge as N

CUT = {}            # shot id -> shot, filled by render.load_cut, so cached plates can find their words
STROKES = {}        # the snare's strokes, when present

ART = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "v2", "art")
BIBLE = os.path.join(K.ROOT, "reviews", "plot-2.0", "art", "images")
OLD_ART = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "art")


def register(shots, strokes=None):
    CUT.clear()
    CUT.update({s["id"]: s for s in shots})
    STROKES.clear()
    if strokes:
        STROKES.update(strokes)


def _dur(sh):
    return sh["end"] - sh["start"]


# ---------------------------------------------------------------- pictures and the camera
def art_path(*names):
    """The first of `names` that exists, looked for in the opening's art folder (the Midjourney Agent's deliveries),
    then the Artwork Bible's approved images, then the old opening's art."""
    for n in names:
        for d in (ART, BIBLE, OLD_ART):
            p = os.path.join(d, n)
            if os.path.exists(p):
                return p
    return None


@lru_cache(maxsize=16)
def picture(path):
    """A painting as 8-bit RGB, as it is on disk: a quarter of the memory of floats. The first full-quality render ran
    out of memory with every worker holding every painting as floats; `view` makes floats of the frame only."""
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    if im is None:
        raise FileNotFoundError(path)
    return np.ascontiguousarray(im[:, :, ::-1])


def picture_f(path):
    """A painting as float32 RGB in 0..1, for the few uses that need the whole picture as numbers (the title's marble,
    built once per worker and cached as a material)."""
    return picture(path).astype(np.float32) / 255.0


def view(path_or_img, W, H, cx, cy, s, dx=0.0, dy=0.0, border=cv2.BORDER_REFLECT):
    """Look at a picture: its point (cx, cy) at the centre of the frame, moved by (dx, dy) screen pixels (a shake), at
    s screen pixels per picture pixel. A picture shrunk below its own size is drawn at twice the frame and averaged
    down, so its fine detail doesn't shimmer as the camera moves. Returns float32 RGB in 0..1."""
    im = picture(path_or_img) if isinstance(path_or_img, str) else path_or_img
    ss = 2 if s < 0.95 else 1
    M = np.float32([[s * ss, 0, (W / 2 + dx - s * cx) * ss], [0, s * ss, (H / 2 + dy - s * cy) * ss]])
    out = cv2.warpAffine(im, M, (W * ss, H * ss), flags=cv2.INTER_LINEAR, borderMode=border)
    if ss > 1:
        out = cv2.resize(out, (W, H), interpolation=cv2.INTER_AREA)
    if out.dtype == np.uint8:
        out = out.astype(np.float32) / 255.0
    return out


def cam(plate, W, H, cx, cy, z=1.0, border=cv2.BORDER_REFLECT, dx=0.0, dy=0.0):
    """Look at a plate drawn at frame scale: (cx, cy), in plate pixels, at the centre of the frame; z > 1 is closer."""
    M = np.float32([[z, 0, W / 2 + dx - z * cx], [0, z, H / 2 + dy - z * cy]])
    return cv2.warpAffine(plate, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=border)


def fade(T, t0, t1=None, dur=0.45):
    """How far a line has come in (and, with t1, gone out)."""
    a = K.ease_out(K.ramp(T, t0, t0 + dur))
    if t1 is not None:
        a *= 1 - K.ease_in_out(K.ramp(T, t1, t1 + dur))
    return a


PALE = np.array([0.95, 0.92, 0.86], np.float32)
SHADE = np.array([0.0, 0.0, 0.0], np.float32)


def line(H, W, text, y, size=0.040, face="condl", tracking=0.18, x=0.5, anchor="ma"):
    return K.caption(H, W, text, face, size, x, y, anchor, tracking)[0]


def words(img, alpha, colour=PALE, shadow=0.55, amount=1.0):
    """Lay words over a painting with a soft dark halo under them, so they read over bright sky as well as dark."""
    if amount <= 0:
        return img
    H, W = alpha.shape
    if shadow > 0:
        halo = cv2.GaussianBlur(cv2.dilate(alpha, np.ones((5, 5), np.uint8)), (0, 0), H / 240)
        img = K.over(img, SHADE, np.clip(halo * 1.4, 0, 1) * shadow * amount)
    return K.over(img, colour, alpha * amount)


@lru_cache(maxsize=64)
def kanji_pair(H, W, kanji, english, x, y, size):
    """Kanji down the page with its English across its foot: the two worlds side by side."""
    lay = K.text_layer(H, W, [dict(text=kanji, face="mincho", size=size, x=x, y=y, vertical=True)])
    ey = y + size * 1.08 * len(kanji) + size * 0.25
    lay2 = K.caption(H, W, english, "condl", size * 0.26, x, ey, "ma", 0.12)[0]
    return np.maximum(lay, lay2)


INKS = {"pale": PALE, "vermilion": K.VERMILION, "darkred": np.array([0.25, 0.07, 0.04], np.float32), "ink": K.INK}


def text_over(img, T, sh, W, H, colour=PALE, kanji_colour=None):
    """A shot's words: `text.lines` ([text, at (s after the shot starts), y]) and its kanji pair, in
    `text.kanjiColour` (a name in INKS) where the sky behind it is pale: pale kanji vanished on a dusk sky in draft
    4's critique pass. A dark ink needs no dark halo under it."""
    tx = sh.get("text", {})
    for item in tx.get("lines", []):
        text, at, y = item[0], item[1], (item[2] if len(item) > 2 else 0.83)
        img = words(img, line(H, W, text, y, tx.get("size", 0.038)), colour, amount=fade(T, sh["start"] + at))
    if tx.get("kanji"):
        kx, ky = tx.get("kanjiAt", [0.93, 0.07])
        kc = INKS[tx["kanjiColour"]] if tx.get("kanjiColour") else (kanji_colour if kanji_colour is not None else colour)
        halo = 0.45 if float(np.dot(kc, [0.2126, 0.7152, 0.0722])) > 0.5 else 0.0
        img = words(img, kanji_pair(H, W, tx["kanji"], tx["english"], kx, ky, 0.07), kc,
                    shadow=halo, amount=fade(T, sh["start"] + tx.get("kanjiIn", 0.3)))
    return img


# ---------------------------------------------------------------- V01 the tape, before the programme
def s_preroll(T, u, sh, W, H):
    clips = N.clips(["pre-tape", "osd-play", "osd-tracking"], N.old_t(-12), sh["playClears"])
    img, cap = N.compose(clips, T)
    out = N.fit(img, W, H, cover=True)
    return (out, N.fit_caption(cap, W, H)) if cap else out


# ---------------------------------------------------------------- V02 the splash, and the push into Kurose
R01_IDS = ["r01-dot", "r01-donut", "r01-drops", "r01-glint", "r01-ring", "r01-inner-line", "r01-bloom"]
R05_IDS = ["r05-dot", "r05-ring-a", "r05-ring-b", "r05-bloom", "r05-wash"]
BURST_OLD = (703.0, 551.0)            # where the old splash's burst lands, in the old 4:3 picture (measured)
ISLAND = (1870.0, 1000.0)             # the Directorate's island in her From Up Here painting (3072 x 1536)


def _old_scale(W, H):
    return max(W / N.OW, H / N.OH)


def _to_old(x, y, W, H):
    s = _old_scale(W, H)
    return N.OW / 2 + (x - W / 2) / s, N.OH / 2 + (y - H / 2) / s


def _from_old(x, y, W, H):
    s = _old_scale(W, H)
    return W / 2 + (x - N.OW / 2) * s, H / 2 + (y - N.OH / 2) * s


def _uphere_cam(T, sh, W, H, iw, ih):
    """The push into Kurose: the picture grows by one ratio per frame (never slowing), with a kick on each snare
    accent, while the island glides at one speed from where it lies in the whole picture to the burst's point."""
    ev = sh["events"]
    t0, t1 = ev["in"], ev["burst"]
    p = (T - t0) / (t1 - t0)
    cover = max(W / iw, H / ih)
    z0, z1 = sh.get("zoom", [1.02, 1.9])
    z = z0 * (z1 / z0) ** p * (1.0 + MO.kicks(T, ev.get("kicks", []), sh.get("kick", 0.03)))
    s = cover * z
    ix, iy = sh.get("island", ISLAND)
    sx0, sy0 = W / 2 + cover * z0 * (ix - iw / 2), H / 2 + cover * z0 * (iy - ih / 2)
    bx, by = _from_old(*BURST_OLD, W, H)
    sx, sy = sx0 + (bx - sx0) * p, sy0 + (by - sy0) * p
    return s, ix - (sx - W / 2) / s, iy - (sy - H / 2) / s, sx, sy


@lru_cache(maxsize=4)
def _uphere_lines(sid, W, H, iw, ih):
    """The old R03/R04 speed lines (hand-inked wedges, re-drawn on twos), fired from the island wherever it is on
    screen, flying faster as the push goes in. Keyed every two frames, as the old ones were."""
    sh = CUT[sid]
    ev = sh["events"]
    t0, t1 = ev["in"] + 0.10, ev["burst"] + 0.05
    keys = []
    f = int(math.floor(t0 * 24))
    while f / 24 <= t1 + 1 / 24:
        t = f / 24
        _, _, _, sx, sy = _uphere_cam(t, sh, W, H, iw, ih)
        ox, oy = _to_old(sx, sy, W, H)
        p = max(0.0, (t - t0) / (t1 - t0))
        keys.append({"t": t, "ox": round(ox, 2), "oy": round(oy, 2), "travel": round(max(0.0, t - t0) * (1.0 + 0.8 * p), 4),
                     "swirl": round(0.35 * min(1.0, p * 1.4), 3), "opacity": round(0.8 * min(1.0, max(0.0, (t - t0) / 0.6)), 3)})
        f += 2
    return {"id": "uphere-lines", "start": t0, "end": t1, "z": 15, "interp": "linear", "on": 2,
            "layer": {"type": "dust", "style": "hand", "boil": 2, "bend": 1.6, "n": 110, "seed": 21, "speed_lo": 80,
                      "speed_hi": 520, "size_lo": 1.1, "size_hi": 3, "streak": 1.8, "opacity": 0.8},
            "keys": keys}


def s_uphere(T, u, sh, W, H):
    ev = sh["events"]
    path = art_path(*sh.get("image", ["place-from-up-here.png"]))
    ih, iw = picture(path).shape[:2]
    s, cx, cy, sx, sy = _uphere_cam(T, sh, W, H, iw, ih)
    img = view(path, W, H, cx, cy, s)
    img = img * K.ramp(T, ev["in"] - 0.15, ev["in"] + 0.5)          # up out of the dark, under the flare's ring
    lights = N.clips(R01_IDS, N.old_t(8), ev["flare"]) + [_uphere_lines(sh["id"], W, H, iw, ih)] + \
        N.clips(R05_IDS, N.old_t(314), ev["burst"])
    light, _ = N.compose(lights, T)
    img = 1 - (1 - img) * (1 - np.clip(N.fit(light, W, H, cover=True), 0, 1))
    k = (T - ev["burst"]) * 24                                       # the tape tears as the burst hits (old 316-318)
    if 1.99 <= k < 5:
        img = N.vhs_damage(img, int(round(T * 24)), band_y=0.60, band_h=0.075, tear=0.026, seed=942)
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V03 the letter
LETTER_INK = np.array([0.10, 0.09, 0.09], np.float32)
PEN_INK = np.array([0.11, 0.15, 0.36], np.float32)


@lru_cache(maxsize=4)
def _letter_plate(sid, W, H):
    sh = CUT[sid]
    tx = sh["text"]
    PW, PH = int(W * 1.12), int(H * 1.12)
    plate = K.paper(PH, PW).copy()
    r = H / PH
    items = [dict(text=tx["head"], face="monob", size=0.046 * r, x=0.12, y=0.12),
             dict(text=tx["called"], face="type", size=0.064 * r, x=0.12, y=0.255),
             dict(text=tx["recruit"], face="type", size=0.046 * r, x=0.12, y=0.43),
             dict(text=tx["dateLabel"], face="type", size=0.046 * r, x=0.12, y=0.55),
             dict(text=tx["date"], face="type", size=0.046 * r, x=0.42, y=0.55)]
    lay = K.text_layer(PH, PW, items)
    rule = np.zeros((PH, PW), np.float32)
    y = int(0.205 * PH)
    rule[y:y + max(2, PH // 400), int(0.12 * PW):int(0.74 * PW)] = 1.0
    plate = K.over(plate, LETTER_INK, np.maximum(lay, rule))
    kp = kanji_pair(PH, PW, tx["kanji"], tx["english"], 0.86, 0.17, 0.070 * r)
    plate = K.over(plate, K.VERMILION, kp)
    pen = K.caption(PH, PW, tx["pen"], "pen", 0.074 * r, 0.44, 0.615, "la", 0.0)
    date_w = K.font("type", 0.046 * H).getlength(tx["date"])
    strike = (int(0.42 * PW - 4), int(0.42 * PW + date_w + 8), int(0.55 * PH + 0.046 * H * 0.55))
    return plate, pen, strike


def s_letter(T, u, sh, W, H):
    plate, pen, (sx0, sx1, sy) = _letter_plate(sh["id"], W, H)
    PH, PW = plate.shape[:2]
    img = plate.copy()
    ev = sh["events"]
    # the recruit's name, blacked out on a march stroke
    p = K.ease_out(K.ramp(T, ev["name"], ev["name"] + 0.22))
    img = K.over(img, K.REDACT, K.redaction_bar(PH, PW, 0.30, 0.425, 0.66, 0.425 + 0.05 * H / PH, p, seed=31))
    # the printed date struck through with a ruler
    p = K.ease_out(K.ramp(T, ev["strike"], ev["strike"] + 0.16))
    if p > 0:
        m = np.zeros((PH, PW), np.float32)
        cv2.line(m, (sx0, sy), (int(sx0 + (sx1 - sx0) * p), sy - 2), 1.0, max(2, PH // 300), cv2.LINE_AA)
        img = K.over(img, LETTER_INK, m)
    # "Moonday next", written in pen
    n = int(np.ceil(len(sh["text"]["pen"]) * K.ramp(T, ev["pen"], ev["pen"] + 0.7))) if T >= ev["pen"] else 0
    img = K.over(img, PEN_INK, K.reveal(pen, n) * 0.95)
    # BROUGHT FORWARD, slammed down
    st, _ = K.stamp(PH, PW, sh["text"]["stamp"], 0.66, 0.78, 0.058 * H / PH, -7,
                    K.ramp(T, ev["stamp"], ev["stamp"] + 0.6), seed=5)
    img = K.over(img, K.VERMILION, st * 0.9)
    # the camera drifts at one speed all through; each stroke nudges it in, the stamp jolts it
    dur = _dur(sh)
    z = MO.expo(u, dur, 1.0, 1.06) * (1.0 + MO.kicks(T, [ev["name"], ev["strike"], ev["pen"]], 0.010)
                                      + MO.kick(T, ev["stamp"], 0.028, 0.07))
    dx, dy = MO.shake(T, ev["stamp"], 0.010 * H, frames=10, angle=math.pi / 2, seed=5)
    out = cam(img, W, H, MO.lin(u, dur, PW * 0.46, PW * 0.54), MO.lin(u, dur, PH * 0.47, PH * 0.53), z, dx=dx, dy=dy)
    white = 1 - K.ramp(T, sh["start"], sh["start"] + 0.6)            # out of the burst's white
    return out * (1 - white) + white * np.array([0.95, 0.98, 0.98], np.float32)


# ---------------------------------------------------------------- V04 the bells on the hill
@lru_cache(maxsize=2)
def _bells_fallback(sid, W, H):
    """Until the Midjourney Agent's panorama comes: a clean row of twenty different bells hung from one long beam,
    black against a dusk sky over a dark ridge. One row, one beam, even spacing: her "messy" note on draft 3b."""
    sh = CUT[sid]
    PW, PH = int(W * 1.7), H
    ys = np.linspace(0, 1, PH, dtype=np.float32)[:, None, None]
    top, mid, low = (np.array(c, np.float32) for c in ([0.10, 0.12, 0.24], [0.42, 0.36, 0.46], [0.97, 0.72, 0.50]))
    sky = np.where(ys < 0.6, top + (mid - top) * (ys / 0.6), mid + (low - mid) * ((ys - 0.6) / 0.4))
    sky = np.broadcast_to(sky, (PH, PW, 3)).copy()
    haze = K.fbm(PH, PW, seed=8, octaves=4, base=3)
    sky = sky * (0.94 + 0.10 * haze[..., None])
    sil = np.zeros((PH, PW), np.float32)
    beam_y, beam_h = int(0.24 * PH), max(4, int(0.016 * PH))
    sil[beam_y:beam_y + beam_h, :] = 1.0
    xs = np.arange(PW, dtype=np.float32)
    ridge = (0.86 - 0.035 * np.sin(xs / PW * 2.3 * np.pi + 0.6) - 0.02 * np.sin(xs / PW * 7.1 * np.pi)) * PH
    sil = np.maximum(sil, np.clip(np.arange(PH, dtype=np.float32)[:, None] - ridge[None, :] + 0.5, 0, 1))
    names = sh.get("bells", [])
    n = 20
    pitch = PW / (n + 0.5)
    for i in range(n):
        if i % 4 == 0:                                                   # a post every fourth bell
            px = int((i + 0.25) * pitch)
            sil[beam_y:int(ridge[min(PW - 1, px)]) + 2, px:px + max(3, int(0.010 * PH))] = 1.0
        x = (i + 0.75) * pitch
        bw = int(pitch * (0.62 + 0.18 * ((i * 7) % 5) / 4))
        bh = int(bw * 1.45)
        rope = int(0.025 * PH + ((i * 3) % 4) * 0.008 * PH)
        y0 = beam_y + beam_h + rope
        cv2.line(sil, (int(x), beam_y + beam_h), (int(x), y0 + 4), 1.0, max(1, PH // 540), cv2.LINE_AA)
        b = K.mask_image(os.path.join(K.MASKS, "m2-bells", names[i % len(names)]), bh, bw) if names else None
        if b is None:
            b = K.bell_shape(bh, bw)
        rows = np.nonzero(b.max(axis=1) > 0.5)[0]
        top_row = rows.min() if len(rows) else 0
        X, Y = int(x - bw / 2), y0 - top_row
        y_a, y_b, x_a, x_b = max(0, Y), min(PH, Y + bh), max(0, X), min(PW, X + bw)
        if y_b > y_a and x_b > x_a:
            sil[y_a:y_b, x_a:x_b] = np.maximum(sil[y_a:y_b, x_a:x_b], b[y_a - Y:y_b - Y, x_a - X:x_b - X])
    return K.over(sky, np.array([0.05, 0.045, 0.06], np.float32), sil).astype(np.float32)


def s_bells(T, u, sh, W, H):
    dur = _dur(sh)
    path = art_path(*sh.get("image", ["bells-hill.png"]))
    if path:
        ih, iw = picture(path).shape[:2]
        s = max(W / iw, H / ih) * MO.expo(u, dur, 1.02, 1.08)
        half = W / (2 * s)
        x0, x1 = sh.get("track", [0.30, 0.70])
        cx = min(max(MO.lin(u, dur, x0, x1) * iw, half), iw - half)
        img = view(path, W, H, cx, ih * sh.get("cy", 0.5), s)
    else:
        plate = _bells_fallback(sh["id"], W, H)
        PW = plate.shape[1]
        img = cam(plate, W, H, MO.lin(u, dur, PW * 0.30, PW * 0.70), H / 2, MO.expo(u, dur, 1.0, 1.04))
    return text_over(img, T, sh, W, H)


# ---------------------------------------------------------------- V05 the mitflit in the summer heat
def s_heat(T, u, sh, W, H):
    path = art_path(*sh.get("image", ["R15-mitflit.png"]))
    im = picture(path)
    ih, iw = im.shape[:2]
    dur = _dur(sh)
    s = max(W / iw, H / ih) * MO.expo(u, dur, 1.00, 1.10)
    img = view(path, W, H, MO.lin(u, dur, 0.40, 0.37) * iw, MO.lin(u, dur, 0.50, 0.47) * ih, s) * 0.92
    img = np.ascontiguousarray(img)
    # her last word on this haze (the old R15): "softer and less amplitude and slightly slower"
    k = H / 1080.0
    N.OFX.heat_haze(img, T, amp=2.4 * k, scale=26 * k, speed=80 * k, y_hot=880 * k, y_cool=320 * k, seed=15)
    return text_over(img, T, sh, W, H, np.array([0.99, 0.93, 0.82], np.float32))


# ---------------------------------------------------------------- a painting, and a camera moving over it
def painting_camera(T, sh, iw, ih, W, H):
    """Where a painting shot looks, at track time T: (cx, cy) in picture pixels and s, screen pixels per picture
    pixel. One speed and one zoom ratio from the first frame to the last, plus any kicks; kept inside the picture."""
    u, dur = T - sh["start"], _dur(sh)
    cover = max(W / iw, H / ih)
    (cx0, cy0, z0), (cx1, cy1, z1) = sh["from"], sh["to"]
    s = cover * MO.expo(u, dur, z0, z1) * (1.0 + MO.kicks(T, sh.get("kicks", []), sh.get("kick", 0.03)))
    hw, hh = W / (2 * s), H / (2 * s)
    cx = min(max(MO.lin(u, dur, cx0, cx1) * iw, hw), iw - hw)
    cy = min(max(MO.lin(u, dur, cy0, cy1) * ih, hh), ih - hh)
    return cx, cy, s


def s_painting(T, u, sh, W, H):
    """Any painting: `image` (names, the first found wins), `from` and `to` ([cx, cy] as fractions of the picture,
    and a zoom over the size that fills the frame), `kicks` (track times), `grade` (RGB gain), `blur` (motion blur
    along the move), `whiteIn` (seconds out of white), `caption` (a stencilled line top left), and `text`."""
    path = art_path(*sh["image"])
    ih, iw = picture(path).shape[:2]
    dur = _dur(sh)
    cx, cy, s = painting_camera(T, sh, iw, ih, W, H)
    dx, dy = MO.shakes(T, sh.get("shakes", []), sh.get("shakeAmp", 0.008) * H, frames=10, angle=math.pi / 2)
    img = view(path, W, H, cx, cy, s, dx, dy)
    if sh.get("blur"):
        (cx0, cy0, _), (cx1, cy1, _) = sh["from"], sh["to"]
        img = MO.motion_blur(img, (cx1 - cx0) * iw * s / dur / 24, (cy1 - cy0) * ih * s / dur / 24)
    if sh.get("grade"):
        img = img * np.array(sh["grade"], np.float32)
    if sh.get("caption"):
        cap = line(H, W, sh["caption"], 0.055, 0.044, face="stencil", tracking=0.06, x=0.05, anchor="la")
        img = words(img, cap, np.array([0.96, 0.90, 0.70], np.float32), shadow=0.6, amount=fade(T, sh["start"] + 0.3))
    img = text_over(img, T, sh, W, H)
    if sh.get("whiteIn"):
        w = 1 - K.ramp(T, sh["start"], sh["start"] + sh["whiteIn"])
        img = img * (1 - w) + w
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V07 the moon's strike
@lru_cache(maxsize=2)
def _stars(PH, PW, seed=3):
    rng = np.random.default_rng(seed)
    ys = np.linspace(0, 1, PH, dtype=np.float32)[:, None, None]
    sky = (np.array([0.012, 0.016, 0.040]) * (1 - ys) + np.array([0.040, 0.034, 0.060]) * ys).astype(np.float32)
    sky = np.broadcast_to(sky, (PH, PW, 3)).copy()
    n = int(PW * PH / 2200)
    pts = np.zeros((PH, PW), np.float32)
    pts[rng.integers(0, PH, n), rng.integers(0, PW, n)] = rng.random(n) ** 3
    stars = cv2.GaussianBlur(pts, (0, 0), 0.7) * 3.0 + cv2.GaussianBlur(pts, (0, 0), 2.5) * 0.8
    return np.clip(sky + stars[..., None] * np.array([0.85, 0.88, 1.0], np.float32), 0, 1).astype(np.float32)


@lru_cache(maxsize=2)
def _ship_plate(W, H, ship):
    """The drawn stand-in for the night sky with the ship in it (until ship-night.png comes): stars, and the ship's
    silhouette from the Midjourney Agent's mask with a rim of moonlight."""
    PW, PH = int(W * 1.1), int(H * 1.1)
    plate = _stars(PH, PW).copy()
    m = K.mask_image(os.path.join(K.MASKS, ship), int(PH * 0.62), int(PW * 0.80))
    if m is None:
        m = np.zeros((int(PH * 0.62), int(PW * 0.80)), np.float32)
        cv2.ellipse(m, (m.shape[1] // 2, m.shape[0] // 2), (int(m.shape[1] * 0.45), int(m.shape[0] * 0.14)), 0, 0, 360, 1.0, -1)
    hull = np.zeros((PH, PW), np.float32)
    y0, x0 = int(PH * 0.45 - m.shape[0] / 2), int(PW / 2 - m.shape[1] / 2)
    hull[y0:y0 + m.shape[0], x0:x0 + m.shape[1]] = m
    hi, _ = MB.bevel(hull, light=(0.3, 1.0), soft=3)
    plate = K.over(plate, np.array([0.075, 0.085, 0.12], np.float32), hull)
    plate = plate + (hi * 0.9)[..., None] * np.array([0.55, 0.62, 0.85], np.float32)
    ys, xs = np.nonzero(hull > 0.5)
    return np.clip(plate, 0, 1).astype(np.float32), (float(xs.mean()) / PW, float(ys.mean()) / PH)


@lru_cache(maxsize=8)
def _lashes(W, H, sx, sy, tx_, ty_, n=3, seed=7):
    """The moon's lightning: jagged lashes from the moon towards the ship (midpoint displacement)."""
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        pts = [np.array([sx, sy], np.float64), np.array([tx_, ty_], np.float64) + rng.normal(0, H * 0.05, 2)]
        for _depth in range(6):
            new = [pts[0]]
            for a, b in zip(pts[:-1], pts[1:]):
                d = b - a
                nrm = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-6)
                new += [(a + b) / 2 + nrm * rng.normal(0, np.linalg.norm(d) * 0.18), b]
            pts = new
        out.append(np.array(pts))
    return tuple(out)


def _strike_rings(T, t0, x, y, W, H):
    """The old splash's white rings, burst at the point struck (x, y on our frame)."""
    x43, y43 = _to_old(x, y, W, H)
    rings = [{"id": "s-dot", "start": t0, "end": t0 + 0.08, "z": 1,
              "layer": {"type": "glow_dot", "cx": x43, "cy": y43, "r_core": 30, "sigma": 22, "color": [255, 255, 255]}},
             {"id": "s-ring", "start": t0 + 0.04, "end": t0 + 0.40, "z": 2, "interp": "linear",
              "layer": {"type": "airbrush_ring", "cx": x43, "cy": y43, "r": 107, "band": 24, "seed": 2},
              "keys": [{"t": t0 + 0.04, "r": 107, "band": 24, "glow": 14, "spray": 18, "inner_glow": 19},
                       {"t": t0 + 0.12, "r": 300, "band": 34, "glow": 18, "spray": 26, "inner_glow": 24},
                       {"t": t0 + 0.40, "r": 980, "band": 60, "glow": 26, "spray": 40, "inner_glow": 34}]},
             {"id": "s-bloom", "start": t0, "end": t0 + 0.5, "z": 9,
              "layer": {"type": "bloom", "sigma": 14, "strength": 0.6, "threshold": 0.7}}]
    light, _ = N.compose(rings, T)
    return np.clip(N.fit(light, W, H, cover=True), 0, 1)


FRAMES = os.path.join(ART, "_frames")       # a video's frames, pulled out once (prepare_clips), read one at a time


def clip_dir(name):
    return os.path.join(FRAMES, os.path.splitext(name)[0])


def prepare_clips(shots):
    """Pull every frame of each shot's `clip` (a video in the art folder) out to PNGs, once, before the workers start:
    a worker then reads only the frame it needs, instead of holding the whole video."""
    import subprocess
    for sh in shots:
        name = sh.get("clip")
        src = art_path(name) if name else None
        if not src:
            continue
        d = clip_dir(name)
        if os.path.isdir(d) and any(n.endswith(".png") for n in os.listdir(d)):
            continue
        os.makedirs(d, exist_ok=True)
        ff = os.path.join(os.environ.get("BI_FFMPEG_DIR", ""), "ffmpeg")
        subprocess.run([ff, "-v", "error", "-y", "-i", src, "-fps_mode", "passthrough", os.path.join(d, "f%04d.png")],
                       check=True)


@lru_cache(maxsize=4)
def clip_frames(name):
    """The frames of a clip pulled out by prepare_clips, in order (empty if it hasn't been)."""
    d = clip_dir(name)
    if not os.path.isdir(d):
        return ()
    return tuple(os.path.join(d, n) for n in sorted(os.listdir(d)) if n.endswith(".png"))


@lru_cache(maxsize=3)
def clip_image(path):
    """One frame of a clip as float32 RGB (read directly, so a clip's frames don't push the paintings out of
    `picture`'s cache)."""
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    return np.ascontiguousarray(im[:, :, ::-1]).astype(np.float32) / 255.0


def clip_frame(T, go, hit, crawl, last, fps=24):
    """Which frame of the strike clip shows at track time T. Its calm start plays at its own speed, ending at frame
    `crawl` (where its lightning begins) at track time `go`; from there it runs at one even speed, faster than
    life, so that its `last` frame lands on the hit. Before its calm start, its first frame holds."""
    if T >= go:
        rate = (last - crawl) / max(1e-6, (hit - go) * fps)
        return min(float(last), crawl + (T - go) * fps * rate)
    return max(0.0, crawl - (go - T) * fps)


def s_strike(T, u, sh, W, H):
    """The ship in the night sky; the moon brightens; its lightning crawls across the sky on the cymbal swell and
    strikes as the choir comes in; the frame goes to white. With the Midjourney Agent's pair (ship-night, then
    ship-strike, the same framing) the lightning is their painting, revealed from the moon towards the ship."""
    ev = sh["events"]
    dur = _dur(sh)
    night, strike = art_path(sh.get("night", "ship-night.png")), art_path(sh.get("struck", "ship-strike.png"))
    mx, my = sh.get("moon", [0.16, 0.18])
    shx, shy = sh.get("shipAt", [0.5, 0.45])
    hit = ev["strike"]
    (cx0, cy0, z0), (cx1, cy1, z1) = sh.get("from", [0.5, 0.5, 1.0]), sh.get("to", [0.5, 0.45, 1.10])
    z = MO.expo(u, dur, z0, z1) * (1.0 + MO.kick(T, hit, 0.05, 0.06))
    rx, ry = sh.get("reachTo", [shx, shy])               # where the crawl of the lightning has got to at the hit
    ang = math.atan2(shy - my, shx - mx)
    dx, dy = MO.shake(T, hit, 0.016 * H, frames=14, angle=ang, seed=9)
    if night:
        a_im = picture(night)
        ih, iw = a_im.shape[:2]
        s = max(W / iw, H / ih) * z
        cx = MO.lin(u, dur, cx0, cx1) * iw
        cy = MO.lin(u, dur, cy0, cy1) * ih
        a = view(night, W, H, cx, cy, s, dx, dy)
        smx, smy = W / 2 + dx + (mx * iw - cx) * s, H / 2 + dy + (my * ih - cy) * s
        ssx, ssy = W / 2 + dx + (shx * iw - cx) * s, H / 2 + dy + (shy * ih - cy) * s
        ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
        g = MO.lin(T - ev["lash"], hit - ev["lash"], 0.0, 1.0) if T >= ev["lash"] else -1.0
        frames = clip_frames(sh["clip"]) if sh.get("clip") else []
        if frames and T < hit:
            # the Midjourney Agent's video of the strike: only the light it adds is taken (each frame less its calm
            # first frame), and laid over the full-size night painting, so the lightning moves and all else stays
            # sharp; its calm start at its own speed, its crawl sped up evenly so its last frame lands on the hit
            f = int(round(clip_frame(T, sh["clipGo"], hit, sh.get("clipCrawl", 17), len(frames) - 1)))
            c0, cf = clip_image(frames[0]), clip_image(frames[f])
            ch, cw = c0.shape[:2]
            light = np.clip((cf - c0 - 0.03) * 1.15, 0, 1)
            lv = view(light, W, H, cx * cw / iw, cy * ch / ih, s * iw / cw, dx, dy, border=cv2.BORDER_CONSTANT)
            img = 1 - (1 - a) * (1 - lv)
        elif strike:
            # their lightning, revealed along the line from the moon to the ship as the swell builds
            b = view(strike, W, H, cx, cy, s, dx, dy)
            rsx, rsy = W / 2 + dx + (rx * iw - cx) * s, H / 2 + dy + (ry * ih - cy) * s
            vx, vy = rsx - smx, rsy - smy
            reach = ((xs - smx) * vx + (ys - smy) * vy) / max(1.0, vx * vx + vy * vy)
            diff = np.clip((MO.luminance(b) - MO.luminance(a)) * 4.0, 0, 1)
            flick = 0.75 + 0.25 * math.sin(T * 47.0)
            m = diff * np.clip((g * 1.05 - reach) / 0.06, 0, 1) * flick
            if T >= hit:
                m = np.ones_like(m)
            img = a * (1 - m[..., None]) + b * m[..., None]
        else:
            # until their strike comes: lashes drawn from the painting's own moon to its ship, fixed to the picture
            img = a
            if g > 0:
                lm = np.zeros((H, W), np.float32)
                for i, pts in enumerate(_lashes(iw, ih, round(mx * iw), round(my * ih), round(shx * iw), round(shy * ih))):
                    k = max(2, int(len(pts) * min(1.0, g)))
                    scr = np.stack([W / 2 + dx + (pts[:k, 0] - cx) * s, H / 2 + dy + (pts[:k, 1] - cy) * s], 1)
                    flick = 0.65 + 0.35 * np.sin(T * 41 + i * 2.1)
                    cv2.polylines(lm, [np.round(scr * 16).astype(np.int32)], False, flick, max(1, H // 360),
                                  cv2.LINE_AA, shift=4)
                img = img + (cv2.GaussianBlur(lm, (0, 0), H / 160) * 2.5 + lm)[..., None] * \
                    np.array([0.85, 0.80, 1.0], np.float32)
        glow = MO.lin(T - ev["moon"], hit - ev["moon"], 0.0, 1.0) if T >= ev["moon"] else 0.0
        moon = np.exp(-(((xs - smx) ** 2 + (ys - smy) ** 2) / (2 * (0.06 * H) ** 2)))
        img = img + (moon * 0.35 * min(1.0, glow))[..., None] * np.array([0.80, 0.85, 1.0], np.float32)
        px, py = ssx, ssy
    else:                                                  # the drawn stand-in
        plate, (fx, fy) = _ship_plate(W, H, sh.get("ship", "m3-ship-a.png"))
        PH, PW = plate.shape[:2]
        ccx, ccy = PW / 2 + (fx * PW - PW / 2) * 0.6, PH / 2 + (fy * PH - PH / 2) * 0.6
        zz = 1.15 * z
        img = cam(plate, W, H, ccx, ccy, zz, dx=dx, dy=dy)
        moon = np.zeros((H, W), np.float32)
        mmx, mmy, mr = int(W * mx), int(H * my), int(H * 0.055)
        cv2.circle(moon, (mmx, mmy), mr, 1.0, -1, cv2.LINE_AA)
        cv2.circle(moon, (int(mmx + mr * 0.45), int(mmy - mr * 0.15)), int(mr * 0.92), 0.0, -1, cv2.LINE_AA)
        mb = 0.35 + 0.65 * K.ramp(T, ev["moon"], hit)
        img = img + ((cv2.GaussianBlur(moon, (0, 0), H / 40) * 0.6 + moon) * mb)[..., None] * np.array([0.80, 0.82, 0.95], np.float32)
        px, py = W / 2 + dx + (fx * PW - ccx) * zz, H / 2 + dy + (fy * PH - ccy) * zz
        g = MO.lin(T - ev["lash"], hit - ev["lash"], 0.0, 1.0) if T >= ev["lash"] else 0.0
        if g > 0:
            lm = np.zeros((H, W), np.float32)
            for i, pts in enumerate(_lashes(W, H, mmx, mmy, round(px), round(py))):
                k = max(2, int(len(pts) * min(1.0, g)))
                flick = 0.65 + 0.35 * np.sin(T * 41 + i * 2.1)
                cv2.polylines(lm, [np.round(pts[:k] * 16).astype(np.int32)], False, flick, max(1, H // 360), cv2.LINE_AA, shift=4)
            img = img + (cv2.GaussianBlur(lm, (0, 0), H / 160) * 2.5 + lm)[..., None] * np.array([0.85, 0.80, 1.0], np.float32)
    img = text_over(np.clip(img, 0, 1), T, sh, W, H)
    if T >= hit:
        img = 1 - (1 - img) * (1 - _strike_rings(T, hit, px, py, W, H))
        img = img * (1 - MO.flash(T, hit, hold=1, fade=3, peak=0.85)) + MO.flash(T, hit, hold=1, fade=3, peak=0.85)
        wsh = K.ramp(T, hit + 0.10, sh["end"])
        img = img * (1 - wsh) + wsh
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V08 they say a star fell
def s_fall(T, u, sh, W, H):
    """The ship falls, burning, far off: from that distance, a falling star. The Midjourney Agent's painting when it
    comes (ship-falls.png); until then a drawn falling light."""
    dur = _dur(sh)
    path = art_path(sh.get("image", "ship-falls.png"))
    if path:
        im = picture(path)
        ih, iw = im.shape[:2]
        fx, fy = sh.get("fallAt", [0.5, 0.4])
        s = max(W / iw, H / ih) * MO.expo(u, dur, 1.02, 1.12)
        cx, cy = MO.lin(u, dur, 0.5, 0.5 + (fx - 0.5) * 0.3) * iw, MO.lin(u, dur, 0.5, 0.5 + (fy - 0.5) * 0.3) * ih
        img = view(path, W, H, cx, cy, s)
        # it burns: the fireball's light flickers, as flame does, never the same twice
        hx, hy = W / 2 + (fx * iw - cx) * s, H / 2 + (fy * ih - cy) * s
        k = int(T * 24)
        flick = 0.75 + 0.25 * np.random.default_rng(k * 31 + 7).random()
        ys, xs = np.ogrid[0:H, 0:W]
        glow = np.exp(-(((xs - hx) ** 2 + (ys - hy) ** 2) / (2 * (0.035 * H) ** 2))).astype(np.float32)
        img = img + (glow * 0.22 * flick)[..., None] * np.array([1.0, 0.62, 0.30], np.float32)
    else:
        PH, PW = int(H * 1.1), int(W * 1.1)
        img = cam(_stars(PH, PW), W, H, PW / 2, PH / 2 + MO.lin(u, dur, -0.02, 0.02) * H)
        k = K.clamp(u / dur)
        hx, hy = W * (0.10 + 0.62 * k), H * (0.05 + 0.55 * k)
        nrm = np.hypot(W * 0.62, H * 0.55)
        ux, uy = W * 0.62 / nrm, H * 0.55 / nrm
        trail = np.zeros((H, W), np.float32)
        L = H * 0.75
        for i in range(48):
            f0, f1 = i / 48, (i + 1) / 48
            p0 = (int((hx - ux * L * f0) * 16), int((hy - uy * L * f0) * 16))
            p1 = (int((hx - ux * L * f1) * 16), int((hy - uy * L * f1) * 16))
            cv2.line(trail, p0, p1, float((1 - f0) ** 2), max(1, int(H / 160 * (1 - f0) + 1)), cv2.LINE_AA, shift=4)
        glow = cv2.GaussianBlur(trail, (0, 0), H / 90) * 1.6 + trail
        head = np.zeros((H, W), np.float32)
        cv2.circle(head, (int(hx * 16), int(hy * 16)), int(H / 110 * 16), 1.0, -1, cv2.LINE_AA, shift=4)
        head = cv2.GaussianBlur(head, (0, 0), H / 120) * 3 + head
        img = img + glow[..., None] * np.array([1.0, 0.55, 0.22], np.float32) + head[..., None] * np.array([1.0, 0.92, 0.80], np.float32)
    img = text_over(np.clip(img, 0, 1), T, sh, W, H)
    white = 1 - K.ramp(T, sh["start"], sh["start"] + sh.get("whiteIn", 0.7))
    return np.clip(img * (1 - white) + white, 0, 1)


# ---------------------------------------------------------------- V09 the recorder's strip: one, then three
@lru_cache(maxsize=2)
def _strip_plate(sid, W, H):
    """The bell recorder's paper strip, three frames long, with its alpha (the strip and its shadow), so the recorder
    itself can be seen behind it."""
    sh = CUT[sid]
    PW, PH = int(W * 3.0), H
    y0, y1 = int(0.30 * PH), int(0.62 * PH)
    rgb = np.zeros((PH, PW, 3), np.float32)
    rgb[y0:y1] = K.paper(y1 - y0, PW)
    items = []
    for i, e in enumerate(sh["entries"]):
        x = 0.06 + i * 0.105
        items.append(dict(text=e[0], face="mono", size=0.026, x=x, y=0.33))
        items.append(dict(text=e[1], face="mono", size=0.026, x=x, y=0.37))
        items.append(dict(text=e[2], face="monob", size=0.085, x=x, y=0.43))
    rgb = K.over(rgb, K.INK, K.text_layer(PH, PW, items))
    a = np.zeros((PH, PW), np.float32)
    a[y0:y1] = 1.0
    shadow = np.zeros((PH, PW), np.float32)
    shadow[y0 + 6:y1 + 16, :] = 1.0
    shadow = cv2.GaussianBlur(shadow, (0, 0), 10) * 0.7
    rgb = rgb * a[..., None]                                 # premultiplied: black under the shadow
    alpha = np.maximum(a, shadow)
    return rgb.astype(np.float32), alpha.astype(np.float32)


@lru_cache(maxsize=8)
def _numeral(H, W, text, size, y=0.46):
    return K.text_layer(H, W, [dict(text=text, face="playfair", size=size, x=0.5, y=y, anchor="mm")])


def s_strip(T, u, sh, W, H):
    rgb, alpha = _strip_plate(sh["id"], W, H)
    PW = rgb.shape[1]
    ev = sh["events"]
    xs = sh["stampX"]                                    # where the 1 and the 3 sit on the strip (fractions)
    t1, t3 = ev["one"] + 0.3, ev["three"] + 0.3           # one speed: each stamp centred just after its horn
    cx = xs[0] * PW + (T - t1) * (xs[1] - xs[0]) * PW / (t3 - t1)
    hits = [ev["one"], ev["three"]]
    z = 1.0 + MO.kicks(T, hits, 0.025, 0.07)
    dx, dy = MO.shakes(T, hits, 0.008 * H, frames=8, angle=math.pi / 2, seed=3)
    # the recorder itself behind the strip, out of focus and moving slower (it is further away)
    bg_path = art_path(*sh.get("bg", []))
    if bg_path:
        ih, iw = picture(bg_path).shape[:2]
        s = max(W / iw, H / ih) * 1.12
        speed = (xs[1] - xs[0]) * PW / (t3 - t1) * 0.22 / s
        bx = min(max(iw / 2 + (T - (t1 + t3) / 2) * speed, W / (2 * s)), iw - W / (2 * s))
        bg = view(bg_path, W, H, bx, ih * 0.52, s * z, dx * 0.5, dy * 0.5)
        bg = cv2.GaussianBlur(bg, (0, 0), H / 260) * np.array(sh.get("bgGrade", [0.36, 0.33, 0.32]), np.float32)
    else:
        bg = K.solid(H, W, [0.035, 0.032, 0.034])
    M = np.float32([[z, 0, W / 2 + dx - z * cx], [0, z, H / 2 + dy - z * H / 2]])
    f_rgb = cv2.warpAffine(rgb, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    f_a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    out = bg * (1 - f_a[..., None]) + f_rgb
    for key, num, x in (("one", "1", xs[0]), ("three", "3", xs[1])):
        land = K.ramp(T, ev[key], ev[key] + 0.25)
        if land > 0:
            lay = _numeral(H, W, num, 0.30)
            sx = W / 2 + dx + (x * PW - cx) * z
            zz = (1.0 + 0.18 * (1 - K.ease_out(land))) * z
            M2 = np.float32([[zz, 0, sx - zz * W / 2], [0, zz, H * 0.46 * (1 - zz) + dy]])
            lay = cv2.warpAffine(lay, M2, (W, H), flags=cv2.INTER_LINEAR)
            out = K.over(out, K.VERMILION, lay * 0.92 * K.ease_out(land))
    tx = sh["text"]
    out = words(out, line(H, W, tx["one"], 0.78, 0.040), amount=fade(T, ev["one"] + 0.15, ev["three"] - 0.8))
    out = words(out, line(H, W, tx["three"], 0.78, 0.040), amount=fade(T, ev["three"] + 0.15))
    out = words(out, kanji_pair(H, W, tx["kanji"], tx["english"], 0.06, 0.07, 0.07), K.VERMILION, shadow=0.3,
                amount=fade(T, sh["start"]))
    return np.clip(out, 0, 1)


# ---------------------------------------------------------------- V11 V12 seven, nineteen
def s_count(T, u, sh, W, H):
    tx = sh["text"]
    dur = _dur(sh)
    land = K.ramp(u, 0, 0.25)
    dx, dy = MO.shake(T, sh["start"], 0.012 * H, frames=10, angle=math.pi / 2, seed=11)
    bg_path = art_path(*sh.get("bg", [])) if sh.get("bg") else None
    if bg_path:
        ih, iw = picture(bg_path).shape[:2]
        s = max(W / iw, H / ih) * MO.expo(u, dur, 1.04, 1.12) * (1.0 + MO.kick(T, sh["start"], 0.02, 0.08))
        fx, fy = sh.get("bgAt", [0.5, 0.5])
        img = view(bg_path, W, H, fx * iw, fy * ih, s, dx, dy) * np.array(sh.get("bgGrade", [0.40, 0.42, 0.50]), np.float32)
    else:
        img = K.solid(H, W, [0.03, 0.026, 0.027])
    z = MO.expo(u, dur, 1.0, 1.05) + 0.12 * (1 - K.ease_out(land))
    ny = sh.get("y", 0.44)
    num = cam(_numeral(H, W, tx["numeral"], sh["size"], ny), W, H, W / 2, H * ny, z, border=cv2.BORDER_CONSTANT, dx=dx, dy=dy)
    img = words(img, num, K.VERMILION, shadow=0.35, amount=K.ease_out(land))
    for i, (l, at) in enumerate(tx["lines"]):
        img = words(img, line(H, W, l, 0.83 + i * 0.065, 0.040), amount=fade(T, sh["start"] + at))
    img = words(img, kanji_pair(H, W, tx["kanji"], tx["english"], 0.06, 0.07, 0.07), K.VERMILION, shadow=0.3,
                amount=K.ease_out(land))
    if sh.get("sweep"):
        sweep = np.zeros((H, W), np.float32)
        t0 = sh["end"] - sh["sweep"]
        for i in range(12):
            ti = t0 + i * 0.045
            sweep = np.maximum(sweep, K.redaction_bar(H, W, -0.02, i / 12 - 0.005, 1.02, (i + 1) / 12 + 0.005,
                                                      K.ease_out(K.ramp(T, ti, ti + 0.25)), seed=40 + i))
        img = K.over(img, K.REDACT, sweep)
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V13 the censored history, a landscape of text
@lru_cache(maxsize=2)
def _terrain_plate(sid, W, H):
    sh = CUT[sid]
    frags = sh["text"]["fragments"]
    PW = int(W * 1.4)
    row = int(H * 0.62)
    PH = row * (len(frags) + 3)
    plate = K.paper(PH, PW).copy()
    size = 0.062 * H
    f = K.font("type", size)
    bars = np.zeros((PH, PW), np.float32)
    items = []
    for i, frag in enumerate(frags):
        y = PH - row * (i + 1.6)                          # the first fragment is nearest the camera
        parts = [p for p in frag.replace("]", "[").split("[")]
        widths = []
        for k, p in enumerate(parts):
            wpx = f.getlength(p) if p else 0.0
            if k % 2 == 0 and p:                          # a bar's length is never the hidden words' length
                wpx *= 0.55 + 0.9 * ((i * 31 + k * 17) % 13) / 13
            widths.append(wpx)
        text_w = sum(w for k, w in enumerate(widths) if k % 2 == 1)
        bar_w = sum(w for k, w in enumerate(widths) if k % 2 == 0)
        room = PW * 0.88 - text_w - size * 0.3 * len(parts)
        squeeze = min(1.0, max(0.2, room / max(1.0, bar_w)))
        x = 0.06 * PW
        for k, p in enumerate(parts):
            if not p:
                continue
            wpx = widths[k] if k % 2 == 1 else widths[k] * squeeze
            if k % 2 == 1:
                items.append(dict(text=p, face="type", size=size / PH, x=x / PW, y=y / PH))
            else:
                bars = np.maximum(bars, K.redaction_bar(PH, PW, x / PW, (y - size * 0.05) / PH, (x + wpx) / PW,
                                                        (y + size * 1.1) / PH, 1.0, seed=i * 7 + k))
            x += wpx + size * 0.3
        for j in range(2):                                 # whole lines blacked out between them
            yb = y + row * (0.36 + j * 0.2)
            wb = 0.35 + 0.5 * (((i + j) * 37) % 11) / 11
            bars = np.maximum(bars, K.redaction_bar(PH, PW, 0.06, yb / PH, 0.06 + wb * 0.86, (yb + size * 0.9) / PH, 1.0,
                                                    seed=200 + i * 3 + j))
    plate = K.over(plate, K.INK, K.text_layer(PH, PW, items))
    return K.over(plate, K.REDACT, bars).astype(np.float32), row


def s_terrain(T, u, sh, W, H):
    plate, row = _terrain_plate(sh["id"], W, H)
    PH, PW = plate.shape[:2]
    dur = _dur(sh)
    near = PH - row * MO.lin(u, dur, 0.85, 0.85 + sh["travelRows"])   # one speed over the page, all the way
    depth = row * 2.6
    wn, wf, cx = PW * 0.96, PW * 1.75, PW * 0.50
    src = np.float32([[cx - wf / 2, near - depth], [cx + wf / 2, near - depth], [cx + wn / 2, near], [cx - wn / 2, near]])
    yh = H * 0.16
    Mp = cv2.getPerspectiveTransform(src, np.float32([[0, yh], [W, yh], [W, H], [0, H]]))
    img = cv2.warpPerspective(plate, Mp, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    img = img * np.clip((ys * H - yh) / (H * 0.45), 0, 1) ** 1.3        # lit near, lost in the dark far off
    tx = sh["text"]
    img = words(img, kanji_pair(H, W, tx["kanji"], tx["english"], 0.93, 0.06, 0.07), K.VERMILION, shadow=0.0,
                amount=fade(T, sh["start"] + 0.4))
    a = (1 - K.ramp(T, sh["end"] - sh.get("fadeOut", 0.7), sh["end"])) * K.ramp(T, sh["start"], sh["start"] + 0.6)
    return img * a


# ---------------------------------------------------------------- V14 the title: huge, black marble, NGE light
def title_scale(W):
    """The old 4:3 layout scaled to fill our width (its wordmark is then 90% of the frame: huge)."""
    return 0.97 * W / 1440.0


def _spot(H, W, cx, cy, r):
    ys, xs = np.ogrid[0:H, 0:W]
    return np.exp(-(((xs - cx) / (r * 1.6)) ** 2 + ((ys - cy) / r) ** 2)).astype(np.float32)


def _loom_matrix(W, H, amount, z, cx=None, cy=None, ty=0.0):
    """Looming: the top edge drawn in and the bottom pushed out a little, as if seen from just below; then a push
    of z about (cx, cy)."""
    a = amount * W
    cx = W / 2 if cx is None else cx
    cy = H / 2 if cy is None else cy
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    dst = np.float32([[a, H * 0.02], [W - a, H * 0.02], [W + a * 0.4, H], [-a * 0.4, H]])
    S = np.array([[z, 0, (1 - z) * cx], [0, z, (1 - z) * cy + ty], [0, 0, 1]], np.float64)
    return S @ cv2.getPerspectiveTransform(src, dst)


def _warp(img, M, W, H):
    return cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def _r10(ev):
    clips = N.clips(["r10-beam-a", "r10-beam-b", "r10-ring", "r10-sparkle", "r10-wash"], N.old_t(527), ev["r10"])
    for c in clips:                                       # the title stays: the old wash to white is only a flash here
        if c["id"] == "r10-wash":
            t0 = ev["r10"] + 5 / 24
            c["start"], c["end"], c["interp"] = t0, t0 + 0.35, "linear"
            c["keys"] = [{"t": t0, "color": [226, 236, 255], "amount": 0.0}, {"t": t0 + 0.06, "amount": 0.55},
                         {"t": t0 + 0.34, "amount": 0.0}]
    return clips


TITLE_DETAIL = 1.8      # the title's letters are drawn this much finer than the frame, so the close start stays sharp
DRESS_WEIGHT = {"lemon-xb": "extrabold", "lemon-xbi": "extrabolditalic"}


@lru_cache(maxsize=4)
def _ref_box(face, dressed_path):
    """The ink box of the set type that a dressed title was made from (type_ref.py's one-line title, at the
    dressed picture's own size): the dressed letters are laid back onto ours by matching it."""
    import type_ref as TR
    h, w = picture(dressed_path).shape[:2]
    m = TR.embolden_mask(TR.TITLE, DRESS_WEIGHT[face], w, h, fill=0.88, lines=1)
    ys, xs = np.nonzero(m > 0.5)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def title_camera(T, sh):
    """The title's camera: (z, c). It starts so close that the letters are far bigger than the frame (her "HUGE")
    and pulls back at one ratio per frame, never slowing, until the old R08 light arrives; there it turns, and leans
    in at one slow speed to the end. `c` centres the frame: on the words while they are alone (0), then, from the
    R08 light to the kanji's ignition, a steady tilt to the whole title (1), whose stop the ignition's flash hides."""
    ev = sh["events"]
    zc = 1.0 + sh.get("closeStart", 1.4)
    c = K.clamp((T - ev["r08"]) / (ev["ignite"] - ev["r08"]))
    if T < ev["r08"]:
        p = K.clamp((T - sh["start"]) / (ev["r08"] - sh["start"]))
        return zc ** (1.0 - p), c
    return MO.expo(T - ev["r08"], sh["end"] - ev["r08"], 1.0, 1.05), c


def s_title(T, u, sh, W, H):
    face = sh.get("face", "lemon-xb")
    S = title_scale(W)
    hr = TITLE_DETAIL
    parts = N.title_parts(round(S * hr, 4), face)
    wm = parts["wordmark"]
    lh, lw = wm.shape
    ev = sh["events"]
    dur = _dur(sh)
    y_wm = H / 2 + (N.wordmark_y(face) - 540) * S
    z, c = title_camera(T, sh)
    cy = y_wm + (H / 2 - y_wm) * c
    Lz = _loom_matrix(W, H, sh.get("loom", 0.035), z, W / 2, cy, (H / 2 - y_wm) * (1 - c))
    A = np.array([[1 / hr, 0, W / 2 - lw / (2 * hr)], [0, 1 / hr, H / 2 - lh / (2 * hr)], [0, 0, 1]], np.float64)
    M = Lz @ A                                           # the fine layout straight into the frame
    # the soft spotlight on the letters, drifting along them at one speed
    up = K.ramp(T, sh["start"], sh["start"] + 0.9)
    down = 1 - K.ramp(T, ev["dim"], sh["end"])
    lx_l = MO.lin(u, dur, 0.30, 0.66) * lw
    ly_l = (N.wordmark_y(face) - 70) * S * hr
    spot_l = _spot(lh, lw, lx_l, ly_l, lh * 0.36) * up * down
    sheen = np.zeros((lh, lw), np.float32)
    for a_, b_ in ev["sheens"]:
        p = K.ramp(T, a_, b_)
        if 0 < p < 1:
            yy, xx = np.mgrid[0:lh, 0:lw].astype(np.float32)
            d = (xx / lw * 0.85 - yy / lh * 0.45) - (p * 1.6 - 0.45)
            sheen = np.maximum(sheen, np.exp(-(d / 0.035) ** 2))
    alpha_l = wm
    dressed = art_path(sh["dress"][face]) if sh.get("dress", {}).get(face) else None
    tex = art_path(sh["marble"]) if sh.get("marble") else None
    if dressed:                                          # the letters as Midjourney dressed them (marble.py)
        mat = MB.dressed_marble(("title-dress", face, lw, lh, dressed), wm, lambda: picture_f(dressed), _ref_box(face, dressed))
        rgb_l, alpha_l = MB.shade_dressed(mat, spot_l, sheen * down), mat["alpha"]
    elif tex:                                            # Midjourney's marble, cut out by the letters
        mat = MB.texture_marble(("title-tex", face, lw, lh, tex), wm, lambda: picture_f(tex))
        rgb_l = MB.shade_texture(mat, spot_l, sheen * down)
    else:
        rgb_l = MB.shade_marble(MB.black_marble(("title", face, lw, lh), wm), spot_l, sheen * down)
    kan_rgb, kan_a = parts["kanji"]
    book_rgb, book_a = parts["book"]
    ign = K.ease_out(K.ramp(T, ev["ignite"], ev["ignite"] + 0.08)) * down
    bk = K.ease_out(K.ramp(T, ev["book"], ev["book"] + 0.06)) * down
    # the old title's light: under the letters (R08), over them (R09's flares, R10's beams)
    under = N.clips(["r08-flash", "r08-flash-dark", "r08-ground", "r08-wedge", "r08-beam-l", "r08-beam-r",
                     "r08-kanji-light"], N.old_t(395), ev["r08"])
    over_ = N.clips(["r09-flare-1", "r09-flare-2", "r09-flare-haze"], N.old_t(415), ev["ignite"]) + _r10(ev)
    # a very dark ground, and a soft pool of the same light behind the letters
    sx = W / 2 + (lx_l / hr - lw / (2 * hr))
    sy = y_wm + (H / 2 - y_wm) * (1 - c) - 0.03 * H   # always on the letters, close or far
    bg = K.solid(H, W, [0.006, 0.006, 0.008])
    # the pool of light sits tight behind the letters, so black stone reads even on a dim screen (the Boss's check)
    bg = bg + (_spot(H, W, sx, sy, H * 0.30) * 0.44 * up * down)[..., None] * np.array([1.0, 0.95, 0.88], np.float32)
    if T >= ev["r08"] - 0.05:
        bg = 1 - (1 - bg) * (1 - np.clip(_warp(N.light_layer(under, T, W, H, S), Lz, W, H), 0, 1))
    la = _warp(alpha_l, M, W, H)
    img = bg * (1 - la[..., None]) + _warp(rgb_l * alpha_l[..., None], M, W, H)
    if ign > 0:
        ka = _warp(kan_a, M, W, H) * ign
        img = img * (1 - ka[..., None]) + _warp(kan_rgb * kan_a[..., None], M, W, H) * ign
    if bk > 0:
        ba = _warp(book_a, M, W, H) * bk
        img = img * (1 - ba[..., None]) + _warp(book_rgb * book_a[..., None], M, W, H) * bk
    if T >= ev["ignite"] - 0.05:
        lo = _warp(N.light_layer(over_, T, W, H, S), Lz, W, H)
        img = 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(lo, 0, 1))
    if ev["ignite"] <= T < ev["ignite"] + 0.5:            # the kanji ignite with a flash of bloom
        b = 1 - K.ramp(T, ev["ignite"], ev["ignite"] + 0.5)
        img = img + cv2.GaussianBlur(np.clip(img - 0.6, 0, 1), (0, 0), H / 50) * 0.9 * b
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V15 the silence after
def s_tail(T, u, sh, W, H):
    img = K.solid(H, W, [0.004, 0.004, 0.006])
    cap = K.caption(H, W, sh["text"]["last"], "type", 0.036, 0.5, 0.48, "ma", 0.0)
    n = K.typed(sh["text"]["last"], T, sh["typeAt"], 17)
    a = 1 - K.ramp(T, sh["end"] - 0.55, sh["end"])
    return K.over(img, PALE, K.reveal(cap, n) * a)


KINDS = {
    "preroll": s_preroll, "uphere": s_uphere, "letter": s_letter, "bells": s_bells, "heat": s_heat,
    "painting": s_painting, "strike": s_strike, "fall": s_fall, "strip": s_strip, "count": s_count,
    "terrain": s_terrain, "title": s_title, "tail": s_tail,
}


def title_moments(sh):
    """The title's sudden moments that come from the old opening's own light, not from cut.json's events: R09's two
    lens-flare lines skimming the wordmark (old frames 440 and 445, 25 and 30 frames after the ignition)."""
    ig = sh["events"]["ignite"]
    return [(ig + 25 / 24, f"{sh['id']} R09 flare"), (ig + 30 / 24, f"{sh['id']} R09 flare")]


MOMENTS = {"title": title_moments}      # kind -> its built-in sudden moments, for the critique scan (critique.py)
TITLE_VEINS = []    # the marble carries gold veins, not words (her note on draft 3: "more subtle and complex")
