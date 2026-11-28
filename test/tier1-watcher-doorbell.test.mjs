// The Watcher's doorbell (tools/live-play/doorbell.mjs; Ingram, 2026-11-28): the page rings, the bell exits, the
// agent wakes. Run as a real process, the way the agent runs it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ringReason, startDoorbell } from "../tools/live-play/doorbell.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const BELL = path.join(here, "../tools/live-play/doorbell.mjs");

function run(args) {
  const child = spawn(process.execPath, [BELL, ...args], { stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => { out += d; });
  const armed = new Promise((resolve) => child.stdout.on("data", () => { const m = out.match(/ARMED http:\/\/127\.0\.0\.1:(\d+)/); if (m) resolve(Number(m[1])); }));
  const exited = new Promise((resolve) => child.on("exit", (code) => resolve({ code, out })));
  return { child, armed, exited };
}

test("a ring reason is one clean line, from text or JSON", () => {
  assert.equal(ringReason("enemy turn:\n Drillworm\t(round 2)"), "enemy turn: Drillworm (round 2)");
  assert.equal(ringReason(JSON.stringify({ why: "enemy-turn", who: "Drillworm" })), '{"why":"enemy-turn","who":"Drillworm"}');
  assert.equal(ringReason(""), "rung");
  assert.equal(ringReason("x".repeat(900)).length, 500);
});

test("armed, it answers health with CORS; a ring prints the reason and the process exits 0", async () => {
  const bell = run(["--port", "0"]);
  const port = await bell.armed;
  const health = await fetch(`http://127.0.0.1:${port}/health`, { headers: { Origin: "http://localhost:30030" } });
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("access-control-allow-origin"), "*");
  assert.equal((await health.json()).armed, true);
  const ring = await fetch(`http://127.0.0.1:${port}/ring`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "enemy turn: Nodocite Gunner, round 3" });
  assert.equal(ring.status, 200);
  const { code, out } = await bell.exited;
  assert.equal(code, 0);
  assert.match(out, /^RING enemy turn: Nodocite Gunner, round 3$/m);
});

test("a preflight is answered, with Chrome's private-network permission", async () => {
  const server = await startDoorbell({ port: 0, onRing: () => {} });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/ring`, { method: "OPTIONS" });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-private-network"), "true");
  } finally { server.close(); }
});

test("it serves the agent's page helper, uncached, so a reload costs one line", async () => {
  const server = await startDoorbell({ port: 0, onRing: () => {} });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/helper.js`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.match(await res.text(), /window\.W = \{/);
  } finally { server.close(); }
});

test("it serves the pure modules beside it by name, and nothing by path", async () => {
  const server = await startDoorbell({ port: 0, onRing: () => {} });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const ok = await fetch(`${base}/lib/cursor.mjs`);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("content-type"), /^text\/javascript/);
    assert.equal(ok.headers.get("access-control-allow-origin"), "*");
    assert.match(await ok.text(), /export function gesturePath/);
    for (const bad of ["/lib/../doorbell.mjs", "/lib/doorbell.mjs", "/lib/%2e%2e%2fdoorbell.mjs", "/lib/nope.mjs", "/lib/Cursor.mjs"]) {
      assert.equal((await fetch(base + bad)).status, 404, bad);
    }
  } finally { server.close(); }
});

test("only the first ring wakes the agent; a second is answered but not acted on", async () => {
  const rings = [];
  const server = await startDoorbell({ port: 0, onRing: (r) => rings.push(r) });
  try {
    const url = `http://127.0.0.1:${server.address().port}/ring`;
    const a = await (await fetch(url, { method: "POST", body: "one" })).json();
    const b = await (await fetch(url, { method: "POST", body: "two" })).json();
    assert.deepEqual([a.already, b.already], [false, true]);
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(rings, ["one"]);
    assert.equal((await (await fetch(url.replace("/ring", "/health"))).json()).armed, false);
  } finally { server.close(); }
});

test("a bell already armed on the port says BUSY instead of waiting on a second one", async () => {
  const server = await startDoorbell({ port: 0, onRing: () => {} });
  try {
    const { code, out } = await run(["--port", String(server.address().port)]).exited;
    assert.equal(code, 2);
    assert.match(out, /^BUSY /m);
  } finally { server.close(); }
});

test("--max-minutes lets it time out, so the agent can wake to look around", async () => {
  const bell = run(["--port", "0", "--max-minutes", "0.002"]);
  const { code, out } = await bell.exited;
  assert.equal(code, 0);
  assert.match(out, /^TIMEOUT after 0\.002 min$/m);
});
