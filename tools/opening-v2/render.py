"""Render the new opening (bi-aw6) from cut.json, on the CPU.

  python tools/opening-v2/render.py draft            # labelled review draft, 1280x720 + id strip, 24 fps
  python tools/opening-v2/render.py stills           # one PNG per shot (its middle), for a quick look
  python tools/opening-v2/render.py draft --only V17 # a single shot, with its own slice of the music
  python tools/opening-v2/render.py final            # clean 1920x1080, no strip

Output goes to artwork/title-sequences/opening/v2/ (gitignored). Frames are piped straight into ffmpeg, so no frame
files touch the disk.
"""
import argparse, json, os, subprocess, sys, time
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit as K          # noqa: E402
import shots as S        # noqa: E402

OUT = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "v2")


def load_cut(path=os.path.join(HERE, "cut.json")):
    cut = json.load(open(path, encoding="utf-8"))
    shots = cut["shots"]
    for sh in shots:
        at = sh["at"]
        sh["start"] = at["t"] if "t" in at else K.bar_time(at["bar"], at.get("beat", 0))
    for a, b in zip(shots, shots[1:]):
        a["end"] = b["start"]
    shots[-1]["end"] = cut["duration"]
    return cut


def shot_at(shots, t):
    for sh in shots:
        if sh["start"] <= t < sh["end"]:
            return sh
    return shots[-1]


def ffmpeg(name="ffmpeg"):
    d = os.environ.get("BI_FFMPEG_DIR", "")
    return os.path.join(d, name) if d else name


_CUT = None
_CFG = None


def _init(cfg):
    global _CUT, _CFG
    _CFG = cfg
    _CUT = load_cut(cfg["cut"])


def render_frame(T, W, H, shots, label=True, strip=40):
    sh = shot_at(shots, T)
    u = T - sh["start"]
    img = S.KINDS[sh["kind"]](T, u, sh, W, H)
    img = K.finish(img, T, grain=0.03, bloom=0.15 if sh["kind"] in ("heat", "title", "stone") else 0.08)
    if label:
        bar, beat = K.bar_of(T)
        pend = sh.get("pending")
        ph = sh.get("placeholder")
        tags = []
        if ph:
            tags.append("PLACEHOLDER: " + ph)
        if pend:
            tags.append("words pending Plot Agent: " + ", ".join(pend))
        left = f"{sh['id']}  {T:6.2f}s  bar {bar:>2}.{int(beat) + 1}"
        right = "  ·  ".join(tags) if tags else sh.get("note", "")
        img = np.vstack([img, K.label_strip(W, strip, [left, right[:110]])])
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


def _work(T):
    c = _CFG
    return render_frame(T, c["W"], c["H"], _CUT["shots"], c["label"], c["strip"]).tobytes()


def render_video(mode, only=None, workers=None, fps=24, out=None):
    cut = load_cut()
    W, H = (1280, 720) if mode == "draft" else (1920, 1080)
    label = mode == "draft"
    strip = 40 if label else 0
    shots = cut["shots"]
    t0, t1 = 0.0, cut["duration"]
    if only:
        sel = [s for s in shots if s["id"] in only.split(",")]
        t0, t1 = min(s["start"] for s in sel), max(s["end"] for s in sel)
    n = int(round((t1 - t0) * fps))
    times = [t0 + i / fps for i in range(n)]
    os.makedirs(OUT, exist_ok=True)
    if out is None:
        stamp = time.strftime("%Y%m%d-%H%M")
        tag = f"-{only.replace(',', '-')}" if only else ""
        out = os.path.join(OUT, f"opening-v2-{mode}{tag}-{stamp}.mp4")
    audio = os.path.join(K.ROOT, cut["audio"])
    cmd = [ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H + strip}", "-r", str(fps),
           "-i", "-", "-ss", f"{t0:.4f}", "-t", f"{t1 - t0:.4f}", "-i", audio, "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-preset", "medium", "-crf", "22" if label else "16", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    cfg = dict(W=W, H=H, label=label, strip=strip, cut=os.path.join(HERE, "cut.json"))
    started = time.time()
    with Pool(workers or max(1, (os.cpu_count() or 4) - 4), initializer=_init, initargs=(cfg,)) as pool:
        for i, buf in enumerate(pool.imap(_work, times, chunksize=4)):
            p.stdin.write(buf)
            if i % 96 == 0:
                el = time.time() - started
                print(f"  frame {i}/{n}  {el:5.0f}s elapsed", flush=True)
    p.stdin.close()
    p.wait()
    if p.returncode != 0 or not os.path.exists(out):
        raise SystemExit(f"ffmpeg failed ({p.returncode})")
    print(out)
    return out


def render_stills(only=None):
    cut = load_cut()
    d = os.path.join(OUT, "stills")
    os.makedirs(d, exist_ok=True)
    from PIL import Image
    for sh in cut["shots"]:
        if only and sh["id"] not in only.split(","):
            continue
        T = sh["start"] + (sh["end"] - sh["start"]) * 0.6
        Image.fromarray(render_frame(T, 1280, 720, cut["shots"])).save(os.path.join(d, f"{sh['id']}.png"))
        print(sh["id"], f"{T:.2f}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["draft", "final", "stills"])
    ap.add_argument("--only")
    ap.add_argument("--workers", type=int)
    ap.add_argument("--out")
    a = ap.parse_args()
    if a.mode == "stills":
        render_stills(a.only)
    else:
        render_video(a.mode, a.only, a.workers, out=a.out)


if __name__ == "__main__":
    main()
