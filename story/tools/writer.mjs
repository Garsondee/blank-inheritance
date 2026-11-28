#!/usr/bin/env node
/**
 * The prose writer (C159, Ingram, 28 November 2026): an agent researches a scene and writes a job; this tool packages
 * it, sends it to a writer through the Claude API (her API credits, outside Claude Code), and keeps every round. The
 * agent then checks the draft for secrets and issues, and either fixes it or sends it back with notes.
 *
 *   node story/tools/writer.mjs pack   <job.md>                 build the package; print its size and the cost of a round
 *   node story/tools/writer.mjs write  <job.md> [--dry-run]     send the next round (round 2 on carries round 1's draft and notes)
 *          [--model id] [--effort low|medium|high|xhigh|max] [--max-tokens n]
 *   node story/tools/writer.mjs status <job.md>                 every round: its words per block, its stop, its cost
 *
 * A job is a folder (reviews/writer/<name>/) holding job.md: a --- block of settings, then the agent's research.
 *   title:       what is being written
 *   target:      how long, in words and blocks (the writer is told that coming in under it is the failure)
 *   depth:       DEPTH.md headings to include whole, separated by " | " (each must be unique in DEPTH.md)
 *   people:      ids for `plot.mjs brief` (whole histories, secrets included: use sparingly, prefer the job's own notes)
 *   files:       other files to include whole, comma-separated, from the repository's root
 *   private:     names never sent, with what replaces them: "Steve = the gnoll's player; ..." (her own name always is)
 *   model, effort, max tokens: the defaults below unless a job sets them
 * Round n lives in round-<n>/: package.md, request.json (no texts, no key), draft.md, thinking.md, response.json.
 * The checker's notes for round n go in round-<n>/notes.md; the next `write` sends the draft and those notes back.
 *
 * The key: never typed by an agent and never printed. In order: the BI_WRITER_API_KEY environment variable, then the
 * file ~/.blank-inheritance/anthropic-api-key.txt, then the SDK's own (ANTHROPIC_API_KEY or an `ant auth login`
 * profile). A separate name keeps Claude Code itself from picking an API key up from the environment.
 * The SDK (@anthropic-ai/sdk) is loaded only to send, so `pack`, `--dry-run` and the tests run without it.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..");
export const BRIEF_FILE = "story/WRITER.md";
export const BRIEF_HEADING = "## The brief";

/** Dollars per million tokens (the claude-api reference, cached 2026-11-03). A cache write costs 1.25x input. */
export const MODELS = Object.freeze({
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
});
export const DEFAULT_MODEL = "claude-opus-5-5";
export const EFFORTS = Object.freeze(["low", "medium", "high", "xhigh", "max"]);
export const DEFAULT_EFFORT = "high";
/** A non-streaming request stays well inside the SDK's ten minutes at this size. */
export const DEFAULT_MAX_TOKENS = 20000;
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";
export const KEY_ENV = "BI_WRITER_API_KEY";
export const KEY_FILE = path.join(".blank-inheritance", "anthropic-api-key.txt");
/** Names that never leave this machine, whatever a job says (the privacy rule: no personal details to outside services). */
export const ALWAYS_PRIVATE = Object.freeze([["Ingram Blakelock", "the GM"], ["Blakelock", "the GM"], ["Ingram", "the GM"]]);
export const NOTES_HEADING = "Notes for the checker";

const lf = (s) => String(s).replace(/\r\n?/g, "\n");
const splitList = (v, sep) => (v ? v.split(sep).map((s) => s.trim()).filter(Boolean) : []);

/** The writer's brief: everything after "## The brief" in story/WRITER.md. */
export function briefFrom(text) {
  const lines = lf(text).split("\n");
  const at = lines.findIndex((l) => l.trim() === BRIEF_HEADING);
  if (at < 0) throw new Error(`${BRIEF_FILE} has no "${BRIEF_HEADING}" line: the tool sends what follows it`);
  const brief = lines.slice(at + 1).join("\n").trim();
  if (!brief) throw new Error(`${BRIEF_FILE}: nothing follows "${BRIEF_HEADING}"`);
  return brief;
}

/** "Steve = the gnoll's player; Ann = the ferry's player" → [["Steve", "the gnoll's player"], ...] */
export function parsePrivate(value, file = "job.md") {
  return splitList(value, ";").map((pair) => {
    const i = pair.indexOf("=");
    if (i < 1) throw new Error(`${file}: private "${pair}" is not "name = what replaces it"`);
    return [pair.slice(0, i).trim(), pair.slice(i + 1).trim()];
  });
}

/** A job file: its settings and the agent's research below them. */
export function parseJob(text, file = "job.md") {
  const m = lf(text).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: a job starts with a --- block of settings and ends it with ---`);
  const front = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const i = line.indexOf(":");
    if (i < 1) throw new Error(`${file}: "${line}" is not "key: value"`);
    const key = line.slice(0, i).trim().toLowerCase();
    if (key in front) throw new Error(`${file}: "${key}" is set twice`);
    front[key] = line.slice(i + 1).trim();
  }
  const known = new Set(["title", "target", "depth", "people", "files", "private", "model", "effort", "max tokens"]);
  for (const key of Object.keys(front)) if (!known.has(key)) throw new Error(`${file}: unknown setting "${key}" (${[...known].join(", ")})`);
  const job = {
    title: front.title || null,
    target: front.target || null,
    depth: splitList(front.depth, " | "),
    people: splitList(front.people, ","),
    files: splitList(front.files, ","),
    private: parsePrivate(front.private, file),
    model: front.model || DEFAULT_MODEL,
    effort: front.effort || DEFAULT_EFFORT,
    maxTokens: front["max tokens"] ? Number(front["max tokens"]) : DEFAULT_MAX_TOKENS,
    body: m[2].trim(),
  };
  if (!job.title) throw new Error(`${file}: a job needs a title`);
  if (!job.target) throw new Error(`${file}: a job needs a target (how long, in words and blocks)`);
  if (!job.body) throw new Error(`${file}: below the settings goes the research: the task, the blocks, what must never be told`);
  checkSettings(job, file);
  return job;
}

export function checkSettings(job, file = "job.md") {
  if (!MODELS[job.model]) throw new Error(`${file}: model "${job.model}" is not one of ${Object.keys(MODELS).join(", ")}`);
  if (!EFFORTS.includes(job.effort)) throw new Error(`${file}: effort "${job.effort}" is not one of ${EFFORTS.join(", ")}`);
  if (!Number.isInteger(job.maxTokens) || job.maxTokens < 1000 || job.maxTokens > DEFAULT_MAX_TOKENS) {
    throw new Error(`${file}: max tokens must be a whole number from 1000 to ${DEFAULT_MAX_TOKENS} (a bigger reply needs streaming, which this tool does not do yet)`);
  }
}

/** One section of a markdown file: its heading line, down to the next heading of the same level or higher. */
export function extractSection(markdown, heading, file = "DEPTH.md") {
  const lines = lf(markdown).split("\n");
  const hits = [];
  lines.forEach((l, i) => {
    const h = l.match(/^(#{1,6})\s+(.*?)\s*$/);
    if (h && h[2] === heading.trim()) hits.push({ i, level: h[1].length });
  });
  if (hits.length === 0) throw new Error(`${file} has no heading "${heading}"`);
  if (hits.length > 1) throw new Error(`${file} has the heading "${heading}" ${hits.length} times (lines ${hits.map((h) => h.i + 1).join(", ")}): name a unique one`);
  const { i, level } = hits[0];
  let end = lines.length;
  for (let j = i + 1; j < lines.length; j++) {
    const h = lines[j].match(/^(#{1,6})\s/);
    if (h && h[1].length <= level) { end = j; break; }
  }
  return lines.slice(i, end).join("\n").trim();
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every private name replaced, whole words only; the longest names first, so "Ingram Blakelock" goes before "Ingram". */
export function redact(text, pairs = []) {
  const all = [...pairs, ...ALWAYS_PRIVATE].sort((a, b) => b[0].length - a[0].length);
  let out = text;
  for (const [name, label] of all) out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(name)}(?![\\p{L}\\p{N}])`, "gu"), label);
  return out;
}

/** The names a package still holds after redaction (should be none): a last check before anything is sent. */
export function leftoverNames(text, pairs = []) {
  return [...pairs, ...ALWAYS_PRIVATE].map(([name]) => name).filter((name) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(name)}(?![\\p{L}\\p{N}])`, "u").test(text));
}

/**
 * The package: the length, the agent's research, then the plot document's sections, the people, the reference files.
 * `sources` = { depth: DEPTH.md's text, people: plot.mjs brief's output, files: { path: text } }.
 */
export function buildPackage(job, sources) {
  const parts = [`# The package: ${job.title}`, `## The length to aim for\n\n${job.target}`, job.body];
  for (const heading of job.depth) parts.push(`## From the plot document\n\n${extractSection(sources.depth ?? "", heading)}`);
  if (job.people.length) parts.push(`## The people, from the plot's ledger\n\n${String(sources.people ?? "").trim()}`);
  for (const f of job.files) {
    if (sources.files?.[f] === undefined) throw new Error(`the job names ${f}, which was not read`);
    parts.push(`## Reference: ${f}\n\n${lf(sources.files[f]).trim()}`);
  }
  return redact(parts.join("\n\n"), job.private) + "\n";
}

export const ROUND_ONE = "Write the passages this package asks for, at full length, each under its own heading, then your notes for the checker, as your brief says.";
export const roundAgain = (n) => `This is round ${n}. Above are your draft from round ${n - 1} and the checker's notes on it. Write every passage again, whole: keep what was good, change what the notes ask, and keep to the length. Then your notes for the checker, saying what you did about each of theirs.`;

/** The request body for one round (the SDK's beta messages.create: server-side fallback on a refusal). */
export function buildRequest({ model = DEFAULT_MODEL, effort = DEFAULT_EFFORT, maxTokens = DEFAULT_MAX_TOKENS, brief, packageText, round = 1, previousDraft = null, checkerNotes = null }) {
  if (!brief) throw new Error("no brief");
  if (!packageText) throw new Error("no package");
  const content = [{ type: "text", text: packageText, cache_control: { type: "ephemeral" } }];
  if (round > 1) {
    if (!previousDraft) throw new Error(`round ${round} needs round ${round - 1}'s draft.md`);
    content.push({ type: "text", text: `## Your draft from round ${round - 1}\n\n${previousDraft.trim()}` });
    content.push({ type: "text", text: `## The checker's notes on it\n\n${checkerNotes?.trim() || "None were written: make it better on your own reading."}` });
  }
  content.push({ type: "text", text: round === 1 ? ROUND_ONE : roundAgain(round) });
  return {
    model,
    max_tokens: maxTokens,
    system: [{ type: "text", text: brief, cache_control: { type: "ephemeral" } }],
    thinking: { type: "adaptive", display: "summarized" },
    output_config: { effort },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    messages: [{ role: "user", content }],
  };
}

/** What request.json keeps: the settings and the sizes, never the texts (they are in package.md and WRITER.md). */
export function requestRecord(params, round) {
  const chars = params.messages[0].content.reduce((n, b) => n + b.text.length, 0) + params.system[0].text.length;
  return { round, model: params.model, max_tokens: params.max_tokens, effort: params.output_config.effort, betas: params.betas, fallbacks: params.fallbacks, chars, estimated_input_tokens: estimateTokens(chars) };
}

export const estimateTokens = (chars) => Math.ceil(Number(chars) / 4);

/** Dollars for a usage block, at the model's prices. */
export function costOf(usage = {}, model = DEFAULT_MODEL) {
  const p = MODELS[model] ?? MODELS[DEFAULT_MODEL];
  const per = (n, price) => ((n ?? 0) * price) / 1e6;
  return per(usage.input_tokens, p.input) + per(usage.cache_creation_input_tokens, p.input * 1.25) + per(usage.cache_read_input_tokens, p.cacheRead) + per(usage.output_tokens, p.output);
}

/** What one round will cost, roughly: the input at full price and a guess at the output (thinking included). */
export function estimateRound(chars, model = DEFAULT_MODEL, outputTokens = 12000) {
  return costOf({ input_tokens: estimateTokens(chars), output_tokens: outputTokens }, model);
}

/** Where the key comes from, in order; null when none is set (the SDK then tries its own). Never logged. */
export function resolveApiKey({ env = process.env, home = os.homedir(), read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null) } = {}) {
  const fromEnv = env[KEY_ENV]?.trim();
  if (fromEnv) return { key: fromEnv, from: `the ${KEY_ENV} environment variable` };
  const file = path.join(home, KEY_FILE);
  const fromFile = read(file)?.trim();
  if (fromFile) return { key: fromFile, from: file };
  return { key: null, from: null };
}

/** The draft's text blocks (a fallback block, a thinking block and the like are not prose). */
export const textOf = (content = []) => content.filter((b) => b.type === "text").map((b) => b.text).join("\n\n").trim();
export const thinkingOf = (content = []) => content.filter((b) => b.type === "thinking" && b.thinking).map((b) => b.thinking).join("\n\n").trim();

/** Words in each "## " block of a draft, the checker's notes left out. */
export function blockWords(draft) {
  const out = [];
  let current = null;
  for (const line of lf(draft).split("\n")) {
    const h = line.match(/^##\s+(.*?)\s*$/);
    if (h) { current = h[1] === NOTES_HEADING ? null : { id: h[1], words: 0 }; if (current) out.push(current); continue; }
    if (current) current.words += line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  }
  return out;
}

/** The rounds in a job folder: [{ n, dir, hasDraft }], in order. */
export function roundsIn(jobDir, list = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []), exists = fs.existsSync) {
  return list(jobDir).map((name) => name.match(/^round-(\d+)$/)).filter(Boolean)
    .map((m) => ({ n: Number(m[1]), dir: path.join(jobDir, m[0]) }))
    .map((r) => ({ ...r, hasDraft: exists(path.join(r.dir, "draft.md")) }))
    .sort((a, b) => a.n - b.n);
}

/** The next round's number: one past the last round that has a draft. */
export const nextRound = (rounds) => (rounds.filter((r) => r.hasDraft).at(-1)?.n ?? 0) + 1;

/* ----------------------------------------------------------------------------------------------- the command line */

export const USAGE = `The prose writer (story/WRITER.md is its brief; a job is reviews/writer/<name>/job.md).
  node story/tools/writer.mjs pack   <job.md>               build the package; its size and the cost of a round
  node story/tools/writer.mjs write  <job.md> [--dry-run]   send the next round [--model id] [--effort level] [--max-tokens n]
  node story/tools/writer.mjs status <job.md>               every round: words per block, stop, cost`;

const readRepo = (rel) => fs.readFileSync(path.join(REPO, rel), "utf8");

function sourcesFor(job) {
  const depth = job.depth.length ? readRepo("story/DEPTH.md") : "";
  const people = job.people.length
    ? execFileSync(process.execPath, [path.join(REPO, "story/tools/plot.mjs"), "brief", ...job.people], { cwd: path.join(REPO, "story"), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    : "";
  const files = Object.fromEntries(job.files.map((f) => [f, readRepo(f)]));
  return { depth, people, files };
}

function loadJob(jobPath) {
  const file = path.resolve(jobPath);
  const job = parseJob(fs.readFileSync(file, "utf8"), path.relative(REPO, file));
  return { job, dir: path.dirname(file), rel: path.relative(REPO, file) };
}

function flag(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function send(params, keyInfo) {
  let Anthropic;
  try {
    ({ default: Anthropic } = await import("@anthropic-ai/sdk"));
  } catch {
    throw new Error("The Anthropic SDK is not installed here: `npm install @anthropic-ai/sdk` (it needs Ingram's yes: it is a download).");
  }
  const client = keyInfo.key ? new Anthropic({ apiKey: keyInfo.key }) : new Anthropic();
  return client.beta.messages.create(params);
}

async function main(argv) {
  const [command, jobPath, ...rest] = argv;
  if (!command || !jobPath || !["pack", "write", "status"].includes(command)) {
    console.log(USAGE);
    return 1;
  }
  const { job, dir, rel } = loadJob(jobPath);
  const rounds = roundsIn(dir);

  if (command === "status") {
    console.log(`${job.title} (${rel})`);
    if (!rounds.length) console.log("  no rounds yet");
    for (const r of rounds) {
      const resp = fs.existsSync(path.join(r.dir, "response.json")) ? JSON.parse(fs.readFileSync(path.join(r.dir, "response.json"), "utf8")) : null;
      const words = r.hasDraft ? blockWords(fs.readFileSync(path.join(r.dir, "draft.md"), "utf8")) : [];
      const notes = fs.existsSync(path.join(r.dir, "notes.md")) ? "checked" : "not checked";
      console.log(`  round ${r.n}: ${r.hasDraft ? `${words.reduce((n, b) => n + b.words, 0)} words in ${words.length} blocks, ${notes}` : "no draft"}${resp ? `; ${resp.served_by}, stop ${resp.stop_reason}, $${resp.cost_usd.toFixed(2)}` : ""}`);
      for (const b of words) console.log(`      ${b.id}: ${b.words}`);
    }
    return 0;
  }

  const brief = briefFrom(readRepo(BRIEF_FILE));
  const packageText = buildPackage(job, sourcesFor(job));
  const leftover = leftoverNames(packageText, job.private);
  if (leftover.length) throw new Error(`the package still holds private names (${leftover.join(", ")}): nothing was sent`);

  if (command === "pack") {
    const n = nextRound(rounds);
    const out = path.join(dir, `round-${n}`);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, "package.md"), packageText);
    const chars = packageText.length + brief.length;
    console.log(`Packed round ${n}: ${path.relative(REPO, path.join(out, "package.md"))}`);
    console.log(`  about ${estimateTokens(chars).toLocaleString("en-GB")} tokens in; a round costs roughly $${estimateRound(chars, job.model).toFixed(2)} on ${job.model}.`);
    return 0;
  }

  // write
  const model = flag(rest, "--model") ?? job.model;
  const effort = flag(rest, "--effort") ?? job.effort;
  const maxTokens = flag(rest, "--max-tokens") ? Number(flag(rest, "--max-tokens")) : job.maxTokens;
  checkSettings({ model, effort, maxTokens }, rel);
  const n = nextRound(rounds);
  const prev = n > 1 ? path.join(dir, `round-${n - 1}`) : null;
  const params = buildRequest({
    model, effort, maxTokens, brief, packageText, round: n,
    previousDraft: prev ? fs.readFileSync(path.join(prev, "draft.md"), "utf8") : null,
    checkerNotes: prev && fs.existsSync(path.join(prev, "notes.md")) ? fs.readFileSync(path.join(prev, "notes.md"), "utf8") : null,
  });
  const out = path.join(dir, `round-${n}`);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "package.md"), packageText);
  const record = requestRecord(params, n);
  fs.writeFileSync(path.join(out, "request.json"), JSON.stringify(record, null, 2) + "\n");
  if (rest.includes("--dry-run")) {
    console.log(`Dry run, round ${n}: nothing sent. ${record.estimated_input_tokens.toLocaleString("en-GB")} tokens in, roughly $${estimateRound(record.chars, model).toFixed(2)} on ${model}.`);
    return 0;
  }
  const keyInfo = resolveApiKey();
  console.log(`Round ${n}: sending to ${model} at ${effort} effort (key from ${keyInfo.from ?? "the SDK's own settings"}). A round can take a few minutes.`);
  const response = await send(params, keyInfo);
  const draft = textOf(response.content);
  fs.writeFileSync(path.join(out, "draft.md"), draft + "\n");
  const thinking = thinkingOf(response.content);
  if (thinking) fs.writeFileSync(path.join(out, "thinking.md"), thinking + "\n");
  const served = response.model ?? model;
  const summary = {
    id: response.id, served_by: served, stop_reason: response.stop_reason, stop_details: response.stop_details ?? null,
    usage: response.usage, cost_usd: costOf(response.usage, served), at: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(out, "response.json"), JSON.stringify(summary, null, 2) + "\n");
  const words = blockWords(draft);
  console.log(`  ${summary.stop_reason}; ${words.reduce((s, b) => s + b.words, 0)} words in ${words.length} blocks; $${summary.cost_usd.toFixed(2)}. Draft: ${path.relative(REPO, path.join(out, "draft.md"))}`);
  if (response.stop_reason === "max_tokens") console.log("  It ran out of room before it finished: raise max tokens (up to 20000) or lower the effort, and write again.");
  if (response.stop_reason === "refusal") console.log(`  The writer declined (${response.stop_details?.category ?? "no category"}); the fallback declined too. Read the package for what tripped it.`);
  console.log(`  Next: read it against the package (facts, secrets, the ear), write round-${n}/notes.md, then fix it yourself or run write again.`);
  return 0;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((err) => {
    console.error(`writer: ${err.message}`);
    process.exitCode = 1;
  });
}
