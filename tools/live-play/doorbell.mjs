#!/usr/bin/env node
/**
 * The Watcher's doorbell: how the live-play agent sleeps through a session and still wakes for every enemy turn.
 *
 * Ingram, 28 November 2026: "Can we make it so that you have a process which keeps you 'awake' during sessions ...
 * what I want to make sure is that you are active for fights and that you don't fall asleep during them."
 *
 * The agent only acts while it is working on a reply, and nothing in Foundry can start one. So the agent runs this in
 * the background (Claude Code's run_in_background) and goes quiet. Its Foundry page (reviews/live-play/
 * watcher-helpers.js) rings the bell the instant an enemy's turn starts, or when a GM types the wake word in chat. The
 * bell prints why it rang and exits; Claude Code wakes the agent when a background command exits. The agent takes
 * the turn, then runs the bell again. While it waits it costs nothing.
 *
 *   GET  /health  -> {"armed": true, "since": ...}   the page asks, to keep the GM's lamp honest
 *   GET  /helper.js -> reviews/live-play/watcher-helpers.js, loaded after a reload with
 *                      eval(await (await fetch("http://127.0.0.1:30031/helper.js")).text())
 *   GET  /lib/<name>.mjs -> a pure module beside this file (cursor.mjs), which the helper imports
 *   POST /ring    -> body is the reason (text or JSON) ; prints `RING <reason>` and exits 0
 *   --max-minutes N : exit with `TIMEOUT` after N minutes (a wake-up to look around); default: never
 *
 * Bound to 127.0.0.1 only. The page is another origin (the tunnel's localhost:30030), so every answer carries CORS
 * headers; the page posts text/plain, a "simple" request, so no preflight is needed (one is answered anyway).
 *
 * Usage: node tools/live-play/doorbell.mjs [--port 30031] [--max-minutes N]
 */
import http from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parseArgs } from "node:util";
import { readFile } from "node:fs/promises";

export const DOORBELL_PORT = 30031;
const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_HELPER = path.join(LIB_DIR, "../../reviews/live-play/watcher-helpers.js");
const MAX_BODY = 4096;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  // Chrome's Private Network Access: a page may reach a local server only if it says so.
  "Access-Control-Allow-Private-Network": "true"
};

/** One line, no control characters, at most 500 characters: what the agent will read when it wakes. */
export function ringReason(body) {
  let text = String(body ?? "");
  try {
    const parsed = JSON.parse(text);
    text = typeof parsed === "string" ? parsed : JSON.stringify(parsed);
  } catch { /* plain text */ }
  text = text.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return (text || "rung").slice(0, 500);
}

/**
 * Start the bell. Resolves with the server once it listens; `onRing(reason)` is called once, after the answer is sent.
 * @returns {Promise<http.Server>}
 */
export function startDoorbell({ port = DOORBELL_PORT, host = "127.0.0.1", onRing, helperPath = DEFAULT_HELPER }) {
  const since = new Date().toISOString();
  let rung = false;
  const server = http.createServer((req, res) => {
    if (req.method === "OPTIONS") { res.writeHead(204, CORS); res.end(); return; }
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { ...CORS, "Content-Type": "application/json" });
      res.end(JSON.stringify({ armed: !rung, since }));
      return;
    }
    // The agent's page helper, so a reload costs one short line (eval of this text) instead of pasting the file.
    if (req.method === "GET" && req.url === "/helper.js" && helperPath) {
      readFile(helperPath, "utf8").then((text) => {
        res.writeHead(200, { ...CORS, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
        res.end(text);
      }, () => { res.writeHead(404, CORS); res.end(); });
      return;
    }
    // The pure modules beside this file (cursor.mjs ...), for the page to import: names only, no paths.
    const lib = req.method === "GET" && /^\/lib\/([a-z][a-z-]*\.mjs)$/.exec(req.url ?? "");
    if (lib && lib[1] !== "doorbell.mjs") {
      readFile(path.join(LIB_DIR, lib[1]), "utf8").then((text) => {
        res.writeHead(200, { ...CORS, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
        res.end(text);
      }, () => { res.writeHead(404, CORS); res.end(); });
      return;
    }
    if (req.method === "POST" && req.url === "/ring") {
      let body = "";
      req.setEncoding("utf8");
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > MAX_BODY) { res.writeHead(413, CORS); res.end(); req.destroy(); }
      });
      req.on("end", () => {
        if (res.writableEnded) return;
        const already = rung;
        rung = true;
        res.writeHead(200, { ...CORS, "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, already }), () => { if (!already) onRing(ringReason(body)); });
      });
      return;
    }
    res.writeHead(404, CORS);
    res.end();
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolve(server));
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const { values } = parseArgs({ options: { port: { type: "string", default: String(DOORBELL_PORT) }, "max-minutes": { type: "string" } } });
  const finish = (line, code = 0) => { process.stdout.write(`${line}\n`, () => process.exit(code)); };
  try {
    const server = await startDoorbell({ port: Number(values.port), onRing: (reason) => finish(`RING ${reason}`) });
    console.log(`ARMED http://127.0.0.1:${server.address().port} ${new Date().toISOString()}`);
    const minutes = Number(values["max-minutes"]);
    if (minutes > 0) setTimeout(() => finish(`TIMEOUT after ${minutes} min`), minutes * 60 * 1000);
  } catch (err) {
    // Already armed by an earlier run: say so and stop, so the agent knows not to wait on a second bell.
    finish(err?.code === "EADDRINUSE" ? `BUSY port ${values.port} is already armed` : `ERROR ${err?.message ?? err}`, 2);
  }
}
