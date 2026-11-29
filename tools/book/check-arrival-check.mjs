/**
 * The check console on arriving, in the playtest rig (port 30100), as the Gamemaster and a player on SwiftShader.
 *
 * Found 2026-11-29: a check window came up "every time a player logs in", on a check nobody had asked for that night. A
 * check left open in the world reopened a player window at every arrival, and the GM's window never came back, so the GM
 * could not see it to close it. Now (core/check-console.mjs#onArrival) a stale check opens for nobody and the active GM
 * closes it; a live one still comes back to a player who reloads mid-check, and to the GM.
 *
 *   node tools/book/push-rig.mjs   (the adventure's module into the rig first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/check-arrival-check.mjs
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const URL_ = "http://localhost:30100";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 1600;
const H = 900;

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];

async function open(name) {
  const context = browser.createBrowserContext ? await browser.createBrowserContext() : await browser.createIncognitoBrowserContext();
  const page = await context.newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  await page.goto(`${URL_}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); const o = [...s.options].find((x) => x.textContent.trim() === n); s.value = o?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(2500);
  return page;
}
async function reload(page) {
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(2500);
}
const playerWindow = (page) => page.evaluate(() => !!document.querySelector('[id^="bi-check-player-"]'));
const gmWindow = (page) => page.evaluate(() => !!document.getElementById("bi-check-console"));
const standing = (page) => page.evaluate(() => game.settings.get("blank-inheritance", "checkConsole")?.session ?? null);

/** Put a check to the table as the GM would, then, if `hoursAgo`, make it as old as that. */
const putCheck = (gm, hoursAgo = 0) => gm.evaluate(async (h) => {
  const mod = await import("/modules/blank-inheritance/scripts/foundry/check-console.mjs");
  await mod.openCheckConsole({ briefId: null, key: null, source: { kind: "adhoc" }, skills: ["occultism"], dc: 15 });
  if (h) {
    const s = game.settings.get("blank-inheritance", "checkConsole");
    await game.settings.set("blank-inheritance", "checkConsole", { ...s, session: { ...s.session, openedAt: Date.now() - h * 3600 * 1000 } });
  }
  return game.settings.get("blank-inheritance", "checkConsole")?.session?.id ?? null;
}, hoursAgo);

let gm, p1;
try {
  gm = await open("Gamemaster");
  await gm.evaluate(async () => (await import("/modules/blank-inheritance/scripts/foundry/check-console.mjs")).closeCheckConsole({ record: false }));

  // 1. a check left open since an earlier evening greets no player who logs in
  const stale = await putCheck(gm, 5);
  check("a stale check stands in the world", !!stale);
  p1 = await open("PT Player 1");
  check("a player who logs in gets no window on a stale check", !(await playerWindow(p1)));

  // 2. the GM coming in clears it
  await reload(gm);
  check("the active GM, coming in, closes a stale check", (await standing(gm)) === null);

  // 3. a live check still comes back to a player who reloads, and to the GM
  const live = await putCheck(gm, 0);
  await sleep(1500);
  check("a check the GM asks for opens on the player's screen", await playerWindow(p1));
  await reload(p1);
  check("a player who reloads mid-check gets their window back", await playerWindow(p1));
  await reload(gm);
  check("a GM who reloads mid-check sees it, and it stays open", (await gmWindow(gm)) && (await standing(gm))?.id === live);
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try { await gm?.evaluate(async () => (await import("/modules/blank-inheritance/scripts/foundry/check-console.mjs")).closeCheckConsole({ record: false })); } catch { /* the rig is left as it was */ }
  if (logs.length) console.log(logs.slice(0, 12).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
