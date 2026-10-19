// The probes behind the five lights: git, the deploy record, the auto-sync watcher, her Scene Runner edits and the board's
// backup. Each is quick and local; the one that would need the server (her edits) reads what the last pull recorded.
import fs from "node:fs";
import path from "node:path";

import { daysBetween, localIsoNow } from "../core/time.mjs";

export async function readGit({ run, root }) {
  const status = await run("git", ["status", "--porcelain"], { cwd: root, timeoutMs: 15_000 });
  if (status.code !== 0) return { available: false };
  const uncommitted = status.stdout.split("\n").filter(Boolean).length;
  const counts = await run("git", ["rev-list", "--left-right", "--count", "@{u}...HEAD"], { cwd: root, timeoutMs: 8_000 });
  let behind = 0;
  let ahead = 0;
  let hasUpstream = counts.code === 0;
  if (hasUpstream) [behind, ahead] = counts.stdout.trim().split(/\s+/).map(Number);
  const last = await run("git", ["log", "-1", "--format=%cI|%cr|%s"], { cwd: root, timeoutMs: 8_000 });
  const [iso, rel] = last.stdout.trim().split("|");
  const branch = (await run("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, timeoutMs: 5_000 })).stdout.trim();
  return {
    available: true,
    uncommitted,
    ahead: hasUpstream ? ahead : 0,
    behind: hasUpstream ? behind : 0,
    hasUpstream,
    branch,
    lastCommitDays: iso ? Math.max(0, daysBetween(iso, localIsoNow())) : null,
    lastCommitText: rel || null,
  };
}

export async function readDeploy({ run, root }) {
  const r = await run("node", ["tools/module-sync/deploy-status.mjs"], { cwd: root, timeoutMs: 20_000 });
  const line = r.stdout.split("\n").find((l) => l.startsWith("Foundry server")) || "";
  if (!line) return null;
  return { upToDate: /up to date/i.test(line), text: line.replace(/^Foundry server:?\s*/i, "").replace(/^is /, "").replace(/\s*The auto-sync watcher[\s\S]*$/, "").trim() };
}

export async function readAutosync({ run, root }) {
  const r = await run("node", ["tools/module-sync/autosync.mjs", "status"], { cwd: root, timeoutMs: 10_000 });
  const line = r.stdout.split("\n").find((l) => l.startsWith("Auto-sync")) || "";
  if (!line) return null;
  return { running: !/not running/i.test(line), paused: /PAUSED/.test(line), failed: /FAILED/.test(line), pending: /changes waiting/.test(line), text: line };
}

/** Her Scene Runner edits: how many harvested records the ledger has not merged, any clash, and when the server was last asked. */
export function readEdits(root, now = Date.now()) {
  const read = (file) => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      return null;
    }
  };
  const state = read(path.join(root, "tools", "scene-edits", ".state.json")) || {};
  const ledger = read(path.join(root, "data", "campaign", "scene-edits.json")) || { entries: {} };
  let records = [];
  try {
    records = fs.readdirSync(path.join(root, "harvest", "scene-edits")).filter((f) => f.endsWith(".json"));
  } catch {
    /* no harvest folder yet: nothing has come home */
  }
  const entries = Object.values(ledger.entries || {});
  const clashes = entries.filter((e) => e && (e.state === "clash" || e.clash)).length;
  const merged = new Set(Object.keys(ledger.entries || {}));
  const waiting = records.filter((f) => !merged.has(f.replace(/\.json$/, ""))).length;
  const ageH = typeof state.lastPullAt === "number" ? Math.round((now - state.lastPullAt) / 3_600_000) : null;
  const stale = ageH === null || ageH > 36 || state.lastPullOk === false;
  return {
    waiting,
    clashes,
    lastPullHours: ageH,
    ok: !stale,
    text: stale ? (ageH === null ? "The server has never been asked for your edits from this machine." : `The server was last asked for your edits ${ageH} hours ago${state.lastPullOk === false ? " and did not answer" : ""}.`) : `Nothing of yours is waiting, and nothing has been overwritten (the server was asked ${ageH} h ago).`,
  };
}

/** Whether the board has an off-machine backup: the decision card closed. */
export function readBackup(cards) {
  const card = cards.find((c) => /backed up off this machine|board is backed up/i.test(c.title || ""));
  return { decided: Boolean(card && card.status === "closed"), cardId: card?.id ?? null };
}
