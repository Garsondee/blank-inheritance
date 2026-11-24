"""How the camera moves and how shots meet, for the new opening from draft 4 on.

Ingram's note on draft 3b (2026-11-24): "Your camera movements are currently ease in and out, but that's not ideal for
maintaining a sense of energy. If it eases in then it feels like it starts with no energy and if it slowly slows down
it feels like it's losing energy." And: "we have a whole range of transitions and ... fades might look nicer from one
scene to the next than hard edits."

What the research says (tools/opening-v2/README.md has the sources):
- Easing in and out is for a move that starts from a held picture and comes to rest on one. Steinberg's scene-planning
  primer for Sullivan Bluth tapers every move "into and out of held camera positions". A move that runs from one cut
  to the next has no held picture to leave or land on, so it keeps one speed all through the shot. The cut starts it
  and the cut ends it, still moving.
- A push in or a pull back changes size, so a steady rate of change of size looks steady. A push at a constant number
  of pixels per frame seems to speed up as it goes in. So zooms here are exponential (`expo`), as the old opening's
  R04 push was ("exponential, so it never slows").
- Energy comes in hits, not in curves. In fight animation (the Demon Slayer analysis) the build-up is long, the strike
  short (often one frame), and the settle long. Here a hit is a `kick`: the camera jumps at once and settles in a
  few frames, on top of the steady move, which never stops. A hard hit adds a `shake` and a frame or two of `flash`.
- A shake, after Steinberg: 8 to 16 frames for an impact; one axis dominant and swinging every two frames, the other
  every frame (a figure-8); the first move in the hit's direction; dying away.

Transitions (`blend`) are named as anime time sheets name them: O.L. (overlap, a dissolve), a luma O.L. (the
brightest parts of the next shot come through first), W.O./W.I. (to and from white), B.O./B.I. (to and from black),
a flash cut, and a plain cut.
"""
import math

import cv2
import numpy as np

FPS = 24


# ---------------------------------------------------------------- moves
def lin(u, dur, a, b):
    """A steady move from a (the shot's first frame) to b (its last), at one speed. It does not stop at the ends:
    before and after the shot (in a dissolve) it carries on at the same speed."""
    return a + (b - a) * (u / dur)


def expo(u, dur, a, b):
    """A steady push or pull: the size changes by the same ratio every frame, from a to b over the shot."""
    return a * (b / a) ** (u / dur)


def kick(T, at, amount, tau=0.10):
    """A hit at track time `at`: the value jumps by `amount` almost at once (63% in `tau` seconds, all of it in about
    four frames times tau/0.1) and stays there. It is added on top of a steady move, so the camera never stops."""
    if T < at:
        return 0.0
    return amount * (1.0 - math.exp(-(T - at) / tau))


def kicks(T, hits, amount, tau=0.10):
    """The sum of `kick`s at each time in `hits`; `amount` is one number or one per hit."""
    amounts = amount if isinstance(amount, (list, tuple)) else [amount] * len(hits)
    return sum(kick(T, t, a, tau) for t, a in zip(hits, amounts))


def shake(T, at, amp, frames=12, angle=0.0, seed=0):
    """An impact shake starting at track time `at`: (dx, dy) in pixels.

    `amp` is the first swing, along `angle` (radians: 0 is to the right, pi/2 down). That dominant axis swings every two
    frames, and the axis across it every frame at about half the size, so the frame traces a figure-8 as it dies away.
    It lasts `frames` frames (8 to 16 for an impact)."""
    k = int(math.floor((T - at) * FPS + 1e-6))
    if k < 0 or k >= frames:
        return 0.0, 0.0
    decay = (1.0 - k / frames) ** 1.6
    rng = np.random.default_rng((seed * 7919 + k) % (2 ** 32))
    d = amp * decay * (1.0 if (k // 2) % 2 == 0 else -1.0) * (0.85 + 0.15 * rng.random())
    s = amp * 0.45 * decay * (1.0 if k % 2 == 0 else -1.0) * (0.7 + 0.3 * rng.random())
    ca, sa = math.cos(angle), math.sin(angle)
    return d * ca - s * sa, d * sa + s * ca


def shakes(T, hits, amp, frames=12, angle=0.0, seed=0):
    dx = dy = 0.0
    amps = amp if isinstance(amp, (list, tuple)) else [amp] * len(hits)
    for i, (t, a) in enumerate(zip(hits, amps)):
        x, y = shake(T, t, a, frames, angle, seed + i)
        dx, dy = dx + x, dy + y
    return dx, dy


def flash(T, at, hold=1, fade=4, peak=1.0):
    """How white the frame is around an impact at `at`: `hold` frames at `peak`, then gone over `fade` frames."""
    k = (T - at) * FPS
    if k < -1e-6:
        return 0.0
    if k < hold:
        return peak
    return peak * max(0.0, 1.0 - (k - hold) / max(1, fade))


def motion_blur(img, dx, dy, shutter=0.5):
    """Blur along the camera's motion for one frame (dx, dy: pixels the picture moves this frame), as a camera with a
    `shutter` of half a frame (a 180 degree shutter) would. Cheap: one line kernel. Small moves are left sharp."""
    L = math.hypot(dx, dy) * shutter
    if L < 1.5:
        return img
    n = int(math.ceil(L)) | 1
    k = np.zeros((n, n), np.float32)
    c = n // 2
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    cv2.line(k, (int(round(c - ux * L / 2)), int(round(c - uy * L / 2))),
             (int(round(c + ux * L / 2)), int(round(c + uy * L / 2))), 1.0, 1, cv2.LINE_AA)
    k /= k.sum()
    return cv2.filter2D(img, -1, k, borderType=cv2.BORDER_REFLECT)


# ---------------------------------------------------------------- transitions
KINDS = ("cut", "ol", "luma", "white", "black", "flash")


def window(kind, dur, t_cut):
    """The track times over which a transition into a shot that starts at `t_cut` runs: (t0, t1). A dissolve is
    centred on the cut, so its midpoint lands on the music's beat; a dip runs from half its length before the cut to
    half after (out, then in); a flash runs on after the cut."""
    if kind in ("ol", "luma", "white", "black"):
        return t_cut - dur / 2, t_cut + dur / 2
    if kind == "flash":
        return t_cut, t_cut + dur
    return t_cut, t_cut


def _smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def luminance(img):
    return img[..., 0] * 0.2126 + img[..., 1] * 0.7152 + img[..., 2] * 0.0722


def blend(kind, a, b, p, soft=0.22):
    """Mix the outgoing picture `a` into the incoming `b`, `p` from 0 to 1 across the transition.

    ol     the overlap: a straight dissolve, both shots still moving through it
    luma   b's brightest parts come through first, its darkest last (moonlight before night)
    white  a goes to white by the middle, then b comes out of the white (W.O./W.I.)
    black  the same through black (B.O./B.I.)
    flash  b at once, washed with white that falls away
    """
    if kind == "ol":
        q = min(1.0, max(0.0, p))
        return a * (1 - q) + b * q
    if kind == "luma":
        lum = cv2.GaussianBlur(luminance(b), (0, 0), max(1.0, b.shape[0] / 180))
        # rank each pixel by the share of the picture darker than it, so that the same area comes through in every
        # frame, brightest first (ranked by brightness alone, a night picture, mostly one dark tone, arrived in two
        # or three frames: the first jump scan of draft 4)
        small = lum[::4, ::4].ravel()
        qs = np.quantile(small, np.linspace(0, 1, 257))
        rank = np.interp(lum, qs + np.arange(257) * 1e-7, np.linspace(0, 1, 257)).astype(np.float32)
        thr = 1.0 + soft - p * (1.0 + 2 * soft)                  # sweeps from above the brightest to below the darkest
        m = np.clip((rank - thr) / soft + 0.5, 0, 1)[..., None]
        return a * (1 - m) + b * m
    if kind in ("white", "black"):
        c = 1.0 if kind == "white" else 0.0
        if p < 0.5:
            q = _smooth(p * 2)
            return a * (1 - q) + c * q
        q = _smooth((p - 0.5) * 2)
        return c * (1 - q) + b * q
    if kind == "flash":
        w = (1 - p) ** 1.5
        return b * (1 - w) + w
    return b if p >= 0.5 else a
