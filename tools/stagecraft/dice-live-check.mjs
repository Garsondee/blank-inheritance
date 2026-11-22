#!/usr/bin/env node
/**
 * The dice in a real Foundry (design/stagecraft/dice.md §13): the playtest rig's Foundry (port 30100), a GM and a player in
 * two headless browsers on SwiftShader (never the graphics card), a stage scene on screen, and rolls typed into chat as a
 * player types them. Checks that each screen throws Foundry's own numbers, the same way, that the chat card waits for the
 * dice, that a blind roll is glass and a GM's private roll is not thrown on a player's screen, and saves pictures.
 *
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/dice-live-check.mjs [--push] [--scene=<name>] [--player=<name>]
 *
 * --push first copies Stagecraft's release files and the adventure's code into the rig (then pages are loaded afresh).
 */

import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { chromeArgs } from "./bench/kit.mjs";
import { MODULE_DIR, REPO } from "../playtest/paths.mjs";

const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const URL_ = "http://localhost:30100";
const SHOTS = path.join(REPO, "design", "stagecraft", "lab", "shots", "dice-live");
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (args.get("push")) {
  const sc = path.join(REPO, "module", "stagecraft");
  const to = path.join(path.dirname(MODULE_DIR), "stagecraft");
  for (const part of ["dist", "lang", "styles", "module.json"]) cpSync(path.join(sc, part), path.join(to, part), { recursive: true });
  execFileSync(process.execPath, [path.join(REPO, "tools", "book", "push-rig.mjs")], { stdio: "inherit" });
}

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const logs = [];
async function open(name) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" || /stagecraft/i.test(m.text())) logs.push(`[${name} ${m.type()}] ${m.text().slice(0, 300)}`); });
  await page.goto(`${URL_}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('input[name="username"]', { timeout: 30000 });
  await page.type('input[name="username"]', name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  // the lit stage even on SwiftShader (Automatic would choose the flat one there), then afresh
  const tier = await page.evaluate(() => game.settings.get("stagecraft", "tier"));
  if (tier !== "high") {
    await page.evaluate(() => game.settings.set("stagecraft", "tier", "high"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  }
  await sleep(1500);
  return page;
}

const hostOn = (page) => page.waitForFunction(() => { const h = game.modules.get("stagecraft")?.api?.stage(); return !!(h?.backend?.name === "three" && h.stage); }, { timeout: 120000 });
let gm, player;
try {
  gm = await open("Gamemaster");
  const scenes = await gm.evaluate(() => game.scenes.filter((s) => s.flags?.stagecraft?.stage).map((s) => ({ id: s.id, name: s.name, active: s.active })));
  const want = args.get("scene") ?? "Paper Lantern";
  const scene = scenes.find((s) => s.name.includes(want)) ?? scenes.find((s) => s.active) ?? scenes[0];
  check("the rig has a stage scene", !!scene, scene?.name ?? `none of ${scenes.length}`);
  if (!scene) throw new Error("no stage scene");
  if (!scene.active) await gm.evaluate((id) => game.scenes.get(id).activate(), scene.id);
  else await gm.evaluate((id) => game.scenes.get(id).view(), scene.id);
  await hostOn(gm);

  const playerName = args.get("player") ?? await gm.evaluate(() => game.users.find((u) => !u.isGM && u.character)?.name ?? game.users.find((u) => !u.isGM)?.name);
  player = await open(playerName);
  await player.evaluate((id) => { if (canvas.scene?.id !== id) return game.scenes.get(id).view(); }, scene.id);
  await hostOn(player);
  check("both screens draw the lit stage", true, `GM and ${playerName}`);

  // 1. a player types /roll 1d20+3, as Ingram did
  const before = await player.evaluate(() => game.messages.size);
  await player.evaluate(() => ui.chat.processMessage("/roll 1d20+3"));
  await player.waitForFunction((n) => game.messages.size > n, { timeout: 15000 }, before);
  const msg = await player.evaluate(() => { const m = game.messages.contents.at(-1); return { id: m.id, result: m.rolls[0].dice[0].results[0].result, total: m.rolls[0].total }; });
  await sleep(300);
  const hidden = await player.evaluate((id) => !!document.querySelector(`#chat .chat-message[data-message-id="${id}"].stagecraft-dice-wait, .chat-message[data-message-id="${id}"].stagecraft-dice-wait`), msg.id);
  const hostRoll = (page, id = msg.id) => page.evaluate((id) => {
    const api = game.modules.get("stagecraft").api;
    const layer = api.stage()?.dice?.layer ?? null;
    const r = layer?.rolls?.find((x) => x.id === id);
    if (!r) return null;
    let sum = 0;
    for (const d of r.plan.dice) for (let i = 0; i < d.path.length; i += 13) sum = (sum + Math.round(d.path[i] * 1000)) % 1000000007;
    return { labels: r.plan.dice.map((d) => d.label), look: r.dice.map((d) => d.look), read: r.dice.map((d) => d.read), checksum: sum, settle: r.plan.settle, plate: r.total };
  }, id);
  const onGm = await hostRoll(gm);
  const onPlayer = await hostRoll(player);
  check("the player's /roll is thrown on the player's screen", !!onPlayer, JSON.stringify(onPlayer));
  check("and on the GM's", !!onGm, JSON.stringify(onGm));
  check("the d20 comes up as Foundry's number", onPlayer?.labels?.[0] === msg.result && onGm?.labels?.[0] === msg.result, `Foundry ${msg.result}, total ${msg.total}`);
  check("the same throw on both screens", onPlayer && onGm && onPlayer.checksum === onGm.checksum, `${onPlayer?.checksum} / ${onGm?.checksum}`);
  check("the total has its plate", onPlayer?.plate === msg.total);
  check("the chat card waits for the dice", hidden);
  await sleep(1200);
  await player.screenshot({ path: path.join(SHOTS, "01-player-in-flight.png") });
  await sleep(((onPlayer?.settle ?? 2) + 0.9) * 1000);
  await player.screenshot({ path: path.join(SHOTS, "02-player-up.png") });
  await gm.screenshot({ path: path.join(SHOTS, "02-gm-up.png") });
  await sleep(1500);
  const shown = await player.evaluate((id) => { const el = document.querySelector(`.chat-message[data-message-id="${id}"]`); return !!el && !el.classList.contains("stagecraft-dice-wait"); }, msg.id);
  check("the chat card shows once the dice are up", shown);

  // 2. a player's blind roll: glass on both screens, a number only on the GM's
  const n2 = await player.evaluate(() => game.messages.size);
  await player.evaluate(() => ui.chat.processMessage("/broll 1d20"));
  await player.waitForFunction((n) => game.messages.size > n, { timeout: 15000 }, n2);
  const blindId = await player.evaluate(() => game.messages.contents.at(-1).id);
  await sleep(700);
  const bgm = await gm.evaluate((id) => { const r = game.modules.get("stagecraft").api.stage()?.dice?.layer?.rolls?.find((x) => x.id === id); return r ? { look: r.dice[0].look, read: r.dice[0].read } : null; }, blindId);
  const bpl = await player.evaluate((id) => { const r = game.modules.get("stagecraft").api.stage()?.dice?.layer?.rolls?.find((x) => x.id === id); return r ? { look: r.dice[0].look, read: r.dice[0].read } : null; }, blindId);
  check("a player's blind roll is glass with no number on their screen", bpl?.look === "ethereal" && bpl.read === false, JSON.stringify(bpl));
  check("and glass, read, on the GM's", bgm?.look === "ethereal" && bgm.read === true, JSON.stringify(bgm));
  await sleep(2500);
  await player.screenshot({ path: path.join(SHOTS, "03-player-blind.png") });

  // 3. a GM's private roll: never thrown on a player's screen
  await sleep(4000);
  const n3 = await gm.evaluate(() => game.messages.size);
  await gm.evaluate(() => ui.chat.processMessage("/gmroll 2d6"));
  await gm.waitForFunction((n) => game.messages.size > n, { timeout: 15000 }, n3);
  const gmId = await gm.evaluate(() => game.messages.contents.at(-1).id);
  await sleep(900);
  const onP = await player.evaluate((id) => !!game.modules.get("stagecraft").api.stage()?.dice?.layer?.rolls?.find((x) => x.id === id), gmId);
  const onG = await gm.evaluate((id) => !!game.modules.get("stagecraft").api.stage()?.dice?.layer?.rolls?.find((x) => x.id === id), gmId);
  check("a GM's private roll is thrown on the GM's screen", onG);
  check("and not on a player's", !onP);
  await sleep(1500);
  await gm.screenshot({ path: path.join(SHOTS, "04-gm-private.png") });

  // 4. pictures, from the player's seat: a picture on SwiftShader can take longer than a whole roll, so each moment is held
  //    (api.stage().dice.freeze) while it is taken; the game unpaused, as at the table
  await sleep(5000);
  const paused = await gm.evaluate(() => game.paused);
  if (paused) await gm.evaluate(() => game.togglePause(false, { broadcast: true }));
  const n4 = await player.evaluate(() => game.messages.size);
  await player.evaluate(() => ui.chat.processMessage("/roll 2d20kh+5"));
  await player.waitForFunction((n) => game.messages.size > n, { timeout: 15000 }, n4);
  const picId = await player.evaluate(() => game.messages.contents.at(-1).id);
  await sleep(1500);
  for (const [name, at] of [["05-flight", 0.5], ["06-flight", 1.0], ["07-rest", "settle"], ["08-up", "up"]]) {
    const held = await player.evaluate((id, at) => {
      const d = game.modules.get("stagecraft").api.stage().dice;
      const i = d.freeze(id, 0);
      if (!i) return null;
      return d.freeze(id, at === "settle" ? i.settle + 0.05 : at === "up" ? i.upAt + 0.6 : at) && at;
    }, picId, at);
    await sleep(2500);
    await player.screenshot({ path: path.join(SHOTS, `${name}.png`) });
    if (!held) check(`picture ${name}`, false, "the roll was gone");
  }
  await player.evaluate(() => game.modules.get("stagecraft").api.stage().dice.freeze(null, null));
  if (paused) await gm.evaluate(() => game.togglePause(true, { broadcast: true }));
} catch (err) {
  check("the run finished", false, err.message);
} finally {
  const errs = logs.filter((l) => /pageerror|error\]/.test(l) && /dice|stagecraft/i.test(l));
  check("no Stagecraft errors on either page", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
  process.exit(failed ? 1 : 0);
}
