"""Reference sheets of the title as set type, black on white, for the Midjourney Agent (retexture) and for masks.

Ingram (2026-11-24, on draft 3b): "I personally like the Lemon Milk font in extra bold but I'm not sure about italic",
and Midjourney "doesn't do a good job of keep consistent Font kerning and spacing". So the letters are always set here,
by the font's own metrics, and anything Midjourney makes is either masked by these shapes or built on them.

LEMON MILK's free release stops at Bold (its Pro family, sold by Marsnev, goes to Heavy). "Extra bold" is made here by
growing Bold's outline evenly (`embolden`), a few per cent of the cap height, which keeps the letters' own spacing.

    python tools/opening-v2/type_ref.py OUT_DIR [--width 2912 --height 1632]
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
LEMON = os.path.join(ROOT, "third-party", "fonts", "lemon-milk")
WEIGHTS = {
    "bold": ("LEMONMILK-Bold.otf", 0.0),
    "extrabold": ("LEMONMILK-Bold.otf", 0.025),
    "bolditalic": ("LEMONMILK-BoldItalic.otf", 0.0),
    "extrabolditalic": ("LEMONMILK-BoldItalic.otf", 0.025),
}
TITLE = "BLANK INHERITANCE"


def cap_height(font):
    """The height of a capital H at this font size, in pixels."""
    l, t, r, b = font.getbbox("H")
    return b - t


def draw_spaced(text, font, stroke):
    """Draw `text` with each glyph grown by `stroke` px and moved apart by 2 * stroke per glyph, so a grown weight
    keeps the font's own spacing: each glyph sits where the font's layout (with its kerning) puts it, plus the growth
    of every glyph before it. Returns a 0..1 mask cropped to the ink, with a 2 px margin."""
    xs = [font.getlength(text[:i]) + 2 * stroke * i for i in range(len(text))]
    asc, desc = font.getmetrics()
    w = int(xs[-1] + font.getlength(text[-1]) + 4 * stroke + 8)
    h = int(asc + desc + 4 * stroke + 8)
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    for x, ch in zip(xs, text):
        if ch != " ":
            d.text((x + stroke + 4, stroke + 4), ch, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
    m = np.asarray(img, np.float32) / 255.0
    ys, xs_ = np.nonzero(m > 0.02)
    return m[max(0, ys.min() - 2): ys.max() + 3, max(0, xs_.min() - 2): xs_.max() + 3]


def set_line(text, weight, width, fill=0.88, size_hint=400):
    """Set one line of `text` so that its inked width is `fill` of `width`; return (mask 0..1, font, stroke px)."""
    name, grow = WEIGHTS[weight]
    path = os.path.join(LEMON, name)
    f = ImageFont.truetype(path, size_hint)
    m = draw_spaced(text, f, int(round(grow * cap_height(f))))
    size = size_hint * fill * width / m.shape[1]
    f = ImageFont.truetype(path, int(round(size)))
    stroke = int(round(grow * cap_height(f)))
    return draw_spaced(text, f, stroke), f, stroke


def embolden_mask(text, weight, width, height, fill=0.88, lines=1, gap=0.18):
    """The title as a mask the size of the frame: one line, or two ("BLANK" over "INHERITANCE") set to one width."""
    words = [text] if lines == 1 else text.split(" ", 1)
    sets = [set_line(w, weight, width, fill) for w in words]
    if lines == 2:
        # both lines take the second line's size, so the letters match
        m2, f2, s2 = sets[1]
        sets[0] = (draw_spaced(words[0], f2, s2), f2, s2)
    total = sum(m.shape[0] for m, _, _ in sets) + (len(sets) - 1) * int(gap * sets[-1][0].shape[0])
    out = np.zeros((height, width), np.float32)
    y = (height - total) // 2
    for m, _, _ in sets:
        h, w = m.shape
        x = (width - w) // 2
        ys, xs = max(0, y), max(0, x)
        out[ys:ys + h, xs:xs + w] = np.maximum(out[ys:ys + h, xs:xs + w], m[: height - ys, : width - xs])
        y += h + int(gap * sets[-1][0].shape[0])
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--width", type=int, default=2912)
    ap.add_argument("--height", type=int, default=1632)
    a = ap.parse_args(argv)
    os.makedirs(a.out, exist_ok=True)
    for weight in WEIGHTS:
        for lines in (1, 2):
            m = embolden_mask(TITLE, weight, a.width, a.height, fill=0.88 if lines == 1 else 0.80, lines=lines)
            img = Image.fromarray((255 - m * 255).clip(0, 255).astype(np.uint8))
            name = "title-%s-%dline.png" % (weight, lines)
            img.save(os.path.join(a.out, name))
            print(name)


if __name__ == "__main__":
    main()
