#!/usr/bin/env node
/**
 * The attitude ledger's live check (design/npc-agent.md, "Attitudes"), in a real, running, local Foundry: both directions.
 *
 *   in a session   a REAL click on the GM Book's attitude dial; a haunt regular's shift (the haunt engine's own function); a real
 *                  click on the Character Card's attitude for a person the content sync made
 *   from the repo  a request file applied by the world sync's own function, once, and not again
 *   home again     the Book's storage copy read back by `npm run attitudes -- --local`, showing every change and who made it
 *
 *   node tools/attitudes/foundry-check.mjs [--port 30100]
 *
 * Run it in the playtest rig (port 30100, after `node tools/playtest/pt.mjs build`): its module copy has the Book's data, which
 * the local test world's copy on 30000 lacks.
 *
 * The world is shared: the Book's state and the haunt settings are saved to a file first and put back afterwards, the temporary
 * Actor and the request file are removed, and the run refuses to start while anyone else is connected.
 */

import { createRequire } from "node:module";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const argv = process.argv.slice(2);
const PORT = argv.includes("--port") ? argv[argv.indexOf("--port") + 1] : "30100";
const STORAGE = PORT === "30100" ? path.join(repo, "tools", "playtest", "foundry-data", "Data", "modules", "blank-inheritance", "storage") : path.join(repo, "module", "blank-inheritance", "storage");
const SAVED = path.join(os.tmpdir(), `bi-attitudes-check-saved-${PORT}.json`);
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * A real click on whatever matches `selector` NOW: the Book redraws itself whenever its state or a sync changes (a world sync
 * after a new build does), so a handle found a moment ago can be gone. Find, scroll, click; on a redraw, find it again.
 */
async function clickFresh(page, selector, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try {
      await page.waitForSelector(selector, { visible: true, timeout: 5000 });
      await page.$eval(selector, (el) => el.scrollIntoView({ block: "center" }));
      await sleep(250);
      await page.click(selector);
      return true;
    } catch {
      await sleep(600);
    }
  }
  return false;
}

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", protocolTimeout: 600000, args: ["--window-size=1700,1100", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1700, height: 1100 } });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let saved = null;

try {
  await page.goto(`http://localhost:${PORT}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 60000 });
  if (await page.$('select[name="userid"]')) await page.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster").value; });
  else await page.type('input[name="username"]', "Gamemaster");
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 180000 });
  // a GM's login runs the world sync when the build moved (it writes the Book's state too): let it finish before saving anything
  await sleep(25000);
  const others = await page.evaluate(() => game.users.filter((u) => u.active && !u.isSelf).map((u) => u.name));
  if (others.length) throw new Error(`others are connected (${others.join(", ")}): not touching a world someone is using`);
  errors.length = 0;

  // keep the world's own values in a file, so a crash half way can still be put right (foundry-test-cleanup memory)
  saved = await page.evaluate(() => ({ bookState: game.settings.get("blank-inheritance", "bookState"), hauntAttitudes: game.settings.get("blank-inheritance", "hauntAttitudes"), hauntFactions: game.settings.get("blank-inheritance", "hauntFactions") }));
  writeFileSync(SAVED, JSON.stringify(saved));
  await page.evaluate(async () => {
    const { emptyBookState } = await import("/modules/blank-inheritance/scripts/core/book/state.mjs");
    await game.settings.set("blank-inheritance", "bookState", { ...emptyBookState(), episode: "c1e1" });
  });

  // 1. the GM Book: a real click on Vetch's dial
  await page.evaluate(async () => {
    const book = await import("/modules/blank-inheritance/scripts/foundry/book.mjs");
    await book.openBook("c1e1", "c1e1-assembly");
  });
  // the people and their dials are in the page's Play part: press its tab, as the GM would
  await clickFresh(page, '[role="tab"][data-action="part"][data-part="play"]');
  await sleep(1200);
  const dial = '[data-action="attitude"][data-person-id="vetch"][data-step="friendly"]';
  const found = await clickFresh(page, dial);
  await sleep(1200);
  const afterBook = await page.evaluate(() => game.settings.get("blank-inheritance", "bookState"));
  check("the GM Book: a real click on Vetch's dial sets him friendly in the ledger, logged as the GM's", found && afterBook.attitudes?.vetch === "friendly" && afterBook.attitudeLog?.at(-1)?.by === "gm" && afterBook.attitudeLog.at(-1).from === "indifferent", JSON.stringify(afterBook.attitudeLog?.at(-1) ?? null));
  const pressed = await page.$eval(dial, (el) => el.getAttribute("aria-pressed")).catch(() => null);
  check("the Book shows the new step pressed", pressed === "true", String(pressed));

  // 2. a haunt regular: the haunt engine's own shift, through the Book's haunt page
  const haunt = await page.evaluate(async () => {
    const book = (await (await fetch("/modules/blank-inheritance/data/campaign/book/haunts.json")).json());
    const scene = book.scenes.find((s) => (s.regulars ?? []).some((r) => r.id === "kazue"));
    const { shiftHauntRegular } = await import("/modules/blank-inheritance/scripts/foundry/book-haunts.mjs");
    const entry = await shiftHauntRegular(scene, "kazue", 1);
    const state = game.settings.get("blank-inheritance", "bookState");
    const places = game.settings.get("blank-inheritance", "hauntAttitudes");
    const place = Object.values(places).find((p) => (p.history ?? []).some((h) => h.regular === "kazue" && h.at === entry?.at)) ?? null;
    return { entry, ledger: state.attitudes.kazue ?? null, log: state.attitudeLog.at(-1), placeAttitudes: place?.attitudes ?? null, placeHistory: place?.history?.at(-1) ?? null };
  });
  check("a haunt regular's shift lands in the ledger, logged as the haunt's", haunt.ledger === haunt.entry?.to && haunt.log?.by === "haunt" && haunt.log.person === "kazue", JSON.stringify({ ledger: haunt.ledger, log: haunt.log }));
  check("the haunt's place keeps its history but no longer stores the step", haunt.placeHistory?.regular === "kazue" && haunt.placeAttitudes && Object.keys(haunt.placeAttitudes).length === 0, JSON.stringify(haunt.placeAttitudes));

  // 3. the Character Card: a real click for a person the content sync made (a temporary Actor carrying Nobu's source id)
  const actorId = await page.evaluate(async () => {
    const a = await Actor.create({ name: "TEST FIXTURE — Nobu (attitude check)", type: "npc", flags: { "blank-inheritance": { sourceId: "nobu", sourceHash: "x", attitudeCheck: true } } });
    const { openCharacterCard } = await import("/modules/blank-inheritance/scripts/foundry/character-card.mjs");
    openCharacterCard(a.id);
    return a.id;
  });
  const cardButton = '[data-action="setAttitude"][data-attitude="helpful"]';
  const cardFound = await clickFresh(page, cardButton);
  await sleep(1200);
  const card = await page.evaluate(() => {
    const s = game.settings.get("blank-inheritance", "bookState");
    return { ledger: s.attitudes.nobu ?? null, log: s.attitudeLog.at(-1), flag: game.actors.find((a) => a.getFlag("blank-inheritance", "attitudeCheck"))?.getFlag("blank-inheritance", "social") ?? null };
  });
  check("the Character Card: a real click sets Nobu helpful in the ledger (not on the Actor), logged as the card's", cardFound && card.ledger === "helpful" && card.log?.by === "card" && !card.flag, JSON.stringify(card));

  // 4. from the repo: a request, applied by the world sync's own function, once
  const dir = path.join(STORAGE, "attitude-check");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "attitude-requests.json"), JSON.stringify({ requests: [{ id: "check-1", person: "comms-officer", to: "unfriendly", why: "they read her mail (live check)" }, { id: "check-2", person: "vetch", to: "smitten", why: "a typo" }] }));
  const repoSide = await page.evaluate(async () => {
    const { applyRepoAttitudeRequests } = await import("/modules/blank-inheritance/scripts/foundry/attitude-ledger.mjs");
    const first = await applyRepoAttitudeRequests({ path: "storage/attitude-check/attitude-requests.json" });
    const second = await applyRepoAttitudeRequests({ path: "storage/attitude-check/attitude-requests.json" });
    const s = game.settings.get("blank-inheritance", "bookState");
    return { first, second, wren: s.attitudes.wren ?? null, applied: s.attitudeRequests };
  });
  check("a request from the repo is applied (comms-officer is the cast's Wren), logged as Claude's, said with its reason", repoSide.first.applied.length === 1 && repoSide.wren === "unfriendly" && repoSide.first.applied[0].why.includes("live check"), JSON.stringify(repoSide.first.applied));
  check("a bad request is refused once with its reason; nothing is applied twice", repoSide.first.refused.length === 1 && repoSide.second.applied.length === 0 && repoSide.second.refused.length === 0, JSON.stringify(repoSide.first.refused));

  // 5. home again: the Book files its state in storage/, and `npm run attitudes -- --local` reads every change back
  await sleep(3500);
  const out = execFileSync(process.execPath, [path.join(repo, "tools/attitudes/attitudes.mjs"), "log", "--local", STORAGE], { encoding: "utf8" });
  check("home again: npm run attitudes reads the filed state, with each change and who made it", /Section Officer Vetch\s+indifferent -> friendly {2}by gm/.test(out) && /by haunt/.test(out) && /by card/.test(out) && /by claude/.test(out), out.split("\n").slice(-5).join(" | "));

  await page.evaluate(async (id) => { await game.actors.get(id)?.delete(); }, actorId);
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
} catch (err) {
  check("the check ran to the end", false, err.stack?.split("\n").slice(0, 3).join(" | "));
} finally {
  // put the world's own values back, and take away what the check made
  try {
    if (saved) {
      await page.evaluate(async (saved) => {
        for (const [k, v] of Object.entries(saved)) await game.settings.set("blank-inheritance", k, v);
        for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "attitudeCheck"))) await a.delete();
      }, saved);
      await sleep(3000); // let the Book refile its restored state in storage/
      rmSync(SAVED, { force: true });
    }
  } catch (err) {
    console.log(`COULD NOT RESTORE the world's attitude settings: they are saved in ${SAVED}`);
  }
  rmSync(path.join(STORAGE, "attitude-check"), { recursive: true, force: true });
  await browser.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
