#!/usr/bin/env node
/**
 * QA's Q1 replayed in the playtest rig (port 30100; `pt build` or `node tools/book/push-rig.mjs` first), many times: the GM
 * makes The Road In's home scene live, and about six seconds later, while a slow player is still drawing it, makes Intake
 * Medicals live. Foundry drops a switch that arrives while a client is still loading (core/scene-retry.mjs); the module's
 * retry must bring the player to Intake Medicals once their screen is ready. Each run passes when the player's canvas shows
 * Intake Medicals within the time allowed.
 *
 *   node tools/playtest/checks/scene-retry-check.mjs [--runs 8] [--gap 6000] [--cpu 6] [--within 90000]
 *
 * The player is "PT Player 1", slowed with Chrome's CPU throttle as the rig's CPU-only player is. The world's active scene is
 * put back afterwards. Run it only while you hold the rig (reviews/plot-2.0/TEAM.md).
 */
import { joinFoundry, launchChrome, sleep } from "../browser/chrome.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback);
const RUNS = opt("--runs", 8), GAP = opt("--gap", 6000), CPU = opt("--cpu", 6), WITHIN = opt("--within", 90000);
const URL = "http://localhost:30100";

const browser = await launchChrome();
let gm, before = null;
const results = [];
try {
  gm = await (await browser.createBrowserContext()).newPage();
  await gm.setViewport({ width: 1600, height: 900 });
  await joinFoundry(gm, "Gamemaster", { url: URL });
  const player = await (await browser.createBrowserContext()).newPage();
  await player.setViewport({ width: 1600, height: 900 });
  let retried = 0, dropped = 0;
  player.on("console", (m) => {
    const t = m.text();
    if (/was dropped while this screen was still loading/.test(t)) retried++;
    if (/You cannot switch Scenes until resources finish loading/.test(t)) dropped++;
  });
  await joinFoundry(player, "PT Player 1", { url: URL });
  const cdp = await player.createCDPSession();
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await sleep(10000);
  const ids = await gm.evaluate(() => {
    const by = (sid) => game.scenes.find((s) => s.getFlag("blank-inheritance", "sourceId") === sid)?.id ?? null;
    return { before: game.scenes.active?.id ?? null, home: by("b1c1e1s2-home"), intake: by("b1c1e1s3-intake-medicals") };
  });
  before = ids.before;
  if (!ids.home || !ids.intake) throw new Error(`scenes not found in the rig: ${JSON.stringify(ids)}`);
  for (let run = 1; run <= RUNS; run++) {
    const r0 = retried, d0 = dropped;
    await gm.evaluate((id) => game.scenes.get(id).activate(), ids.home);
    await sleep(GAP);
    const t0 = Date.now();
    await gm.evaluate((id) => game.scenes.get(id).activate(), ids.intake);
    let arrived = false;
    while (Date.now() - t0 < WITHIN) {
      const on = await player.evaluate(() => ({ id: canvas.scene?.id ?? null, loading: canvas.loading === true })).catch(() => ({}));
      if (on.id === ids.intake && !on.loading) { arrived = true; break; }
      await sleep(1000);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    results.push(arrived);
    console.log(`${arrived ? "PASS" : "FAIL"}  run ${run}: the player ${arrived ? `reached Intake Medicals in ${secs} s` : `was still elsewhere after ${secs} s`}${dropped > d0 ? ", Foundry dropped the switch" : ""}${retried > r0 ? ", and the retry viewed it" : ""}`);
    await sleep(3000);
  }
  console.log(`NOTE  Foundry dropped ${dropped} switch(es) in ${RUNS} runs; the retry viewed ${retried}.`);
} finally {
  if (gm && before) await gm.evaluate((id) => game.scenes.get(id)?.activate(), before).catch(() => {});
  await browser.close();
}
const ok = results.length === RUNS && results.every(Boolean);
console.log(ok ? `ALL PASS (${RUNS} runs)` : "SOME FAILED");
process.exit(ok ? 0 : 1);
