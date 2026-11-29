/**
 * The natural 20 and natural 1 on the result card, in the playtest rig (port 30100), as the Gamemaster on SwiftShader, on
 * the scene the rig shows. Her word, 2026-11-29: "give the natural 1 and the natural 20 roll some special love ... NAT 1 and
 * NAT 20 are special in addition to being crit success or fail".
 *
 * Two chat rolls of 1d20 + 7, the d20 set to 20 and then to 1 before they are posted, go the ordinary way: Stagecraft's dice
 * chooser throws them and the card reads the natural from Foundry's own roll data (core/dice/read.mjs#naturalOf). The card
 * must carry sc-nat-20 (its burst and its plaque) and sc-nat-1 (its chips, its dust and its plaque), and no crack.
 *
 *   copy module/stagecraft/{dist,lang,styles,module.json} into the rig first (or node tools/stagecraft/luck-rig-check.mjs --push)
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/dice-nat-check.mjs [--shots=<dir>]
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { chromeArgs } from "./bench/kit.mjs";
import { REPO } from "../playtest/paths.mjs";

const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "stagecraft", "dice-nat"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 1600;
const H = 900;

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];
try {
  const gm = await (await browser.createBrowserContext()).newPage();
  gm.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster").value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(6000);
  const stage = await gm.evaluate(() => !!game.modules.get("stagecraft")?.api?.stage?.());
  check("a Stagecraft stage is up on the rig's scene", stage);

  for (const [face, label] of [[20, "natural-20"], [1, "natural-1"]]) {
    const id = await gm.evaluate(async (n) => {
      const roll = new Roll("1d20 + 7");
      await roll.evaluate();
      roll.terms[0].results[0].result = n;
      roll._total = n + 7;
      const msg = await roll.toMessage({ flavor: `Natural ${n} (rig check)` });
      return msg.id;
    }, face);
    // wait for its card to come up (the dice land, then rise, on the CPU this is slow)
    // the first throw on the CPU also builds the dice, so it may take a couple of minutes
    await gm.waitForFunction((n) => document.querySelector(`.stagecraft-dice-results .sc-roll.sc-nat-${n}.is-up`), { timeout: 180000 }, face).catch(() => {});
    await sleep(1800);
    const card = await gm.evaluate(() => {
      const c = [...document.querySelectorAll(".stagecraft-dice-results .sc-roll.is-up")].at(-1);
      if (!c) return null;
      return {
        cls: c.className,
        plaque: [...(c.querySelector(".sc-nat")?.children ?? [])].map((x) => x.textContent).join(" ") || null,
        burst: !!c.querySelector(".sc-burst"),
        shards: c.querySelectorAll(".sc-shard").length,
        crack: !!c.querySelector(".sc-crack"),
        total: c.querySelector(".sc-medal-v")?.textContent ?? null
      };
    });
    const ok = face === 20
      ? card?.cls.includes("sc-nat-20") && card.burst && card.plaque === "Natural 20" && !card.crack
      : card?.cls.includes("sc-nat-1") && card.shards === 4 && card.plaque === "Natural 1" && !card.crack;
    check(`a chat roll whose d20 shows ${face} gets the natural ${face}'s look on its card`, ok, JSON.stringify(card));
    await gm.screenshot({ path: path.join(SHOTS, `${label}.png`) });
    await gm.evaluate((mid) => game.messages.get(mid)?.delete(), id);
    await sleep(6000);
  }
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
