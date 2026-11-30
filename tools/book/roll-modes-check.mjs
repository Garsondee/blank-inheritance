/**
 * How a roll is asked, in the playtest rig (port 30100), as the Gamemaster and two players on SwiftShader. Her word,
 * 2026-11-30: "When I ask for a roll I should have the option of asking one player, multiple or all of them. Sometimes I want
 * to setup a roll for anyone to be able to do, sometimes I'm specifically asking specific people to roll something now."
 *
 * Each player is lent a temporary character for the check (deleted after, with the stage figures the stage makes for them).
 * Checked, through the real chooser (foundry/ask-picker.mjs) from the console's own ask (the palette's and the director
 * bar's):
 *   Roll now, of PT Player 1 alone: only their window opens, saying "Asked of you"; PT Player 2 sees nothing.
 *   Open to anyone, the first: no window pops up; both see the chip; Player 1 takes it from the chip; Player 2's chip says
 *     "Taken by ..." and their roll is refused.
 *   Open to anyone, each: both take it.
 *   The Book's Ask for the roll brings the chooser up too.
 *
 *   node tools/book/push-rig.mjs   (first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/roll-modes-check.mjs [--shots=<dir>]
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
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "roll-modes"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const logs = [];
const M = "/modules/blank-inheritance/scripts/foundry";
const TEMP = "Roll modes check (temporary)";

async function open(name) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  await page.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === n)?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  // the sound-levels dialog and the Induction terminal a characterless player gets: out of the way
  await page.evaluate(() => { for (const id of ["bi-sound-levels", "bi-induction-terminal"]) foundry.applications.instances.get(id)?.close?.(); });
  return page;
}
const closeCheck = (gm) => gm.evaluate(async (m) => (await import(`${m}/check-console.mjs`)).closeCheckConsole({ record: false }), M);
const windowOf = (p) => p.evaluate(() => { const w = document.querySelector('[id^="bi-check-player-"]'); return w ? { tag: w.querySelector(".bi-check__mode-tag")?.textContent.replace(/\s+/g, " ").trim() ?? null } : null; });
const chipOf = (p) => p.evaluate(() => document.getElementById("bi-open-roll")?.innerText.replace(/\s+/g, " ").trim() ?? null);
const session = (gm) => gm.evaluate(async (m) => { const s = (await import(`${m}/check-console.mjs`)).currentCheck(); return s ? { mode: s.mode, takers: s.takers ?? null, asked: s.asked, rolls: Object.keys(s.rolls ?? {}) } : null; }, M);

/** The GM asks for Society through the console's own ask, and answers the chooser. */
async function askThroughChooser(gm, { mode, takers = "first", only = null }) {
  gm.evaluate(async (m) => { (await import(`${m}/check-console.mjs`)).askForWay("society"); }, M);
  await gm.waitForSelector(".bi-ask-dialog", { timeout: 15000 });
  await gm.evaluate(({ mode, takers, only }) => {
    const d = document.querySelector(".bi-ask-dialog");
    d.querySelector(`input[name="mode"][value="${mode}"]`).click();
    d.querySelector(`input[name="takers"][value="${takers}"]`).checked = true;
    if (only) for (const b of d.querySelectorAll('input[name="who"]')) b.checked = b.value === only;
    d.querySelector('button[data-action="ok"]').click();
  }, { mode, takers, only });
  await sleep(3000);
}
/** A real press of the Society key, once the window has drawn it ready to press. */
async function roll(p) {
  const key = '[id^="bi-check-player-"] [data-action="roll"][data-slug="society"]:not([disabled])';
  await p.waitForSelector(key, { timeout: 20000 });
  await p.click(key);
}
const rollsAre = (gm, n) => gm.waitForFunction(async (m, n) => Object.keys((await import(`${m}/check-console.mjs`)).currentCheck()?.rolls ?? {}).length >= n, { timeout: 30000, polling: 500 }, M, n).catch(() => {});

let gm, made = null;
try {
  gm = await open("Gamemaster");
  made = await gm.evaluate(async (name) => {
    const out = [];
    for (const n of ["PT Player 1", "PT Player 2"]) {
      const user = game.users.getName(n);
      const actor = await Actor.create({ name, type: "character", ownership: { [user.id]: 3 } });
      await user.update({ character: actor.id });
      out.push({ userId: user.id, actorId: actor.id });
    }
    return out;
  }, TEMP);
  await closeCheck(gm);
  const p1 = await open("PT Player 1");
  const p2 = await open("PT Player 2");
  const [u1, u2] = made.map((m) => m.userId);

  // Roll now, of Player 1 alone
  await askThroughChooser(gm, { mode: "now", only: u1 });
  let s = await session(gm);
  const w1 = await windowOf(p1);
  const w2 = await windowOf(p2);
  check("Roll now of Player 1 alone: only their window opens, saying it is asked of them", s?.mode === "now" && JSON.stringify(s.asked) === JSON.stringify([u1]) && w1?.tag === "Asked of you" && !w2, JSON.stringify({ s, w1, w2 }));
  await p1.screenshot({ path: path.join(SHOTS, "01-asked-of-you.png") });
  await closeCheck(gm);
  await sleep(1500);

  // Open to anyone, the first
  await askThroughChooser(gm, { mode: "open", takers: "first" });
  s = await session(gm);
  const c1 = await chipOf(p1);
  const c2 = await chipOf(p2);
  check("Open to anyone: no window pops up, and both players see the chip", s?.mode === "open" && s.takers === "first" && !(await windowOf(p1)) && !(await windowOf(p2)) && /Open roll: Society/.test(c1 ?? "") && /Roll when you choose/.test(c2 ?? ""), JSON.stringify({ s, c1, c2 }));
  await p2.screenshot({ path: path.join(SHOTS, "02-open-roll-chip.png") });
  await p1.click("#bi-open-roll");
  await sleep(2000);
  const opened = await windowOf(p1);
  check("Player 1's chip opens the window, saying it is open, the first to roll", /Open to anyone · first to roll/.test(opened?.tag ?? ""), JSON.stringify(opened));
  await roll(p1);
  await rollsAre(gm, 1);
  await sleep(1500);
  s = await session(gm);
  const c2after = await chipOf(p2);
  check("Player 1 takes it; Player 2's chip says who took it", JSON.stringify(s.rolls) === JSON.stringify([u1]) && /Taken by/.test(c2after ?? ""), JSON.stringify({ rolls: s.rolls, c2after }));
  await p2.screenshot({ path: path.join(SHOTS, "03-taken-by.png") });
  const refused = await p2.evaluate(async (m) => { const c = await import(`${m}/check-console.mjs`); const r = await c.rollForCheck(c.currentCheck(), "society"); return r === null; }, M);
  await sleep(2500);
  check("Player 2's roll is refused, and the check keeps Player 1's alone", refused && JSON.stringify((await session(gm)).rolls) === JSON.stringify([u1]));
  await closeCheck(gm);
  await Promise.all([p1, p2].map((p) => p.waitForFunction(() => !document.getElementById("bi-open-roll"), { timeout: 15000 }).catch(() => {})));
  check("closed, the chip goes", !(await chipOf(p1)) && !(await chipOf(p2)));

  // Open to anyone, each
  await askThroughChooser(gm, { mode: "open", takers: "each" });
  for (const [i, p] of [p1, p2].entries()) { await p.waitForSelector("#bi-open-roll", { timeout: 15000 }); await p.click("#bi-open-roll"); await roll(p); await rollsAre(gm, i + 1); }
  s = await session(gm);
  check("Open to each: both take it", s?.takers === "each" && s.rolls.length === 2, JSON.stringify(s));
  await closeCheck(gm);
  await sleep(1500);

  // the Book's Ask for the roll brings the chooser up too
  await gm.evaluate(async (m) => (await import(`${m}/book.mjs`)).openBook("b1c1e1", "b1c1e1s11-flood-tunnel-clearance"), M);
  await sleep(2500);
  await gm.evaluate(() => [...document.querySelectorAll("#bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click());
  await sleep(1500);
  await gm.evaluate(() => document.querySelector('#bi-book .bi-lever__head[data-lever-id="who-keeps-the-panel"]')?.click());
  await sleep(1500);
  await gm.evaluate(() => document.querySelector('#bi-book [data-action="askRoll"][data-lever-id="who-keeps-the-panel"]')?.click());
  const chooser = await gm.waitForSelector(".bi-ask-dialog", { timeout: 15000 }).then(() => true).catch(() => false);
  await gm.screenshot({ path: path.join(SHOTS, "04-book-chooser.png") });
  check("the Book's Ask for the roll brings the chooser up", chooser);
  await gm.evaluate(() => document.querySelector(".bi-ask-dialog")?.querySelector('[data-action="close"], .header-control[data-action="close"]')?.click());
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    await closeCheck(gm);
    if (made) await gm.evaluate(async (made, name) => {
      for (const { userId } of made) await game.users.get(userId)?.update({ character: null });
      for (const a of game.actors.filter((x) => x.name === name)) await a.delete();
    }, made, TEMP);
  } catch (err) { console.log("could not tidy the rig:", err.message); }
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
