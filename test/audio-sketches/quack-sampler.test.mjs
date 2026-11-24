// The real-duck sampler (tools/audio-sketches/quack-sampler.mjs) behind the Kamo-ya quack song's --sample (Ingram,
// 24 November 2026). Each trap it was built around is set here on purpose, in synthetic recordings: a louder thump of
// wind beside the quack, two channels whose mix cancels the duck, and a quack padded with exact digital silence like
// her own Pixabay clip. Then the replay (speed, hold, glide), and the song script end to end.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { findQuacks, parseWav, pickQuack, playQuack, quackBand } from "../../tools/audio-sketches/quack-sampler.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SR = 48000;

/** Seeded white noise (mulberry32), so every run hears the same. */
function noise(seed, n, level) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    out[i] = ((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1) * level;
  }
  return out;
}

/** Adds a quack-like call to x at `at` s: harmonics of `f0` under a formant near 1.5 kHz, `peak` high, `dur` long. */
function addQuack(x, at, dur, peak, f0 = 280) {
  const a = Math.floor(at * SR), n = Math.floor(dur * SR);
  const seg = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let h = 1; h * f0 < 6000; h++) s += ((0.15 + Math.exp(-(((h * f0 - 1500) / 600) ** 2))) * Math.sin((2 * Math.PI * h * f0 * i) / SR)) / h ** 0.5;
    seg[i] = s * Math.sin((Math.PI * i) / n);
    top = Math.max(top, Math.abs(seg[i]));
  }
  for (let i = 0; i < n; i++) x[a + i] += (seg[i] / top) * peak;
}

/** Adds a smooth low thump to x (50 Hz under a Hann envelope): wind on the microphone. */
function addThump(x, at, dur, peak) {
  const a = Math.floor(at * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n; i++) x[a + i] += peak * Math.sin((2 * Math.PI * 50 * i) / SR) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
}

/** When the loudest 20 ms window of x begins, in seconds. */
function loudestAt(x) {
  const win = 0.02 * SR;
  let best = -1, at = 0;
  for (let i = 0; i + win <= x.length; i += win / 2) {
    let e = 0;
    for (let k = 0; k < win; k++) e += x[i + k] ** 2;
    if (e > best) { best = e; at = i / SR; }
  }
  return at;
}

const peakOf = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** A 16-bit (or other) PCM WAV of `frames`, each an array of one value per channel. */
function wav(bits, frames, sr = SR) {
  const ch = frames[0].length, bytes = bits / 8;
  const data = Buffer.alloc(frames.length * ch * bytes);
  if (bits === 16) frames.forEach((f, i) => f.forEach((v, c) => data.writeInt16LE(v, (i * ch + c) * 2)));
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * ch * bytes, 28); h.writeUInt16LE(ch * bytes, 32); h.writeUInt16LE(bits, 34);
  h.write("data", 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

test("the quack is found, not the louder thump of wind beside it", () => {
  const x = noise(1, 2 * SR, 0.002);
  addThump(x, 0.4, 0.15, 0.9);
  addQuack(x, 1.2, 0.3, 0.3);
  assert.ok(Math.abs(loudestAt(x) - 0.45) < 0.1, "the trap is real: unfiltered, the loudest moment is the thump");
  const got = pickQuack({ sr: SR, channels: [x] });
  assert.ok(Math.abs(got.at - 1.2) < 0.03, `picked ${got.at.toFixed(3)} s, not the quack at 1.2 s`);
  const length = got.quack.length / SR;
  assert.ok(Math.abs(length - (0.3 + 0.055)) < 0.05, `the quack came out ${length.toFixed(3)} s long`);
  assert.equal(peakOf(got.quack), 1, "normalised to a peak of 1");
});

test("a quack is taken from one channel, never from a mix that cancels it", () => {
  const left = noise(2, 2 * SR, 0.002), right = noise(3, 2 * SR, 0.006);
  const call = new Float32Array(2 * SR);
  addQuack(call, 1.0, 0.3, 0.3);
  for (let i = 0; i < call.length; i++) { left[i] += call[i]; right[i] -= call[i]; } // out of step: opposite at this pitch
  const mix = left.map((v, i) => (v + right[i]) / 2);
  assert.equal(findQuacks(quackBand(mix, SR), SR).length, 0, "the trap is real: the mix holds no quack at all");
  const got = pickQuack({ sr: SR, channels: [left, right] });
  assert.equal(got.channel, 0, "the channel with less noise");
  assert.ok(Math.abs(got.at - 1.0) < 0.03, `picked ${got.at.toFixed(3)} s`);
});

test("digital silence around one quack, like Ingram's clip: a whisper 85 dB under it is not a second quack", () => {
  const x = new Float32Array(Math.floor(1.368 * SR));
  addQuack(x, 0.37, 0.37, 0.38);
  const hum = Math.floor(1.0 * SR);
  for (let i = 0; i < 0.25 * SR; i++) x[hum + i] += 2e-5 * Math.sin((2 * Math.PI * 300 * i) / SR);
  const got = pickQuack({ sr: SR, channels: [x, x.slice()] });
  assert.equal(got.found, 1, "measured from exact zeros, every threshold falls to -126 dB and the whisper counts");
  assert.equal(got.channel, 0, "identical channels: the first");
  assert.ok(Math.abs(got.at - 0.37) < 0.02, `picked ${got.at.toFixed(3)} s`);
  const length = got.quack.length / SR;
  assert.ok(length > 0.37 && length < 0.37 + 0.09, `the quack came out ${length.toFixed(3)} s long`);
});

test("no clean quack is an error that says why", () => {
  const x = noise(4, SR, 0.002);
  addQuack(x, 0.01, 0.3, 0.3); // cut by the start of the file
  assert.throws(() => pickQuack({ sr: SR, channels: [x] }), /no clean quack/);
});

test("parseWav reads 16-bit PCM channel by channel, and refuses anything else", () => {
  const { sr, channels } = parseWav(wav(16, [[0, 1000], [16384, -1000], [-32768, 32767]]));
  assert.equal(sr, SR);
  assert.equal(channels.length, 2);
  assert.deepEqual([...channels[0]], [0, 0.5, -1]);
  assert.deepEqual([...channels[1]], [1000 / 32768, -1000 / 32768, 32767 / 32768]);
  assert.throws(() => parseWav(wav(24, [[0, 0]])), /16-bit PCM/);
  assert.throws(() => parseWav(Buffer.from("not a wave at all")), /not a WAV/);
});

test("playQuack: faster is shorter, slower is longer, a hold cuts it with a fade, a glide draws it out", () => {
  const sample = { quack: new Float32Array(4800).fill(1), sr: SR }; // a tenth of a second
  const sounded = (opts, outSr = SR) => {
    const buf = new Float32Array(outSr);
    playQuack(buf, outSr, sample, { start: 0.1, gain: 0.5, ...opts });
    let first = -1, count = 0;
    buf.forEach((v, i) => { if (v !== 0) { if (first < 0) first = i; count++; } });
    return { first, count, buf };
  };
  const plain = sounded({ rate: 1 });
  assert.equal(plain.first, 4800, "starts at its time");
  assert.equal(plain.count, 4799);
  assert.equal(plain.buf[5000], 0.5, "at its gain");
  assert.equal(sounded({ rate: 2 }).count, 2400, "an octave up: half as long");
  assert.equal(sounded({ rate: 0.5 }).count, 9598, "an octave down: twice as long");
  assert.equal(sounded({ rate: 1 }, 24000).count, 2400, "the same tenth of a second at another rate");
  const held = sounded({ rate: 0.5, hold: 0.02 });
  assert.equal(held.count, 960 + 2400, "held 20 ms, then a 50 ms fade");
  assert.equal(held.buf[4800 + 960], 0.5, "full until the fade begins");
  assert.ok(held.buf[4800 + 3359] < 0.001, "and nearly silent at its end");
  const glided = sounded({ rate: 1, glide: 0.5 }).count;
  assert.ok(glided > 6500 && glided < 6800, `a glide of 0.5 slows it to about 1.39 times as long (${glided})`);
});

test("the song renders from a sampled duck: sixty seconds of 48 kHz mono, the song, then exact silence", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "bi-quack-"));
  try {
    const duck = noise(5, 2 * SR, 0.001);
    addQuack(duck, 0.8, 0.3, 0.5);
    writeFileSync(path.join(dir, "duck.wav"), wav(16, Array.from(duck, (v) => [Math.round(v * 32767)])));
    const out = path.join(dir, "song.wav");
    const said = execFileSync(process.execPath, ["tools/audio-sketches/quack-song.mjs", out, "--sample", path.join(dir, "duck.wav")], { cwd: root, encoding: "utf8" });
    const at = Number(said.match(/the real quack: the only one in channel 1, at ([\d.]+) s/)?.[1]);
    assert.ok(Math.abs(at - 0.8) < 0.03, `the script reports the quack it took (${said.split("\n")[0]})`);
    const { sr, channels } = parseWav(readFileSync(out));
    assert.equal(sr, 48000);
    assert.equal(channels.length, 1);
    assert.equal(channels[0].length, 60 * 48000, "exactly a minute, so it loops once a minute");
    const song = channels[0];
    assert.ok(peakOf(song.subarray(0, 0.2 * SR)) > 0.1, "the first quack sounds at once");
    assert.equal(peakOf(song.subarray(32 * SR)), 0, "silence from 32 s to the loop");
    const top = peakOf(song);
    assert.ok(top > 0.7 && top < 0.76, `limited gently, peak ${top.toFixed(3)}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
