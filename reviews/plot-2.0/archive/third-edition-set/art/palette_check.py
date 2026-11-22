"""Check a picture against the Kurose Print house style (reviews/plot-2.0/11-art-style-guide.md).

It measures colour and structure only. It cannot see drawing, likeness or composition: those are checked by eye,
with the checklist in the guide. A picture that passes here can still be wrong. A picture that fails here is
almost always off-style.

    python palette_check.py check <files or folders> --kind character|backdrop|unrung|maker|shot [--night] [--mitflit]
    python palette_check.py measure <files or folders>
    python palette_check.py selftest

Needs Pillow and numpy. Reads images; writes nothing.
"""
import argparse, glob, os, sys
import numpy as np
from PIL import Image

# ---------------------------------------------------------------- the house inks (sRGB)
WORKING = {            # every ordinary colour in a picture must be a mix of these
    'paper':     '#F1E6CC',   # the stock. The lightest tone in any picture. Warm, never pure white
    'sun':       '#F8C684',   # paper in the raking light: the brightest warm
    'light':     '#EE8A45',   # the raking light itself, lamps, lit skin
    'vermilion': '#BE3219',   # tabs, signals, shrine gates, hazard stripes. Torii red, not neon
    'brass':     '#AC8A4D',   # bells, lamps, tea; khaki when mixed with slate
    'pine':      '#557A52',   # slate printed over brass: hills, pines, canvas, moss
    'slate':     '#4C6A6B',   # the ground, the uniform, the shadow side of everything
    'teal':      '#2F625C',   # slate at full strength: deep shadow, water
    'deep':      '#22373A',   # night
    'ink':       '#0B0F0F',   # the key line. A green-black
}
RESERVED = {           # each of these means one thing, and appears nowhere else
    'violet':    '#5B3A8E',   # the Watcher, the Unrung, Sap, Cicada's marks, rifts
    'maker':     '#4A86C8',   # mitflit skin, and the light of the makers' technology
}
EXT = ('.png', '.jpg', '.jpeg', '.webp')


def srgb_to_oklab(rgb):
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]
    l = np.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = np.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = np.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return np.stack([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s], axis=-1)


def hexrgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


V_WORK = srgb_to_oklab(np.array([hexrgb(v) for v in WORKING.values()]))


def hull_distance(x, verts=V_WORK, iters=60):
    """How far each colour is from being a mix of the working inks (Frank-Wolfe on the simplex)."""
    n, m = x.shape[0], verts.shape[0]
    w = np.full((n, m), 1.0 / m)
    for it in range(iters):
        grad = (w @ verts - x) @ verts.T
        idx = np.argmin(grad, axis=1)
        gamma = 2.0 / (it + 2.0)
        w *= (1.0 - gamma)
        w[np.arange(n), idx] += gamma
    return np.linalg.norm(w @ verts - x, axis=1)


def measure(path, size=224):
    im = Image.open(path).convert('RGB')
    im.thumbnail((size, size))
    lab = srgb_to_oklab(np.asarray(im))
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b)
    hue = np.degrees(np.arctan2(b, a)) % 360.0
    flat = lab.reshape(-1, 3)
    n = flat.shape[0]

    violet = (hue > 280) & (hue < 335) & (C > 0.055)
    maker = (hue > 232) & (hue <= 272) & (C > 0.085)
    warm = (hue > 30) & (hue < 92) & (C > 0.06) & (L > 0.35)
    reserved = (violet | maker).reshape(-1)
    dist = hull_distance(flat)
    off = (dist > 0.035) & ~reserved

    gy, gx = np.gradient(L)
    g = np.hypot(gx, gy)
    soft = (g >= 0.008) & (g < 0.05)

    # the ground: the top edge and the upper half of each side, where a bust leaves the ground showing
    k = max(2, int(round(0.06 * min(L.shape))))
    ring = np.zeros(L.shape, bool)
    ring[:k, :] = True
    ring[: L.shape[0] // 2, :k] = True
    ring[: L.shape[0] // 2, -k:] = True
    ring_px = lab[ring]
    med = np.median(ring_px, axis=0)
    near_med = np.linalg.norm(ring_px - med, axis=1) < 0.07
    near_paper = np.linalg.norm(ring_px - V_WORK[0], axis=1) < 0.07
    ground = np.mean(near_med | near_paper)

    return {
        'off': 100 * off.mean(), 'vdark': 100 * np.mean(L < 0.16), 'dark': 100 * np.mean(L < 0.26),
        'paper': 100 * np.mean(L > 0.80), 'blown': 100 * np.mean(L > 0.965),
        'warm': 100 * warm.mean(), 'violet': 100 * violet.mean(), 'maker': 100 * maker.mean(),
        'soft': 100 * soft.mean(), 'ground': 100 * ground, 'c99': float(np.percentile(C, 99)),
        'medL': float(np.median(L)),
    }


# ---------------------------------------------------------------- the rules
def verdict(m, kind, night=False, mitflit=False):
    """Return (list of failures, list of warnings)."""
    fail, warn = [], []
    def need(ok, text, hard=True): (fail if hard else warn).append(text) if not ok else None

    need(m['off'] <= 8, f"{m['off']:.0f}% of the picture is a colour that is not a mix of the house inks (limit 8%)")
    need(m['blown'] <= 2, f"{m['blown']:.0f}% is whiter than the paper (limit 2%)")
    need(m['c99'] <= 0.21, f"colour is too saturated somewhere (chroma {m['c99']:.2f}, limit 0.21)")
    black_limit = 25 if night else 12
    need(m['vdark'] <= black_limit, f"{m['vdark']:.0f}% is true black (limit {black_limit}%). Night is deep slate, never black")
    dark_limit = 60 if night else 35
    need(m['dark'] <= dark_limit, f"{m['dark']:.0f}% of the picture is very dark (limit {dark_limit}%). A print keeps its paper showing")
    need(m['soft'] <= 46, f"{m['soft']:.0f}% of the picture is soft gradient (limit 46%). It should be flat planes and edges", hard=False)

    if kind in ('character', 'backdrop', 'shot'):
        need(m['violet'] <= 0.6, f"violet is reserved for the Watcher, and {m['violet']:.1f}% of this is violet")
        lo, hi = (1.5, 45) if night else (4, 45)
        need(lo <= m['warm'] <= hi, f"the warm light covers {m['warm']:.0f}% (wanted {lo} to {hi}%)", hard=False)
    if kind == 'character':
        need(m['ground'] >= 55, f"the ground is not plain enough to cut out ({m['ground']:.0f}% of the upper border is one colour, wanted 55%)")
        if mitflit:
            need(m['maker'] >= 3, f"a mitflit should be the bluest thing in the picture ({m['maker']:.1f}% maker blue, wanted 3%)")
        else:
            need(m['maker'] <= 1.5, f"maker blue is reserved for mitflits and their machines ({m['maker']:.1f}%)")
        need(m['paper'] >= 2, f"no paper is showing ({m['paper']:.0f}%, wanted 2%)", hard=False)
    if kind in ('backdrop', 'shot') and not mitflit:
        need(m['maker'] <= 1.5, f"maker blue is reserved for mitflits and their machines ({m['maker']:.1f}%)")
    if kind == 'backdrop':
        need(m['paper'] >= (0.5 if night else 3), f"no paper is showing ({m['paper']:.0f}%)", hard=False)
    if kind == 'unrung':
        need(m['violet'] >= 6, f"an Unrung thing must carry the violet ({m['violet']:.1f}%, wanted 6%)")
        need(m['maker'] <= 1.5, f"maker blue does not belong on the Unrung ({m['maker']:.1f}%)")
    if kind == 'maker':
        need(m['maker'] >= 5, f"the makers' work must carry maker blue ({m['maker']:.1f}%, wanted 5%)")
        need(m['violet'] <= 0.6, f"violet does not belong on the makers' work ({m['violet']:.1f}%)")
    return fail, warn


def files_of(args):
    out = []
    for p in args:
        if os.path.isdir(p):
            out += sorted(f for f in glob.glob(os.path.join(p, '**', '*'), recursive=True) if f.lower().endswith(EXT))
        else:
            out.append(p)
    return out


COLS = ['off', 'dark', 'vdark', 'paper', 'warm', 'violet', 'maker', 'soft', 'ground']


def cmd_check(a):
    files = files_of(a.paths)
    passed = 0
    print(f"{'file':40} verdict  " + ' '.join(f'{c:>6}' for c in COLS))
    for f in files:
        try:
            m = measure(f)
        except Exception as e:
            print(f'{os.path.basename(f)[:40]:40} ERROR   {e}'); continue
        fail, warn = verdict(m, a.kind, a.night, a.mitflit)
        word = 'PASS' if not fail else 'FAIL'
        passed += not fail
        print(f'{os.path.basename(f)[:40]:40} {word:7}  ' + ' '.join(f'{m[c]:6.1f}' for c in COLS))
        if a.why:
            for t in fail: print('      fail: ' + t)
            for t in warn: print('      look: ' + t)
    print(f'\n{passed} of {len(files)} pass as {a.kind}' + (' (night)' if a.night else ''))
    return 0 if passed == len(files) else 1


def cmd_measure(a):
    files = files_of(a.paths)
    rows = []
    for f in files:
        try: rows.append(measure(f))
        except Exception: pass
    keys = COLS + ['blown', 'c99', 'medL']
    print(f'{len(rows)} images')
    print(f"{'':8}" + ' '.join(f'{k:>7}' for k in keys))
    for name, fn in (('median', np.median), ('p10', lambda v: np.percentile(v, 10)), ('p90', lambda v: np.percentile(v, 90))):
        print(f'{name:8}' + ' '.join(f'{fn([r[k] for r in rows]):7.2f}' for k in keys))
    return 0


def cmd_selftest(a):
    import tempfile
    rng = np.random.default_rng(3)
    d = tempfile.mkdtemp()
    def save(name, arr): p = os.path.join(d, name); Image.fromarray(arr.astype('uint8')).save(p); return p
    W = {k: np.array(hexrgb(v)) for k, v in {**WORKING, **RESERVED}.items()}
    def plate(ground, band, figure, extra=None):
        im = np.zeros((200, 150, 3)); im[:] = W[ground]
        im[60:200, 45:105] = W[figure]                       # a figure
        for y in range(200):                                 # one raking band of light
            x0 = 150 - y; im[y, max(0, x0 - 12):max(0, x0 + 12)] = W[band]
        im[70:90, 60:90] = W['paper']
        if extra: im[110:160, 55:95] = W[extra]
        return im + rng.normal(0, 2, im.shape)
    good = save('good.png', plate('slate', 'light', 'deep'))
    mit = save('mitflit.png', plate('slate', 'light', 'deep', 'maker'))
    unr = save('unrung.png', plate('slate', 'light', 'ink', 'violet'))
    green = plate('slate', 'light', 'deep'); green[110:170, 50:100] = [20, 200, 60]
    bad = save('green.png', green)
    black = save('black.png', np.zeros((200, 150, 3)) + 8)
    checks = [
        ('a plain in-style character passes', not verdict(measure(good), 'character')[0]),
        ('a mitflit passes as a mitflit', not verdict(measure(mit), 'character', mitflit=True)[0]),
        ('maker blue on an ordinary character fails', bool(verdict(measure(mit), 'character')[0])),
        ('violet on an ordinary character fails', bool(verdict(measure(unr), 'character')[0])),
        ('the same picture passes as an Unrung thing', not verdict(measure(unr), 'unrung')[0]),
        ('a colour outside the house inks fails', bool(verdict(measure(bad), 'character')[0])),
        ('a near-black picture fails, even as night', bool(verdict(measure(black), 'backdrop', night=True)[0])),
    ]
    for text, ok in checks: print(('ok   ' if ok else 'FAIL ') + text)
    return 0 if all(ok for _, ok in checks) else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('check'); c.add_argument('paths', nargs='+'); c.add_argument('--kind', required=True, choices=['character', 'backdrop', 'unrung', 'maker', 'shot'])
    c.add_argument('--night', action='store_true'); c.add_argument('--mitflit', action='store_true'); c.add_argument('--why', action='store_true'); c.set_defaults(fn=cmd_check)
    m = sub.add_parser('measure'); m.add_argument('paths', nargs='+'); m.set_defaults(fn=cmd_measure)
    s = sub.add_parser('selftest'); s.set_defaults(fn=cmd_selftest)
    a = p.parse_args()
    sys.exit(a.fn(a))


if __name__ == '__main__':
    main()
