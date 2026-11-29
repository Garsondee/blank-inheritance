/**
 * Batch three of the UI/UX audit of 2026-11-29 (her go the same day), in the playtest rig (port 30100), as the Gamemaster
 * and two players on SwiftShader:
 *   1. a split party: with only PT Player 1 in the live scene, a card's check and a question go to them alone, and PT
 *      Player 2 gets no window;
 *   2. the card shows the console's six lights while its check is open;
 *   3. a person's DC is a key: Whistle Sanza's Perception 16 opens the console with Stealth or Deception at 16;
 *   4. a check against a person, and one asked off the page, each leave a line on the live page when they close.
 * The Book's state is put back as it was.
 *
 *   node tools/book/push-rig.mjs   (the adventure and every page into the rig first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/split-lights-check.mjs [--shots=<dir>]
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
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "split-lights"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 2560;
const H = 1271;
const M = "/modules/blank-inheritance/scripts";
const SCENE = "b1c1e1s11-flood-tunnel-clearance";
const LEVER = "who-keeps-the-panel";
const QUESTION = "the-ledge";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];

async function open(name, w = W, h = H) {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: w, height: h });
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
const checkWindow = (p) => p.evaluate(() => !!document.querySelector('[id^="bi-check-player-"]'));
const questionWindow = (p) => p.evaluate(() => !!document.querySelector(".bi-choice-window"));
const closeCheck = (gm) => gm.evaluate(async (m) => (await import(`${m}/foundry/check-console.mjs`)).closeCheckConsole({ record: false }), M);
/** A result set by hand on the open check, as the GM's own key writes it (foundry/check-console.mjs#setResultByHand). */
const handResult = (gm, userId, degree) => gm.evaluate(async (u, d) => {
  const s = game.settings.get("blank-inheritance", "checkConsole");
  const session = { ...s.session, rolls: { ...s.session.rolls, [u]: { degree: d, via: "gm", at: Date.now(), actorId: null } } };
  await game.settings.set("blank-inheritance", "checkConsole", { ...s, session });
}, userId, degree);
const lastEvent = (gm) => gm.evaluate(async (m) => ((await import(`${m}/foundry/book.mjs`)).bookState().events ?? []).at(-1)?.text ?? null, M);

let gm, p1, p2, saved = null;
try {
  gm = await open("Gamemaster");
  p1 = await open("PT Player 1", 1600, 900);
  p2 = await open("PT Player 2", 1600, 900);
  const ids = await gm.evaluate(() => ({ p1: game.users.getName("PT Player 1")?.id, p2: game.users.getName("PT Player 2")?.id }));
  saved = await gm.evaluate(async (m) => structuredClone((await import(`${m}/foundry/book.mjs`)).bookState()), M);
  await closeCheck(gm);

  // only PT Player 1 is in the live scene
  await gm.evaluate(async (m, scene, p1Id) => {
    const { updateBook, openBook } = await import(`${m}/foundry/book.mjs`);
    const { goLive, setReading, setEpisode } = await import(`${m}/core/book/state.mjs`);
    await updateBook((s) => setReading(setEpisode(goLive(s, scene, Date.now(), { episodeId: "b1c1e1", here: [p1Id] }), "b1c1e1"), scene));
    await openBook("b1c1e1", scene);
  }, M, SCENE, ids.p1);
  await sleep(2500);
  await gm.evaluate(() => [...document.querySelectorAll("#bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click());
  await sleep(1500);

  // 1. the card's check, to PT Player 1 alone
  await gm.evaluate((lever) => document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.click(), LEVER);
  await sleep(1500);
  await gm.evaluate((lever) => document.querySelector(`#bi-book [data-action="askRoll"][data-lever-id="${lever}"]`)?.click(), LEVER);
  await sleep(3000);
  const asked = await gm.evaluate(async (m) => (await import(`${m}/foundry/check-console.mjs`)).currentCheck()?.asked ?? null, M);
  check("a split party: the card's check is asked of PT Player 1 alone", JSON.stringify(asked) === JSON.stringify([ids.p1]), JSON.stringify(asked));
  const [w1, w2] = [await checkWindow(p1), await checkWindow(p2)];
  check("PT Player 1 gets the check's window, PT Player 2 none", w1 && !w2, `p1 ${w1}, p2 ${w2}`);

  // 2. the six lights on the card
  const lights = await gm.evaluate((lever) => {
    const card = document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.closest(".bi-lever");
    const slots = [...(card?.querySelectorAll(".bi-lever__lights .bi-leds__slot") ?? [])];
    card?.scrollIntoView({ block: "center" });
    return { slots: slots.length, named: slots.map((s) => s.querySelector(".bi-leds__name")?.textContent.trim() ?? null).filter(Boolean), unasked: slots.filter((s) => s.classList.contains("is-unasked")).length };
  }, LEVER);
  check("the card shows the console's six lights while its check is open, PT Player 2's dark", lights.slots === 6 && lights.unasked >= 1, JSON.stringify(lights));
  await handResult(gm, ids.p1, "success");
  await sleep(2000);
  const lit = await gm.evaluate((lever, p1Id) => document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.closest(".bi-lever")?.querySelector(`.bi-lever__lights [data-user-id="${p1Id}"] .bi-led`)?.dataset.state ?? null, LEVER, ids.p1);
  check("a result lights PT Player 1's light on the card", lit === "success", lit);
  await gm.screenshot({ path: path.join(SHOTS, "01-card-lights.png") });
  await closeCheck(gm);
  await sleep(1500);

  // 1b. a question, to PT Player 1 alone
  await gm.evaluate((lever) => document.querySelector(`#bi-book .bi-lever__head[data-lever-id="${lever}"]`)?.click(), QUESTION);
  await sleep(1500);
  await gm.evaluate((lever) => document.querySelector(`#bi-book [data-action="askPlayers"][data-lever-id="${lever}"]`)?.click(), QUESTION);
  await sleep(3000);
  const promptAsked = await gm.evaluate(() => game.settings.get("blank-inheritance", "choicePrompt")?.prompt?.asked ?? null);
  const [q1, q2] = [await questionWindow(p1), await questionWindow(p2)];
  check("a split party: the question is put to PT Player 1 alone, and only they get its window", JSON.stringify(promptAsked) === JSON.stringify([ids.p1]) && q1 && !q2, `${JSON.stringify(promptAsked)}, p1 ${q1}, p2 ${q2}`);
  await gm.evaluate(async (m) => (await import(`${m}/foundry/choice-prompt.mjs`)).closeChoicePrompt(), M);
  await sleep(1500);

  // 3. a person's DC is a key (the People section, on the Main tab after the cards)
  await gm.evaluate(() => [...document.querySelectorAll("#bi-book [role=tab]")].find((b) => b.textContent.trim() === "Main")?.click());
  await sleep(1500);
  const dcKey = await gm.evaluate(() => {
    const b = [...document.querySelectorAll('#bi-book [data-action="askAgainst"]')].find((x) => x.dataset.personName?.includes("Sanza") && x.dataset.against === "Perception");
    if (!b) return null;
    b.scrollIntoView({ block: "center" });
    b.click();
    return b.textContent.replace(/\s+/g, " ").trim();
  });
  await sleep(3000);
  const against = await gm.evaluate(async (m) => { const s = (await import(`${m}/foundry/check-console.mjs`)).currentCheck(); return s ? { skills: s.skills, dc: s.dc, kind: s.source?.kind, asked: s.asked } : null; }, M);
  check("Whistle Sanza's Perception 16 is a key: Stealth or Deception at 16, asked of the players in the scene", dcKey && against?.kind === "book-person" && against.dc === 16 && JSON.stringify(against.skills) === '["stealth","deception"]' && JSON.stringify(against.asked) === JSON.stringify([ids.p1]), `${dcKey}; ${JSON.stringify(against)}`);
  await gm.screenshot({ path: path.join(SHOTS, "02-person-dc.png") });

  // 4. its result goes on the page; and an off-page check's too
  await handResult(gm, ids.p1, "criticalSuccess");
  await sleep(1000);
  await closeCheck(gm);
  await sleep(2500);
  const personLine = await lastEvent(gm);
  check("a check against a person leaves its line on the live page", personLine && /^Against Whistle Sanza's Perception: Stealth or Deception, DC 16\. .+: critical success\.$/.test(personLine), personLine);
  await gm.evaluate(async (m) => (await import(`${m}/foundry/check-console.mjs`)).askForWay("athletics", { dc: 15 }), M);
  await sleep(2500);
  await handResult(gm, ids.p1, "failure");
  await sleep(1000);
  await closeCheck(gm);
  await sleep(2500);
  const offLine = await lastEvent(gm);
  check("a check asked off the page leaves its line on the live page", offLine && /^Off the page: Athletics, DC 15\. .+: failure\.$/.test(offLine), offLine);
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    await closeCheck(gm);
    await gm.evaluate(async (m) => (await import(`${m}/foundry/choice-prompt.mjs`)).closeChoicePrompt(), M);
    if (saved) await gm.evaluate(async (m, s) => { await (await import(`${m}/foundry/book.mjs`)).updateBook(() => s); }, M, saved);
  } catch (err) { console.log("could not put the rig back:", err.message); }
  if (logs.length) console.log(logs.slice(0, 12).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
