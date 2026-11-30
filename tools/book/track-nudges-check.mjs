/**
 * The GM's hand on a Book track, and the Trackers drawer's "Running now", in the playtest rig (port 30100), as the
 * Gamemaster on SwiftShader. Her word, 2026-11-30: "Do you have ways for me to manually nudge results up and down incase
 * I'm feeling generous or they do something that might step them backwards? Would it be possible for me to have a screen
 * which keeps track of ongoing processes so that I'm aware of what to look out for during normal play?"
 *
 * Checked: the drawer opens on Running now, listing every Book track with where it comes up; + moves a track one point and
 * logs "You gave ..."; + up to the next threshold pays it (a notice, the log); − steps it back, the payoff kept; an open
 * check shows in the list. The Book's tracks are put back as they were afterwards.
 *
 *   node tools/book/push-rig.mjs   (first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/track-nudges-check.mjs [--shots=<dir>]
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
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "track-nudges"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const logs = [];
const M = "/modules/blank-inheritance/scripts/foundry";

const gm = await (await browser.createBrowserContext()).newPage();
gm.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
let before = null;
try {
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster")?.value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  await gm.evaluate(() => { for (const id of ["bi-sound-levels"]) foundry.applications.instances.get(id)?.close?.(); });
  before = await gm.evaluate(() => JSON.stringify(game.settings.get("blank-inheritance", "bookState")?.tracks ?? {}));

  await gm.evaluate(async (m) => (await import(`${m}/book.mjs`)).openBook("b1c1e1"), M);
  await sleep(2500);
  await gm.evaluate(() => document.querySelector('#bi-book [data-action="drawer"][data-drawer="trackers"]')?.click());
  await sleep(2000);
  const listed = await gm.evaluate(() => [...document.querySelectorAll("#bi-book .bi-running")].map((d) => ({
    id: d.dataset.track,
    value: Number(d.querySelector(".bi-track__value")?.textContent),
    next: Number(/Next, at (\d+)/.exec(d.innerText)?.[1] ?? NaN),
    uses: /Comes up:|No page feeds, spends or reads it yet/.test(d.innerText)
  })));
  const heading = await gm.evaluate(() => [...document.querySelectorAll("#bi-book .bi-trkdrawer h3")].map((h) => h.textContent.trim()));
  check("the drawer opens on Running now, every Book track listed with where it comes up", heading[0] === "Running now" && listed.length > 0 && listed.every((t) => t.uses), JSON.stringify({ heading, listed }));
  await gm.screenshot({ path: path.join(SHOTS, "01-running-now.png") });

  const t = listed.find((x) => Number.isFinite(x.next)) ?? listed[0];
  const valueOf = () => gm.evaluate((id) => Number(document.querySelector(`#bi-book .bi-running[data-track="${id}"] .bi-track__value`)?.textContent), t.id);
  const press = async (delta) => { const v = await valueOf(); await gm.evaluate((id, d) => document.querySelector(`#bi-book .bi-running[data-track="${id}"] [data-action="bookTrackNudge"][data-delta="${d}"]`).click(), t.id, String(delta)); await gm.waitForFunction((id, v) => Number(document.querySelector(`#bi-book .bi-running[data-track="${id}"] .bi-track__value`)?.textContent) !== v, { timeout: 8000, polling: 200 }, t.id, v).catch(() => {}); await sleep(600); };
  const logged = (re) => gm.evaluate(async (src) => { const { currentEntries } = await import("/modules/blank-inheritance/scripts/foundry/session-log.mjs"); const all = currentEntries(); return (all ?? []).some((e) => new RegExp(src).test(e.text ?? "")); }, re);

  await press(1);
  check("+ moves the track one point", (await valueOf()) === t.value + 1, `${t.value} -> ${await valueOf()}`);
  const gaveLogged = await logged("^You gave .* \\+1 \\(now ");
  check("the press goes on the session log as \"You gave ... +1\"", gaveLogged);

  if (Number.isFinite(t.next)) {
    const notes = [];
    while ((await valueOf()) < t.next) { await press(1); notes.push(...(await gm.evaluate(() => [...document.querySelectorAll("#notifications .notification")].map((n) => n.textContent.trim())))); }
    const fired = await gm.evaluate((id) => (game.settings.get("blank-inheritance", "bookState")?.tracks?.[id]?.fired ?? []), t.id);
    check("pressed up to its threshold, it pays as a roll would", fired.includes(t.next) && notes.some((n) => n.includes(`${t.next}:`)), JSON.stringify({ fired, notes: notes.slice(-2) }));
    await gm.screenshot({ path: path.join(SHOTS, "02-threshold-paid.png") });
    await press(-1);
    const after = await gm.evaluate((id) => game.settings.get("blank-inheritance", "bookState")?.tracks?.[id], t.id);
    check("− steps it back, and the payoff stays paid", after.value === t.next - 1 && after.fired.includes(t.next), JSON.stringify(after));
  } else check("pressed up to its threshold (no threshold ahead on this track)", false, JSON.stringify(t));

  await gm.evaluate(async (m) => { const c = await import(`${m}/check-console.mjs`); await c.closeCheckConsole({ record: false }); await c.openCheckConsole({ source: { kind: "adhoc" }, skills: ["society"], dc: 15, mode: "open", takers: "first" }); }, M);
  await sleep(2500);
  await gm.evaluate(() => foundry.applications.instances.get("bi-book")?.render());
  await sleep(2000);
  const open = await gm.evaluate(() => [...document.querySelectorAll("#bi-book .bi-running__open")].map((p) => p.textContent.trim()));
  check("an open check shows in Running now", open.some((o) => /A check: Society, DC 15, open to anyone, the first to roll; 0 rolled/.test(o)), JSON.stringify(open));
  await gm.screenshot({ path: path.join(SHOTS, "03-open-check.png") });
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    await gm.evaluate(async (m) => (await import(`${m}/check-console.mjs`)).closeCheckConsole({ record: false }), M);
    if (before !== null) await gm.evaluate(async (was) => { const s = game.settings.get("blank-inheritance", "bookState"); await game.settings.set("blank-inheritance", "bookState", { ...s, tracks: JSON.parse(was) }); }, before);
  } catch (err) { console.log("could not tidy the rig:", err.message); }
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
