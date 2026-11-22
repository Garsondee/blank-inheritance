"""Grade the campaign's pictures towards one shared film stock.

A 1990s OVA was tied together by its film, not by its lighting: every cel and background went through the same
stock and the same telecine, so they shared an ink-black floor, a paper-white ceiling and a saturation limit, while
the colour designer still repainted cels for night, dusk or neon. This tool does the same to Midjourney output:

- tone:   each picture's black point and white point are pulled towards the set's (or a frozen target's), and its
          midtone a little way towards the shared midtone;
- cast:   each picture's overall colour cast is pulled part of the way towards the centre, so a neon scene stays
          blue and a dusk scene stays orange, only less far apart;
- chroma: each picture's saturation ceiling (90th percentile of chroma) is pulled towards the shared one.

Everything happens in CIELAB (D65). Measuring uses a downsampled copy; grading runs at full size.

    python tools/art-grade/grade.py analyse <images...>
    python tools/art-grade/grade.py target  <images...> --save tools/art-grade/target-ova.json
    python tools/art-grade/grade.py apply   <images...> --out DIR [--target FILE] [--strength light|medium|strong]
"""
from __future__ import annotations

import argparse
import json
import os
import sys

import numpy as np
from PIL import Image

# --- colour space -------------------------------------------------------------------------------------------

_M = np.array([[0.4124564, 0.3575761, 0.1804375],
               [0.2126729, 0.7151522, 0.0721750],
               [0.0193339, 0.1191920, 0.9503041]])
_M_INV = np.linalg.inv(_M)
_WHITE = np.array([0.95047, 1.0, 1.08883])
_E = 216 / 24389
_K = 24389 / 27


def srgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB in 0..1, shape (..., 3) -> CIELAB (L 0..100)."""
    rgb = np.asarray(rgb, dtype=np.float64)
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    xyz = lin @ _M.T / _WHITE
    f = np.where(xyz > _E, np.cbrt(xyz), (_K * xyz + 16) / 116)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], axis=-1)


def lab_to_srgb(lab: np.ndarray) -> np.ndarray:
    """CIELAB -> sRGB in 0..1 (clipped)."""
    lab = np.asarray(lab, dtype=np.float64)
    fy = (lab[..., 0] + 16) / 116
    fx = fy + lab[..., 1] / 500
    fz = fy - lab[..., 2] / 200
    f = np.stack([fx, fy, fz], axis=-1)
    xyz = np.where(f ** 3 > _E, f ** 3, (116 * f - 16) / _K)
    lin = (xyz * _WHITE) @ _M_INV.T
    lin = np.clip(lin, 0, 1)
    rgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
    return np.clip(rgb, 0, 1)


# --- measuring ----------------------------------------------------------------------------------------------

STAT_KEYS = ("black", "mid", "white", "a", "b", "chroma")


def load_rgb(path: str) -> np.ndarray:
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"), dtype=np.float64) / 255.0


def _small(rgb: np.ndarray, side: int = 384) -> np.ndarray:
    h, w = rgb.shape[:2]
    step = max(1, int(max(h, w) / side))
    return rgb[::step, ::step]


def measure(rgb: np.ndarray) -> dict:
    """The six numbers the grade works on, from a downsampled copy."""
    lab = srgb_to_lab(_small(rgb)).reshape(-1, 3)
    L, a, b = lab[:, 0], lab[:, 1], lab[:, 2]
    return {
        "black": float(np.percentile(L, 1)),
        "mid": float(np.percentile(L, 50)),
        "white": float(np.percentile(L, 99)),
        "a": float(a.mean()),
        "b": float(b.mean()),
        "chroma": float(np.percentile(np.hypot(a, b), 90)),
    }


def centre(stats: list[dict]) -> dict:
    """The set's centre: the median of each number (robust to one wild picture)."""
    return {k: float(np.median([s[k] for s in stats])) for k in STAT_KEYS}


def spread(stats: list[dict]) -> dict:
    """How far apart the set is: the standard deviation of each number across pictures."""
    return {k: float(np.std([s[k] for s in stats])) for k in STAT_KEYS}


# --- grading ------------------------------------------------------------------------------------------------

PRESETS = {
    "none":   {"tone": 0.0, "mid": 0.0, "cast": 0.0, "chroma": 0.0},
    "light":  {"tone": 0.5, "mid": 0.25, "cast": 0.2, "chroma": 0.35},
    "medium": {"tone": 0.7, "mid": 0.35, "cast": 0.35, "chroma": 0.5},
    "strong": {"tone": 0.9, "mid": 0.5, "cast": 0.6, "chroma": 0.8},
}
CHROMA_LIMITS = (0.75, 1.3)  # never scale saturation by more than this, whatever the numbers say
CAST_LIMIT = 6.0  # never shift a picture's cast by more than this many Lab units, so no tint is painted on


def grade_lab(lab: np.ndarray, m: dict, t: dict, s: dict) -> np.ndarray:
    """Move one picture (as Lab, with its measured numbers m) towards target t by strengths s."""
    out = lab.copy()
    L = out[..., 0]

    # tone: black and white points
    nb = m["black"] + s["tone"] * (t["black"] - m["black"])
    nw = m["white"] + s["tone"] * (t["white"] - m["white"])
    span = max(m["white"] - m["black"], 1e-6)
    x = (L - m["black"]) / span  # 0 at the old black point, 1 at the old white point

    # midtone: a gamma on the inside of the range moves the median part of the way
    xm = np.clip((m["mid"] - m["black"]) / span, 0.02, 0.98)
    xt = np.clip((t["mid"] - t["black"]) / max(t["white"] - t["black"], 1e-6), 0.02, 0.98)
    xm2 = xm + s["mid"] * (xt - xm)
    gamma = float(np.log(xm2) / np.log(xm)) if s["mid"] else 1.0
    inside = (x > 0) & (x < 1)
    x = np.where(inside, np.clip(x, 1e-6, 1) ** gamma, x)
    out[..., 0] = np.clip(nb + x * (nw - nb), 0, 100)

    # cast, then chroma ceiling
    out[..., 1] += float(np.clip(s["cast"] * (t["a"] - m["a"]), -CAST_LIMIT, CAST_LIMIT))
    out[..., 2] += float(np.clip(s["cast"] * (t["b"] - m["b"]), -CAST_LIMIT, CAST_LIMIT))
    if s["chroma"] and m["chroma"] > 1e-6:
        factor = (t["chroma"] / m["chroma"]) ** s["chroma"]
        factor = float(np.clip(factor, *CHROMA_LIMITS))
        out[..., 1] *= factor
        out[..., 2] *= factor
    return out


def grade_rgb(rgb: np.ndarray, target: dict, strengths: dict) -> np.ndarray:
    m = measure(rgb)
    return lab_to_srgb(grade_lab(srgb_to_lab(rgb), m, target, strengths))


def save_rgb(rgb: np.ndarray, path: str) -> None:
    img = Image.fromarray(np.round(rgb * 255).astype(np.uint8), "RGB")
    if path.lower().endswith((".jpg", ".jpeg")):
        img.save(path, quality=90)
    else:
        img.save(path)


# --- command line -------------------------------------------------------------------------------------------

def _out_name(path: str) -> str:
    stem, ext = os.path.splitext(os.path.basename(path))
    return stem + (".png" if ext.lower() == ".webp" else ext)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Grade pictures towards one shared film stock.")
    sub = p.add_subparsers(dest="cmd", required=True)
    pa = sub.add_parser("analyse")
    pa.add_argument("images", nargs="+")
    pt = sub.add_parser("target")
    pt.add_argument("images", nargs="+")
    pt.add_argument("--save", required=True)
    pp = sub.add_parser("apply")
    pp.add_argument("images", nargs="+")
    pp.add_argument("--out", required=True)
    pp.add_argument("--target")
    pp.add_argument("--strength", default="medium", choices=sorted(PRESETS))
    a = p.parse_args(argv)

    stats = {path: measure(load_rgb(path)) for path in a.images}
    if a.cmd == "analyse":
        json.dump({"images": stats, "centre": centre(list(stats.values())),
                   "spread": spread(list(stats.values()))}, sys.stdout, indent=1)
        print()
        return 0
    if a.cmd == "target":
        t = centre(list(stats.values()))
        with open(a.save, "w", encoding="utf8") as fh:
            json.dump({"centre": t, "from": len(stats)}, fh, indent=1)
        print(json.dumps(t, indent=1))
        return 0

    if a.target:
        with open(a.target, encoding="utf8") as fh:
            t = json.load(fh)["centre"]
    else:
        t = centre(list(stats.values()))
    os.makedirs(a.out, exist_ok=True)
    after = {}
    for path in a.images:
        graded = grade_rgb(load_rgb(path), t, PRESETS[a.strength])
        dest = os.path.join(a.out, _out_name(path))
        save_rgb(graded, dest)
        after[path] = measure(graded)
    report = {"strength": a.strength, "target": t,
              "spread_before": spread(list(stats.values())), "spread_after": spread(list(after.values())),
              "images": {k: {"before": stats[k], "after": after[k]} for k in stats}}
    with open(os.path.join(a.out, "grade-report.json"), "w", encoding="utf8") as fh:
        json.dump(report, fh, indent=1)
    print(json.dumps({"spread_before": report["spread_before"], "spread_after": report["spread_after"]}, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
