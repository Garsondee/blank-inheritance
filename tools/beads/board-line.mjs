// The launch board in a few lines, for the SessionStart hook (tools/beads/board.mjs explains what it checks).
//
//   node tools/beads/board-line.mjs          the short report
//   node tools/beads/board-line.mjs --full   every card behind each warning
//
// Never fails a session start: without bd, or with no board, it says so in one line and exits 0.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { boardReport } from "./board.mjs";

// It reads the cards alone. Until 26 November 2026 it also loaded the old story model of canon/ (tools/story/lib.mjs), to
// check cards against canon's plan and facts; the canon cut (D189) took that out (board.mjs says what took its place).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** bd's own executable: the machine install named in the setup notes, else whatever PATH finds. */
function bdPath() {
  const local = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "beads", "bd.exe");
  return local && fs.existsSync(local) ? local : "bd";
}

function bdJson(...args) {
  const out = execFileSync(bdPath(), [...args, "--json"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(out.replace(/^\u{FEFF}/u, "") || "[]");
}

try {
  const cards = bdJson("list", "--all", "--limit", "0");
  const ready = new Set(bdJson("ready", "--limit", "0").map((c) => c.id));
  const today = new Date().toISOString().slice(0, 10);
  console.log(boardReport(cards, { today, ready, full: process.argv.includes("--full") }).join("\n"));
} catch (err) {
  console.log(`Launch board: not read (${String(err.message || err).split("\n")[0]}).`);
}
