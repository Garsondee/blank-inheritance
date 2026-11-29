/**
 * The Book as the one door, in the playtest rig (port 30100), as the Gamemaster and a player on SwiftShader. The UI/UX
 * audit of 2026-11-29 (§2.1, §2.5, §2.6) and her go the same day:
 *   1. the Book's Main tab has a Luck Throw key, and pressing it brings out Stagecraft's chooser;
 *   2. a wheel that lands goes on the record: a line in the session log and on the Book's page;
 *   3. a cut to a scene a page owns, from outside the Book, goes live through the Book (the page is live and read, and the
 *      table is on that scene);
 *   4. Close from outside the Book opens the Book on the live page's Outro.
 * The Book's state and the active scene are put back as they were.
 *
 *   node tools/book/push-rig.mjs, and Stagecraft's dist, lang, styles, module.json and assets into the rig
 *   cmd /c start "" /belownormal /wait /b node tools/book/one-way-luck-check.mjs [--shots=<dir>]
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
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "one-way-luck"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 2560;
const H = 1271;
const BOOK = "/modules/blank-inheritance/scripts/foundry/book.mjs";
const LOG = "/modules/blank-inheritance/scripts/foundry/session-log.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];

async function open(name) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  await page.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === n)?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(2500);
  return page;
}

let gm, p1, saved = null;
try {
  gm = await open("Gamemaster");
  p1 = await open("PT Player 1");
  saved = await gm.evaluate(async (url) => ({ book: structuredClone((await import(url)).bookState()), scene: game.scenes.active?.id ?? null }), BOOK);

  // 1. the Luck Throw key on the Main tab
  await gm.evaluate(async (url, s) => { await (await import(url)).openBook(s.book.episode ?? null, s.book.reading ?? null); }, BOOK, saved);
  await sleep(2500);
  await gm.evaluate(() => [...document.querySelectorAll("#bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click());
  await sleep(1500);
  const key = await gm.evaluate(() => { const b = document.querySelector('#bi-book [data-action="luckThrow"]'); return b ? b.textContent.replace(/\s+/g, " ").trim() : null; });
  check("the Book's Main tab has the Luck Throw key", key && /Luck Throw/.test(key), key);
  await gm.evaluate(() => { const b = document.querySelector('#bi-book [data-action="luckThrow"]'); b?.scrollIntoView({ block: "center" }); b?.click(); });
  await sleep(2500);
  const chooser = await gm.evaluate(() => [...document.querySelectorAll(".application, dialog")].some((w) => /luck/i.test(w.querySelector(".window-title, header")?.textContent ?? "")));
  check("pressing it brings out Stagecraft's chooser", chooser);
  await gm.screenshot({ path: path.join(SHOTS, "01-book-luck-key.png") });
  await gm.evaluate(() => { for (const w of document.querySelectorAll(".application, dialog")) if (/luck/i.test(w.querySelector(".window-title, header")?.textContent ?? "")) w.querySelector('[data-action="close"], button.header-control.icon.fa-xmark')?.click(); });
  await sleep(800);

  // 2. a landed wheel on the record
  const p1Id = await gm.evaluate(() => game.users.getName("PT Player 1")?.id);
  await gm.evaluate((id) => game.modules.get("stagecraft").api.luck.start(id, "Can I jump the gap?"), p1Id);
  await sleep(4500);
  await gm.evaluate(() => document.querySelector("#stagecraft-luck .sl-gm-button")?.click());
  await gm.waitForFunction(() => document.querySelector("#stagecraft-luck.sl-settled"), { timeout: 40000 }).catch(() => {});
  await sleep(3000);
  const kept = await gm.evaluate(async (bookUrl, logUrl) => {
    const log = (await import(logUrl)).currentEntries?.() ?? [];
    const lines = (Array.isArray(log) ? log : log.entries ?? []).map((e) => e.text ?? "");
    const events = (await import(bookUrl)).bookState().events ?? [];
    return { log: lines.filter((t) => t.startsWith("Luck Throw for")).at(-1) ?? null, page: events.map((e) => e.text).filter((t) => t?.startsWith("Luck Throw for")).at(-1) ?? null };
  }, BOOK, LOG);
  check("the landed wheel is a line in the session log", kept.log && /“Can I jump the gap\?”/.test(kept.log), kept.log);
  check("and the same line on the Book's page", kept.page && kept.page === kept.log, kept.page);
  await gm.evaluate(() => game.modules.get("stagecraft").api.luck.close());
  await sleep(3500);

  // 3. a cut from outside the Book, to a scene a page owns, goes live through the Book
  const cut = await gm.evaluate(async (url) => {
    const { cutToThroughBook, bookState } = await import(url);
    const owned = game.scenes.filter((s) => !s.active && (s.getFlag("blank-inheritance", "briefRef") || s.getFlag("blank-inheritance", "sourceId")));
    for (const doc of owned) {
      const went = await cutToThroughBook(doc);
      if (went) return { scene: doc.id, name: doc.name, live: bookState().live, reading: bookState().reading };
    }
    return null;
  }, BOOK);
  await gm.waitForFunction((id) => game.scenes.active?.id === id, { timeout: 60000 }, cut?.scene ?? "none").catch(() => {});
  const after = await gm.evaluate(() => game.scenes.active?.id ?? null);
  check("a cut from outside the Book goes live through it: the page is live and read, and the table is on its scene", cut && cut.live && cut.live === cut.reading && after === cut.scene, JSON.stringify({ ...cut, active: after }));

  // 4. Close from outside the Book opens the Book on the live page's Outro
  const closed = await gm.evaluate(async (url) => (await import(url)).closeThroughBook(), BOOK);
  await sleep(2500);
  const outro = await gm.evaluate(() => document.querySelector("#bi-book [role=tab].is-on")?.textContent.trim() ?? null);
  check("Close from outside the Book opens the Book on the live page's Outro", closed === true && outro === "Outro", `${closed}, tab ${outro}`);
  await gm.screenshot({ path: path.join(SHOTS, "02-book-outro.png") });
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    if (saved) await gm.evaluate(async (url, s) => {
      const { updateBook } = await import(url);
      await updateBook(() => s.book);
      if (s.scene && game.scenes.active?.id !== s.scene) await game.scenes.get(s.scene)?.activate();
    }, BOOK, saved);
  } catch (err) { console.log("could not put the Book and scene back:", err.message); }
  if (logs.length) console.log(logs.slice(0, 12).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
