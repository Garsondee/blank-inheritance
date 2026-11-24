"""Render the new opening (bi-aw6) from cut.json, on the CPU.

  python tools/opening-v2/render.py draft            # labelled review draft, 1280x720 + id strip, 24 fps
  python tools/opening-v2/render.py full             # full quality for her review: 1920x1080, labelled AND clean
  python tools/opening-v2/render.py final            # clean 1920x1080 only
  python tools/opening-v2/render.py stills --full --at 0.1,0.5,0.9   # full-size PNGs, for a critique pass
  python tools/opening-v2/render.py draft --only V07 # one shot, with its own slice of the music

Ingram on draft 3b (2026-11-24): "You need to start taking screenshots at full resolution of the critical scenes and
doing your own critique passes before allowing it to continue", and "When you render at the end please do so at full
quality". So `stills --full` writes 1920x1080 frames, and `full` renders 1920x1080 at a high quality: a copy with the
shot strip under the picture (for notes by shot id) and a clean master, from the same frames in one pass.

Shots meet as cut.json says (`in` on the shot coming in): a cut, a flash cut, an O.L. dissolve, a luma O.L., or a dip
to white or black (motion.py). During a dissolve both shots are drawn, each carrying on with its own move.

Output goes to artwork/title-sequences/opening/v2/ (gitignored). Frames are piped straight into ffmpeg.
"""
import argparse, json, os, subprocess, sys, time
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit as K          # noqa: E402
import shots as S        # noqa: E402
import nge as N          # noqa: E402
import motion as MO      # noqa: E402

OUT = os.path.join(K.ROOT, "artwork", "title-sequences", "opening", "v2")


VARIANTS = os.path.join(HERE, "variants.json")


def apply_variant(cut, name):
    """Change some shots as variants.json's `name` says (shot id -> the settings that differ), for an options clip:
    another way to cut a shot, set beside the main cut for her to choose."""
    with open(VARIANTS, encoding="utf-8") as f:
        variants = json.load(f)
    if name not in variants:
        raise SystemExit(f"no variant {name!r} in variants.json")
    by = {s["id"]: s for s in cut["shots"]}
    for sid, change in variants[name].items():
        by[sid].update(change)
    return cut


def load_cut(path=os.path.join(HERE, "cut.json"), face=None, variant=None):
    with open(path, encoding="utf-8") as f:
        cut = json.load(f)
    if variant:
        apply_variant(cut, variant)
    K.set_mix_start(cut.get("mixStart", K.BAR))
    shots = cut["shots"]
    for sh in shots:
        at = sh["at"]
        sh["start"] = at["t"] if "t" in at else K.bar_time(at["bar"], at.get("beat", 0))
        if face and sh["kind"] == "title":
            sh["face"] = face
    for a, b in zip(shots, shots[1:]):
        a["end"] = b["start"]
    shots[-1]["end"] = cut["duration"]
    strokes = None
    if cut.get("strokes") and os.path.exists(os.path.join(K.ROOT, cut["strokes"])):
        strokes = json.load(open(os.path.join(K.ROOT, cut["strokes"]), encoding="utf-8"))
    S.register(shots, strokes)
    return cut


def shot_index(shots, t):
    for i, sh in enumerate(shots):
        if sh["start"] <= t < sh["end"]:
            return i
    return len(shots) - 1


def transition_in(sh):
    """(kind, seconds) of the way a shot comes in; a cut when cut.json says nothing."""
    t = sh.get("in") or {}
    return t.get("kind", "cut"), float(t.get("dur", 0.0))


def ffmpeg(name="ffmpeg"):
    d = os.environ.get("BI_FFMPEG_DIR", "")
    return os.path.join(d, name) if d else name


_CUT = None
_CFG = None


def _init(cfg):
    global _CUT, _CFG
    lower_priority()
    _CFG = cfg
    _CUT = load_cut(cfg["cut"], cfg.get("face"), cfg.get("variant"))


VHS = dict(strength=0.85, jitter=0.35)       # the old opening's tape, a little steadier so words hold still


def draw_shot(sh, T, W, H):
    out = S.KINDS[sh["kind"]](T, T - sh["start"], sh, W, H)
    if isinstance(out, tuple):
        return out
    return out, None


def picture_at(T, W, H, shots):
    """The frame's picture before the finish: the shot at T, mixed with its neighbour while a transition runs.
    Returns (rgb, caption or None, the ids shown)."""
    i = shot_index(shots, T)
    sh = shots[i]
    img, cap = draw_shot(sh, T, W, H)
    ids = [sh["id"]]
    kind, dur = transition_in(sh)                     # coming in: the end of this shot's own transition
    t0, t1 = MO.window(kind, dur, sh["start"])
    if i > 0 and kind != "cut" and t0 <= T < t1:
        p = (T - t0) / (t1 - t0)
        dip = kind in ("white", "black")              # past a dip's middle the old shot is gone: don't draw it
        prev = img if kind == "flash" or (dip and p >= 0.5) else draw_shot(shots[i - 1], T, W, H)[0]
        img = MO.blend(kind, prev, img, p)
        ids = [shots[i - 1]["id"], sh["id"]] if kind in ("ol", "luma") else ids
    if i + 1 < len(shots):                            # going out: the start of the next shot's transition
        nxt = shots[i + 1]
        kind, dur = transition_in(nxt)
        t0, t1 = MO.window(kind, dur, nxt["start"])
        if kind in ("ol", "luma", "white", "black") and t0 <= T < nxt["start"]:
            p = (T - t0) / (t1 - t0)
            dip = kind in ("white", "black")          # before a dip's middle the new shot isn't seen yet
            img = MO.blend(kind, img, img if (dip and p < 0.5) else draw_shot(nxt, T, W, H)[0], p)
            ids = [sh["id"], nxt["id"]] if kind in ("ol", "luma") else ids
    return np.clip(img, 0, 1), cap, ids


def render_frame(T, W, H, shots, label=True, strip=40, vhs=True):
    img, caption, ids = picture_at(T, W, H, shots)
    img = K.finish(img, T, grain=0.010)
    if vhs:
        img = N.vhs(img, int(round(T * 24)), **VHS)
    if caption is not None:                       # the VCR's captions go on over the tape, as the deck laid them
        rgb, a = caption
        img = img * (1 - a[..., None]) + rgb * a[..., None]
    if label:
        sh = shots[shot_index(shots, T)]
        bar, beat = K.bar_of(T)
        ph = sh.get("placeholder")
        right = ("PLACEHOLDER: " + ph) if ph else sh.get("note", "")
        where = f"bar {bar:>2}.{int(beat) + 1}" if bar >= 1 else "intro"
        left = f"{' > '.join(ids)}  {T:6.2f}s  {where}"
        img = np.vstack([img, K.label_strip(W, strip, [left, right[:150]])])
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


def _work(T):
    c = _CFG
    return render_frame(T, c["W"], c["H"], _CUT["shots"], c["label"], c["strip"]).tobytes()


SIZES = {"draft": (1280, 720, 40), "full": (1920, 1080, 60), "final": (1920, 1080, 0)}
MAX_WORKERS = 12


def lower_priority():
    """Run below normal priority, so that everything else on the machine comes first: a full-quality render pinned
    the CPU and froze the Midjourney Agent's Chrome (2026-11-24). On Windows the workers and ffmpeg, started from
    here, inherit it."""
    if os.name == "nt":
        import ctypes
        k = ctypes.windll.kernel32
        # handles are 64-bit: without these declarations ctypes passes a 32-bit int and the call quietly fails
        k.GetCurrentProcess.restype = ctypes.c_void_p
        k.SetPriorityClass.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
        k.SetPriorityClass.restype = ctypes.c_int
        if not k.SetPriorityClass(k.GetCurrentProcess(), 0x00004000):     # BELOW_NORMAL_PRIORITY_CLASS
            print("could not lower the render's priority", flush=True)
    else:
        try:
            os.nice(5)
        except OSError:
            pass


def default_workers():
    """Most of the CPU, but never more than MAX_WORKERS: each worker holds a shot's pictures and the title's layers."""
    return max(1, min(MAX_WORKERS, (os.cpu_count() or 4) - 4))


def frame_segments(shots, times):
    """The frame times split into runs, one per shot, in order: each run is rendered by its own set of workers."""
    segs, cur, idx = [], [], None
    for T in times:
        k = shot_index(shots, T)
        if k != idx and cur:
            segs.append(cur)
            cur = []
        idx = k
        cur.append(T)
    if cur:
        segs.append(cur)
    return segs


def render_video(mode, only=None, workers=None, fps=24, out=None, face=None, cut_path=None, variant=None):
    lower_priority()
    cut_path = cut_path or os.path.join(HERE, "cut.json")
    cut = load_cut(cut_path, face=face, variant=variant)
    S.prepare_clips(cut["shots"])
    W, H, strip = SIZES[mode]
    label = strip > 0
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
        tag = (f"-{only.replace(',', '-')}" if only else "") + (f"-{variant}" if variant else "")
        out = os.path.join(OUT, f"opening-v2-{mode}{tag}-{stamp}.mp4")
    audio = os.path.join(K.ROOT, cut["audio"])
    src = [ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H + strip}", "-r", str(fps),
           "-i", "-", "-ss", f"{t0:.4f}", "-t", f"{t1 - t0:.4f}", "-i", audio]
    if mode == "draft":
        enc = ["-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p"]
        cmd = src + ["-map", "0:v", "-map", "1:a"] + enc + ["-c:a", "aac", "-b:a", "192k", "-shortest",
                                                            "-movflags", "+faststart", out]
        outs = [out]
    else:
        # full quality: slow preset, a low CRF, and the audio near transparent
        enc = ["-c:v", "libx264", "-preset", "slow", "-crf", "12", "-pix_fmt", "yuv420p", "-tune", "film"]
        aud = ["-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart"]
        if mode == "full":
            clean = out.replace(".mp4", "-clean.mp4")
            cmd = src + ["-filter_complex", f"[0:v]split=2[a][b];[b]crop={W}:{H}:0:0[c]",
                         "-map", "[a]", "-map", "1:a"] + enc + aud + [out] + \
                ["-map", "[c]", "-map", "1:a"] + enc + aud + [clean]
            outs = [out, clean]
        else:
            cmd = src + ["-map", "0:v", "-map", "1:a"] + enc + aud + [out]
            outs = [out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE, creationflags=getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0))
    cfg = dict(W=W, H=H, label=label, strip=strip, cut=cut_path, face=face, variant=variant)
    started = time.time()
    i = 0
    try:
        # a fresh set of workers for each shot, so none of them holds the whole film's pictures at once (the first
        # full-quality render ran out of memory that way); at most MAX_WORKERS, leaving room for her own programs
        for seg in frame_segments(shots, times):
            with Pool(workers or default_workers(), initializer=_init, initargs=(cfg,)) as pool:
                for buf in pool.imap(_work, seg, chunksize=1):
                    p.stdin.write(buf)
                    if i % 96 == 0:
                        print(f"  frame {i}/{n}  {time.time() - started:5.0f}s elapsed", flush=True)
                    i += 1
    except BaseException:
        p.stdin.close()
        p.wait()
        for o in outs:                                # never leave a half-written film that looks like a whole one
            if os.path.exists(o):
                os.remove(o)
        raise
    p.stdin.close()
    p.wait()
    if p.returncode != 0 or not all(os.path.exists(o) for o in outs):
        raise SystemExit(f"ffmpeg failed ({p.returncode})")
    for o in outs:
        print(o)
    return outs[0]


def render_stills(only=None, face=None, at=None, full=False, times=None, out_dir=None):
    """PNG stills: by default the middle of each shot at 1280x720 with the strip; `full` makes them 1920x1080 with no
    strip and no tape finish's label, for a critique at the size she sees. `times` gives track times instead."""
    lower_priority()
    cut = load_cut(face=face)
    S.prepare_clips(cut["shots"])
    d = out_dir or os.path.join(OUT, "stills")
    os.makedirs(d, exist_ok=True)
    from PIL import Image
    W, H, strip = (1920, 1080, 0) if full else (1280, 720, 40)
    shots = cut["shots"]
    jobs = []
    if times:
        for T in times:
            jobs.append((f"t{T:06.2f}".replace(".", "_") + ".png", T))
    else:
        for sh in shots:
            if only and sh["id"] not in only.split(","):
                continue
            for k, frac in enumerate(at or [0.6]):
                T = sh["start"] + (sh["end"] - sh["start"]) * frac
                name = f"{sh['id']}.png" if len(at or [0.6]) == 1 else f"{sh['id']}-{k}.png"
                jobs.append((name, T))
    for name, T in jobs:
        frame = render_frame(T, W, H, shots, label=not full, strip=strip)
        Image.fromarray(frame).save(os.path.join(d, name))
        print(name, f"{T:.2f}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["draft", "full", "final", "stills"])
    ap.add_argument("--only")
    ap.add_argument("--workers", type=int)
    ap.add_argument("--out")
    ap.add_argument("--face", choices=["nge", "lemon", "lemon-xb", "lemon-xbi"],
                    help="the title's wordmark face (draft 4: LEMON MILK extra bold, upright or italic)")
    ap.add_argument("--at", help="stills: fractions of each shot, comma separated (default 0.6)")
    ap.add_argument("--times", help="stills: track times in seconds, comma separated")
    ap.add_argument("--full", action="store_true", help="stills at 1920x1080 with no strip")
    ap.add_argument("--dir", help="stills: where to write them")
    ap.add_argument("--cut", help="another cut file")
    ap.add_argument("--variant", help="a variant from variants.json (another way to cut a shot), for an options clip")
    a = ap.parse_args()
    if a.mode == "stills":
        render_stills(a.only, a.face, [float(x) for x in a.at.split(",")] if a.at else None, a.full,
                      [float(x) for x in a.times.split(",")] if a.times else None, a.dir)
    else:
        render_video(a.mode, a.only, a.workers, out=a.out, face=a.face, cut_path=a.cut, variant=a.variant)


if __name__ == "__main__":
    main()
