/**
 * Sample-accurate offline mixing of decoded stem buffers against the shared bar grid (core/music-transport.mjs) and a
 * compiled gain timeline (core/timeline.mjs). Pure: plain Float32Array PCM in, one Float32Array out — no files, no
 * ffmpeg, no Web Audio. render.mjs is the only place that touches a process or the filesystem.
 */

import { iterationsInWindow } from "../../../module/blank-inheritance/scripts/core/music-transport.mjs";

/** The default ramp at every gain change (design/dynamic-music.md's own "10ms edges so nothing clicks" rule). */
export const DEFAULT_EDGE_SEC = 0.01;

/**
 * A stem's own gain over the whole timeline, as one sample-rate-length array: flat within each segment, a short
 * linear ramp centred on every boundary where the level actually changes (a boundary where it doesn't is free).
 */
export function buildEnvelope(segments, durationSec, sampleRate, { edgeSec = DEFAULT_EDGE_SEC } = {}) {
  const n = Math.max(0, Math.round(durationSec * sampleRate));
  const env = new Float32Array(n);
  for (const seg of segments ?? []) {
    const a = Math.max(0, Math.round(seg.fromSec * sampleRate));
    const b = Math.min(n, Math.round(seg.toSec * sampleRate));
    for (let i = a; i < b; i++) env[i] = seg.level;
  }
  const edgeSamples = Math.max(1, Math.round(edgeSec * sampleRate));
  const list = segments ?? [];
  for (let k = 1; k < list.length; k++) {
    const before = list[k - 1].level;
    const after = list[k].level;
    if (before === after) continue;
    const boundary = Math.round(list[k].fromSec * sampleRate);
    const a = Math.max(0, boundary - edgeSamples);
    const b = Math.min(n, boundary + edgeSamples);
    for (let i = a; i < b; i++) env[i] = before + (after - before) * (i - a) / Math.max(1, b - a);
  }
  return env;
}

/**
 * Mix every stem into one interleaved output buffer. `stems` is `{ [fileName]: { pcm, bars, gainTimeline } }`: `pcm`
 * is that stem's decoded, interleaved PCM at `sampleRate`/`channels`; `bars` is its own loop length (a stem with no
 * bar count — a one-shot, a full mix — is skipped: it is not something this engine loops); `gainTimeline` is
 * `timeline.mjs#compileGainTimeline`'s own per-stem segment list. `setGain` is the ONE linear gain for the whole set
 * (never per stem — see music-sets.mjs's own note on why).
 */
export function mixStems({ stems, setGain = 1, bpm, sampleRate = 48000, channels = 2, durationSec }) {
  const totalFrames = Math.max(0, Math.round(durationSec * sampleRate));
  const out = new Float32Array(totalFrames * channels);
  for (const stem of Object.values(stems ?? {})) {
    if (!stem?.pcm || !Number.isFinite(stem.bars)) continue;
    const envelope = buildEnvelope(stem.gainTimeline, durationSec, sampleRate);
    const loopFrames = Math.floor(stem.pcm.length / channels);
    if (loopFrames <= 0) continue;
    for (const it of iterationsInWindow(0, bpm, stem.bars, 0, durationSec)) {
      const startFrame = Math.round(it.when * sampleRate);
      for (let i = 0; i < loopFrames; i++) {
        const outFrame = startFrame + i;
        if (outFrame < 0 || outFrame >= totalFrames) continue;
        const g = setGain * envelope[outFrame];
        if (g === 0) continue;
        const outIdx = outFrame * channels;
        const inIdx = i * channels;
        for (let c = 0; c < channels; c++) out[outIdx + c] += stem.pcm[inIdx + c] * g;
      }
    }
  }
  return out;
}

/** The highest absolute sample in a buffer — how close the mix came to clipping before any limiting. */
export function peakOf(buffer) {
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) { const a = Math.abs(buffer[i]); if (a > peak) peak = a; }
  return peak;
}

/** A hard safety clamp to [-1, 1] — not a real limiter, just the floor under which a demo render is never cut up the hard way by whatever consumes it next. Returns how many samples it actually touched. */
export function clamp(buffer) {
  let touched = 0;
  for (let i = 0; i < buffer.length; i++) {
    if (buffer[i] > 1) { buffer[i] = 1; touched++; }
    else if (buffer[i] < -1) { buffer[i] = -1; touched++; }
  }
  return touched;
}
