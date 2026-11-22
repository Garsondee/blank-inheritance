// The launch board in a few lines, for the SessionStart hook (tools/beads/board.mjs explains what it checks).
//
//   node tools/beads/board-line.mjs          the short report
//   node tools/beads/board-line.mjs --full   every card behind each warning
//
// Never fails a session start: without bd, or with no board, it says so in one line and exits 0.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { loadModel, factIndex, ROOT } from "../story/lib.mjs";
import { mergedInto } from "../story/merges.mjs";
import { boardReport } from "./board.mjs";

/** bd's own executable: the machine install named in the setup notes, else whatever PATH finds. */
function bdPath() {
  const local = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "beads", "bd.exe");
  return local && fs.existsSync(local) ? local : "bd";
}

function bdJson(...args) {
  const out = execFileSync(bdPath(), [...args, "--json"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(out.replace(/^\u{FEFF}/u, "") || "[]");
}

/** Episode One's scenes must each have a card; the plan's other rows are tracked at chapter level. */
const wantsCard = (sceneId) => sceneId.startsWith("episode-c1e1--");

try {
  const cards = bdJson("list", "--all", "--limit", "0");
  const ready = new Set(bdJson("ready", "--limit", "0").map((c) => c.id));
  const model = loadModel();
  const facts = new Map([...factIndex(model).values()].map((f) => [f.id, f.status]));
  const canon = {
    scenes: new Map(model.plan.map((r) => [r.scene, r.state])),
    facts,
    mergedInto: (id) => mergedInto(model, id)?.kept ?? null,
    records: new Set([...model.sources.map((s) => s.id), ...model.decisions.map((d) => d.id)]),
    wantsCard,
  };
  const today = new Date().toISOString().slice(0, 10);
  console.log(boardReport(cards, { canon, today, ready, full: process.argv.includes("--full") }).join("\n"));
} catch (err) {
  console.log(`Launch board: not read (${String(err.message || err).split("\n")[0]}).`);
}
