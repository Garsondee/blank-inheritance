"""The shots of the new opening. Each is fn(T, u, shot, W, H) -> RGB float32, where T is track time, u is seconds since
the shot began, and `shot` is its entry in cut.json (its words live there, not here)."""
import os
from functools import lru_cache
import numpy as np
import cv2
import kit as K
import marble as MB

R15 = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "art", "R15-mitflit.png")


def _dur(sh):
    return sh["end"] - sh["start"]


def push(img, z, cx=0.5, cy=0.5):
    """Scale about a point (a slow camera push)."""
    h, w = img.shape[:2]
    M = np.float32([[z, 0, (1 - z) * cx * w], [0, z, (1 - z) * cy * h]])
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def typed_line(h, w, text, T, t0, x, y, size, face="type", cps=16, anchor="la", alpha=1.0):
    return K.text_layer(h, w, [dict(text=text, face=face, size=size, x=x, y=y, anchor=anchor, alpha=alpha,
                                    max_chars=K.typed(text, T, t0, cps))])


def kanji_pair(h, w, kanji, english, x, y, size, alpha=1.0, colour=None):
    """Kanji down the page with its English across its foot: the two worlds side by side."""
    lay = K.text_layer(h, w, [dict(text=kanji, face="mincho", size=size, x=x, y=y, vertical=True, alpha=alpha)])
    ey = y + size * 1.08 * len(kanji) + size * 0.25
    lay2 = K.text_layer(h, w, [dict(text=english, face="condl", size=size * 0.26, x=x, y=ey, anchor="ma",
                                     alpha=alpha)])
    return np.maximum(lay, lay2)


# ---------------------------------------------------------------- V01 the file, under the snare
def s_file(T, u, sh, W, H):
    img = K.paper(H, W).copy()
    tx = sh["text"]
    # the desk light comes up with the far drum
    light = K.ease_in_out(K.ramp(T, 0.0, 2.6))
    lay = typed_line(H, W, tx["head"], T, 0.05, 0.12, 0.16, 0.040, face="monob", cps=22)
    lay = np.maximum(lay, typed_line(H, W, tx["sub"], T, 1.45, 0.12, 0.23, 0.026, cps=26))
    img = K.over(img, K.INK, lay)
    # the lines of the file, already typed
    rows = K.text_layer(H, W, [dict(text=r, face="type", size=0.028, x=0.12, y=0.34 + i * 0.062)
                               for i, r in enumerate(tx["rows"])])
    img = K.over(img, K.INK, rows * 0.9)
    # the roll is the redactor's marker: one bar of black for each stroke
    hits = sh["roll"]
    bars = np.zeros((H, W), np.float32)
    for i, th in enumerate(hits):
        p = K.ease_out(K.ramp(T, th, th + 0.09))
        y = 0.335 + i * 0.062
        x1 = 0.12 + 0.5 + 0.3 * ((i * 37) % 10) / 10
        bars = np.maximum(bars, K.redaction_bar(H, W, 0.115, y, x1, y + 0.045, p, seed=i))
    img = K.over(img, K.REDACT, bars)
    st, kick = K.stamp(H, W, tx["stamp"], 0.70, 0.20, 0.050, -8, K.ramp(T, sh["stampAt"], sh["stampAt"] + 0.6),
                       seed=3, kanji=tx["stampKanji"])
    img = K.over(img, K.VERMILION, st * 0.92)
    img = img * (0.08 + 0.92 * light)
    return push(img, 1.0 + 0.04 * u / _dur(sh), 0.4, 0.4)


# ---------------------------------------------------------------- V02 the count is read with the weather
def s_count(T, u, sh, W, H):
    img = K.paper(H, W).copy()
    tx = sh["text"]
    t0 = sh["start"]
    lay = typed_line(H, W, tx["line"], T, t0 + 0.25, 0.5, 0.30, 0.034, cps=13, anchor="ma")
    img = K.over(img, K.INK, lay)
    # the recorder's strip slides through: tally strokes, the bells' names, the hour
    strip_y0, strip_y1 = 0.50, 0.66
    sp = K.ease_in_out(K.ramp(T, t0 + 1.2, t0 + 2.6))
    band = np.zeros((H, W), np.float32)
    band[int(strip_y0 * H):int(strip_y1 * H), :] = 1.0
    shade = np.zeros((H, W), np.float32)
    shade[int(strip_y0 * H) + 4:int(strip_y1 * H) + 10, :] = 1.0
    img = K.over(img, np.array([0.3, 0.27, 0.22]), cv2.GaussianBlur(shade, (0, 0), 6) * 0.25 * sp)
    img = K.over(img, np.array([0.97, 0.95, 0.88]), band * sp)
    scroll = -(u * 0.06) % 0.25
    items = []
    names = tx["strip"]
    for k in range(12):
        x = scroll + k * 0.25 - 0.1
        items.append(dict(text=names[k % len(names)], face="mono", size=0.018, x=x, y=strip_y0 + 0.015))
        items.append(dict(text="|" * (1 + (k * 7) % 5), face="monob", size=0.05, x=x, y=strip_y0 + 0.05))
        items.append(dict(text=f"{(k * 53) % 24:02d}:{(k * 17) % 60:02d}", face="mono", size=0.016, x=x,
                          y=strip_y1 - 0.035))
    img = K.over(img, K.INK, K.text_layer(H, W, items) * sp)
    kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.90, 0.10, 0.07, alpha=K.ramp(T, t0 + 2.0, t0 + 3.0))
    img = K.over(img, K.VERMILION, kp)
    return push(img, 1.0 + 0.03 * u / _dur(sh))


# ---------------------------------------------------------------- V03 twenty bells that no hand rings
def s_bells(T, u, sh, W, H):
    tx = sh["text"]
    img = K.paper(H, W).copy()
    ghost = K.text_layer(H, W, [dict(text=tx["kanji"], face="mincho", size=0.95, x=0.5, y=0.02, anchor="ma")])
    img = K.over(img, np.array([0.80, 0.76, 0.68]), ghost)
    fill = K.type_fill(H, W, tx["words"], ["cond", "bodoni", "mono", "stencil"], [0.016, 0.011, 0.009, 0.013],
                       seed=4, offset=(-u * W * 0.01, 0))
    bells = np.zeros((H, W), np.float32)
    for i in range(20):                                             # two tiers of ten on the hill, staggered
        row, j = divmod(i, 10)
        x = (j + 0.5 + row * 0.5) / 10.5
        arc = (0.30 if row == 0 else 0.50) - 0.10 * np.sin(np.pi * x)
        bw = int(W / 10.5 * (0.78 if row == 0 else 1.0))
        bh = int(bw / 0.8)
        names = sh.get("bells")
        b = K.mask_image(os.path.join(K.MASKS, "m2-bells", names[i % len(names)]), bh, bw) if names else None
        if b is None:
            b = K.bell_shape(bh, bw)
        sw = 0.012 * np.sin(T * 1.3 + i) * K.ramp(u, 0, 2)          # each sways a little, unrung
        M = cv2.getRotationMatrix2D((bw / 2, 0), np.degrees(sw), 1.0)
        M[0, 2] += x * W - bw / 2
        M[1, 2] += arc * H
        bells = np.maximum(bells, cv2.warpAffine(b, M, (W, H)) * (0.75 if row == 0 else 1.0))
    edge = np.clip(bells - cv2.erode(bells, np.ones((3, 3), np.uint8)), 0, 1)
    img = K.over(img, K.INK, np.clip(bells * (0.30 + 0.70 * fill), 0, 1))
    img = K.over(img, K.INK, edge * 0.6)
    line = K.text_layer(H, W, [dict(text=tx["line"], face="cond", size=0.042, x=0.5, y=0.86, anchor="ma",
                                    alpha=K.ramp(u, 1.5, 2.5))])
    img = K.over(img, K.INK, line)
    kp = kanji_pair(H, W, tx["kanjiSmall"], tx["english"], 0.07, 0.08, 0.08, alpha=K.ramp(u, 0.3, 1.3))
    img = K.over(img, K.VERMILION, kp)
    return push(img, 1.0 + 0.05 * u / _dur(sh), 0.5, 0.45)


# ---------------------------------------------------------------- V04/V05 the mitflit in the summer heat
@lru_cache(maxsize=2)
def _heat_base(H, W):
    im = cv2.imread(R15, cv2.IMREAD_COLOR)
    h0, w0 = im.shape[:2]
    ch = int(w0 * 9 / 16)
    y0 = int(h0 * 0.10)
    im = im[y0:y0 + ch]
    path = os.path.join(os.path.dirname(R15), "_v2-r15-crop.png")
    if not os.path.exists(path):
        cv2.imwrite(path, im)
    m = K.heat_mask(H, W, path)
    return m


def s_heat(T, u, sh, W, H):
    tx = sh["text"]
    m = _heat_base(H, W)
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    sky = (np.array([1.0, 0.80, 0.50]) * (1 - ys) + np.array([0.93, 0.52, 0.22]) * ys).astype(np.float32)
    sky = np.broadcast_to(sky, (H, W, 3)).copy()
    # the sun, low and white-hot, behind the haze
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt((xx - W * 0.72) ** 2 + (yy - H * 0.46) ** 2) / H
    sky = sky + (np.exp(-(d / 0.06) ** 2) * 0.6 + np.exp(-(d / 0.3) ** 2) * 0.15)[..., None] * np.array([1, 0.9, 0.7])
    # the sky is full of faint summer words, rising like heat
    rise = (u * 0.012) % 1
    sw = K.type_fill(H, W, tx["sky"], ["minchol", "condl", "serif"], [0.05, 0.024, 0.03], seed=7,
                     offset=(0, -rise * H))
    sky = K.over(sky, np.array([1.0, 0.92, 0.75]), sw * 0.16)
    img = K.over(sky, np.array([0.10, 0.05, 0.04]), m)
    if sh.get("fill"):
        words = K.type_fill(H, W, tx["fill"], ["cond", "type", "bodoni", "mono"], [0.026, 0.016, 0.020, 0.012], seed=9)
        on = K.ramp(u, 0.4, 2.5)
        img = K.over(img, np.array([0.55, 0.22, 0.10]), words * m * 0.85 * on)
    img = K.heat_shimmer(img, T, sh.get("haze", 1.0))
    z0, z1 = sh.get("zoom", [1.0, 1.08])
    img = push(img, z0 + (z1 - z0) * K.ease_in_out(u / _dur(sh)), 0.42, 0.45)
    if sh.get("fill"):
        kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.10, 0.14, 0.10, alpha=K.ramp(u, 1.0, 2.5))
        img = K.over(img, np.array([0.30, 0.08, 0.04]), kp * 0.9)
    return img


# ---------------------------------------------------------------- V06 six letters
def s_letters(T, u, sh, W, H):
    tx = sh["text"]
    img = K.paper(H, W).copy()
    lay = typed_line(H, W, tx["line"], T, sh["start"] + 0.1, 0.5, 0.18, 0.034, cps=20, anchor="ma")
    img = K.over(img, K.INK, lay)
    rows = []
    bars = np.zeros((H, W), np.float32)
    for i in range(6):
        y = 0.36 + i * 0.075
        t0 = sh["start"] + 0.9 + i * 0.22
        rows.append(dict(text=f"RECRUIT {i + 1:02d}", face="type", size=0.028, x=0.30, y=y,
                         alpha=K.ramp(T, t0, t0 + 0.1)))
        bars = np.maximum(bars, K.redaction_bar(H, W, 0.47, y - 0.004, 0.70, y + 0.036,
                                                K.ease_out(K.ramp(T, t0 + 0.1, t0 + 0.35)), seed=20 + i))
    img = K.over(img, K.INK, K.text_layer(H, W, rows))
    img = K.over(img, K.REDACT, bars)
    kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.86, 0.22, 0.065, alpha=K.ramp(u, 0.5, 1.5))
    img = K.over(img, K.VERMILION, kp)
    return push(img, 1.0 + 0.03 * u / _dur(sh))


# ---------------------------------------------------------------- V07 the choir: ranks of duty
def s_ranks(T, u, sh, W, H):
    tx = sh["text"]
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    img = (np.array([0.80, 0.78, 0.74]) * (1 - ys) + np.array([0.55, 0.52, 0.50]) * ys).astype(np.float32)
    img = np.broadcast_to(img, (H, W, 3)).copy()
    horizon = 0.36
    items = []
    for r in range(18):
        z = 1.0 / (1 + r * 0.45)                                    # each rank further back
        y = horizon + (0.95 - horizon) * z - 0.02 * K.ease_out(K.ramp(u, 0, 3)) * z
        size = 0.10 * z
        word = tx["words"][r % len(tx["words"])]
        step = K.text_width(word + "  ", "cond", size * H) / W
        x = 0.5 - step * 12 + (r % 2) * step / 2
        line = "  ".join([word] * 24)
        items.append(dict(text=line, face="cond", size=size, x=x, y=y, anchor="ls",
                          alpha=0.35 + 0.65 * z))
    lay = K.text_layer(H, W, items)
    img = K.over(img, np.array([0.12, 0.11, 0.12]), lay)
    kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.5, 0.05, 0.075, alpha=K.ramp(u, 0.6, 1.8))
    img = K.over(img, K.INK, kp)
    return push(img, 1.0 + 0.06 * u / _dur(sh), 0.5, horizon)


# ---------------------------------------------------------------- V08 V10 V12 V14 the count (the horns)
def s_count_alarm(T, u, sh, W, H):
    tx = sh["text"]
    level = sh["level"]                       # 1, 3, 7, 19
    img = K.solid(H, W, [0.035, 0.03, 0.03])
    big = tx["numeral"]
    size = {1: 0.55, 3: 0.75, 7: 0.95, 19: 1.15}[level]
    hit = K.ease_out(K.ramp(u, 0, 0.25))
    s = size * (1.06 - 0.06 * hit)
    num = K.text_layer(H, W, [dict(text=big, face="playfair", size=s, x=0.5, y=0.5, anchor="mm")])
    fill = K.type_fill(H, W, tx["fill"], ["mono", "cond", "type"], [0.014, 0.02, 0.012], seed=level,
                       offset=(-u * W * 0.02, 0))
    edge = np.clip(num - cv2.erode(num, np.ones((5, 5), np.uint8)), 0, 1)
    img = K.over(img, K.VERMILION, num * (0.25 + 0.75 * fill) * hit)
    img = K.over(img, K.VERMILION, edge * hit)
    word = K.text_layer(H, W, [dict(text=tx["word"], face="cond", size=0.06, x=0.5, y=0.08, anchor="ma",
                                    alpha=K.ramp(u, 0.15, 0.4))])
    img = K.over(img, np.array([0.92, 0.88, 0.80]), word)
    lines = [dict(text=l, face="type", size=0.032, x=0.5, y=0.82 + i * 0.055, anchor="ma",
                  max_chars=K.typed(l, u, 0.3 + i * 0.8, 24)) for i, l in enumerate(tx["lines"])]
    img = K.over(img, np.array([0.92, 0.88, 0.80]), K.text_layer(H, W, lines))
    kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.07, 0.10, 0.07, alpha=hit)
    img = K.over(img, K.VERMILION, kp)
    if level == 19:
        # it overflows: the count, again and again, then a black pass takes every line of it
        reps = K.text_layer(H, W, [dict(text="NINETEEN  " * 12, face="cond", size=0.05, x=-0.1 - (i % 3) * 0.07,
                                        y=0.02 + i * 0.066, alpha=0.35 * K.ramp(u, 0.6 + i * 0.05, 0.8 + i * 0.05))
                                   for i in range(15)])
        img = K.over(img, np.array([0.85, 0.8, 0.75]), reps)
        sweep = np.zeros((H, W), np.float32)
        t0 = _dur(sh) - K.BEAT * 1.6
        for i in range(16):
            ti = t0 + i * 0.05
            sweep = np.maximum(sweep, K.redaction_bar(H, W, -0.02, i / 16 - 0.01, 1.02, (i + 1) / 16 + 0.01,
                                                      K.ease_out(K.ramp(u, ti, ti + 0.22)), seed=40 + i))
        img = K.over(img, K.REDACT, sweep)
        shake = 3 * np.sin(u * 60) * K.ramp(u, 0.6, 2.0) * (H / 720)
        img = cv2.warpAffine(img, np.float32([[1, 0, shake], [0, 1, shake * 0.5]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    return push(img, 1.0 + 0.04 * u / _dur(sh))


# ---------------------------------------------------------------- V09 4721
def s_year(T, u, sh, W, H):
    tx = sh["text"]
    img = K.paper(H, W).copy()
    hist = K.text_layer(H, W, [dict(text=tx["page"][i % len(tx["page"])], face="type", size=0.022, x=0.06,
                                    y=0.04 + i * 0.042) for i in range(23)])
    img = K.over(img, K.INK, hist * 0.55)
    bars = np.zeros((H, W), np.float32)
    for i in range(23):
        if i % 3 == 1:
            continue
        p = K.ease_out(K.ramp(u, 0.2 + i * 0.09, 0.45 + i * 0.09))
        bars = np.maximum(bars, K.redaction_bar(H, W, 0.055, 0.04 + i * 0.042 - 0.003,
                                                0.30 + 0.6 * ((i * 41) % 17) / 17, 0.04 + i * 0.042 + 0.03, p, seed=60 + i))
    img = K.over(img, K.REDACT, bars)
    num = K.text_layer(H, W, [dict(text=tx["year"], face="title", size=0.62, x=0.5, y=0.48, anchor="mm")])
    fill = K.type_fill(H, W, tx["fill"], ["mono", "type"], [0.012, 0.016], seed=8)
    img = K.over(img, np.array([0.55, 0.10, 0.08]), num * (0.55 + 0.45 * fill) * K.ease_out(K.ramp(u, 0, 0.5)))
    cap = K.text_layer(H, W, [dict(text=tx["caption"], face="cond", size=0.05, x=0.5, y=0.86, anchor="ma",
                                   alpha=K.ramp(u, 0.6, 1.0))])
    img = K.over(img, K.INK, cap)
    return push(img, 1.06 - 0.06 * u / _dur(sh))


# ---------------------------------------------------------------- V11 the Frame, set in stencil
def s_frame(T, u, sh, W, H):
    tx = sh["text"]
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    img = (np.array([0.62, 0.66, 0.66]) * (1 - ys) + np.array([0.80, 0.72, 0.58]) * ys).astype(np.float32)
    img = np.broadcast_to(img, (H, W, 3)).copy()
    m = K.mask_image(os.path.join(K.MASKS, sh["mask"]), H, W, "contain") if sh.get("mask") else None
    if m is None:
        m = K.frame_machine(H, W)
    fill = K.type_fill(H, W, tx["words"], ["stencil", "cond", "mono"], [0.03, 0.02, 0.012], seed=11,
                       offset=(u * W * 0.01, 0))
    img = K.over(img, np.array([0.14, 0.15, 0.16]), m * 0.85)
    img = K.over(img, np.array([0.55, 0.57, 0.55]), m * fill * 0.75)
    img = push(img, 1.0 + 0.06 * u / _dur(sh), 0.5, 0.97)      # anchored at its feet: it grows upward and looms
    cap = K.text_layer(H, W, [dict(text=tx["caption"], face="stencil", size=0.045, x=0.05, y=0.06,
                                   alpha=K.ramp(u, 0.4, 0.9))])
    return K.over(img, K.INK, cap)


# ---------------------------------------------------------------- V13 the thing in the sky
def s_sky(T, u, sh, W, H):
    tx = sh["text"]
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    img = (np.array([0.10, 0.12, 0.20]) * (1 - ys) + np.array([0.45, 0.30, 0.32]) * ys).astype(np.float32)
    img = np.broadcast_to(img, (H, W, 3)).copy()
    rows = K.type_fill(H, W, tx["words"], ["condl", "minchol", "mono"], [0.022, 0.03, 0.014], seed=13,
                       offset=(-u * W * 0.015, 0))
    # the rows of words bend away from the disc, as light would
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy, r = W * 0.5, H * 0.38, H * (0.10 + 0.03 * K.ease_out(K.ramp(u, 0, 2.5)))
    dx, dy = xx - cx, yy - cy
    d = np.sqrt(dx * dx + dy * dy) + 1e-3
    push_out = np.clip((r * 2.2 - d) / (r * 2.2), 0, 1) ** 2 * r * 0.9
    warped = cv2.remap(rows, xx - dx / d * push_out, yy - dy / d * push_out, cv2.INTER_LINEAR)
    img = K.over(img, np.array([0.85, 0.82, 0.90]), warped * 0.5)
    disc = np.clip((r - d) / 2.0, 0, 1)
    img = K.over(img, np.array([0.01, 0.01, 0.02]), disc)
    kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.88, 0.12, 0.07, alpha=K.ramp(u, 0.3, 1.2))
    img = K.over(img, np.array([0.92, 0.88, 0.85]), kp)
    return push(img, 1.0 + 0.05 * u / _dur(sh), 0.5, 0.38)


# ---------------------------------------------------------------- V15 the censored file
def s_censored(T, u, sh, W, H):
    tx = sh["text"]
    PH = int(H * 2.0)
    page = K.paper(PH, W).copy()
    items, bars = [], np.zeros((PH, W), np.float32)
    y = 0.05
    frags = tx["fragments"]
    for i, f in enumerate(frags * 2):
        # only the words in [brackets] are drawn; the rest is a bar with nothing under it
        x = 0.10
        parts = f.replace("]", "[").split("[")
        size = 0.024
        for k, p in enumerate(parts):
            if not p:
                continue
            wpx = K.text_width(p, "type", size * PH) / W
            if k % 2 == 1:
                items.append(dict(text=p, face="type", size=size, x=x, y=y))
            else:
                # a bar's length is never the hidden words' length: nothing can be read off it
                wpx = min(0.80 - (x - 0.10), wpx * (0.55 + 0.9 * ((i * 31 + k * 17) % 13) / 13))
                bars = np.maximum(bars, K.redaction_bar(PH, W, x, y - 0.002, x + wpx, y + size * 1.15, 1.0, seed=i * 7 + k))
            x += wpx
        y += 0.045
    page = K.over(page, K.INK, K.text_layer(PH, W, items))
    page = K.over(page, K.REDACT, bars)
    head = K.text_layer(PH, W, [dict(text=tx["head"], face="monob", size=0.02, x=0.10, y=0.015)])
    page = K.over(page, K.INK, head)
    kp = kanji_pair(PH, W, tx["kanji"], tx["english"], 0.92, 0.04, 0.035)
    page = K.over(page, K.VERMILION, kp)
    off = K.ease_in_out(u / _dur(sh)) * (PH - H)
    img = page[int(off):int(off) + H]
    return img


# ---------------------------------------------------------------- V16 V17 the title, black marble
@lru_cache(maxsize=2)
def _title_slab(H, W):
    S = 2
    mh, mw = int(H * 1.15) * S, W * S
    mask = MB.letter_mask(["BLANK", "INHERITANCE"], mw, mh, fill=0.97)
    rgb = MB.marble(mask, 0.0, tuple(TITLE_VEINS))
    rgb_nosheen = rgb
    rgba = np.dstack([rgb_nosheen, mask])
    rgba = MB.loom(rgba, 0.16)
    return rgba            # 2x the frame, 15% taller


TITLE_VEINS = ["A BLACK ROCK", "NO FISHERMAN WOULD LAND ON", "SEVEN RANG", "THE BANKER", "TWO HUNDRED AND TWELVE",
               "ELEVEN YEARS", "FOUR CHAIRS", "DRAPED", "NINETEEN", "FOR NOTHING", "A CHARTER", "TWO JOBS"]
# every word above is cleared by the Plot Agent (2026-11-24); never add a door, a shaft, the Rock's depths or a number of sleepers


def _title_view(H, W, zoom, cx, cy):
    """Look at the slab through a camera at zoom (1 = the whole title) centred on (cx, cy) of the slab."""
    slab = _title_slab(H, W)
    sh, sw = slab.shape[:2]
    s = (W / sw) * zoom
    M = np.float32([[s, 0, W / 2 - cx * sw * s], [0, s, H / 2 - cy * sh * s]])
    return cv2.warpAffine(slab, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def s_title(T, u, sh, W, H):
    tx = sh["text"]
    dur = _dur(sh)
    z0, z1 = sh["zoom"]
    k = K.ease_in_out(K.ramp(u, 0, sh.get("settle", dur)))
    zoom = z0 * (z1 / z0) ** k
    cx = sh["from"][0] + (0.5 - sh["from"][0]) * k
    cy = sh["from"][1] + (0.52 - sh["from"][1]) * k
    view = _title_view(H, W, zoom, cx, cy)
    a = view[..., 3]
    bg = K.paper(H, W).copy()
    ghost = K.text_layer(H, W, [dict(text=r, face="type", size=0.02, x=0.06, y=0.03 + i * 0.033, alpha=0.10)
                                for i, r in enumerate(tx["ghost"] * 3)])
    bg = K.over(bg, K.INK, ghost)
    shadow = cv2.GaussianBlur(a, (0, 0), H / 45)
    bg = bg * (1 - 0.45 * shadow[..., None])
    img = K.over_rgb(bg, view[..., :3], a)
    # the sheen travels across the stone, slowly
    if sh.get("sheen"):
        s0, s1 = sh["sheen"]
        p = K.ramp(T, s0, s1)
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = (xx / W * 0.8 - yy / H * 0.6) - (p * 2.2 - 0.9)
        sheen = np.exp(-(d / 0.05) ** 2) * 0.22 + np.exp(-(d / 0.3) ** 2) * 0.05
        img = img + (sheen * a)[..., None]
    if sh.get("kanjiAt") is not None:
        kp = kanji_pair(H, W, tx["kanji"], tx["english"], 0.935, 0.07, 0.085,
                        alpha=K.ease_out(K.ramp(T, sh["kanjiAt"], sh["kanjiAt"] + 0.8)))
        img = K.over(img, K.VERMILION, kp)
    if sh.get("stampAt") is not None:
        st, kick = K.stamp(H, W, tx["stamp"], 0.80, 0.90, 0.045, -6, K.ramp(T, sh["stampAt"], sh["stampAt"] + 0.6),
                           seed=5)
        img = K.over(img, K.VERMILION, st * 0.9)
        if kick[0]:
            img = cv2.warpAffine(img, np.float32([[1, 0, kick[0]], [0, 1, kick[1]]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    if sh.get("fadeToBlank"):
        f0, f1 = sh["fadeToBlank"]
        b = K.ease_in_out(K.ramp(T, f0, f1))
        img = img * (1 - b) + K.paper(H, W) * b
        if tx.get("last"):
            lay = typed_line(H, W, tx["last"], T, sh["lastAt"], 0.5, 0.48, 0.030, cps=22, anchor="ma")
            img = K.over(img, K.INK, lay)
    return img


def s_bars_to_stone(T, u, sh, W, H):
    """The redaction bars thicken until the page is stone: we are inside a letter of the title."""
    dur = _dur(sh)
    k =K.ease_in_out(u / dur)
    zoom = sh["zoom"][0] * (sh["zoom"][1] / sh["zoom"][0]) ** k
    view = _title_view(H, W, zoom, sh["from"][0], sh["from"][1])
    img = view[..., :3] * view[..., 3:4] + K.solid(H, W, K.REDACT) * (1 - view[..., 3:4])
    # the first beat: still a black bar, then the veins of words surface
    v = K.ramp(u, 0, dur * 0.4)
    return img * v + K.solid(H, W, K.REDACT) * (1 - v)


KINDS = {
    "file": s_file, "count": s_count, "bells": s_bells, "heat": s_heat, "letters": s_letters, "ranks": s_ranks,
    "alarm": s_count_alarm, "year": s_year, "frame": s_frame, "sky": s_sky, "censored": s_censored,
    "stone": s_bars_to_stone, "title": s_title,
}
