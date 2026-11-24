"""Analyse 'Heroes' (DBM_TC_78, D# minor, 78 bpm): bar grid, loudness per bar, and which stem plays in which bar.

The one-shot full mix was arranged from the same 8-bar loops that ship as stems, so a stem's presence in a mix bar
shows as a strong waveform correlation between that mix bar and the stem's matching bar (loop bar = mix bar mod 8).
We also try every loop-bar offset, because a stem may enter the arrangement part way through its loop.

Writes a JSON report (bars, per-bar RMS in three bands, per-stem presence) for the cut list to snap to.
Run:  python tools/opening-v2/analyse_music.py --out artwork/title-sequences/opening/v2/music.json
"""
import argparse, glob, json, os, subprocess
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MUSIC = os.path.join(ROOT, "audio", "in-tray", "music", "modular_music")
SR = 22050
BPM = 78.0
BAR = 4 * 60.0 / BPM


def ffmpeg():
    d = os.environ.get("BI_FFMPEG_DIR", "")
    return os.path.join(d, "ffmpeg") if d else "ffmpeg"


def decode(path, sr=SR):
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def band_rms(x, sr=SR):
    """RMS in low (<250 Hz), mid (250-2k) and high (>2k) bands via FFT masking."""
    if len(x) == 0:
        return [0.0, 0.0, 0.0]
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / sr)
    out = []
    for lo, hi in ((0, 250), (250, 2000), (2000, sr / 2 + 1)):
        m = (f >= lo) & (f < hi)
        out.append(float(np.sqrt(np.sum(np.abs(X[m]) ** 2) * 2) / len(x)))
    return out


def ncc(a, b):
    n = min(len(a), len(b))
    a, b = a[:n], b[:n]
    da, db = np.linalg.norm(a), np.linalg.norm(b)
    if da < 1e-6 or db < 1e-6:
        return 0.0
    return float(np.dot(a, b) / (da * db))


def presence(mix, stem, nbars, bar_n):
    """For each mix bar: best correlation with any bar of the stem loop, plus which loop bar matched."""
    sb = max(1, int(round(len(stem) / bar_n)))
    rows = []
    for b in range(nbars):
        seg = mix[b * bar_n:(b + 1) * bar_n]
        best, at = 0.0, None
        for k in range(sb):
            c = ncc(seg, stem[k * bar_n:(k + 1) * bar_n])
            if c > best:
                best, at = c, k
        rows.append({"bar": b, "corr": round(best, 3), "loopBar": at})
    return rows


def onsets(x, sr=SR, hop=512):
    """Spectral-flux onset strength, for finding hits inside bars."""
    win = np.hanning(2048)
    frames = [np.abs(np.fft.rfft(x[i:i + 2048] * win)) for i in range(0, len(x) - 2048, hop)]
    S = np.log1p(np.array(frames))
    flux = np.maximum(0, np.diff(S, axis=0)).sum(axis=1)
    t = (np.arange(len(flux)) + 1) * hop / sr
    return t, flux


def analyse(mix_path, stem_paths):
    mix = decode(mix_path)
    bar_n = int(round(BAR * SR))
    nbars = int(np.ceil(len(mix) / bar_n))
    head = np.argmax(np.abs(mix) > 0.01) / SR
    bars = []
    for b in range(nbars):
        seg = mix[b * bar_n:(b + 1) * bar_n]
        bars.append({"bar": b + 1, "t": round(b * BAR, 3), "rms": round(float(np.sqrt(np.mean(seg ** 2))), 4),
                     "bands": [round(v, 4) for v in band_rms(seg)]})
    stems = {}
    for p in stem_paths:
        name = os.path.basename(p).replace("DBM_TC_78_", "").replace("_Heroes", "").replace("_D#min", "").replace(".wav", "")
        stems[name] = presence(mix, decode(p), nbars, bar_n)
    t, flux = onsets(mix)
    peaks = []
    thr = np.percentile(flux, 97)
    for i in range(1, len(flux) - 1):
        if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
            peaks.append(round(float(t[i]), 3))
    return {"file": os.path.basename(mix_path), "bpm": BPM, "barSeconds": round(BAR, 5), "duration": round(len(mix) / SR, 3),
            "firstSound": round(float(head), 3), "bars": bars, "stems": stems, "strongOnsets": peaks}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mix", default=os.path.join(MUSIC, "DBM_TC_78_Music_One_Shot_Heroes_D#min.wav"))
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    stems = [p for p in sorted(glob.glob(os.path.join(MUSIC, "DBM_TC_78_*Heroes*.wav"))) if "One_Shot" not in p]
    rep = analyse(a.mix, stems)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(rep, f, indent=1)
    # a compact table on stdout
    names = list(rep["stems"])
    print("bar   t     rms    " + " ".join(n[:7].ljust(7) for n in names))
    for i, b in enumerate(rep["bars"]):
        cells = []
        for n in names:
            r = rep["stems"][n][i]
            cells.append((f"{r['corr']:.2f}/{r['loopBar']}" if r["corr"] >= 0.15 else "  .").ljust(7))
        print(f"{b['bar']:>3} {b['t']:6.2f} {b['rms']:.3f}  " + " ".join(cells))


if __name__ == "__main__":
    main()
