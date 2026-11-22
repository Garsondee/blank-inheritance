// The Boss Agent's tunnel to the live Foundry (tools/module-sync/live-tunnel.mjs, D155, card bi-a67.4). The network half
// (remote.mjs#openTunnel) is exercised by running it; what the tunnel is opened with is pure and held here: it runs no
// remote command, listens on this machine's loopback only, refuses prompts, pins the server's key, and points at
// Foundry's own port on the deploy's own server.
import { test } from "node:test";
import assert from "node:assert/strict";

import { tunnelArgs } from "../../tools/module-sync/remote.mjs";
import { TUNNEL_PORT, tunnelConfig } from "../../tools/module-sync/live-tunnel.mjs";
import { DEFAULT_CONFIG } from "../../tools/module-sync/deploy.mjs";
import { FOUNDRY_PORT } from "../../tools/module-sync/live-probe.mjs";

const base = { localPort: 30030, remotePort: 30000, keyPath: "C:/k/SSH.ppk", hostKey: "SHA256:abc", remoteHost: "u@h" };

test("the tunnel runs no remote command, refuses prompts, pins the host key and listens on loopback only", () => {
  const args = tunnelArgs(base);
  assert.deepEqual(args, ["-ssh", "-N", "-batch", "-i", "C:/k/SSH.ppk", "-hostkey", "SHA256:abc", "-L", "127.0.0.1:30030:localhost:30000", "u@h"]);
  assert.ok(args.includes("-N"), "no remote shell or command");
  assert.match(args[args.indexOf("-L") + 1], /^127\.0\.0\.1:/, "never bound to every interface");
});

test("a bad port or a missing piece of the connection is refused before plink is started", () => {
  for (const localPort of [0, 80, 70000, 30030.5, "30030", undefined]) {
    assert.throws(() => tunnelArgs({ ...base, localPort }), /localPort/);
  }
  assert.throws(() => tunnelArgs({ ...base, remotePort: -1 }), /remotePort/);
  for (const missing of ["keyPath", "hostKey", "remoteHost"]) {
    assert.throws(() => tunnelArgs({ ...base, [missing]: "" }), /needs keyPath, hostKey and remoteHost/);
  }
});

test("the tunnel uses the deploy's own connection and Foundry's own port, on a port clear of the local Foundry and the rig", () => {
  const config = tunnelConfig();
  assert.equal(config.localPort, TUNNEL_PORT);
  assert.notEqual(TUNNEL_PORT, 30000, "the local Foundry's port");
  assert.notEqual(TUNNEL_PORT, 30100, "the playtest rig's port");
  assert.equal(config.remotePort, FOUNDRY_PORT);
  assert.equal(config.remoteHost, DEFAULT_CONFIG.remoteHost);
  assert.equal(config.hostKey, DEFAULT_CONFIG.hostKey);
  assert.equal(config.keyPath, DEFAULT_CONFIG.keyPath);
  assert.doesNotThrow(() => tunnelArgs(config));
});
