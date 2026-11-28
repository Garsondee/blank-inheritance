#!/usr/bin/env node
/**
 * The fades between scenes, proved in the playtest rig (C158, bi-92s.4; core/scene-fade.mjs, foundry/scene-curtain.mjs):
 * a GM and a player, SwiftShader only, real Foundry on port 30100.
 *
 *   node tools/book/push-rig.mjs            (the adventure's code into the rig; the rig free, users 0)
 *   node tools/stagecraft/curtain-rig-check.mjs [--shots <dir>]
 *
 * The GM moves the table from the landing scene to a first scene, then on to a second, each through the curtain, while
 * the player's page samples the curtain's opacity every 100 ms. Checked on the player's screen, as the table sees it:
 *   1. off the landing scene: a short dip to black, then up from black over about ten seconds ("really slow");
 *   2. between two scenes: to black and back in about five seconds;
 *   3. the curtain gone at the end (nothing left over the screen), and no error on either screen.
 * The scene's own loading adds to the time held at black, never to the fades, which are measured from the sampled
 * opacity alone. Leaves the world's active scene as it found it.
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { joinFoundry, puppeteer } from "../playtest/browser/chrome.mjs";
import { CHROME, FOUNDRY_URL } from "../playtest/paths.mjs";
import { chromeArgs } from "./bench/kit.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? path.resolve(args[args.indexOf("--shots") + 1]) : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => {
  results.push(Boolean(pass));
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const status = await fetch(`${FOUNDRY_URL}/api/status`).then((r) => r.json()).catch(() => null);
if (!status) throw new Error(`the rig's Foundry is not answering on ${FOUNDRY_URL}`);
if ((status.users ?? 0) > 0) throw new Error(`somebody is in the rig (${status.users} users): stop, and ask its holder`);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const errors = [];
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: null });
const seat = async (name, who) => {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport({ width: 1600, height: 900 });
  p.on("pageerror", (e) => errors.push(`[${who}] ${e.message}`));
  p.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/favicon|Failed to load resource|AudioContext|autoplay|screen resolution|hardware acceleration/i.test(t)) return;
    errors.push(`[${who}] ${t.slice(0, 300)}`);
  });
  await joinFoundry(p, name);
  await sleep(3000);
  return p;
};

const PLAYER = "Curtain test player";
const gm = await seat("Gamemaster", "GM");
await gm.waitForFunction(() => game.ready && !canvas.loading, { timeout: 120000 });
const setup = await gm.evaluate(async (PLAYER) => {
  const user = game.users.getName(PLAYER) ?? (await User.create({ name: PLAYER, role: CONST.USER_ROLES.PLAYER }));
  const kindOf = (s) => s.getFlag("blank-inheritance", "kind");
  const landing = game.scenes.find((s) => kindOf(s) === "landing");
  const beats = game.scenes.filter((s) => kindOf(s) === "beat");
  if (game.paused) game.togglePause(false, { broadcast: true });
  return { user: user.id, created: !game.users.getName(PLAYER) ? null : user.id, before: game.scenes.active?.id ?? null, landing: landing?.id ?? null, first: beats[0]?.id ?? null, second: beats[1]?.id ?? null, names: [landing?.name, beats[0]?.name, beats[1]?.name] };
}, PLAYER);
check("setup: the landing scene and two scenes to go to", setup.landing && setup.first && setup.second, setup.names.join(" | "));

/** On the player's page: sample the curtain's opacity every 100 ms into window.__curtain, from now. */
const startSampling = (p) => p.evaluate(() => {
  window.__curtain = [];
  const t0 = performance.now();
  const tl0 = document.timeline.currentTime;
  clearInterval(window.__curtainTimer);
  window.__curtainTimer = setInterval(() => {
    const el = document.getElementById("bi-scene-curtain");
    // [wall ms, the curtain's opacity as drawn, the opacity it is going to, the length it was asked to take, the page's animation clock]
    window.__curtain.push([performance.now() - t0, el ? Number(getComputedStyle(el).opacity) : 0, el ? el.dataset.to ?? "" : "", el ? el.dataset.fadeMs ?? "" : "", document.timeline.currentTime - tl0]);
  }, 100);
});
/**
 * The fades in the samples: how long it took to go from clear to black, how long held black, and from black to clear.
 * Measured between 2% and 98% black: an ease-in-out fade spends its first and last tenth inside those margins, so a fade
 * of length L measures as SPAN x L (a ten-second fade as eight seconds).
 */
const SPAN = 0.8;
const readFades = (p) => p.evaluate(() => {
  clearInterval(window.__curtainTimer);
  const s = window.__curtain;
  const firstAbove = s.find(([, o]) => o > 0.02)?.[0] ?? null;
  const firstBlack = s.find(([, o]) => o > 0.98)?.[0] ?? null;
  const lastBlack = [...s].reverse().find(([, o]) => o > 0.98)?.[0] ?? null;
  const clearAfter = lastBlack === null ? null : s.find(([t, o]) => t > lastBlack && o < 0.02)?.[0] ?? null;
  // the schedule: the length each fade was asked to take (what the curtain set), whatever the page managed to draw
  const asked = (target) => { const ms = s.find(([, , to]) => to === target)?.[3]; return ms ? `${Number(ms) / 1000}s` : null; };
  // the page's animation clock against the wall's: a page that draws few frames (SwiftShader building a stage) cannot show a fade in real time
  const last = s.at(-1);
  const clockRatio = last ? last[4] / Math.max(1, last[0]) : null;
  return { askedDown: asked("1"), askedUp: asked("0"), clockRatio, downMs: firstBlack !== null && firstAbove !== null ? firstBlack - firstAbove : null, holdMs: lastBlack !== null && firstBlack !== null ? lastBlack - firstBlack : null, upMs: clearAfter !== null ? clearAfter - lastBlack : null, gone: !document.getElementById("bi-scene-curtain"), samples: s.length };
});
const go = (sceneId) => gm.evaluate(async (id) => {
  const { changeSceneThroughBlack } = await import("/modules/blank-inheritance/scripts/foundry/scene-curtain.mjs");
  return changeSceneThroughBlack(id, { pullUsers: true });
}, sceneId);

try {
  await gm.evaluate((id) => game.scenes.get(id).activate(), setup.landing);
  await gm.waitForFunction((id) => canvas.scene?.id === id && !canvas.loading, { timeout: 60000 }, setup.landing);
  const pl = await seat(PLAYER, "player");
  await pl.waitForFunction((id) => canvas.scene?.id === id && !canvas.loading, { timeout: 60000 }, setup.landing);

  // 1. off the landing scene: the session's first scene, up from black over ten seconds
  await startSampling(pl);
  const fade1 = await go(setup.first);
  // each screen lifts its own curtain once its own stage is drawn: read the player's curve once it is gone there
  await pl.waitForFunction(() => !document.getElementById("bi-scene-curtain"), { timeout: 60000, polling: 200 }).catch(() => {});
  await sleep(300);
  let f = await readFades(pl);
  check("off the landing scene, the curtain is asked to come up from black over ten seconds", fade1?.first === true && f.askedUp === "10s", `asked: down ${f.askedDown}, up ${f.askedUp}`);
  check("and the player's screen draws it so: up from black over about ten seconds", f.upMs !== null && Math.abs(f.upMs - SPAN * 10000) <= 0.15 * SPAN * 10000, `drawn: down ${Math.round(f.downMs)} ms, held black ${Math.round(f.holdMs)} ms, up ${Math.round(f.upMs)} ms between 2% and 98% black, so a fade of about ${(f.upMs / SPAN / 1000).toFixed(1)} s; the page's animation clock ran at ${Math.round(f.clockRatio * 100)}% of the wall's`);
  check("its dip to black off the landing scene is short", f.downMs !== null && f.downMs <= 2500, `${Math.round(f.downMs)} ms`);
  if (SHOTS) { await pl.bringToFront(); await pl.screenshot({ path: path.join(SHOTS, "1-player-first-scene.png") }); }

  // 2. between two scenes: to black and back in about five seconds
  await startSampling(pl);
  const fade2 = await go(setup.second);
  // each screen lifts its own curtain once its own stage is drawn: read the player's curve once it is gone there
  await pl.waitForFunction(() => !document.getElementById("bi-scene-curtain"), { timeout: 60000, polling: 200 }).catch(() => {});
  await sleep(300);
  f = await readFades(pl);
  check("between two scenes, the curtain is asked to go to black and back in five seconds", fade2?.first === false && f.askedDown === "2.5s" && f.askedUp === "2.5s", `asked: down ${f.askedDown}, up ${f.askedUp}`);
  check("and the player's screen draws it so (the scene's loading held at black, not counted)", f.downMs !== null && f.upMs !== null && Math.abs(f.downMs + f.upMs - SPAN * 5000) <= 0.15 * SPAN * 5000, `drawn: down ${Math.round(f.downMs)} ms, held black ${Math.round(f.holdMs)} ms, up ${Math.round(f.upMs)} ms; the page's animation clock ran at ${Math.round(f.clockRatio * 100)}% of the wall's`);
  check("the curtain is gone from the player's screen after each change", f.gone, f.gone ? "gone" : "still there");
  if (SHOTS) { await pl.bringToFront(); await pl.screenshot({ path: path.join(SHOTS, "2-player-second-scene.png") }); }
  check("no error on either screen", errors.length === 0, [...new Set(errors)].slice(0, 3).join(" | ") || "none");
} catch (err) {
  check("the run reached its end", false, String(err?.stack ?? err).split("\n").slice(0, 3).join(" | "));
} finally {
  await gm.evaluate(async ({ before, user }) => {
    if (before && game.scenes.active?.id !== before) await game.scenes.get(before)?.activate();
    await game.users.get(user)?.delete();
  }, setup).catch(() => {});
  await browser.close().catch(() => {});
}
const ok = results.length > 0 && results.every(Boolean);
console.log(ok ? `ALL PASS (${results.length})` : "SOME FAILED");
process.exit(ok ? 0 : 1);
