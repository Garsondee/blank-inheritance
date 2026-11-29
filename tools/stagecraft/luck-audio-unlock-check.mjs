/**
 * A Luck Throw on a screen whose sound is still locked, in the playtest rig (port 30100), as the Gamemaster and a player on
 * SwiftShader. Her word, 2026-11-29: "The background ambience was actually louder during the wheel spin". A screen with no
 * click or key since it loaded has no sound yet: the curtain's hush found nothing to fade, and the player's grab of the
 * wheel, that screen's first gesture, started the scene's ambience at full, mid-spin. Now the hush waits for the unlock
 * (foundry/luck-music.mjs), and the adventure's mixer, built at the unlock, starts hushed (audio-engine.mjs).
 *
 * An ambience bed plays (a playlist on the environment channel, made for the check and deleted after); the player's screen
 * is never clicked until it grabs the wheel. Checked: silent under the wheel after the grab, channel and mixer bus alike;
 * the ambience back once the wheel is put away; the music channel back too, read while something plays on it (a stage of
 * a sound graph with nothing going through it is not processed, so its level reads stale).
 *
 *   copy Stagecraft into the rig and node tools/book/push-rig.mjs first
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/luck-audio-unlock-check.mjs
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { createRequire } from "node:module";
import { chromeArgs } from "./bench/kit.mjs";
import { REPO } from "../playtest/paths.mjs";

const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const BED = "Luck unlock check (temporary)";
const M = "/modules/blank-inheritance/scripts/foundry";

async function open(name) {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === n)?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  return page;
}
const levels = (p) => p.evaluate(async (m) => {
  const eng = await import(`${m}/audio-engine.mjs`);
  const bus = eng.engineDiagnostics?.()?.busGains ?? {};
  return { locked: game.audio.locked, env: game.audio.environment?.gainNode?.gain.value ?? null, envBus: bus.environment?.bed ?? null, musicBus: bus.music?.bed ?? null, music: game.audio.music?.gainNode?.gain.value ?? null };
}, M);

let gm;
try {
  gm = await open("Gamemaster");
  await gm.keyboard.press("Shift");
  await gm.evaluate(async (name) => {
    const pl = game.playlists.getName(name) ?? await Playlist.create({ name, channel: "environment", sounds: [{ name: "bed", path: "modules/stagecraft/assets/luck/luck-music.ogg", repeat: true, volume: 0.5 }] });
    await pl.playAll();
  }, BED);
  const p1 = await open("PT Player 1");
  check("the player's screen has had no gesture: its sound is still locked", (await levels(p1)).locked === true);
  const id = await gm.evaluate(() => game.users.getName("PT Player 1")?.id);
  await gm.evaluate((pid) => game.modules.get("stagecraft").api.luck.start(pid, "Can I?"), id);
  await sleep(4500);
  const at = await p1.evaluate(() => { const r = document.querySelector("#stagecraft-luck .sl-stand").getBoundingClientRect(); return { x: r.left + r.width * 0.18, y: r.top + r.height * 0.62 }; });
  await p1.mouse.move(at.x, at.y);
  await p1.mouse.down();
  for (let k = 1; k <= 7; k++) { await p1.mouse.move(at.x + k * 6, at.y - k * 34); await sleep(12); }
  await p1.mouse.up();
  await sleep(3000);
  const under = await levels(p1);
  check("the grab unlocked the sound, and the ambience stays silent under the wheel: channel and mixer bus", !under.locked && under.env < 0.02 && (under.envBus === undefined || under.envBus === null || under.envBus < 0.02), JSON.stringify(under));
  await sleep(6000);
  await gm.evaluate(() => game.modules.get("stagecraft").api.luck.close());
  await sleep(9000);
  const after = await levels(p1);
  check("put away, the ambience is back at the player's own level", Math.abs(after.env - 0.5) < 0.03 && (after.envBus === null || after.envBus > 0.95), JSON.stringify(after));
  const music = await p1.evaluate(async (m) => {
    const snd = await foundry.audio.AudioHelper.play({ src: "modules/stagecraft/assets/luck/luck-reveal.ogg", volume: 0.5, loop: true, channel: "music" }, false);
    await new Promise((r) => setTimeout(r, 1500));
    const eng = await import(`${m}/audio-engine.mjs`);
    const v = { music: game.audio.music.gainNode.gain.value, musicBus: eng.engineDiagnostics?.()?.busGains?.music?.bed ?? null, setting: game.settings.get("core", "globalPlaylistVolume") };
    snd?.stop?.();
    return v;
  }, M);
  check("and the music channel is back too, read while something plays on it", Math.abs(music.music - music.setting) < 0.03 && (music.musicBus === null || music.musicBus > 0.5), JSON.stringify(music));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try { await gm?.evaluate(async (name) => { const pl = game.playlists.getName(name); await pl?.stopAll(); await pl?.delete(); }, BED); } catch { /* left */ }
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
