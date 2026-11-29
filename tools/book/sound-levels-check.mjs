/**
 * Each player's own sound levels, in the playtest rig (port 30100), with a fresh player (a browser profile of its own,
 * nothing set on it) and the Gamemaster, on SwiftShader. Ingram, 2026-11-29: "before that we should show them a different
 * dialogue that lets them adjust on a per player basis their volume levels ... Audio level personal calibration dialogue
 * please."
 *
 * Checked: the dialogue comes first and the Induction panel waits; its first button turns the sound on; a slider sets
 * Foundry's own volume for that channel; the quiet and loud passages play on the music channel, the crowd on ambience, the
 * dice on effects; no word under 14 px; Done remembers it and the Induction panel follows; a reload goes straight to the
 * Induction panel; and the GM's "ask everyone" opens it on the player's screen again.
 *
 *   node tools/book/push-rig.mjs   (the adventure into the rig first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/sound-levels-check.mjs [--shots=<dir>]
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "sound-levels"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const logs = [];

async function join(page, name) {
  await page.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === n)?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
}
const windows = (p) => p.evaluate(() => ({ sound: !!document.getElementById("bi-sound-levels"), induction: !!document.getElementById("bi-induction-terminal") }));
const playing = (p) => p.evaluate(() => [...game.audio.playing.values()].filter((s) => s.playing).map((s) => ({ src: (s.src ?? "").split("/").pop(), ctx: s.context === game.audio.music ? "music" : s.context === game.audio.environment ? "environment" : "interface" })));

let p1;
try {
  const gm = await (await browser.createBrowserContext()).newPage();
  await join(gm, "Gamemaster");
  check("the GM is not asked", !(await windows(gm)).sound);
  const ctx = await browser.createBrowserContext();
  p1 = await ctx.newPage();
  p1.on("pageerror", (e) => logs.push(`[p1 pageerror] ${e.message}`));
  await join(p1, "PT Player 1");
  const first = await windows(p1);
  check("a fresh player sees their sound levels first, the Induction panel waiting", first.sound && !first.induction, JSON.stringify(first));
  await p1.screenshot({ path: path.join(SHOTS, "01-turn-the-sound-on.png") });

  // a real press: a script's .click() is no gesture to the browser, and the sound would rightly stay locked
  await p1.click('#bi-sound-levels [data-action="unlock"]');
  await sleep(2000);
  const sliders = await p1.evaluate(() => [...document.querySelectorAll("#bi-sound-levels input[data-setting]")].map((i) => i.dataset.setting));
  check("its first button turns the sound on, and the three sliders come", !(await p1.evaluate(() => game.audio.locked)) && JSON.stringify(sliders) === JSON.stringify(["globalPlaylistVolume", "globalAmbientVolume", "globalInterfaceVolume"]), JSON.stringify(sliders));

  // the music slider to 40 %: Foundry's own music volume follows, on its own curve
  await p1.evaluate(() => { const i = document.querySelector('#bi-sound-levels input[data-setting="globalPlaylistVolume"]'); i.value = "0.4"; i.dispatchEvent(new Event("input", { bubbles: true })); });
  await sleep(800);
  const music = await p1.evaluate(() => game.settings.get("core", "globalPlaylistVolume"));
  check("a slider sets that channel's own volume, on Foundry's curve", Math.abs(music - Math.pow(0.4, 1.5)) < 0.005, music.toFixed(3));

  const press = async (id) => { await p1.evaluate((x) => document.querySelector(`#bi-sound-levels [data-preview="${x}"]`)?.click(), id); await sleep(2500); return playing(p1); };
  const quiet = await press("quiet");
  check("the quiet passage plays on the music channel", quiet.some((s) => s.ctx === "music"), JSON.stringify(quiet));
  const loud = await press("loud");
  check("the loud passage replaces it, on the music channel", loud.filter((s) => s.ctx === "music").length === 1 && loud[0]?.src !== quiet[0]?.src, JSON.stringify(loud));
  await p1.screenshot({ path: path.join(SHOTS, "02-levels.png") });
  const crowd = await press("ambience");
  check("the crowd plays on the ambience channel, alone", crowd.length === 1 && crowd[0].ctx === "environment", JSON.stringify(crowd));
  const dice = await p1.evaluate(async () => { document.querySelector('#bi-sound-levels [data-preview="dice"]')?.click(); await new Promise((r) => setTimeout(r, 400)); return [...game.audio.playing.values()].filter((s) => s.playing).map((s) => s.context === game.audio.interface ? "interface" : "other"); });
  check("the dice play on the effects channel", dice.includes("interface"), JSON.stringify(dice));

  const sizes = await p1.evaluate(() => [...document.querySelectorAll("#bi-sound-levels *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => ({ el: `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`, px: parseFloat(getComputedStyle(e).fontSize), text: e.textContent.trim().slice(0, 24) })));
  const under = sizes.filter((s) => s.px < 14);
  check("no word under 14 px", sizes.length && !under.length, under.length ? JSON.stringify(under) : `${Math.min(...sizes.map((s) => s.px))}px smallest`);

  await p1.evaluate(() => document.querySelector('#bi-sound-levels [data-action="done"]')?.click());
  await sleep(2500);
  const after = await windows(p1);
  const done = await p1.evaluate(() => game.settings.get("blank-inheritance", "soundLevelsDone"));
  check("Done remembers it on this browser, stops the sound, and the Induction panel follows", !after.sound && after.induction && done === true && (await playing(p1)).length === 0, JSON.stringify({ ...after, done }));

  await p1.reload({ waitUntil: "domcontentloaded" });
  await p1.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  const again = await windows(p1);
  check("coming back on this browser goes straight to the Induction panel", !again.sound && again.induction, JSON.stringify(again));

  await gm.evaluate(async () => (await import("/modules/blank-inheritance/scripts/foundry/sound-levels.mjs")).askEveryoneForSoundLevels());
  await sleep(3000);
  check("the GM's ask opens it on the player's screen again", (await windows(p1)).sound);
  await p1.screenshot({ path: path.join(SHOTS, "03-asked-again.png") });
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
