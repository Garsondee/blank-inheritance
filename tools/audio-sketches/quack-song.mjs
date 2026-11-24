// The Kamo-ya quack song (Ingram, 24 November 2026): "JUST QUACKS at different pitches in something approaching a
// song format", played by a Fey illusion once a minute, day and night. The tune is our own, in F major at 132 bpm.
// The file is exactly sixty seconds: about thirty-one seconds of song, then silence, so it loops once a minute.
//
//   node tools/audio-sketches/quack-song.mjs [out.wav]                      every quack synthesised, 22.05 kHz
//   node tools/audio-sketches/quack-song.mjs [out.wav] --sample duck.wav    a real duck sings it, 48 kHz
//
// The sampled song is a made sound: by default it is written to audio/in-tray/made/kamo-ya-quack-song.wav, where the
// audio pipeline takes it in (tools/audio-pipeline/core/made.mjs), with how it was made recorded on its decision in
// data/audio/review.json. It is held out of the shipped library until Ingram confirms it by ear.
//
// Synthesised, a quack is a falling nasal buzz with a 'k' at the front, its noise from a seeded generator, so the same
// file comes out every time. Sampled (Ingram asked for "a real duck noise" and sent her own, Pixabay's "Duck Quack" by
// iedurodrigues: see CREDITS.md), the cleanest quack in the recording is found (quack-sampler.mjs) and replayed
// faster for higher notes and slower for lower ones, as a record would; at its own speed it sings the tune's A. The
// sampled bass plays an octave up, since a quack slowed past half speed stops sounding like a duck.
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pickQuack, playQuack, readWav } from "./quack-sampler.mjs";

const args = process.argv.slice(2);
const sampleAt = args.indexOf("--sample");
const SAMPLE_PATH = sampleAt >= 0 ? args[sampleAt + 1] : null;
if (sampleAt >= 0 && !SAMPLE_PATH) throw new Error("--sample needs a 16-bit PCM WAV of a duck");
const positional = args.filter((_, i) => sampleAt < 0 || (i !== sampleAt && i !== sampleAt + 1));
// A real recording keeps the project's own rate (Ogg Opus at 48 kHz, design/audio-system.md); the synthetic quack needs no more than 22.05.
const SR = SAMPLE_PATH ? 48000 : 22050;
const SAMPLE = SAMPLE_PATH ? pickQuack(readWav(SAMPLE_PATH)) : null;
if (SAMPLE) {
  console.log(
    `the real quack: ${SAMPLE.found > 1 ? `the cleanest of ${SAMPLE.found}` : "the only one"} in channel ${SAMPLE.channel + 1}, ` +
      `at ${SAMPLE.at.toFixed(2)} s, ${(SAMPLE.quack.length / SAMPLE.sr).toFixed(2)} s long, ${SAMPLE.snr.toFixed(0)} dB above its quiet`,
  );
}

const LENGTH_S = 60;
const BPM = 132;
const BEAT = 60 / BPM;

// mulberry32, seeded: the same rasp every run
let seed = 0x6b616d6f; // "kamo"
const rand = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const N = { F2: 41, G2: 43, Bb2: 46, C3: 48, D3: 50, E3: 52, F3: 53, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, D5: 74, E5: 76, F5: 77 };
const OWN_SPEED = "A4"; // the note the real duck sings unaltered: the middle of the tune, so it is never pushed far

// A duck's nasal voice: two formant peaks over a buzzy harmonic series.
const formant = (x) => 0.22 + Math.exp(-(((x - 1100) / 360) ** 2)) + 0.75 * Math.exp(-(((x - 2600) / 480) ** 2));

/**
 * One quack into `buf` at `start` seconds: `f` Hz, `dur` seconds, `gain`, how far its pitch falls, and whether it is
 * the song's last. A real quack falls by itself, so when sampled only the last note's long fall is added, and only
 * the last note rings to its natural end.
 */
function quack(buf, start, f, dur, gain, fall = 0.16, last = false) {
  if (SAMPLE) {
    const rate = f / hz(N[OWN_SPEED]);
    return playQuack(buf, SR, SAMPLE, { start, rate, gain, hold: last ? null : Math.max(dur, 0.26), glide: last ? fall : 0 });
  }
  const n = Math.floor(dur * SR);
  const at = Math.floor(start * SR);
  const raspPhase = rand() * Math.PI * 2;
  const seg = new Float32Array(n);
  let phase = 0;
  let peak = 1e-9;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const u = i / n;
    const f0 = f * (1.07 - fall * u); // the falling "quaaack"
    phase += (2 * Math.PI * f0) / SR;
    let s = 0;
    for (let h = 1; h * f0 < 5200; h++) s += (formant(h * f0) / h ** 0.85) * Math.sin(h * phase);
    s *= 1 + 0.42 * Math.sin(2 * Math.PI * 47 * t + raspPhase); // the rasp
    s += (rand() * 2 - 1) * 0.08; // breath
    if (t < 0.012) s += (rand() * 2 - 1) * 1.6 * (1 - t / 0.012); // the 'k' at the front
    const attack = Math.min(1, t / 0.008);
    const decay = Math.exp(-t / (dur * 0.5));
    const release = Math.min(1, (n - i) / (0.015 * SR));
    seg[i] = s * attack * decay * release;
    peak = Math.max(peak, Math.abs(seg[i]));
  }
  for (let i = 0; i < n && at + i < buf.length; i++) buf[at + i] += (seg[i] / peak) * gain;
}

// The tune: bars of four beats, each [beat, note, beats long]. Original, and nothing it should sound like.
const melody = [
  /* intro       */ [[0, "C5", 1], [1, "F5", 1]],
  /* A           */ [[0, "F4", 1], [1, "A4", 1], [2, "C5", 1], [3, "A4", 1]], [[0, "F4", 1], [1, "G4", 1], [2, "A4", 2]],
  /* A'          */ [[0, "G4", 1], [1, "A4", 1], [2, "Bb4", 1], [3, "G4", 1]], [[0, "E4", 1], [1, "F4", 1], [2, "G4", 2]],
  /* A, higher   */ [[0, "F4", 1], [1, "A4", 1], [2, "C5", 1], [3, "F5", 1]], [[0, "E5", 1], [1, "D5", 1], [2, "C5", 2]],
  /* cadence     */ [[0, "A4", 1], [1, "Bb4", 1], [2, "G4", 1], [3, "E4", 1]], [[0, "F4", 3]],
  /* bridge      */ [[0, "D5", 1], [1, "D5", 1], [2, "C5", 1], [3, "A4", 1]], [[0, "Bb4", 1], [1, "Bb4", 1], [2, "A4", 1], [3, "F4", 1]],
  /*             */ [[0, "G4", 1], [1, "A4", 1], [2, "Bb4", 1], [3, "C5", 1]], [[0, "D5", 2], [2, "C5", 2]],
  /* A, again    */ [[0, "F4", 1], [1, "A4", 1], [2, "C5", 1], [3, "A4", 1]], [[0, "F4", 1], [1, "G4", 1], [2, "A4", 2]],
  /* ending      */ [[0, "Bb4", 1], [1, "A4", 1], [2, "G4", 1], [3, "E4", 1]], [[0, "F5", 0.5], [0.5, "F5", 0.5], [1, "F5", 1], [2, "F4", 2, "last"]],
];
// The oom-pah underneath: root on beat one, the fifth on beat three, in low bass quacks.
const chords = [null, "F", "C", "C", "C", "F", "C", ["Bb", "C"], "F", "Bb", "F", "C", "C", "F", "C", ["Bb", "C"], "F"];
const BASS = { F: ["F3", "C3"], C: ["C3", "G2"], Bb: ["Bb2", "F3"] };
const BASS_UP = SAMPLE ? 2 : 1; // the sampled bass an octave up (see the top)

const buf = new Float32Array(LENGTH_S * SR);
melody.forEach((bar, b) => {
  for (const [beat, note, beats, last] of bar) {
    const start = (b * 4 + beat) * BEAT;
    const dur = last ? 1.1 : Math.min(0.62, 0.2 + beats * 0.13);
    quack(buf, start, hz(N[note]), dur, last ? 0.75 : 0.62, last ? 0.42 : 0.16, Boolean(last));
  }
  const c = chords[b];
  if (!c) return;
  const [first, second] = Array.isArray(c) ? [BASS[c[0]][0], BASS[c[1]][0]] : BASS[c];
  quack(buf, (b * 4) * BEAT, hz(N[first]) * BASS_UP, 0.17, 0.34, 0.1);
  quack(buf, (b * 4 + 2) * BEAT, hz(N[second]) * BASS_UP, 0.17, 0.3, 0.1);
});

// Gentle limiting, then 16-bit PCM.
let peak = 0;
for (const v of buf) peak = Math.max(peak, Math.abs(v));
const scale = 0.89 / Math.max(peak, 1e-9);
const pcm = Buffer.alloc(buf.length * 2);
for (let i = 0; i < buf.length; i++) pcm.writeInt16LE(Math.round(Math.tanh(buf[i] * scale * 1.1) * 32000), i * 2);
const header = Buffer.alloc(44);
header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
header.writeUInt32LE(SR, 24); header.writeUInt32LE(SR * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
header.write("data", 36); header.writeUInt32LE(pcm.length, 40);

const out = positional[0] ?? (SAMPLE ? "audio/in-tray/made/kamo-ya-quack-song.wav" : "reviews/plot-2.0/sketches/kamo-ya-quack-song.wav");
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([header, pcm]));
const songEnd = (melody.length * 4) * BEAT;
console.log(`wrote ${out}: ${LENGTH_S} s (the song ${songEnd.toFixed(1)} s, then silence), ${SR} Hz mono, ${((44 + pcm.length) / 1e6).toFixed(1)} MB`);
