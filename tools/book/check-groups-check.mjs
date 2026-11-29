/**
 * A Book card whose check holds several groups of ways at their own DCs, in the playtest rig (port 30100), as the
 * Gamemaster on SwiftShader: Flood Tunnel Clearance's "Who keeps the panel" (`check: Crafting or Survival DC 15; Old
 * Kurose Lore DC 13, blind`). The card names each group with its DC, and Ask for the roll opens the check console with
 * Old Kurose Lore at its own DC. Her word, 2026-11-29: "I will often ask the whole group to choose from a list of skill
 * options".
 *
 *   node tools/book/push-rig.mjs   (the adventure and every page, those on the line included, into the rig first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/check-groups-check.mjs [--shots=<dir>]
 *
 * The Book is put back on the page it was reading. Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "check-groups"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 2560;
const H = 1271;
const BOOK = "/modules/blank-inheritance/scripts/foundry/book.mjs";
const CONSOLE = "/modules/blank-inheritance/scripts/foundry/check-console.mjs";
const SCENE = "b1c1e1s11-flood-tunnel-clearance";
const LEVER = "who-keeps-the-panel";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
let gm;
let was = null;
try {
  gm = await (await browser.createBrowserContext()).newPage();
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster").value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(3000);

  was = await gm.evaluate(async (url) => { const s = (await import(url)).bookState(); return { episode: s.episode ?? null, reading: s.reading ?? null }; }, BOOK);
  await gm.evaluate(async (url, scene) => { await (await import(url)).openBook("b1c1e1", scene); }, BOOK, SCENE);
  await sleep(3000);
  // the Main tab, where the levers are; then the card opened (its head)
  await gm.evaluate(() => { [...document.querySelectorAll("#bi-book button, #bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click(); });
  await sleep(1500);
  const mini = await gm.evaluate((lever) => document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.closest(".bi-lever")?.querySelector(".bi-lever__checkmini")?.textContent.replace(/\s+/g, " ").trim() ?? null, LEVER);
  check("the card's short line names both groups with their DCs", mini && /Crafting or Survival DC 15; Old Kurose Lore DC 13/.test(mini), mini);
  await gm.evaluate((lever) => document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.click(), LEVER);
  await sleep(2000);
  const card = await gm.evaluate((lever) => {
    const root = document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.closest(".bi-lever");
    if (!root) return null;
    root.scrollIntoView({ block: "center" });
    return { lines: [...root.querySelectorAll(".bi-lever__checkline")].map((l) => l.textContent.replace(/\s+/g, " ").trim()), button: !!root.querySelector('[data-action="askRoll"]') };
  }, LEVER);
  check("the card names each group with its own DC", card && card.lines.length === 2 && /Crafting or Survival\s*DC 15/.test(card.lines[0]) && /Old Kurose Lore\s*DC 13/.test(card.lines[1]), JSON.stringify(card));
  await gm.screenshot({ path: path.join(SHOTS, "01-card.png") });

  // Ask for the roll (a secret roll: its key says so)
  await gm.evaluate((lever) => document.querySelector(`#bi-book [data-action="askRoll"][data-lever-id="${lever}"]`)?.click(), LEVER);
  await sleep(2500);
  const session = await gm.evaluate(async (url) => { const s = (await import(url)).currentCheck(); return s ? { skills: s.skills, dc: s.dc, wayDcs: s.wayDcs, blind: s.blind } : null; }, CONSOLE);
  check("Ask for the roll opens the console with Old Kurose Lore at its own DC 13 and the rest at 15, blind",
    session && session.dc === 15 && session.wayDcs?.["old-kurose-lore"] === 13 && session.skills.includes("old-kurose-lore") && session.skills.includes("crafting") && session.blind === true, JSON.stringify(session));
  await gm.screenshot({ path: path.join(SHOTS, "02-console.png") });
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    await gm?.evaluate(async (c) => (await import(c)).closeCheckConsole({ record: false }), CONSOLE);
    if (was?.episode) await gm.evaluate(async (url, w) => { await (await import(url)).openBook(w.episode, w.reading); }, BOOK, was);
  } catch { /* the rig is left as it was */ }
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
