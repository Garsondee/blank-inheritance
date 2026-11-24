"""The shots of the new opening, draft 3 (after Ingram's notes of 24 November 2026).

Each shot is fn(T, u, sh, W, H) -> RGB float32, or (RGB, caption) when it carries a VCR caption to lay over the tape
finish. T is track time, u is seconds since the shot began, `sh` its entry in cut.json.

Her notes shaped everything here:
- "less of it and ... clearer": one line of words at a time, large, few words inside shapes.
- text "appear slowly ... no time to finish reading": lines appear in a moment and stay to the end of the shot.
- text must not "jump sharply about": every picture is a plate drawn once; the camera moves over it smoothly
  (sub-pixel), and a typed line is laid out once and revealed in place.
- "move the camera across a landscape of text ... slower but it should be there": every shot moves, slowly.
- the old opening's bubble splash, tape and title come from its own engine (nge.py).
"""
import os
from functools import lru_cache

import cv2
import numpy as np

import kit as K
import marble as MB
import nge as N

CUT = {}            # shot id -> shot, filled by render.load_cut, so cached plates can find their words
STROKES = {}        # the snare's strokes (opening-v3-strokes.json), when present


def register(shots, strokes=None):
    CUT.clear()
    CUT.update({s["id"]: s for s in shots})
    STROKES.clear()
    if strokes:
        STROKES.update(strokes)


def _dur(sh):
    return sh["end"] - sh["start"]


def cam(plate, W, H, cx, cy, z=1.0, border=cv2.BORDER_REFLECT):
    """Look at a plate: (cx, cy), in plate pixels, sits at the centre of the frame; z > 1 is closer."""
    M = np.float32([[z, 0, W / 2 - z * cx], [0, z, H / 2 - z * cy]])
    return cv2.warpAffine(plate, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=border)


def glide(u, dur, a, b):
    """A slow, eased move from a to b over the shot (never still, never sudden)."""
    k = K.ease_in_out(K.clamp(u / dur))
    return a + (b - a) * k


def fade(T, t0, t1=None, dur=0.45):
    """How far a line has come in (and, with t1, gone out)."""
    a = K.ease_out(K.ramp(T, t0, t0 + dur))
    if t1 is not None:
        a *= 1 - K.ease_in_out(K.ramp(T, t1, t1 + dur))
    return a


PALE = np.array([0.93, 0.90, 0.84], np.float32)


def line(H, W, text, y, size=0.040, face="condl", tracking=0.18, x=0.5, anchor="ma"):
    return K.caption(H, W, text, face, size, x, y, anchor, tracking)[0]


@lru_cache(maxsize=64)
def kanji_pair(H, W, kanji, english, x, y, size):
    """Kanji down the page with its English across its foot: the two worlds side by side."""
    lay = K.text_layer(H, W, [dict(text=kanji, face="mincho", size=size, x=x, y=y, vertical=True)])
    ey = y + size * 1.08 * len(kanji) + size * 0.25
    lay2 = K.caption(H, W, english, "condl", size * 0.26, x, ey, "ma", 0.12)[0]
    return np.maximum(lay, lay2)


# ---------------------------------------------------------------- V01 the tape, before the programme
def s_preroll(T, u, sh, W, H):
    clips = N.clips(["pre-tape", "osd-play", "osd-tracking"], N.old_t(-12), sh["playClears"])
    img, cap = N.compose(clips, T)
    out = N.fit(img, W, H, cover=True)
    return (out, N.fit_caption(cap, W, H)) if cap else out


# ---------------------------------------------------------------- V02 the bubble splash
def s_splash(T, u, sh, W, H):
    r01 = N.clips(["r01-dot", "r01-donut", "r01-drops", "r01-glint", "r01-ring", "r01-inner-line", "r01-bloom"],
                  N.old_t(8), sh["flareAt"])
    r05 = N.clips(["r05-dot", "r05-ring-a", "r05-ring-b", "r05-bloom", "r05-wash", "vhs-burst"],
                  N.old_t(314), sh["burstAt"])
    img, _ = N.compose(r01 + r05, T)
    return N.fit(img, W, H, cover=True)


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
    # the recruit's name, blacked out on the first march stroke
    p = K.ease_out(K.ramp(T, ev["name"], ev["name"] + 0.22))
    img = K.over(img, K.REDACT, K.redaction_bar(PH, PW, 0.30, 0.425, 0.66, 0.425 + 0.05 * H / PH, p, seed=31))
    # the printed date struck through with a ruler, on the flam
    p = K.ease_out(K.ramp(T, ev["strike"], ev["strike"] + 0.16))
    if p > 0:
        m = np.zeros((PH, PW), np.float32)
        cv2.line(m, (sx0, sy), (int(sx0 + (sx1 - sx0) * p), sy - 2), 1.0, max(2, PH // 300), cv2.LINE_AA)
        img = K.over(img, LETTER_INK, m)
    # "Moonday next", written in pen
    n = int(np.ceil(len(sh["text"]["pen"]) * K.ramp(T, ev["pen"], ev["pen"] + 0.7))) if T >= ev["pen"] else 0
    img = K.over(img, PEN_INK, K.reveal(pen, n) * 0.95)
    # BROUGHT FORWARD
    st, kick = K.stamp(PH, PW, sh["text"]["stamp"], 0.66, 0.78, 0.058 * H / PH, -7,
                       K.ramp(T, ev["stamp"], ev["stamp"] + 0.6), seed=5)
    img = K.over(img, K.VERMILION, st * 0.9)
    cx = glide(u, _dur(sh), PW * 0.47, PW * 0.53)
    cy = glide(u, _dur(sh), PH * 0.47, PH * 0.53)
    out = cam(img, W, H, cx - kick[0], cy - kick[1], glide(u, _dur(sh), 1.0, 1.04))
    white = 1 - K.ease_in_out(K.ramp(T, sh["start"], sh["start"] + 0.55))
    return out * (1 - white) + white * np.array([0.95, 0.98, 0.98], np.float32)


# ---------------------------------------------------------------- V04 the bells on the hill
@lru_cache(maxsize=4)
def _bells_plate(sid, W, H):
    sh = CUT[sid]
    tx = sh["text"]
    PW, PH = int(W * 1.55), H
    plate = K.paper(PH, PW).copy()
    ghost = K.text_layer(PH, PW, [dict(text=tx["ghost"], face="mincho", size=1.0, x=0.5, y=0.0, anchor="ma")])
    plate = K.over(plate, np.array([0.85, 0.81, 0.73], np.float32), ghost)
    xs = np.arange(PW, dtype=np.float32)
    hill = (0.70 - 0.13 * np.sin(np.pi * xs / PW)) * PH
    yy = np.arange(PH, dtype=np.float32)[:, None]
    ink = np.clip((yy - hill[None, :]) + 0.5, 0, 1).astype(np.float32)
    names = sh["bells"]
    for i in range(20):
        row, j = divmod(i, 10)
        x = (j + 0.5 + row * 0.5) / 10.6
        bw = int(PW / 10.6 * (0.72 if row == 0 else 0.92))
        bh = int(bw * 1.5)
        b = K.mask_image(os.path.join(K.MASKS, "m2-bells", names[i % len(names)]), bh, bw)
        if b is None:
            b = K.bell_shape(bh, bw)
        X = int(x * PW - bw / 2)
        base = hill[min(PW - 1, max(0, int(x * PW)))]
        Y = int(base - bh * (0.98 if row == 1 else 1.30))
        y0, y1 = max(0, Y), min(PH, Y + bh)
        x0, x1 = max(0, X), min(PW, X + bw)
        if y1 > y0 and x1 > x0:
            ink[y0:y1, x0:x1] = np.maximum(ink[y0:y1, x0:x1], b[y0 - Y:y1 - Y, x0 - X:x1 - X] * (0.80 if row == 0 else 1.0))
    return K.over(plate, K.INK, ink)


def s_bells(T, u, sh, W, H):
    plate = _bells_plate(sh["id"], W, H)
    PW = plate.shape[1]
    img = cam(plate, W, H, glide(u, _dur(sh), PW * 0.36, PW * 0.64), H / 2)
    tx = sh["text"]
    img = K.over(img, PALE, line(H, W, tx["line"], 0.83, 0.038) * fade(T, sh["start"] + 0.5))
    img = K.over(img, K.VERMILION, kanji_pair(H, W, tx["kanji"], tx["english"], 0.93, 0.07, 0.07) * fade(T, sh["start"] + 0.2))
    return img


# ---------------------------------------------------------------- V05 the mitflit in the summer heat
R15 = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "art", "R15-mitflit.png")


@lru_cache(maxsize=1)
def _r15():
    im = cv2.imread(R15, cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255.0
    return np.ascontiguousarray(im * 0.92)


def s_heat(T, u, sh, W, H):
    im = _r15()
    ih, iw = im.shape[:2]
    dur = _dur(sh)
    s = max(W / iw, H / ih) * glide(u, dur, 1.00, 1.09)
    cx, cy = glide(u, dur, 0.40, 0.375) * iw, glide(u, dur, 0.50, 0.47) * ih
    M = np.float32([[s, 0, W / 2 - cx * s], [0, s, H / 2 - cy * s]])
    img = np.ascontiguousarray(cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT))
    # her last word on this haze (the old R15): "softer and less amplitude and slightly slower"
    k = H / 1080.0
    N.OFX.heat_haze(img, T, amp=2.4 * k, scale=26 * k, speed=80 * k, y_hot=880 * k, y_cool=320 * k, seed=15)
    tx = sh["text"]
    a = fade(T, sh["lineAt"], dur=0.6)
    for i, l in enumerate(tx["lines"]):
        img = K.over(img, np.array([0.99, 0.93, 0.82], np.float32), line(H, W, l, 0.80 + i * 0.058, 0.036) * a)
    img = K.over(img, np.array([0.25, 0.07, 0.04], np.float32),
                 kanji_pair(H, W, tx["kanji"], tx["english"], 0.92, 0.08, 0.075) * fade(T, sh["start"] + 1.0, dur=0.8))
    return img


# ---------------------------------------------------------------- V06 the ship in the sky, and the strike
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
def _ship_plate(sid, W, H):
    sh = CUT[sid]
    tx = sh["text"]
    PW, PH = int(W * 1.1), int(H * 1.1)
    plate = _stars(PH, PW).copy()
    m = K.mask_image(os.path.join(K.MASKS, sh["ship"]), int(PH * 0.62), int(PW * 0.80))
    if m is None:                                       # a placeholder hull until the mask is there
        m = np.zeros((int(PH * 0.62), int(PW * 0.80)), np.float32)
        cv2.ellipse(m, (m.shape[1] // 2, m.shape[0] // 2), (int(m.shape[1] * 0.45), int(m.shape[0] * 0.14)), 0, 0, 360, 1.0, -1)
    ship = np.zeros((PH, PW), np.float32)
    y0, x0 = int(PH * 0.45 - m.shape[0] / 2), int(PW / 2 - m.shape[1] / 2)
    ship[y0:y0 + m.shape[0], x0:x0 + m.shape[1]] = m
    hi, _ = MB.bevel(ship, light=(0.3, 1.0), soft=3)
    plate = K.over(plate, np.array([0.075, 0.085, 0.12], np.float32), ship)
    plate = plate + (hi * 0.9)[..., None] * np.array([0.55, 0.62, 0.85], np.float32)
    # the ship is made of words: one line, as large as its hull will hold
    rows = np.nonzero(ship.max(axis=1) > 0.5)[0]
    top, bot = rows.min(), rows.max()
    colsum = ship.sum(axis=0)
    xs = np.nonzero(colsum > 0.5)[0]
    cxs = int(np.average(np.arange(PW), weights=colsum))
    thick = colsum[cxs]
    col = ship[:, cxs]
    ys_in = np.nonzero(col > 0.5)[0]
    cy_text = (ys_in.min() + ys_in.max()) / 2 - thick * 0.08
    words = "  ·  ".join(tx["inside"])
    size = min(thick * 0.42, 0.55 * (xs.max() - xs.min()) / max(1.0, K.text_width(words, "condl", 100) / 100)) / PH
    lay = K.text_layer(PH, PW, [dict(text=words, face="condl", size=size, x=cxs / PW, y=cy_text / PH, anchor="mm")])
    plate = K.over(plate, np.array([0.70, 0.78, 0.95], np.float32), lay * ship * 0.9)
    return np.clip(plate, 0, 1).astype(np.float32), (cxs, cy_text)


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


def s_space(T, u, sh, W, H):
    plate, (scx, scy) = _ship_plate(sh["id"], W, H)
    PH, PW = plate.shape[:2]
    z = glide(u, _dur(sh), 1.22, 1.38)
    ccx, ccy = PW / 2 + (scx - PW / 2) * 0.6, PH / 2 + (scy - PH / 2) * 0.6
    img = cam(plate, W, H, ccx, ccy, z)
    tx = sh["text"]
    ev = sh["events"]
    # the moon: a pale crescent, brightening as the swell begins
    moon = np.zeros((H, W), np.float32)
    mx, my, mr = int(W * 0.13), int(H * 0.17), int(H * 0.055)
    cv2.circle(moon, (mx, my), mr, 1.0, -1, cv2.LINE_AA)
    cv2.circle(moon, (int(mx + mr * 0.45), int(my - mr * 0.15)), int(mr * 0.92), 0.0, -1, cv2.LINE_AA)
    mb = 0.35 + 0.65 * K.ramp(T, ev["moon"], ev["strike"])
    img = img + ((cv2.GaussianBlur(moon, (0, 0), H / 40) * 0.6 + moon) * mb)[..., None] * np.array([0.80, 0.82, 0.95], np.float32)
    # the lashes of lightning crawl across the sky towards the ship
    ship_x, ship_y = W / 2 + (scx - ccx) * z, H / 2 + (scy - ccy) * z
    g = K.ease_in_out(K.ramp(T, ev["lash"], ev["strike"]))
    if g > 0:
        lm = np.zeros((H, W), np.float32)
        for i, pts in enumerate(_lashes(W, H, mx, my, round(ship_x), round(ship_y))):
            k = max(2, int(len(pts) * g))
            flick = 0.65 + 0.35 * np.sin(T * 41 + i * 2.1)
            cv2.polylines(lm, [np.round(pts[:k] * 16).astype(np.int32)], False, flick, max(1, H // 360), cv2.LINE_AA, shift=4)
        img = img + (cv2.GaussianBlur(lm, (0, 0), H / 160) * 2.5 + lm)[..., None] * np.array([0.85, 0.80, 1.0], np.float32)
    img = K.over(np.clip(img, 0, 1), PALE, line(H, W, tx["line"], 0.83, 0.038) * fade(T, sh["start"] + 0.5, ev["lash"] + 0.6))
    img = K.over(img, PALE, kanji_pair(H, W, tx["kanji"], tx["english"], 0.93, 0.07, 0.07) * fade(T, sh["start"] + 0.3))
    # the strike: the old splash's white rings burst at the ship, and the frame goes white with the swell
    if T >= ev["strike"]:
        s43 = max(W / N.OW, H / N.OH)
        x43, y43 = 720 + (ship_x - W / 2) / s43, 540 + (ship_y - H / 2) / s43
        t0 = ev["strike"]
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
        img = 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(N.fit(light, W, H, cover=True), 0, 1))
        wsh = K.ease_in_out(K.ramp(T, ev["strike"] + 0.08, sh["end"]))
        img = img * (1 - wsh) + wsh
    return np.clip(img, 0, 1)


# ---------------------------------------------------------------- V07 they say a star fell
def s_fall(T, u, sh, W, H):
    PH, PW = int(H * 1.1), int(W * 1.1)
    img = cam(_stars(PH, PW), W, H, PW / 2, PH / 2 + glide(u, _dur(sh), -0.02, 0.02) * H)
    tx = sh["text"]
    k = K.ease_in_out(K.clamp(u / _dur(sh)))
    hx, hy = W * (0.10 + 0.62 * k), H * (0.05 + 0.55 * k)
    nrm = np.hypot(W * 0.62, H * 0.55)
    ux, uy = W * 0.62 / nrm, H * 0.55 / nrm
    trail = np.zeros((H, W), np.float32)
    L = H * 0.75
    for i in range(48):                                  # the burning tail, thinning behind the head
        f0, f1 = i / 48, (i + 1) / 48
        p0 = (int((hx - ux * L * f0) * 16), int((hy - uy * L * f0) * 16))
        p1 = (int((hx - ux * L * f1) * 16), int((hy - uy * L * f1) * 16))
        cv2.line(trail, p0, p1, float((1 - f0) ** 2), max(1, int(H / 160 * (1 - f0) + 1)), cv2.LINE_AA, shift=4)
    glow = cv2.GaussianBlur(trail, (0, 0), H / 90) * 1.6 + trail
    head = np.zeros((H, W), np.float32)
    cv2.circle(head, (int(hx * 16), int(hy * 16)), int(H / 110 * 16), 1.0, -1, cv2.LINE_AA, shift=4)
    head = cv2.GaussianBlur(head, (0, 0), H / 120) * 3 + head
    img = img + glow[..., None] * np.array([1.0, 0.55, 0.22], np.float32) + head[..., None] * np.array([1.0, 0.92, 0.80], np.float32)
    img = K.over(np.clip(img, 0, 1), PALE, line(H, W, tx["line"], 0.83, 0.040) * fade(T, sh["start"] + 0.7))
    img = K.over(img, PALE, kanji_pair(H, W, tx["kanji"], tx["english"], 0.93, 0.07, 0.07) * fade(T, sh["start"] + 0.9))
    white = 1 - K.ease_in_out(K.ramp(T, sh["start"], sh["start"] + 0.7))
    return np.clip(img * (1 - white) + white, 0, 1)


# ---------------------------------------------------------------- V08 the recorder's strip: one, then three
@lru_cache(maxsize=2)
def _strip_plate(sid, W, H):
    sh = CUT[sid]
    PW, PH = int(W * 3.0), H
    plate = np.zeros((PH, PW, 3), np.float32) + np.array([0.035, 0.032, 0.034], np.float32)
    y0, y1 = int(0.30 * PH), int(0.62 * PH)
    shadow = np.zeros((PH, PW), np.float32)
    shadow[y0 + 6:y1 + 14, :] = 1
    plate = K.over(plate, np.zeros(3), cv2.GaussianBlur(shadow, (0, 0), 8) * 0.6)
    plate[y0:y1] = K.paper(y1 - y0, PW)
    items = []
    for i, e in enumerate(sh["entries"]):
        x = 0.06 + i * 0.105
        items.append(dict(text=e[0], face="mono", size=0.026, x=x, y=0.33))
        items.append(dict(text=e[1], face="mono", size=0.026, x=x, y=0.37))
        items.append(dict(text=e[2], face="monob", size=0.085, x=x, y=0.43))
    return K.over(plate, K.INK, K.text_layer(PH, PW, items)).astype(np.float32)


@lru_cache(maxsize=8)
def _numeral(H, W, text, size, y=0.46):
    return K.text_layer(H, W, [dict(text=text, face="playfair", size=size, x=0.5, y=y, anchor="mm")])


def s_strip(T, u, sh, W, H):
    plate = _strip_plate(sh["id"], W, H)
    PW = plate.shape[1]
    ev = sh["events"]
    xs = sh["stampX"]                                    # where the 1 and the 3 sit on the strip (fractions)
    t1, t3 = ev["one"] + 0.3, ev["three"] + 0.3           # a constant slow track: each centred just after its horn
    cx = xs[0] * PW + (T - t1) * (xs[1] - xs[0]) * PW / (t3 - t1)
    out = cam(plate, W, H, cx, H / 2, 1.0)
    for key, num, x in (("one", "1", xs[0]), ("three", "3", xs[1])):
        land = K.ramp(T, ev[key], ev[key] + 0.25)
        if land > 0:
            lay = _numeral(H, W, num, 0.30)
            sx = W / 2 + (x * PW - cx)                       # where that stamp is on screen now
            z = 1.0 + 0.18 * (1 - K.ease_out(land))
            M = np.float32([[z, 0, sx - z * W / 2], [0, z, H * 0.46 * (1 - z)]])
            lay = cv2.warpAffine(lay, M, (W, H), flags=cv2.INTER_LINEAR)
            out = K.over(out, K.VERMILION, lay * 0.92 * K.ease_out(land))
    tx = sh["text"]
    out = K.over(out, PALE, line(H, W, tx["one"], 0.78, 0.040) * fade(T, ev["one"] + 0.15, ev["three"] - 0.8))
    out = K.over(out, PALE, line(H, W, tx["three"], 0.78, 0.040) * fade(T, ev["three"] + 0.15))
    out = K.over(out, K.VERMILION, kanji_pair(H, W, tx["kanji"], tx["english"], 0.06, 0.07, 0.07) * fade(T, sh["start"]))
    return out


# ---------------------------------------------------------------- V09 her digger
@lru_cache(maxsize=2)
def _frame_plate(sid, W, H):
    sh = CUT[sid]
    tx = sh["text"]
    PW, PH = W, int(H * 1.30)
    ys = np.linspace(0, 1, PH, dtype=np.float32)[:, None, None]
    plate = (np.array([0.60, 0.65, 0.66]) * (1 - ys) + np.array([0.82, 0.73, 0.58]) * ys).astype(np.float32)
    plate = np.broadcast_to(plate, (PH, PW, 3)).copy()
    m = K.mask_image(os.path.join(K.MASKS, sh["mask"]), PH, PW, "contain")
    if m is None:
        m = K.frame_machine(PH, PW)
    fill = K.type_fill(PH, PW, tx["words"], ["stencil"], [0.075 * H / PH], seed=11, lead=1.15)
    plate = K.over(plate, np.array([0.13, 0.14, 0.15], np.float32), m * 0.92)
    return K.over(plate, np.array([0.50, 0.52, 0.50], np.float32), m * fill * 0.55)


def s_frame(T, u, sh, W, H):
    plate = _frame_plate(sh["id"], W, H)
    PH = plate.shape[0]
    img = cam(plate, W, H, W / 2, glide(u, _dur(sh), PH * 0.62, PH * 0.42), 1.0)
    tx = sh["text"]
    return K.over(img, K.INK, line(H, W, tx["caption"], 0.06, 0.044, face="stencil", tracking=0.06, x=0.05, anchor="la")
                  * fade(T, sh["start"] + 0.3))


# ---------------------------------------------------------------- V10 V11 seven, nineteen
def s_count(T, u, sh, W, H):
    tx = sh["text"]
    img = K.solid(H, W, [0.03, 0.026, 0.027])
    land = K.ramp(u, 0, 0.25)
    z = glide(u, _dur(sh), 1.0, 1.05) + 0.12 * (1 - K.ease_out(land))
    ny = sh.get("y", 0.44)
    num = cam(_numeral(H, W, tx["numeral"], sh["size"], ny), W, H, W / 2, H * ny, z, border=cv2.BORDER_CONSTANT)
    img = K.over(img, K.VERMILION, num * K.ease_out(land))
    for i, (l, at) in enumerate(tx["lines"]):
        img = K.over(img, PALE, line(H, W, l, 0.83 + i * 0.065, 0.040) * fade(T, sh["start"] + at))
    img = K.over(img, K.VERMILION, kanji_pair(H, W, tx["kanji"], tx["english"], 0.06, 0.07, 0.07) * K.ease_out(land))
    if sh.get("sweep"):
        sweep = np.zeros((H, W), np.float32)
        t0 = sh["end"] - sh["sweep"]
        for i in range(12):
            ti = t0 + i * 0.045
            sweep = np.maximum(sweep, K.redaction_bar(H, W, -0.02, i / 12 - 0.005, 1.02, (i + 1) / 12 + 0.005,
                                                      K.ease_out(K.ramp(T, ti, ti + 0.25)), seed=40 + i))
        img = K.over(img, K.REDACT, sweep)
    return img


# ---------------------------------------------------------------- V12 the censored history, a landscape of text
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
    near = PH - row * glide(u, dur, 0.85, 0.85 + sh["travelRows"])    # the plate row under the bottom of the frame
    depth = row * 2.6
    wn, wf, cx = PW * 0.96, PW * 1.75, PW * 0.50
    src = np.float32([[cx - wf / 2, near - depth], [cx + wf / 2, near - depth], [cx + wn / 2, near], [cx - wn / 2, near]])
    yh = H * 0.16
    Mp = cv2.getPerspectiveTransform(src, np.float32([[0, yh], [W, yh], [W, H], [0, H]]))
    img = cv2.warpPerspective(plate, Mp, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    img = img * np.clip((ys * H - yh) / (H * 0.45), 0, 1) ** 1.3        # lit near, lost in the dark far off
    tx = sh["text"]
    img = K.over(img, K.VERMILION, kanji_pair(H, W, tx["kanji"], tx["english"], 0.93, 0.06, 0.07) * fade(T, sh["start"] + 0.4))
    a = (1 - K.ease_in_out(K.ramp(T, sh["end"] - sh.get("fadeOut", 0.7), sh["end"]))) * \
        K.ease_out(K.ramp(T, sh["start"], sh["start"] + 0.6))
    return img * a


# ---------------------------------------------------------------- V13 the title: huge, black marble, NGE light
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


def s_title(T, u, sh, W, H):
    face = sh.get("face", "nge")
    S = title_scale(W)
    hr = TITLE_DETAIL
    parts = N.title_parts(round(S * hr, 4), face)
    wm = parts["wordmark"]
    lh, lw = wm.shape
    ev = sh["events"]
    dur = _dur(sh)
    # the camera: it starts so close that the letters are far bigger than the frame (her "HUGE"), and pulls back to
    # the whole title just as the old R08 light arrives; then it leans in, slowly, to the end
    y_wm = H / 2 + (N.OLOGO.WORDMARK_Y - 540) * S
    back = K.ease_in_out(K.ramp(T, sh["start"], ev["r08"]))
    z = 1.0 + sh.get("closeStart", 1.4) * (1 - back) + 0.05 * K.ramp(T, ev["r08"], sh["end"])
    cy = y_wm + (H / 2 - y_wm) * back
    Lz = _loom_matrix(W, H, sh.get("loom", 0.035), z, W / 2, cy, (H / 2 - y_wm) * (1 - back))
    A = np.array([[1 / hr, 0, W / 2 - lw / (2 * hr)], [0, 1 / hr, H / 2 - lh / (2 * hr)], [0, 0, 1]], np.float64)
    M = Lz @ A                                           # the fine layout straight into the frame
    # the soft spotlight on the letters, drifting slowly along them
    up = K.ease_in_out(K.ramp(T, sh["start"], sh["start"] + 0.9))
    down = 1 - K.ease_in_out(K.ramp(T, ev["dim"], sh["end"]))
    lx_l = glide(u, dur, 0.30, 0.66) * lw
    ly_l = (N.OLOGO.WORDMARK_Y - 70) * S * hr
    spot_l = _spot(lh, lw, lx_l, ly_l, lh * 0.36) * up * down
    sheen = np.zeros((lh, lw), np.float32)
    for a_, b_ in ev["sheens"]:
        p = K.ramp(T, a_, b_)
        if 0 < p < 1:
            yy, xx = np.mgrid[0:lh, 0:lw].astype(np.float32)
            d = (xx / lw * 0.85 - yy / lh * 0.45) - (p * 1.6 - 0.45)
            sheen = np.maximum(sheen, np.exp(-(d / 0.035) ** 2))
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
    sy = y_wm + (H / 2 - y_wm) * (1 - back) - 0.03 * H   # always on the letters, close or far
    bg = K.solid(H, W, [0.006, 0.006, 0.008])
    # the pool of light sits tight behind the letters, so black stone reads even on a dim screen (the Boss's check)
    bg = bg + (_spot(H, W, sx, sy, H * 0.30) * 0.44 * up * down)[..., None] * np.array([1.0, 0.95, 0.88], np.float32)
    if T >= ev["r08"] - 0.05:
        bg = 1 - (1 - bg) * (1 - np.clip(_warp(N.light_layer(under, T, W, H, S), Lz, W, H), 0, 1))
    la = _warp(wm, M, W, H)
    img = bg * (1 - la[..., None]) + _warp(rgb_l * wm[..., None], M, W, H)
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


# ---------------------------------------------------------------- V14 the silence after
def s_tail(T, u, sh, W, H):
    img = K.solid(H, W, [0.004, 0.004, 0.006])
    cap = K.caption(H, W, sh["text"]["last"], "type", 0.036, 0.5, 0.48, "ma", 0.0)
    n = K.typed(sh["text"]["last"], T, sh["typeAt"], 17)
    a = 1 - K.ease_in_out(K.ramp(T, sh["end"] - 0.55, sh["end"]))
    return K.over(img, PALE, K.reveal(cap, n) * a)


KINDS = {
    "preroll": s_preroll, "splash": s_splash, "letter": s_letter, "bells": s_bells, "heat": s_heat,
    "space": s_space, "fall": s_fall, "strip": s_strip, "frame": s_frame, "count": s_count,
    "terrain": s_terrain, "title": s_title, "tail": s_tail,
}
TITLE_VEINS = []    # draft 3's marble carries gold veins, not words (her note: "more subtle and complex")
