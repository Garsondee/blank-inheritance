/**
 * The Book's tracks, in the playtest rig (port 30100), as the Gamemaster and two players on SwiftShader (core/book/tracks.mjs;
 * her word, 2026-11-30: "it records the results, then this automatically tallies towards an objective even if that
 * objective is a long way away"). No page uses tracks until the Book Agent adds them, so the check gives the rig's own
 * compiled Episode One three, as Episode One's file would declare them, and puts them on two real pages (in the rig's copy
 * only; tools/book/push-rig.mjs puts the Book back as it is built):
 *   Bells (Victory Points, against Section Eight's 12, marking a critical success), fed by Flood Tunnel Clearance's
 *   "Who keeps the panel"; Daylight (a countdown from 6, its threshold at 3 for the check), spent 2 by ticking "The ledge" and
 *   1 by Intake Medicals going live; and Intake Medicals reads both.
 *
 * Checked: the card says what it feeds and costs; a closed check adds each roller's degree and marks a critical success;
 * a tick spends, an untick gives back, a second tick spends once; a page going live spends its cost; a threshold reached
 * puts its payoff line on the live page; the page that reads them shows them, after a page change and after a reload.
 * The Book's state is put back as it was, and the rig's Book rebuilt.
 *
 *   node tools/book/push-rig.mjs   (first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/tracks-check.mjs [--shots=<dir>]
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const { parseEpisode } = await import(pathToFileURL(path.join(REPO, "module", "blank-inheritance", "scripts", "core", "book", "parse.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "tracks"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };

// the rig's own compiled Episode One, given its tracks and two pages that use them
const RIG_BOOK = path.join(REPO, "tools", "playtest", "foundry-data", "Data", "modules", "blank-inheritance", "data", "campaign", "book", "b1c1e1.json");
const FLOOD = "b1c1e1s11-flood-tunnel-clearance";
const INTAKE = "b1c1e1s3-intake-medicals";
{
  const book = JSON.parse(readFileSync(RIG_BOOK, "utf8"));
  book.episode.tracks = parseEpisode(`---\nid: b1c1e1\ntitle: T\n---\nThe point: p.\n\n## Tracks\n### Bells {#bells}\nkind: progress\nstart: 0\nagainst: Section Eight 12\nmark: knows the count cold\n- at 13: Section Nine wins.\n\n### Daylight {#daylight}\nkind: countdown\nstart: 6\nscores: crit 1, success 1, fail 0, critfail -1\n- at 3: the light is going: half the afternoon is spent.\n- at 0: They run for it.\n`).tracks;
  const flood = book.scenes.find((s) => s.id === FLOOD);
  flood.levers.find((l) => l.id === "who-keeps-the-panel").check.feeds = [{ track: "bells", once: false }];
  flood.levers.find((l) => l.id === "the-ledge").costs = [{ track: "daylight", amount: 2 }];
  const intake = book.scenes.find((s) => s.id === INTAKE);
  intake.reads = ["bells", "daylight"];
  intake.costs = [{ track: "daylight", amount: 1 }];
  writeFileSync(RIG_BOOK, JSON.stringify(book));
}

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 2560, height: 1271 }), defaultViewport: { width: 2560, height: 1271 } });
const logs = [];
async function open(name, w = 2560, h = 1271) {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: w, height: h });
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  await page.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === n)?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  return page;
}
const M = "/modules/blank-inheritance/scripts";
const tracksNow = (gm) => gm.evaluate(async (m) => (await import(`${m}/foundry/book.mjs`)).bookState().tracks ?? {}, M);
const openOn = async (gm, sceneId) => { await gm.evaluate(async (m, s) => (await import(`${m}/foundry/book.mjs`)).openBook("b1c1e1", s), M, sceneId); await sleep(2500); await gm.evaluate(() => [...document.querySelectorAll("#bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click()); await sleep(1500); };
const cardLines = (gm, lever) => gm.evaluate((id) => [...(document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${id}"]`)?.closest(".bi-lever")?.querySelectorAll(".bi-lever__track") ?? [])].map((e) => e.textContent.replace(/\s+/g, " ").trim()), lever);
const strip = (gm) => gm.evaluate(() => [...document.querySelectorAll("#bi-book .bi-track")].map((e) => e.innerText.replace(/\s+/g, " ").trim()));
const handResult = (gm, userId, degree) => gm.evaluate(async (u, d) => {
  const s = game.settings.get("blank-inheritance", "checkConsole");
  await game.settings.set("blank-inheritance", "checkConsole", { ...s, session: { ...s.session, rolls: { ...s.session.rolls, [u]: { degree: d, via: "gm", at: Date.now(), actorId: null } } } });
}, userId, degree);

let gm, saved = null;
try {
  gm = await open("Gamemaster");
  await open("PT Player 1", 1200, 800);
  await open("PT Player 2", 1200, 800);
  const ids = await gm.evaluate(() => ({ p1: game.users.getName("PT Player 1")?.id, p2: game.users.getName("PT Player 2")?.id }));
  saved = await gm.evaluate(async (m) => structuredClone((await import(`${m}/foundry/book.mjs`)).bookState()), M);
  await gm.evaluate(async (m) => { await (await import(`${m}/foundry/book.mjs`)).updateBook((s) => ({ ...s, tracks: {} })); await (await import(`${m}/foundry/check-console.mjs`)).closeCheckConsole({ record: false }); }, M);

  // the card says what it feeds; a closed check adds each roller's degree
  await openOn(gm, FLOOD);
  check("the card says it feeds Bells, and the count now", (await cardLines(gm, "who-keeps-the-panel")).some((t) => t === "Feeds Bells · 0 now"), JSON.stringify(await cardLines(gm, "who-keeps-the-panel")));
  await gm.evaluate(() => document.querySelector('#bi-book .bi-lever__head[data-lever-id="who-keeps-the-panel"]')?.click());
  await sleep(1500);
  await gm.evaluate(() => document.querySelector('#bi-book [data-action="askRoll"][data-lever-id="who-keeps-the-panel"]')?.click());
  await sleep(2500);
  await handResult(gm, ids.p1, "criticalSuccess");
  await handResult(gm, ids.p2, "success");
  await sleep(800);
  await gm.evaluate(async (m) => (await import(`${m}/foundry/check-console.mjs`)).closeCheckConsole(), M);
  await sleep(3500);
  let t = await tracksNow(gm);
  check("a closed check adds each roller's degree to Bells (critical 2, success 1), and marks the critical success", t.bells?.value === 3 && t.bells?.marks?.length === 1, JSON.stringify(t.bells));

  // a tick spends, an untick gives back, a second tick spends once
  const tick = async () => { await gm.evaluate(() => document.querySelector('#bi-book .bi-lever__head[data-lever-id="the-ledge"]')?.closest(".bi-lever")?.querySelector('[data-action="tick"]')?.click()); await sleep(2500); };
  check("the costed card says what it costs, and what is left", (await cardLines(gm, "the-ledge")).some((x) => x === "Costs 2 Daylight · 6 left"), JSON.stringify(await cardLines(gm, "the-ledge")));
  await tick();
  const a = (await tracksNow(gm)).daylight?.value;
  await tick();
  const b = (await tracksNow(gm)).daylight?.value;
  await tick();
  const c = (await tracksNow(gm)).daylight?.value;
  check("ticking The ledge spends 2 Daylight, unticking gives it back, ticking again spends it once", a === 4 && b === 6 && c === 4, `${a}, ${b}, ${c}`);

  // a page going live spends its cost, and a threshold reached puts its payoff line on the live page
  await openOn(gm, INTAKE);
  await gm.evaluate(() => document.querySelector('#bi-book [data-action="goLive"]')?.click());
  await sleep(600);
  await gm.evaluate(() => document.querySelector('#bi-book [data-action="goLive"]')?.click());
  await gm.waitForFunction(async () => (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live === "b1c1e1s3-intake-medicals", { timeout: 60000 }).catch(() => {});
  await sleep(3000);
  t = await tracksNow(gm);
  const events = await gm.evaluate(async (m) => (await import(`${m}/foundry/book.mjs`)).bookState().events.slice(-4).map((e) => e.text), M);
  check("Intake Medicals going live spends its 1 Daylight", t.daylight?.value === 3, JSON.stringify(t.daylight));
  check("reaching 3 puts its payoff line on the live page", events.some((e) => e === "Daylight 3: the light is going: half the afternoon is spent."), JSON.stringify(events));

  // the page that reads them, after a page change
  await openOn(gm, FLOOD);
  await openOn(gm, INTAKE);
  const shown = await strip(gm);
  check("the page that reads them shows both, after a page change: the counts, against the rival, what has paid, and who is marked",
    shown.length === 2 && /Bells 3 against Section Eight's 12: behind/.test(shown[0]) && /knows the count cold: /.test(shown[0]) && /Daylight 3/.test(shown[1]) && /At 3: the light is going/.test(shown[1]), JSON.stringify(shown));
  await gm.screenshot({ path: path.join(SHOTS, "01-intake-reads.png") });

  // and after a reload
  await gm.reload({ waitUntil: "domcontentloaded" });
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  await openOn(gm, INTAKE);
  const after = await strip(gm);
  check("and after a reload, the same", JSON.stringify(after) === JSON.stringify(shown), JSON.stringify(after));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    await gm?.evaluate(async (m) => (await import(`${m}/foundry/check-console.mjs`)).closeCheckConsole({ record: false }), M);
    if (saved) await gm.evaluate(async (m, s) => { await (await import(`${m}/foundry/book.mjs`)).updateBook(() => s); }, M, saved);
  } catch (err) { console.log("could not put the Book back:", err.message); }
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
  // the rig's Book as it is built again
  try { execFileSync(process.execPath, [path.join(REPO, "tools", "book", "push-rig.mjs")], { stdio: "ignore" }); } catch { console.log("run node tools/book/push-rig.mjs to put the rig's Book back"); }
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
