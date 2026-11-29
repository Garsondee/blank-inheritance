// The Luck Throw wheel's sound cues (design/stagecraft/luck.md section 4; card "Luck Throw sounds", 29 November 2026).
// Ingram's wheel is "a gag for the players", with "fun pachinko style noises". Every cue is cut from a real recording
// she approved ("Yes, all 14", 29 November), kept as downloaded in third-party/audio/luck-throw/ and credited in
// CREDITS.md. Nothing here is synthesised: the tool only cuts, layers, fades, re-pitches slightly and sets loudness.
//
//   node tools/audio-sketches/luck-throw.mjs [out dir]     (default module/stagecraft/assets/luck)
//   node tools/audio-sketches/luck-throw.mjs --music <out dir>   (the music loop, luck-music.ogg, alone)
//
// Writes one Ogg Opus file per cue, and with the default out dir, sounds.json ("<cue>": "<file>"). ffmpeg runs on
// the CPU only. The plan (CUES, cueGraph, gainFor) is pure and tested in test/audio-sketches/luck-throw.test.mjs.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SOURCE_DIR = "third-party/audio/luck-throw";
export const OUT_DIR = "module/stagecraft/assets/luck";
/** No cue's sample peak goes past this before encoding. */
export const PEAK_CAP_DB = -3;

/** The fourteen recordings, by short name: file, page, author, licence. */
export const SOURCES = Object.freeze({
  snare: { file: "px-84943-snare-roll.mp3", page: "https://pixabay.com/sound-effects/musical-snare-roll-84943/", title: "Snare roll", author: "lucianodato (via freesound_community)", licence: "Pixabay Content License" },
  kazoo: { file: "px-83382-two-kazoo-fanfare.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-075667-two-kazoo-fanfarewav-83382/", title: "075667_Two Kazoo Fanfare", author: "pel2na (via freesound_community)", licence: "Pixabay Content License" },
  reel: { file: "bsb-1435-fishing-reel-fast.wav", page: "https://bigsoundbank.com/fishing-reel-fast-s1435.html", title: "Fishing reel, fast", author: "Joseph SARDIN", licence: "CC0" },
  handbrake: { file: "bsb-3100-handbrake-activated-1.wav", page: "https://bigsoundbank.com/handbrake-activated-1-s3100.html", title: "Handbrake, activated #1", author: "Joseph SARDIN & Axeline T.", licence: "CC0" },
  whoosh: { file: "bsb-1795-whoosh-3.wav", page: "https://bigsoundbank.com/whoosh-3-s1795.html", title: "Whoosh #3", author: "Joseph SARDIN", licence: "CC0" },
  balls: { file: "px-64207-steel-balls-cardboard-box.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-038801-steel-balls-dropping-into-cardboard-boxwav-64207/", title: "038801_Steel Balls Dropping Into Cardboard Box", author: "Ted_Erski (via freesound_community)", licence: "Pixabay Content License" },
  sticks: { file: "bsb-1489-drumsticks-2.wav", page: "https://bigsoundbank.com/drumsticks-2-s1489.html", title: "Drumsticks #2", author: "Joseph SARDIN", licence: "CC0" },
  payout: { file: "px-81725-slot-machine-payout.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-slot-machine-payout-81725/", title: "slot machine payout", author: "jack126guy (via freesound_community)", licence: "Pixabay Content License" },
  bell: { file: "bsb-0479-counter-bell-1.wav", page: "https://bigsoundbank.com/counter-bell-s0479.html", title: "Counter bell #1", author: "Joseph SARDIN", licence: "CC0" },
  boing: { file: "px-103346-boing-spring-mouth-harp.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-boing-spring-mouth-harp-04-20-13-4-103346/", title: "Boing Spring Mouth harp 04-20-13 4", author: "pan14 (via freesound_community)", licence: "Pixabay Content License" },
  trombone: { file: "px-6347-wah-wah-sad-trombone.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-wah-wah-sad-trombone-6347/", title: "wah wah sad trombone", author: "kirbydx (via freesound_community)", licence: "Pixabay Content License" },
  swanee: { file: "px-42035-swanee-whistle-down.mp3", page: "https://pixabay.com/sound-effects/film-special-effects-fx-swanee-whistle-down-42035/", title: "FX swanee whistle down", author: "v0idation (via freesound_community)", licence: "Pixabay Content License" },
  crash: { file: "px-107031-crash-pots-and-pans.mp3", page: "https://pixabay.com/sound-effects/household-crash-pots-and-pans-107031/", title: "Crash (Pots and Pans)", author: "Henrythetrain (via freesound_community)", licence: "Pixabay Content License" },
  curtain: { file: "bsb-0399-tent-or-curtain-shower.wav", page: "https://bigsoundbank.com/tent-or-curtain-shower-s0399.html", title: "Tent or curtain shower", author: "Joseph SARDIN", licence: "CC0" }
});

/**
 * Each cue: its layers ({ src, from, to, at, rate, gainDb }: seconds cut from the source, where it sits in the cue,
 * a small speed change that moves the pitch, its level against the others), the fades, an optional tempo change
 * (pitch kept), and how its loudness is set. Cut points were read from each source's envelope (29 November).
 * `level`: "lufs" sets the loudest 400 ms to `target` LUFS; "peak" sets the sample peak to `target` dBFS (the
 * shortest cues, whose loudness a 400 ms window cannot measure fairly).
 */
const TICKS = [[0.83, 1], [0.955, 1.045], [1.09, 0.965], [1.24, 1.08]];
export const CUES = Object.freeze({
  "luck-curtain": { layers: [{ src: "snare", from: 0, to: 1.45 }], fadeOut: 0.08, level: "lufs", target: -14, about: "A real snare roll building to its accent as the screen goes black." },
  "luck-reveal": { layers: [{ src: "kazoo", from: 0.1, to: 2.56 }], fadeIn: 0.01, fadeOut: 0.06, level: "lufs", target: -14, about: "Two real kazoos playing a fanfare as the wheel fades in. No brass ta-da was a real recording." },
  ...Object.fromEntries(TICKS.map(([from, rate], i) => [`luck-tick-${i + 1}`, { layers: [{ src: "reel", from: from - 0.004, to: from + 0.046, rate }], fadeIn: 0.002, fadeOut: 0.018, level: "peak", target: -12, about: `One click of a fishing reel's ratchet, ${rate === 1 ? "as recorded" : `${rate > 1 ? "a shade higher" : "a shade lower"}`}: the peg striking the flapper.` }])),
  "luck-grab": { layers: [{ src: "handbrake", from: 0.38, to: 0.62 }], fadeIn: 0.005, fadeOut: 0.06, level: "peak", target: -6, about: "A ratchet catching (a car's handbrake) as the player takes hold." },
  "luck-throw": { layers: [{ src: "whoosh", from: 0.05, to: 0.8 }], fadeOut: 0.1, level: "lufs", target: -16, about: "A rope swung through the air." },
  "luck-rattle": { layers: [{ src: "balls", from: 12.7, to: 15.2 }], loop: 0.3, level: "lufs", target: -16, about: "Steel balls dropping into a box, cut into a 2.2 s seamless loop." },
  "luck-stop": { layers: [{ src: "sticks", from: 0.485, to: 0.72 }], fadeOut: 0.04, level: "peak", target: -6, about: "Two wooden drumsticks struck once: the wheel settling." },
  "luck-jackpot": { layers: [{ src: "bell", from: 0, to: 0.7, gainDb: -2 }, { src: "payout", from: 0, to: 2.7, at: 0.12 }], fadeOut: 0.35, level: "lufs", target: -14, about: "A desk bell, then a real slot machine paying out coins." },
  "luck-yes": { layers: [{ src: "bell", from: 0, to: 1.6 }], fadeOut: 0.4, level: "lufs", target: -15, about: "One ding of a hotel counter bell, ringing out." },
  "luck-wild": { layers: [{ src: "boing", from: 0, to: 1.38 }], fadeOut: 0.08, level: "lufs", target: -14, about: "A jaw harp's boing." },
  "luck-no": { layers: [{ src: "trombone", from: 0.15, to: 5.0 }], tempo: 1.55, fadeOut: 0.12, level: "lufs", target: -15, about: "A real trombone's wah-wah-wah-waaah, played 1.55 times as fast (its pitch kept) to fit about 3 s." },
  "luck-disaster": { layers: [{ src: "swanee", from: 0, to: 1.12 }, { src: "crash", from: 0.42, to: 2.05, at: 1.0 }], fadeOut: 0.25, level: "lufs", target: -14, about: "A swanee whistle sliding down into a crash of pots and pans." },
  "luck-close": { layers: [{ src: "curtain", from: 22.95, to: 23.45 }], fadeIn: 0.02, fadeOut: 0.12, level: "lufs", target: -18, about: "Fingers brushing a shower curtain: a soft swish as the wheel leaves." }
});

/** The cues the wheel plays, from design/stagecraft/luck.md section 4, in its own order. */
export function cuesInDesign(md) {
  const sec = md.split(/^## 4\. Sounds/m)[1]?.split(/^## /m)[0] ?? "";
  const ids = [];
  for (const m of sec.matchAll(/`(luck-[a-z]+(?:-\d)?)`(?: to `-(\d)`)?/g)) {
    if (m[2]) for (let i = Number(m[1].match(/(\d)$/)[1]); i <= Number(m[2]); i++) ids.push(m[1].replace(/\d$/, String(i)));
    else ids.push(m[1]);
  }
  return ids;
}

/** A cue's length in seconds once cut, layered and re-timed. */
export function cueLength(cue) {
  const end = Math.max(...cue.layers.map((l) => (l.at ?? 0) + (l.to - l.from) / (l.rate ?? 1)));
  const timed = end / (cue.tempo ?? 1);
  return cue.loop ? timed - cue.loop : timed;
}

/**
 * The ffmpeg -filter_complex graph for a cue, at unity gain: each layer cut, re-pitched, placed and mixed; then
 * the tempo, the loop fold or the fades. Inputs are the layers' sources, in order. The output label is [out].
 */
export function cueGraph(cue, sr = 48000) {
  const parts = cue.layers.map((l, i) => {
    const chain = [`atrim=start=${l.from}:end=${l.to}`, "asetpts=PTS-STARTPTS", `aresample=${sr}`, "aformat=sample_fmts=flt:channel_layouts=mono"];
    if (l.rate && l.rate !== 1) chain.push(`asetrate=${Math.round(sr * l.rate)}`, `aresample=${sr}`);
    if (l.gainDb) chain.push(`volume=${l.gainDb}dB`);
    if (l.at) chain.push(`adelay=${Math.round(l.at * 1000)}`);
    return `[${i}:a]${chain.join(",")}[l${i}]`;
  });
  const mixed = cue.layers.length > 1 ? `${cue.layers.map((_, i) => `[l${i}]`).join("")}amix=inputs=${cue.layers.length}:duration=longest:normalize=0[m]` : null;
  let label = mixed ? "[m]" : "[l0]";
  const graph = [...parts, ...(mixed ? [mixed] : [])];
  const after = [];
  if (cue.tempo && cue.tempo !== 1) after.push(`atempo=${cue.tempo}`);
  if (cue.loop) {
    // A seamless loop: the first `loop` seconds cross-faded (equal power) under the last, so the end runs into the start.
    const f = cue.loop;
    graph.push(`${label}${after.length ? after.join(",") + "," : ""}asplit=2[la][lb]`);
    graph.push(`[la]atrim=start=${f},asetpts=PTS-STARTPTS[body]`, `[lb]atrim=end=${f},asetpts=PTS-STARTPTS[head]`);
    graph.push(`[body][head]acrossfade=d=${f}:c1=qsin:c2=qsin[out]`);
    return graph.join(";");
  }
  const len = cueLength(cue);
  if (cue.fadeIn) after.push(`afade=t=in:d=${cue.fadeIn}`);
  if (cue.fadeOut) after.push(`afade=t=out:st=${Math.max(0, len - cue.fadeOut).toFixed(4)}:d=${cue.fadeOut}`);
  graph.push(`${label}${after.length ? after.join(",") : "anull"}[out]`);
  return graph.join(";");
}

/**
 * The gain that sets a cue's level, from its measured loudest 400 ms (LUFS) and its sample peak (dBFS). Peaks may
 * not pass PEAK_CAP_DB (-3 dBFS: Opus adds up to 2.6 dB of overshoot on these, and the ceiling is -1 dBTP). A
 * peaky cue (a bell's strike, a snare's accent) may take up to MAX_LIMIT_DB of limiting to reach its level, as the
 * house pipeline allows (planGain); past that it plays quieter than its target. Returns { gainDb, limit }.
 */
export const MAX_LIMIT_DB = 4;
export function gainFor(cue, { maxMomentaryLufs, peakDb }) {
  const wanted = cue.level === "peak" ? cue.target - peakDb : cue.target - maxMomentaryLufs;
  const free = PEAK_CAP_DB - peakDb;
  const gainDb = Math.round(Math.min(wanted, free + MAX_LIMIT_DB) * 10) / 10;
  return { gainDb, limit: gainDb > free + 0.05 };
}

/**
 * The music under the wheel: Ingram's own pick (29 November 2026, "slowly fade in quietly the music I've
 * downloaded"), Kevin MacLeod's "Winner Winner", CC BY 3.0. A seamless loop of the opening 44 bars: the beat is an
 * exact 0.6 s grid from 0.03 s (100 bpm, a 2.4 s bar), and bar 44, at 105.63 s, is where the opening comes round
 * again (its two bars match the first two at 0.986, the best of every bar line). The loop's last `crossfade`
 * seconds are the track's own continuation past bar 44, faded over its first, so the join is the music itself.
 * At a music level under the effects (-22 LUFS integrated, against the cues' -14 to -16); the wheel fades it in.
 */
export const MUSIC = Object.freeze({
  file: "Kevin MacLeod - Winner Winner.mp3",
  out: "luck-music.ogg",
  title: "Winner Winner",
  author: "Kevin MacLeod",
  album: "Oddities",
  page: "https://freemusicarchive.org/music/Kevin_MacLeod/Oddities/Winner_Winner/",
  licence: "CC BY 3.0",
  licenceUrl: "https://creativecommons.org/licenses/by/3.0/",
  from: 0.03,
  bar: 2.4,
  bars: 44,
  crossfade: 0.05,
  targetLufs: -22
});

/** The loop's length in seconds: whole bars. */
export const musicLength = (m = MUSIC) => m.bars * m.bar;

/** The ffmpeg graph for the music loop, at unity gain: [out] is exactly `bars` bars, its end flowing into its start. */
export function musicGraph(m = MUSIC, sr = 48000) {
  const end = m.from + musicLength(m);
  const f = m.crossfade;
  return [
    `[0:a]aresample=${sr},aformat=sample_fmts=flt:channel_layouts=stereo,asplit=2[a][b]`,
    // The body runs from `f` past the start to `f` past bar 44; its last `f` seconds are the continuation.
    `[a]atrim=start=${(m.from + f).toFixed(4)}:end=${(end + f).toFixed(4)},asetpts=PTS-STARTPTS[body]`,
    `[b]atrim=start=${m.from.toFixed(4)}:end=${(m.from + f).toFixed(4)},asetpts=PTS-STARTPTS[head]`,
    `[body][head]acrossfade=d=${f}:c1=qsin:c2=qsin[out]`
  ].join(";");
}

const ffmpegDir = () => process.env.BI_FFMPEG_DIR ?? path.join(process.env.USERPROFILE ?? "", "tools", "ffmpeg-master-latest-win64-gpl", "bin");
const bin = (name) => path.join(ffmpegDir(), process.platform === "win32" ? `${name}.exe` : name);

/** ffmpeg's ebur128 report for a file: it writes its log to stderr. */
function report(file) {
  return spawnSync(bin("ffmpeg"), ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=sample:framelog=info", "-f", "null", "-"], { encoding: "utf8" }).stderr;
}

/**
 * sounds.json after a build: the entries this build wrote, merged over what was there, so that building the cues
 * keeps the music's entry and building the music keeps the cues'. Its "_" note stays first.
 */
export function mergeSounds(prev, entries) {
  const { _: note, ...rest } = prev ?? {};
  return { ...(note === undefined ? {} : { _: note }), ...rest, ...entries };
}

function writeSounds(out, entries) {
  if (path.resolve(out) !== path.resolve(OUT_DIR)) return;
  const json = path.join(out, "sounds.json");
  writeFileSync(json, JSON.stringify(mergeSounds(JSON.parse(readFileSync(json, "utf8")), entries), null, 2) + "\n");
  console.log(`wrote ${json}`);
}

/** Writes luck-music.ogg into `out`: the loop, set to its level, Ogg Opus at the house music rate (160k). */
function buildMusic(out) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "bi-luck-music-"));
  const raw = path.join(tmp, "music.wav");
  execFileSync(bin("ffmpeg"), ["-v", "error", "-y", "-i", path.join(SOURCE_DIR, MUSIC.file), "-filter_complex", musicGraph(), "-map", "[out]", "-c:a", "pcm_f32le", raw]);
  const stderr = report(raw);
  const integrated = Number(stderr.match(/I:\s*(-?[\d.]+)\s*LUFS/g)?.pop()?.match(/-?[\d.]+/)[0]);
  const peak = Number(stderr.match(/Peak:\s*(-?[\d.]+)\s*dBFS/)?.[1] ?? 0);
  const gain = Math.round(Math.min(MUSIC.targetLufs - integrated, PEAK_CAP_DB - peak) * 10) / 10;
  execFileSync(bin("ffmpeg"), ["-v", "error", "-y", "-i", raw, "-af", `volume=${gain}dB`, "-c:a", "libopus", "-b:a", "160k", "-ar", "48000", "-map_metadata", "-1", "-bitexact", path.join(out, MUSIC.out)]);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`${MUSIC.out}: ${musicLength().toFixed(2)} s, ${MUSIC.bars} bars, measured ${integrated} LUFS, gain ${gain} dB`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv[2] === "--music") {
  const out = process.argv[3];
  if (!out) throw new Error("usage: luck-throw.mjs --music <out dir>");
  mkdirSync(out, { recursive: true });
  buildMusic(out);
  writeSounds(out, { "luck-music": MUSIC.out });
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? OUT_DIR;
  mkdirSync(out, { recursive: true });
  const tmp = mkdtempSync(path.join(os.tmpdir(), "bi-luck-"));
  const map = {};
  for (const [id, cue] of Object.entries(CUES)) {
    const inputs = cue.layers.flatMap((l) => ["-i", path.join(SOURCE_DIR, SOURCES[l.src].file)]);
    const raw = path.join(tmp, `${id}.wav`);
    execFileSync(bin("ffmpeg"), ["-v", "error", "-y", ...inputs, "-filter_complex", cueGraph(cue), "-map", "[out]", "-c:a", "pcm_f32le", raw]);
    // The loudest momentary (400 ms) value and the sample peak, from ffmpeg's report.
    const stderr = report(raw);
    const moments = [...stderr.matchAll(/M:\s*(-?[\d.]+|-inf)/g)].map((m) => Number(m[1])).filter(Number.isFinite);
    const peakMatch = stderr.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
    const { gainDb: gain, limit } = gainFor(cue, { maxMomentaryLufs: Math.max(...moments, -70), peakDb: peakMatch ? Number(peakMatch[1]) : 0 });
    const file = `${id}.ogg`;
    const chain = [`volume=${gain}dB`, ...(limit ? [`alimiter=limit=${(10 ** (PEAK_CAP_DB / 20)).toFixed(4)}:attack=2:release=40:level=false:latency=true`] : [])];
    execFileSync(bin("ffmpeg"), ["-v", "error", "-y", "-i", raw, "-af", chain.join(","), "-c:a", "libopus", "-b:a", "96k", "-ar", "48000", "-map_metadata", "-1", "-bitexact", path.join(out, file)]);
    map[id] = file;
    console.log(`${file}: ${cueLength(cue).toFixed(2)} s, gain ${gain} dB${limit ? ", limited" : ""}`);
  }
  rmSync(tmp, { recursive: true, force: true });
  writeSounds(out, map);
}

