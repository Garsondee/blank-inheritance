/**
 * The lighting desk check: the lamp key and its summon menu (foundry/light-desk.mjs), with the module's real host on
 * the bench (tools/stagecraft/bench/host.html), driven in headless Chrome with real mouse and keyboard presses, as a
 * GM and a player sharing scene updates (the same bench two-tab pattern menu-check.mjs already uses). Proves that the
 * key shows a swatch of whatever is live, that a click opens the panel with every built-in look, that typing filters
 * it, that picking a look writes a crossfading cue both screens end up showing the same way, that Blackout and the
 * fade presets work, that Record keeps the look showing now under a name of its own (and that name is then itself
 * summonable), and that Escape and a press elsewhere close the panel. The live check against the real Foundry
 * (foundry-check.mjs) remains the proof that it works in Foundry itself.
 *
 *   node tools/stagecraft/bench/light-desk-check.mjs           (starts its own little web server on port 4199)
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4199;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--window-size=1920,1080"],
  defaultViewport: { width: 1920, height: 1080 }
});

const keyBox = (page) => page.evaluate(() => { const r = document.querySelector(".stagecraft-light-key").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
const click = async (page, at) => { await page.bringToFront(); await page.mouse.click(at.x, at.y); await sleep(150); };
const panel = (page) => page.evaluate(() => {
  const el = document.getElementById("stagecraft-light-desk");
  if (!el) return null;
  return { open: true, options: [...el.querySelectorAll("[data-id]")].map((b) => b.dataset.id), current: el.querySelector('[aria-selected="true"]')?.dataset.id ?? null };
});
const pressOption = async (page, id) => {
  // the list scrolls (max-height, overflow-y: auto): a real press scrolls an option into view first, or it may sit
  // below the clip and a raw click at its "virtual" coordinate lands on whatever is actually behind the panel there
  const box = await page.evaluate((i) => {
    const b = document.querySelector(`[data-id="${i}"]`);
    if (!b) return null;
    b.scrollIntoView({ block: "center" });
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, id);
  if (!box) return false;
  await page.mouse.click(box.x, box.y);
  await sleep(150);
  return true;
};
const liveTo = (page) => page.evaluate(() => window.bench.scene.flags.stagecraft.live?.light?.to ?? null);
const shownLook = (page) => page.evaluate(() => window.bench.host.stage.snapshot().lighting.look);
const swatch = (page) => page.evaluate(() => getComputedStyle(document.querySelector(".stagecraft-light-key")).backgroundColor);

try {
  const url = (seat) => `http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=haunt-the-paper-lantern&seat=${seat}`;
  const gm = await browser.newPage();
  const player = await browser.newPage();
  const errors = [];
  for (const [name, p] of [["gm", gm], ["player", player]]) p.on("pageerror", (e) => errors.push(`${name}: ${e}`));
  await gm.goto(url("gm"));
  await player.goto(url("player"));
  for (const p of [gm, player]) { await p.bringToFront(); await p.waitForFunction(() => window.bench?.ready === true, { timeout: 30000 }); }
  await sleep(1000);

  check("the GM has a lamp key", !!(await gm.$(".stagecraft-light-key")));
  check("a player has none of this: lighting is the GM's own", !(await player.$(".stagecraft-light-key")));
  const asPaintedSwatch = await swatch(gm);

  const key = await keyBox(gm);
  check("nothing is open yet", (await panel(gm)) === null);
  await click(gm, key);
  let p = await panel(gm);
  check("a click opens the panel, listing every built-in look", p?.open === true && p.options.length === 11, JSON.stringify(p?.options));
  check("'As painted' is selected: nothing has been played yet", p.current === "as-painted");

  await gm.type(".light-desk-search", "night");
  await sleep(150);
  p = await panel(gm);
  check("typing filters the list to what matches", JSON.stringify(p.options) === JSON.stringify(["night"]), JSON.stringify(p.options));

  // the fastest fade (Snap) for the rest of this check, so a wait for a crossfade is not needed everywhere
  await gm.evaluate(() => document.querySelector('[data-fade="0"]').click());
  await pressOption(gm, "night");
  await sleep(300);
  check("picking a look writes a live cue naming it", (await liveTo(gm)) === "night");
  check("the GM's own stage shows it", (await shownLook(gm)).master === 0.7, JSON.stringify(await shownLook(gm)));
  check("so does the player's, from the very same scene update", (await shownLook(player)).master === 0.7);
  check("the key's own swatch changed with the look", (await swatch(gm)) !== asPaintedSwatch);

  await gm.keyboard.press("Escape");
  await sleep(150);
  check("Escape closes the panel", (await panel(gm)) === null);

  await click(gm, key);
  await click(gm, { x: 40, y: 1040 });                 // a press well outside the panel
  check("a press elsewhere closes it too", (await panel(gm)) === null);

  await click(gm, key);
  const foundBlackout = await pressOption(gm, "blackout");
  await sleep(300);
  check("the blackout option was there to press", foundBlackout);
  check("Blackout plays the blackout look", (await liveTo(gm)) === "blackout");
  check("every light actually goes out: master 0", (await shownLook(gm)).master === 0);

  await gm.keyboard.press("Escape");           // the panel is still open from picking blackout; close it before reopening
  await sleep(150);
  await click(gm, key);
  await gm.evaluate(() => document.querySelector('[data-fade="60"]').click());
  const fadeN = await gm.$eval(".light-desk-fade-n", (el) => el.value);
  check("the Sneak preset fills the fade field", fadeN === "60");
  await pressOption(gm, "lamplight");
  await sleep(300);
  check("a long fade has only moved part way after 300ms", (await shownLook(gm)).master > 0 && (await shownLook(gm)).master < 1, JSON.stringify(await shownLook(gm)));
  await gm.evaluate(() => document.querySelector('[data-fade="0"]').click());   // back to Snap for what follows
  await pressOption(gm, "lamplight");
  await sleep(250);

  // Record: a name typed, Record pressed, and it is kept under its own id, in the scene's own description
  await gm.evaluate(() => { const f = document.querySelector(".light-desk-name"); f.value = "My Noir"; f.dispatchEvent(new Event("input")); });
  await gm.click(".light-desk-record-btn");
  await sleep(300);
  const authored = await gm.evaluate(() => window.bench.scene.flags.stagecraft.stage.lighting?.looks ?? []);
  check("Record writes a new named look into the scene's own description", authored.some((l) => l.id === "my-noir" && l.label === "My Noir"), JSON.stringify(authored));
  await gm.evaluate(() => document.querySelector(".light-desk-search").dispatchEvent(new Event("input")));
  p = await panel(gm);
  check("the recorded look is itself summonable straight away", p.options.includes("my-noir"), JSON.stringify(p.options));
  await pressOption(gm, "my-noir");
  await sleep(300);
  check("and playing it works exactly like a built-in", (await liveTo(gm)) === "my-noir");

  check("no page threw", errors.length === 0, errors.slice(0, 3).join(" | "));
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
