#!/usr/bin/env node
/**
 * The Boss Agent's way into the live world (D155, 2026-11-22; card bi-a67.4).
 *
 * The live site sits behind nginx's basic-auth password, which the Claude app's browser pane cannot answer (it shows
 * "401 Authorization Required" and offers no login box). Ingram chose a tunnel over the deploy's own SSH key instead:
 * while this runs, http://localhost:30030/join is the live world itself, reached from the server's side, and the Boss
 * joins it as "The Watcher" (her full-GM user, with no password). Stop it when the check is done (preview_stop, or
 * Ctrl+C). Never while Ingram is playing.
 *
 * Usage: node tools/module-sync/live-tunnel.mjs [--port 30030]
 * Run by .claude/launch.json's "live-foundry", so that preview_start opens the pane on it.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DEFAULT_CONFIG } from "./deploy.mjs";
import { FOUNDRY_PORT } from "./live-probe.mjs";
import { openTunnel, tunnelArgs } from "./remote.mjs";

/** The local port: clear of the local Foundry (30000) and the playtest rig (30100). */
export const TUNNEL_PORT = 30030;

/** Everything the tunnel is opened with, from the deploy's own connection. Pure, so the test can hold it. */
export function tunnelConfig(localPort = TUNNEL_PORT) {
  return {
    localPort,
    remotePort: FOUNDRY_PORT,
    keyPath: DEFAULT_CONFIG.keyPath,
    hostKey: DEFAULT_CONFIG.hostKey,
    remoteHost: DEFAULT_CONFIG.remoteHost,
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const { values } = parseArgs({ options: { port: { type: "string", default: String(TUNNEL_PORT) } } });
  const config = tunnelConfig(Number(values.port));
  tunnelArgs(config); // refuses a bad port before anything starts
  console.log(`Tunnel to the live Foundry: http://localhost:${config.localPort}/join (join as "The Watcher"). Stop this to close it.`);
  const child = openTunnel(config);
  const stop = () => child.kill();
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  child.on("exit", (code) => {
    console.log(`Tunnel closed (plink exited ${code}).`);
    process.exit(code ?? 0);
  });
}
