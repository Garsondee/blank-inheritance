// The live probe (tools/module-sync/live-probe.mjs, bi-cg4): asks the live server what Foundry itself serves and whether the world
// has been loaded since the last deploy, with no login and no change. The network half (remote.mjs) is exercised by running it;
// everything that decides what is asked, what comes back and what it means is pure and held here, above all the vetting that keeps
// the script read-only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  SERVED_FILES, EMPTY_SHA256, WORLD_ID, FOUNDRY_PORT,
  buildProbeScript, assertReadOnlyScript, parseProbeOutput, evaluateProbe, localHashes, mapTilesOf,
} from "../../tools/module-sync/live-probe.mjs";
import { DEFAULT_CONFIG, REPO_ROOT } from "../../tools/module-sync/deploy.mjs";

const hex = (c) => c.repeat(64);

test("the probe script is one `echo LABEL $(pipeline)` per fact, with no double quote, and passes its own vetting", () => {
  const script = buildProbeScript();
  assert.doesNotThrow(() => assertReadOnlyScript(script));
  assert.ok(!script.includes('"') && !script.includes("`"));
  const lines = script.split("\n");
  assert.equal(lines[0], "set -f");
  for (const l of lines.slice(1)) assert.match(l, /^echo [A-Z]+( [A-Za-z0-9_./-]+)? \$\(/);
  for (const [served] of SERVED_FILES) assert.ok(lines.some((l) => l.startsWith(`echo SERVED ${served} `)), `${served} is asked for`);
  assert.ok(lines.every((l) => !/(^|\s)(rm|mv|cp|tee|chmod|kill|sudo|wget|sed|awk)\b/.test(l)));
});

test("the vetting refuses anything that could write, move, delete, redirect, chain, reach another host or run an unknown command", () => {
  const bad = [
    "rm -rf /tmp/x",
    "echo X $(rm -rf /tmp/x)",
    "echo X $(date > /tmp/f)",
    "echo X $(date; reboot)",
    "echo X $(date && reboot)",
    "echo X $(curl -s -X POST http://localhost:30000/x)",
    "echo X $(curl -s -d a=b http://localhost:30000/x)",
    "echo X $(curl -s -o /tmp/f http://localhost:30000/x)",
    "echo X $(curl -s http://example.com/x)",
    "echo X $(curl -s)",
    "echo X $(find /tmp -delete)",
    "echo X $(find /tmp -exec rm {} +)",
    "echo X $(cat /etc/passwd)",
    "echo X $(echo $(date))",
    "echo X $(grep -r -l -a x /tmp | xargs rm)",
    "echo X $(ls -la /tmp)",
    "echo X $(head -f /tmp/x)",
    "echo X $(sudo date)",
    "echo X",
    "set -e",
  ];
  for (const line of bad) assert.throws(() => assertReadOnlyScript(line), undefined, `refuses: ${line}`);
  assert.throws(() => assertReadOnlyScript('echo X $(date +"%s")'), /double quote/);
  assert.throws(() => assertReadOnlyScript("echo X $(date)`ls`"), /backtick|double quote|read-only/);
  assert.throws(() => assertReadOnlyScript(""), /empty/);
  assert.doesNotThrow(() => assertReadOnlyScript("echo NOW $(date +%s)"));
  assert.doesNotThrow(() => assertReadOnlyScript("echo SERVED a/b.css $(curl -s -m 10 http://localhost:30000/modules/m/a/b.css | sha256sum | head -c 64)"));
});

test("what comes back is read into facts, and a missing or broken piece is null, never a guess", () => {
  const out = parseProbeOutput([
    "NOW 1793428500",
    'STATUS {"active":true,"version":"14.367","world":"blank-inheritance-kuuhaku-souzoku","users":0}',
    `SERVED module.json ${hex("a")}`,
    `SERVED styles/bi-book.css ${hex("b")}`,
    "SERVED broken nothex",
    "WORLDS blank-inheritance-kuuhaku-souzoku,other,",
    "WORLDWRITE 1793420000.1234",
    "JOURNALWRITE ",
    "CODEXHITS 0",
    "",
  ].join("\r\n"));
  assert.equal(out.now, 1793428500);
  assert.equal(out.status.world, "blank-inheritance-kuuhaku-souzoku");
  assert.equal(out.status.users, 0);
  assert.equal(out.served.get("module.json"), hex("a"));
  assert.ok(!out.served.has("broken"), "a malformed hash is dropped");
  assert.deepEqual(out.worlds, ["blank-inheritance-kuuhaku-souzoku", "other"]);
  assert.equal(out.worldWrite, 1793420000.1234);
  assert.equal(out.journalWrite, null, "an empty answer is null");
  assert.equal(out.codexHits, 0);
  assert.equal(parseProbeOutput("STATUS <html>not json</html>").status, null);
  assert.equal(parseProbeOutput("").now, null);
});

const FILES = [["a.css", "x"], ["b.mjs", "y"], ["c.json", "z"]];
const local = new Map([["a.css", hex("1")], ["b.mjs", hex("2")], ["c.json", hex("3")]]);
const parsedOk = () => ({
  now: 1793430000, status: { active: true, version: "14.367", world: WORLD_ID, users: 0 },
  served: new Map([["a.css", hex("1")], ["b.mjs", hex("2")], ["c.json", hex("3")]]),
  worlds: [WORLD_ID], worldWrite: 1793400000, journalWrite: 1793400000, codexHits: 0,
});
const DEPLOYED = "2026-10-31T06:15:23.055Z"; // 1793427323 seconds

test("identical files and a journal untouched since the deploy: ok, and it says the Codex cannot be there yet", () => {
  const r = evaluateProbe(parsedOk(), { local, deployedAt: DEPLOYED, files: FILES });
  assert.equal(r.ok, true);
  assert.deepEqual(r.match, ["a.css", "b.mjs", "c.json"]);
  assert.equal(r.world.writtenSinceDeploy, false);
  assert.equal(r.world.codexFound, false);
  const text = r.lines.join("\n");
  assert.match(text, /Foundry answers on the server itself \(port 30000\)/);
  assert.match(text, /3 of 3 files Foundry serves are byte-identical/);
  assert.match(text, /no GM session has saved a journal change since, so the Codex cannot be there yet/);
  assert.match(text, /a miss on its own would not prove it absent/);
});

test("a file that differs, a file Foundry did not answer for, and a silent Foundry are each said, and none is ok", () => {
  const p = parsedOk();
  p.served.set("b.mjs", hex("9"));
  p.served.set("c.json", EMPTY_SHA256);
  const r = evaluateProbe(p, { local, deployedAt: DEPLOYED, files: FILES });
  assert.equal(r.ok, false);
  assert.deepEqual(r.differ, ["b.mjs"]);
  assert.deepEqual(r.silent, ["c.json"]);
  assert.match(r.lines.join("\n"), /Served, but different from this tree: b\.mjs/);
  assert.match(r.lines.join("\n"), /Not served .*: c\.json/);
  const none = parsedOk();
  none.status = null;
  assert.equal(evaluateProbe(none, { local, deployedAt: DEPLOYED, files: FILES }).ok, false);
  assert.match(evaluateProbe(none, { local, deployedAt: DEPLOYED, files: FILES }).lines[0], /did not answer on port 30000/);
});

test("a journal written after the deploy, and a Codex found in it, are said plainly", () => {
  const p = parsedOk();
  p.journalWrite = 1793429000;
  p.codexHits = 2;
  const r = evaluateProbe(p, { local, deployedAt: DEPLOYED, files: FILES });
  assert.equal(r.world.writtenSinceDeploy, true);
  assert.equal(r.world.codexFound, true);
  const text = r.lines.join("\n");
  assert.match(text, /journals have been written since the last deploy/);
  assert.match(text, /holds "The Codex": it has been written in the live world/);
});

test("a world with no data folder says which worlds the server does have", () => {
  const p = parsedOk();
  p.worldWrite = null;
  p.worlds = ["someone-elses-world"];
  const r = evaluateProbe(p, { local, deployedAt: DEPLOYED, files: FILES });
  assert.equal(r.world.found, false);
  assert.match(r.lines.join("\n"), /has no data folder on the server \(worlds there: someone-elses-world\)/);
});

test("the probe's constants agree with the rest of the repo, so it cannot quietly ask the wrong place", () => {
  assert.equal(path.posix.dirname(path.posix.dirname(DEFAULT_CONFIG.moduleRemoteDir)), "/home/ubuntu/foundrydata/Data");
  assert.equal(FOUNDRY_PORT, 30000);
  const launch = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, ".claude/launch.json"), "utf8"));
  assert.ok(launch.configurations.some((c) => (c.runtimeArgs || []).includes(`--world=${WORLD_ID}`)), "the world id is the one the launch config names");
  assert.equal(new Set(SERVED_FILES.map(([s]) => s)).size, SERVED_FILES.length, "no file is asked for twice");
  const hashes = localHashes(REPO_ROOT);
  for (const [served, local] of SERVED_FILES) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, local)), `${local} exists`);
    assert.match(hashes.get(served), /^[0-9a-f]{64}$/, `${served} has a local hash`);
  }
  assert.ok(SERVED_FILES.some(([s]) => s === "data/campaign/campaign/codex.json") && SERVED_FILES.some(([s]) => s === "styles/bi-book.css"));
});

test("another module's file is asked for from the server's root, Stagecraft's Luck Throw sounds list among them, and the script passes its vetting", () => {
  const script = buildProbeScript();
  assert.ok(assertReadOnlyScript(script));
  const line = script.split("\n").find((l) => l.startsWith("echo SERVED /modules/stagecraft/assets/luck/sounds.json "));
  assert.ok(line, "the sounds list is asked for");
  assert.ok(line.includes("curl -s -m 10 http://localhost:30000/modules/stagecraft/assets/luck/sounds.json |"), line);
  assert.ok(!line.includes("/modules/blank-inheritance/"), "not under the adventure's folder");
  const plain = script.split("\n").find((l) => l.startsWith("echo SERVED module.json "));
  assert.ok(plain.includes("http://localhost:30000/modules/blank-inheritance/module.json"), "the adventure's own files as before");
  const parsed = parseProbeOutput(`SERVED /modules/stagecraft/assets/luck/sounds.json ${hex("c")}`);
  assert.equal(parsed.served.get("/modules/stagecraft/assets/luck/sounds.json"), hex("c"), "and read back by its own path");
});

// ---- the Campaign Map's quarter tiles (bi-s1l): the server must show the picture of record ----------------------------

const TILES = [{ path: "assets/campaign-map-nw.webp", sha256: hex("a") }, { path: "assets/campaign-map-ne.webp", sha256: hex("b") }];

test("the map tiles are asked for from the server itself, and the script still passes its own vetting", () => {
  const script = buildProbeScript({ mapTiles: TILES });
  assert.ok(assertReadOnlyScript(script));
  const lines = script.split("\n").filter((l) => l.startsWith("echo MAPTILE "));
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^echo MAPTILE assets\/campaign-map-nw\.webp \$\(curl -s -m 60 http:\/\/localhost:30000\/assets\/campaign-map-nw\.webp \| sha256sum \| head -c 64\)$/);
});

test("tiles that match the picture of record are said to match; a repainted or missing tile makes the probe fail and is named", () => {
  const ok = { ...parsedOk(), mapTiles: new Map([[TILES[0].path, hex("a")], [TILES[1].path, hex("b")]]) };
  const good = evaluateProbe(ok, { local, deployedAt: DEPLOYED, files: FILES, mapTiles: TILES });
  assert.equal(good.ok, true);
  assert.ok(good.lines.some((l) => /2 quarter tiles on the server are the picture of record/.test(l)));

  const bad = { ...parsedOk(), mapTiles: new Map([[TILES[0].path, hex("c")]]) };
  const r = evaluateProbe(bad, { local, deployedAt: DEPLOYED, files: FILES, mapTiles: TILES });
  assert.equal(r.ok, false);
  assert.deepEqual(r.tilesDiffer, [TILES[0].path]);
  assert.deepEqual(r.tilesSilent, [TILES[1].path]);
  assert.ok(r.lines.some((l) => /not the picture of record: assets\/campaign-map-nw\.webp differs, assets\/campaign-map-ne\.webp not served/.test(l)));
});

test("MAPTILE lines are read into their own map, apart from the module files", () => {
  const out = parseProbeOutput(`SERVED module.json ${hex("1")}\nMAPTILE assets/campaign-map-se.webp ${hex("9")}`);
  assert.equal(out.mapTiles.get("assets/campaign-map-se.webp"), hex("9"));
  assert.equal(out.served.has("assets/campaign-map-se.webp"), false);
});

test("the real manifest names the four served quarter tiles", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "data", "map", "campaign-map.json"), "utf8"));
  const tiles = mapTilesOf(manifest);
  assert.deepEqual(tiles.map((t) => t.path).sort(), ["nw", "ne", "sw", "se"].map((q) => `assets/campaign-map-${q}.webp`).sort());
  assert.ok(assertReadOnlyScript(buildProbeScript({ mapTiles: tiles })));
});
