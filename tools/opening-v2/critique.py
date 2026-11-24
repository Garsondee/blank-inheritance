"""A critique pass's eyes for what a still can't show: sudden changes between frames that nothing planned.

Ingram on draft 3b (2026-11-24): "You need to start taking screenshots at full resolution of the critical scenes and
doing your own critique passes before allowing it to continue." Stills come from `render.py stills --full`. This scan
adds what they can't show: it renders every frame small (no tape finish, no grain), measures how much each changes
from the one before, and lists every frame that changes far more than its neighbours, beside whatever the cut plans
near it (a cut, an event). A jump with nothing planned near it is a fault to look at. Its first run found the luma
dissolve into the night arriving in three frames.

    python tools/opening-v2/critique.py [--size 384x216] [--out report.json]
"""
import argparse
import json
import os
import sys
from multiprocessing import Pool

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def planned_moments(cut):
    """Every time the cut plans something sudden: each shot's start, each of its events, and the moments its kind
    of shot brings with it (shots.MOMENTS: the old title light's flares), with a label."""
    import shots as S
    out = []
    for s in cut["shots"]:
        out.append((s["start"], "cut into " + s["id"]))
        for k, v in (s.get("events") or {}).items():
            for x in (v if isinstance(v, list) else [v]):
                if isinstance(x, (int, float)):
                    out.append((float(x), f"{s['id']} {k}"))
        if s["kind"] in S.MOMENTS:
            out += S.MOMENTS[s["kind"]](s)
    return out


def spikes(diffs, planned, fps=24, factor=4.0, floor=0.02, reach=0.6):
    """Frames whose change from the frame before is over `factor` times the usual change around them (and over
    `floor`). Each comes with what is planned up to `reach` seconds before it (an effect runs on after its moment)."""
    diffs = np.asarray(diffs, np.float32)
    rows = []
    for i in range(2, len(diffs) - 2):
        around = np.r_[diffs[max(1, i - 12):i - 1], diffs[i + 2:i + 13]]
        usual = float(np.median(around)) if len(around) else 0.0
        if diffs[i] > max(floor, factor * usual):
            T = i / fps
            near = [p for t, p in planned if -0.15 <= T - t <= reach]
            rows.append({"frame": i, "t": round(T, 3), "change": round(float(diffs[i]), 4),
                         "usual": round(usual, 4), "planned": near})
    return rows


_CUT = None
_SIZE = (384, 216)


def _init(size):
    global _CUT, _SIZE
    import render as R
    R.lower_priority()
    _SIZE = size
    _CUT = R.load_cut()


def _frame(i):
    import render as R
    img, _, _ = R.picture_at(i / 24, _SIZE[0], _SIZE[1], _CUT["shots"])
    return i, np.clip(img, 0, 1).astype(np.float32)


def scan(size=(384, 216), workers=None):
    """Render every frame at `size` and return the change of each from the one before."""
    import render as R
    import shots as S
    R.lower_priority()
    cut = R.load_cut()
    S.prepare_clips(cut["shots"])
    n = int(round(cut["duration"] * 24))
    diffs = np.zeros(n, np.float32)
    prev, pending, nxt = None, {}, 0
    with Pool(workers or max(1, (os.cpu_count() or 4) - 4), initializer=_init, initargs=(size,)) as pool:
        for i, f in pool.imap(_frame, range(n), chunksize=8):
            pending[i] = f
            while nxt in pending:
                cur = pending.pop(nxt)
                if prev is not None:
                    diffs[nxt] = float(np.abs(cur - prev).mean())
                prev, nxt = cur, nxt + 1
    return cut, diffs


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--size", default="384x216")
    ap.add_argument("--out")
    a = ap.parse_args(argv)
    size = tuple(int(x) for x in a.size.split("x"))
    cut, diffs = scan(size)
    rows = spikes(diffs, planned_moments(cut))
    if a.out:
        json.dump({"diffs": [round(float(x), 5) for x in diffs], "spikes": rows}, open(a.out, "w"), indent=1)
    unplanned = [r for r in rows if not r["planned"]]
    for r in rows:
        flag = "" if r["planned"] else "   <-- nothing planned here"
        print(f"{r['t']:7.3f}s  change {r['change']:.4f} (usual {r['usual']:.4f})  {', '.join(r['planned'])}{flag}")
    print(f"{len(rows)} sudden changes, {len(unplanned)} with nothing planned near them")
    return 1 if unplanned else 0


if __name__ == "__main__":
    sys.exit(main())
