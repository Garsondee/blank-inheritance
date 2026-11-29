#!/usr/bin/env node
/**
 * Is the live server really serving what this tree deployed, and has anyone loaded the world since? (bi-cg4, 2026-10-31)
 *
 * A deploy checksums both sides when it pushes (sync-module.mjs), and the session-start line (deploy-status.mjs) is offline on
 * purpose, so neither looks at what Foundry itself answers. This does, with no login and no change: over the deploy's own SSH
 * connection it runs ONE fixed read-only script on the server that asks Foundry's status endpoint (from the server itself), hashes
 * the exact bytes Foundry serves for the files a feature depends on, and reads when the world's journal database was last
 * written and whether any journal file holds "The Codex". From that it can say what no deploy record can: Foundry serves the
 * identical files, and either a GM has loaded the world since the deploy (so the Codex was written, or was tried) or none has (so
 * it cannot exist yet, which is the only thing left to see in a real session).
 *
 * The script is vetted before it is sent (assertReadOnlyScript: a short allow-list of commands with their flags, nothing that can
 * write, move, delete, redirect or start anything) and carried by remote.mjs, the one file here allowed to touch the network.
 *
 * Usage: node tools/module-sync/live-probe.mjs
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FOUNDRY_PORT = 30000;
export const WORLD_ID = "blank-inheritance-kuuhaku-souzoku";
export const MODULE_ID = "blank-inheritance";
/** SHA-256 of nothing: what the script reports when Foundry did not answer for a file. */
export const EMPTY_SHA256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

/**
 * [the path Foundry serves under /modules/blank-inheritance/, the file in this tree it must be identical to]. A path that
 * starts with "/" is asked for from the server's root: another module's file, such as Stagecraft's.
 */
export const SERVED_FILES = Object.freeze([
  ["module.json", "module/blank-inheritance/module.json"],
  ["styles/bi-book.css", "module/blank-inheritance/styles/bi-book.css"],
  ["scripts/core/world-sync.mjs", "module/blank-inheritance/scripts/core/world-sync.mjs"],
  ["scripts/core/codex.mjs", "module/blank-inheritance/scripts/core/codex.mjs"],
  ["scripts/foundry/codex.mjs", "module/blank-inheritance/scripts/foundry/codex.mjs"],
  ["scripts/foundry/book.mjs", "module/blank-inheritance/scripts/foundry/book.mjs"],
  ["templates/book/book.hbs", "module/blank-inheritance/templates/book/book.hbs"],
  ["data/campaign/campaign/codex.json", "data/campaign/codex.json"],
  // Stagecraft's own assets reach the server since 2026-11-29 (deploy.mjs, stagecraftSources): the Luck Throw's list of sounds
  ["/modules/stagecraft/assets/luck/sounds.json", "module/stagecraft/assets/luck/sounds.json"],
].map((pair) => Object.freeze(pair)));

// ---- the script, and the vetting of it ----------------------------------------------------------------------------

/** The one script this tool sends. No double quotes (they would be re-quoted on the way through plink), one `echo LABEL $(pipeline)` per fact. */
export function buildProbeScript({ files = SERVED_FILES, port = FOUNDRY_PORT, dataRoot = "/home/ubuntu/foundrydata/Data", worldId = WORLD_ID, mapTiles = [] } = {}) {
  const base = `http://localhost:${port}`;
  const world = `${dataRoot}/worlds/${worldId}/data`;
  return [
    "set -f",
    "echo NOW $(date +%s)",
    `echo STATUS $(curl -s -m 5 ${base}/api/status | tr -d '\\n' | head -c 700)`,
    ...files.map(([served]) => `echo SERVED ${served} $(curl -s -m 10 ${served.startsWith("/") ? `${base}${served}` : `${base}/modules/${MODULE_ID}/${served}`} | sha256sum | head -c 64)`),
    ...mapTiles.map(({ path: served }) => `echo MAPTILE ${served} $(curl -s -m 60 ${base}/${served} | sha256sum | head -c 64)`),
    `echo WORLDS $(ls -1 ${dataRoot}/worlds 2>/dev/null | tr '\\n' ',')`,
    `echo WORLDWRITE $(find ${world} -maxdepth 2 -type f -printf '%T@\\n' 2>/dev/null | sort -rn | head -n 1)`,
    `echo JOURNALWRITE $(find ${world}/journal -maxdepth 1 -type f -printf '%T@\\n' 2>/dev/null | sort -rn | head -n 1)`,
    `echo CODEXHITS $(grep -r -l -a 'The Codex' ${world}/journal 2>/dev/null | wc -l)`,
  ].join("\n");
}

/** Per command: the flags it may carry. Anything else, or a command not listed, is refused. */
const ALLOWED = {
  date: { flags: [] },
  curl: { flags: ["-s", "-m"] },
  tr: { flags: ["-d"] },
  head: { flags: ["-c", "-n"] },
  sha256sum: { flags: [] },
  ls: { flags: ["-1"] },
  find: { flags: ["-maxdepth", "-type", "-printf"] },
  sort: { flags: ["-rn"] },
  grep: { flags: ["-r", "-l", "-a"] },
  wc: { flags: ["-l"] },
};

/** Words split on spaces, keeping a single-quoted piece together and dropping its quotes. */
function words(segment) {
  const out = [];
  let cur = "", quoted = false, any = false;
  for (const ch of segment) {
    if (ch === "'") { quoted = !quoted; any = true; continue; }
    if (ch === " " && !quoted) { if (any || cur) out.push(cur); cur = ""; any = false; continue; }
    cur += ch;
  }
  if (any || cur) out.push(cur);
  return out;
}

/** Throws unless every line is `set -f` or `echo LABEL [arg] $(a | b | c)` built only from the allow-list above. */
export function assertReadOnlyScript(script) {
  if (typeof script !== "string" || !script.trim()) throw new Error("an empty probe script");
  if (script.includes('"') || script.includes("`") || script.length > 6000) throw new Error("a probe script may hold no double quote or backtick, and stays short");
  for (const line of script.split("\n")) {
    if (line === "set -f") continue;
    const m = line.match(/^echo [A-Z]+(?: [A-Za-z0-9_./-]+)? \$\((.+)\)$/);
    if (!m) throw new Error(`not a read-only probe line: ${line.slice(0, 80)}`);
    const inner = m[1].replace(/ 2>\/dev\/null/g, "");
    if (/[;&<>$()\\]/.test(inner.replace(/'[^']*'/g, ""))) throw new Error(`a probe line may only pipe: ${line.slice(0, 80)}`);
    for (const segment of inner.split(" | ")) {
      const [cmd, ...args] = words(segment.trim());
      const rule = ALLOWED[cmd];
      if (!rule) throw new Error(`a probe may not run "${cmd}"`);
      let sawUrl = false;
      for (const a of args) {
        if (/^-/.test(a)) { if (!rule.flags.includes(a)) throw new Error(`"${cmd} ${a}" is not allowed in a probe`); continue; }
        if (cmd === "curl" && /^http:\/\/localhost:\d+\//.test(a)) sawUrl = true;
        if (cmd === "curl" && /^https?:\/\//.test(a) && !/^http:\/\/localhost:\d+\//.test(a)) throw new Error("a probe may only ask the server itself");
      }
      if (cmd === "curl" && !sawUrl) throw new Error("curl needs the server's own address");
    }
  }
  return true;
}

// ---- what comes back ----------------------------------------------------------------------------------------------

/** The script's stdout as facts: { now, status, served: Map(path -> sha), worlds, worldWrite, journalWrite, codexHits } (seconds since 1970 for times). */
export function parseProbeOutput(stdout) {
  const out = { now: null, status: null, served: new Map(), mapTiles: new Map(), worlds: [], worldWrite: null, journalWrite: null, codexHits: null };
  const num = (s) => { const n = Number(String(s).trim()); return Number.isFinite(n) && String(s).trim() !== "" ? n : null; };
  for (const raw of String(stdout).split("\n")) {
    const line = raw.replace(/\r$/, "");
    let m;
    if ((m = line.match(/^NOW (.*)$/))) out.now = num(m[1]);
    else if ((m = line.match(/^STATUS (.*)$/))) { try { out.status = JSON.parse(m[1]); } catch { out.status = null; } }
    else if ((m = line.match(/^SERVED (\S+) ([0-9a-f]{64})$/))) out.served.set(m[1], m[2]);
    else if ((m = line.match(/^MAPTILE (\S+) ([0-9a-f]{64})$/))) out.mapTiles.set(m[1], m[2]);
    else if ((m = line.match(/^WORLDS ?(.*)$/))) out.worlds = m[1].split(",").map((s) => s.trim()).filter(Boolean);
    else if ((m = line.match(/^WORLDWRITE ?(.*)$/))) out.worldWrite = num(m[1]);
    else if ((m = line.match(/^JOURNALWRITE ?(.*)$/))) out.journalWrite = num(m[1]);
    else if ((m = line.match(/^CODEXHITS ?(.*)$/))) out.codexHits = num(m[1]);
  }
  return out;
}

const iso = (seconds) => `${new Date(Math.round(seconds) * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;

/**
 * What the probe means, in plain lines. `local` maps each served path to this tree's SHA-256; `deployedAt` is the last deploy's ISO time.
 * Pure: nothing here touches the network or the disk.
 */
export function evaluateProbe(parsed, { local, deployedAt, files = SERVED_FILES, port = FOUNDRY_PORT, worldId = WORLD_ID, mapTiles = [] }) {
  const lines = [];
  const match = [], differ = [], silent = [];
  for (const [served] of files) {
    const got = parsed.served.get(served);
    if (!got || got === EMPTY_SHA256) silent.push(served);
    else if (got === local.get(served)) match.push(served);
    else differ.push(served);
  }
  const st = parsed.status;
  lines.push(st
    ? `Foundry answers on the server itself (port ${port}): ${st.world ? `world "${st.world}"` : "no world"} is ${st.active ? "active" : "not active"}, version ${st.version ?? "?"}, ${st.users ?? "?"} connected now.`
    : `Foundry did not answer on port ${port} from the server itself.`);
  lines.push(`${match.length} of ${files.length} files Foundry serves are byte-identical to this tree.`);
  if (differ.length) lines.push(`Served, but different from this tree: ${differ.join(", ")}.`);
  if (silent.length) lines.push(`Not served (Foundry did not answer for them): ${silent.join(", ")}.`);
  // The Campaign Map's quarter tiles (bi-s1l): the picture of record says which bytes the live scene should show.
  const tilesDiffer = [], tilesSilent = [];
  for (const { path: served, sha256: want } of mapTiles) {
    const got = parsed.mapTiles?.get(served);
    if (!got || got === EMPTY_SHA256) tilesSilent.push(served);
    else if (got !== want) tilesDiffer.push(served);
  }
  if (mapTiles.length) {
    lines.push(tilesDiffer.length || tilesSilent.length
      ? `The Campaign Map on the server is not the picture of record: ${[...tilesDiffer.map((t) => `${t} differs`), ...tilesSilent.map((t) => `${t} not served`)].join(", ")}. If she repainted a quarter, re-hash it in data/map/campaign-map.json.`
      : `The Campaign Map's ${mapTiles.length} quarter tiles on the server are the picture of record.`);
  }

  const deployedSec = deployedAt ? Date.parse(deployedAt) / 1000 : null;
  const world = { found: parsed.worldWrite !== null, writtenSinceDeploy: null, codexFound: parsed.codexHits !== null ? parsed.codexHits > 0 : null };
  if (!world.found) {
    lines.push(`The world "${worldId}" has no data folder on the server (worlds there: ${parsed.worlds.join(", ") || "none"}).`);
  } else {
    lines.push(`The world's database was last written ${iso(parsed.worldWrite)}${deployedSec ? `; the last deploy was ${iso(deployedSec)}` : ""}.`);
    if (parsed.journalWrite !== null && deployedSec) {
      world.writtenSinceDeploy = parsed.journalWrite > deployedSec;
      lines.push(world.writtenSinceDeploy
        ? `The world's journals have been written since the last deploy (${iso(parsed.journalWrite)}): a session has been in since.`
        : `The world's journals have not been written since the last deploy (last write ${iso(parsed.journalWrite)}): no GM session has saved a journal change since, so the Codex cannot be there yet. It is written the first time a GM loads the world.`);
    }
    lines.push(world.codexFound
      ? "A journal file holds \"The Codex\": it has been written in the live world."
      : "No journal file holds \"The Codex\" (looked for the title in the raw database files; a miss on its own would not prove it absent, because compacted tables can be compressed).");
  }
  const ok = Boolean(st) && differ.length === 0 && silent.length === 0 && tilesDiffer.length === 0 && tilesSilent.length === 0;
  return { lines, ok, match, differ, silent, world, tilesDiffer, tilesSilent };
}

// ---- the command ------------------------------------------------------------------------------------------------------

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** This tree's SHA-256 for each served path, as a Map. */
export function localHashes(repoRoot, files = SERVED_FILES) {
  return new Map(files.map(([served, local]) => [served, existsSync(path.join(repoRoot, local)) ? sha256(path.join(repoRoot, local)) : null]));
}

/** The served copies of the picture of record's parts (data/map/campaign-map.json image.parts[].served), as [{ path, sha256 }]. */
export function mapTilesOf(manifest) {
  return (manifest?.image?.parts ?? []).map((p) => p.served).filter((t) => t && /^[A-Za-z0-9_./-]+$/.test(t.path) && /^[0-9a-f]{64}$/.test(t.sha256));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const { DEFAULT_CONFIG, RECORD_PATH, REPO_ROOT } = await import("./deploy.mjs");
  const { runReadOnlyScript } = await import("./remote.mjs");
  const dataRoot = path.posix.dirname(path.posix.dirname(DEFAULT_CONFIG.moduleRemoteDir));
  const manifest = JSON.parse(readFileSync(path.join(REPO_ROOT, "data", "map", "campaign-map.json"), "utf8"));
  const mapTiles = mapTilesOf(manifest);
  const script = buildProbeScript({ dataRoot, mapTiles });
  assertReadOnlyScript(script);
  const record = existsSync(RECORD_PATH) ? JSON.parse(readFileSync(RECORD_PATH, "utf8")) : null;
  try {
    const stdout = await runReadOnlyScript({ script, keyPath: DEFAULT_CONFIG.keyPath, hostKey: DEFAULT_CONFIG.hostKey, remoteHost: DEFAULT_CONFIG.remoteHost });
    const report = evaluateProbe(parseProbeOutput(stdout), { local: localHashes(REPO_ROOT), deployedAt: record?.deployedAt ?? null, mapTiles });
    console.log(`Live probe (read-only; nothing on the server was changed). Last deploy from this machine: ${record?.deployedAt ?? "unknown"}.`);
    for (const l of report.lines) console.log(`  ${l}`);
    process.exitCode = report.ok ? 0 : 1;
  } catch (err) {
    console.log(`Live probe: the server could not be reached (${String(err.message || err).split("\n")[0]}).`);
    process.exitCode = 2;
  }
}
