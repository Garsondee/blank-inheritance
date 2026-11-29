/**
 * A Lore in the check console, in the playtest rig (port 30100), as the Gamemaster and a player on SwiftShader.
 *
 * Her word, 2026-11-29: "There are special ways to integrate with the SF2E Lore system". A check offers Society at DC 15
 * and Old Kurose Lore at DC 13 (`check: Society DC 15; Old Kurose Lore DC 13` on a page). The rig's players have no
 * characters (they make theirs at Induction), so PT Player 1 is lent one for the check and it is taken back after. Without
 * the Lore, the window offers it by its name, with a modifier (untrained, Intelligence at rank 0, as sf2e builds a Lore:
 * foundry/check-console.mjs#statisticFor), and pressing it rolls through sf2e's own Statistic at the check's base DC, 15
 * (the Rules Agent's ruling: a Lore's easier DC is for whoever has it). With a Lore item of that name on the sheet, the
 * same press rolls at the Lore's own DC, 13. Each roll's message carries its DC and a degree, which the dice card shows
 * and the console lights.
 *
 *   node tools/book/push-rig.mjs   (the adventure's module into the rig first)
 *   cmd /c start "" /belownormal /wait /b node tools/book/lore-check.mjs [--shots=<dir>]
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
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "book", "lore-check"));
mkdirSync(SHOTS, { recursive: true });
const URL_ = "http://localhost:30100";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 1600;
const H = 900;
const CONSOLE = "/modules/blank-inheritance/scripts/foundry/check-console.mjs";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];

async function open(name) {
  const context = browser.createBrowserContext ? await browser.createBrowserContext() : await browser.createIncognitoBrowserContext();
  const page = await context.newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) logs.push(`[${name} error] ${m.text().slice(0, 300)}`); });
  await page.goto(`${URL_}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); const o = [...s.options].find((x) => x.textContent.trim() === n); s.value = o?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(2500);
  return page;
}

let gm, p1, lent = null, loreItem = null;
try {
  gm = await open("Gamemaster");
  p1 = await open("PT Player 1");
  // lend PT Player 1 a character for the check (taken back in finally)
  lent = await gm.evaluate(async () => {
    const user = game.users.getName("PT Player 1");
    // the rig world has no characters (each player makes theirs at Induction): a plain one is made for the check, and
    // deleted after
    const actor = await Actor.create({ name: "Lore check (temporary)", type: "character" });
    if (!user || !actor) return null;
    const had = { character: user.character?.id ?? null, ownership: null, made: true };
    await actor.update({ [`ownership.${user.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
    await user.update({ character: actor.id });
    return { userId: user.id, actorId: actor.id, ...had };
  });
  await sleep(1500);
  const who = await p1.evaluate(() => ({ actor: game.user.character?.name ?? null, hasLore: !!game.user.character?.skills?.["old-kurose-lore"] }));
  check("the player has a character, and it has no Old Kurose Lore", who.actor && !who.hasLore, JSON.stringify(who));

  await gm.evaluate(async (url) => {
    const mod = await import(url);
    await mod.closeCheckConsole({ record: false });
    await mod.openCheckConsole({ briefId: null, key: null, source: { kind: "adhoc" }, skills: ["society", "old-kurose-lore"], dc: 15, wayDcs: { "old-kurose-lore": 13 }, blind: false });
  }, CONSOLE);
  await p1.waitForSelector('[id^="bi-check-player-"] [data-slug="old-kurose-lore"]', { timeout: 20000 }).catch(() => {});
  await sleep(800);
  const key = await p1.evaluate(() => {
    const b = document.querySelector('[id^="bi-check-player-"] [data-slug="old-kurose-lore"]');
    return b ? { text: b.textContent.replace(/\s+/g, " ").trim(), disabled: b.disabled, attribute: b.dataset.attribute } : null;
  });
  check("the player's window offers Old Kurose Lore by name, pressable, tinted Intelligence", key && !key.disabled && /Old Kurose Lore/.test(key.text) && key.attribute === "int", JSON.stringify(key));
  check("it shows a modifier (the untrained Lore, Intelligence at rank 0), not a dash", key && /[+-]\d/.test(key.text), key?.text);
  await p1.screenshot({ path: path.join(SHOTS, "01-player-window.png") });

  // the player presses it
  await p1.click('[id^="bi-check-player-"] [data-slug="old-kurose-lore"]');
  await sleep(4000);
  const roll = await gm.evaluate(() => {
    const m = game.messages.contents.at(-1);
    const ctx = m?.flags?.pf2e?.context ?? m?.flags?.sf2e?.context ?? null;
    return { domains: ctx?.domains ?? null, dc: ctx?.dc?.value ?? null, outcome: ctx?.outcome ?? null, total: m?.rolls?.[0]?.total ?? null };
  });
  check("without the Lore it is sf2e's own Lore check, untrained, at the check's base DC 15, with a degree", roll.dc === 15 && roll.outcome && (roll.domains ?? []).includes("old-kurose-lore") && (roll.domains ?? []).includes("lore-skill-check"), JSON.stringify(roll));
  const lit = await gm.evaluate(async (url) => {
    const mod = await import(url);
    const s = mod.currentCheck();
    return Object.values(s?.rolls ?? {}).map((r) => ({ skill: r.skill, degree: r.degree ?? null }));
  }, CONSOLE);
  check("the console recorded the player's Lore roll with its degree", lit.length === 1 && lit[0].skill === "old-kurose-lore" && lit[0].degree, JSON.stringify(lit));
  await gm.screenshot({ path: path.join(SHOTS, "02-gm-console.png") });

  // with the Lore on the sheet: the Lore's own DC
  loreItem = await gm.evaluate(async (actorId) => {
    const actor = game.actors.get(actorId);
    const [item] = await actor.createEmbeddedDocuments("Item", [{ type: "lore", name: "Old Kurose Lore", system: { proficient: { value: 1 } } }]);
    return item?.id ?? null;
  }, lent.actorId);
  await gm.evaluate(async (url) => {
    const mod = await import(url);
    await mod.closeCheckConsole({ record: false });
    await mod.openCheckConsole({ briefId: null, key: null, source: { kind: "adhoc" }, skills: ["society", "old-kurose-lore"], dc: 15, wayDcs: { "old-kurose-lore": 13 }, blind: false });
  }, CONSOLE);
  await p1.waitForSelector('[id^="bi-check-player-"] [data-slug="old-kurose-lore"]:not([disabled])', { timeout: 20000 }).catch(() => {});
  await sleep(1500);
  // pressed in the page: the window redraws as the check opens, and a handle taken before it would be stale
  await p1.evaluate(() => document.querySelector('[id^="bi-check-player-"] [data-slug="old-kurose-lore"]')?.click());
  await sleep(4000);
  const trained = await gm.evaluate(() => {
    const m = game.messages.contents.at(-1);
    const ctx = m?.flags?.pf2e?.context ?? m?.flags?.sf2e?.context ?? null;
    return { dc: ctx?.dc?.value ?? null, outcome: ctx?.outcome ?? null };
  });
  check("with Old Kurose Lore on the sheet the same press rolls at the Lore's own DC 13", trained.dc === 13 && trained.outcome, JSON.stringify(trained));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try { await gm?.evaluate(async (url) => (await import(url)).closeCheckConsole({ record: false }), CONSOLE); } catch { /* left as it was */ }
  // the lent character and the Lore item go back as they were
  try {
    if (lent) await gm.evaluate(async ({ userId, actorId, character }) => {
      await game.users.get(userId)?.update({ character });
      await game.actors.get(actorId)?.delete();
      // and the stage figure the stage made for it (foundry/stage-figures.mjs), by its name
      for (const npc of game.actors.filter((x) => x.type === "npc" && x.name === "Lore check (temporary)")) await npc.delete();
    }, lent);
  } catch (err) { console.log("could not put the lent character back:", err.message); }
  if (logs.length) console.log(logs.slice(0, 12).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
