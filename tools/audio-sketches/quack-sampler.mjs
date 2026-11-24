// The real-duck sampler behind `quack-song.mjs --sample` (Ingram, 24 November 2026: "a real duck noise"): find the
// cleanest quack in a recording, then replay it at any pitch. Pure functions, tested in
// test/audio-sketches/quack-sampler.test.mjs; readWav is the only file access.
//
// Three traps, each met on a real recording:
// - Wikimedia's "Domestic duck sound 01", a field recording: its loudest moment was a thump of wind, not a quack, so
//   quacks are looked for only after a 150 Hz high-pass.
// - The same recording's two microphones stood apart, so the duck reached them out of step and their mix cancelled
//   it by about 5 dB: a quack is taken from one channel, never from the mix.
// - Ingram's own duck, Pixabay's "Duck Quack": studio-clean, padded with exact digital silence. Measured from that
//   silence, every threshold falls to -126 dB and a quack runs on through the filters' ringing, so "quiet" is never
//   taken as more than 60 dB under the loudest moment.
import { readFileSync } from "node:fs";

/** A 16-bit PCM WAV in a Buffer: its rate and its channels as floats in [-1, 1). */
export function parseWav(b) {
  if (b.length < 12 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === "fmt ") fmt = { format: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === "data") data = b.subarray(p + 8, Math.min(b.length, p + 8 + size));
    p += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("a WAV without its fmt or data chunk");
  if (![1, 0xfffe].includes(fmt.format) || fmt.bits !== 16) throw new Error(`need 16-bit PCM, not format ${fmt.format} at ${fmt.bits} bits`);
  const frames = Math.floor(data.length / (2 * fmt.ch));
  const channels = Array.from({ length: fmt.ch }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) for (let c = 0; c < fmt.ch; c++) channels[c][i] = data.readInt16LE((i * fmt.ch + c) * 2) / 32768;
  return { sr: fmt.sr, channels };
}

export const readWav = (file) => parseWav(readFileSync(file));

/** A second-order Butterworth filter (RBJ's cookbook), "hp" or "lp", at f0 Hz. */
export function biquad(x, sr, type, f0) {
  const w = (2 * Math.PI * f0) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2), a0 = 1 + al;
  const [b0, b1, b2] = type === "hp" ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2];
  const a1 = -2 * c, a2 = 1 - al;
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

/** The quack's band without the room: fourth-order high-pass at 150 Hz (wind, handling) and low-pass at 12 kHz. */
export function quackBand(x, sr) {
  const lp = Math.min(12000, sr * 0.45);
  return [["hp", 150], ["hp", 150], ["lp", lp], ["lp", lp]].reduce((y, [type, f]) => biquad(y, sr, type, f), x);
}

/**
 * The quacks in one channel, as { start, end, snr } in seconds and dB: runs of 20 ms windows (every 10 ms) that rise
 * 14 dB above the channel's quiet and last until they fall back within 7 dB of it. The quiet is its 10th-percentile
 * window, but never more than 60 dB under the loudest. Runs closer than 40 ms join; runs under 60 ms are dropped.
 */
export function findQuacks(x, sr) {
  const hop = Math.max(1, Math.floor(0.01 * sr)), win = Math.max(2, Math.floor(0.02 * sr));
  const env = [];
  for (let i = 0; i + win <= x.length; i += hop) {
    let e = 0;
    for (let k = 0; k < win; k++) e += x[i + k] ** 2;
    env.push(10 * Math.log10(e / win + 1e-14));
  }
  if (!env.length) return [];
  const loudest = Math.max(...env);
  const quiet = Math.max([...env].sort((a, b) => a - b)[Math.floor(env.length * 0.1)], loudest - 60);
  const runs = [];
  let from = -1;
  env.forEach((v, i) => {
    if (from < 0 && v > quiet + 14) from = i;
    else if (from >= 0 && v < quiet + 7) { runs.push([from, i]); from = -1; }
  });
  if (from >= 0) runs.push([from, env.length]);
  const joined = [];
  for (const r of runs) {
    const last = joined.at(-1);
    if (last && r[0] - last[1] < 4) last[1] = r[1];
    else joined.push([...r]);
  }
  return joined
    .filter(([a, z]) => z - a >= 5)
    .map(([a, z]) => ({ start: (a * hop) / sr, end: ((z - 1) * hop + win) / sr, snr: Math.max(...env.slice(a, z)) - quiet }));
}

/**
 * The cleanest quack in a recording: whole (not cut by either end of the file), alone (0.1 s clear on each side),
 * a quack's length (0.12 to 0.6 s), and furthest above its channel's quiet, searched channel by channel. Returned
 * band-filtered and normalised to a peak of 1, with 15 ms before it and 40 ms after, faded in and out.
 */
export function pickQuack({ sr, channels }) {
  const band = channels.map((x) => quackBand(x, sr));
  const total = channels[0].length / sr;
  let best = null;
  band.forEach((x, channel) => {
    const list = findQuacks(x, sr);
    list.forEach((q, k) => {
      const length = q.end - q.start;
      const alone = (list[k - 1]?.end ?? -Infinity) <= q.start - 0.1 && (list[k + 1]?.start ?? Infinity) >= q.end + 0.1;
      const whole = q.start >= 0.05 && q.end <= total - 0.05;
      if (alone && whole && length >= 0.12 && length <= 0.6 && (!best || q.snr > best.snr)) best = { ...q, channel, found: list.length };
    });
  });
  if (!best) throw new Error("no clean quack: none is 0.12 to 0.6 s long, alone, and whole inside the file");
  const x = band[best.channel];
  const a = Math.max(0, Math.floor((best.start - 0.015) * sr)), z = Math.min(x.length, Math.ceil((best.end + 0.04) * sr));
  const quack = x.slice(a, z);
  const fadeIn = Math.floor(0.005 * sr), fadeOut = Math.floor(0.04 * sr);
  let peak = 0;
  for (let i = 0; i < quack.length; i++) {
    if (i < fadeIn) quack[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeIn);
    const left = quack.length - 1 - i;
    if (left < fadeOut) quack[i] *= 0.5 - 0.5 * Math.cos((Math.PI * left) / fadeOut);
    peak = Math.max(peak, Math.abs(quack[i]));
  }
  for (let i = 0; i < quack.length; i++) quack[i] /= peak || 1;
  return { quack, sr, channel: best.channel, at: best.start, snr: best.snr, found: best.found };
}

/**
 * Mixes a picked quack into `buf` (at `outSr`) from `start` seconds, played `rate` times as fast, as a record would:
 * a higher note is faster and shorter, a lower one slower and longer. `hold` (seconds) cuts it off with a 50 ms fade,
 * so that slowed low notes stay short; `glide` bends it down as it plays (0.4: down to 60% of its speed by its end).
 */
export function playQuack(buf, outSr, sample, { start, rate, gain = 1, hold = null, glide = 0 }) {
  const { quack, sr } = sample;
  const step = rate * (sr / outSr);
  const at = Math.floor(start * outSr);
  const fade = Math.floor(0.05 * outSr);
  const stop = hold == null ? Infinity : Math.floor(hold * outSr) + fade;
  for (let i = 0, pos = 0; pos < quack.length - 1 && i < stop && at + i < buf.length; i++) {
    const j = Math.floor(pos), fr = pos - j;
    const v = quack[j] * (1 - fr) + quack[j + 1] * fr;
    const tail = stop - i <= fade ? (stop - i) / fade : 1;
    if (at + i >= 0) buf[at + i] += v * gain * tail;
    pos += step * (1 - glide * (pos / quack.length));
  }
}
