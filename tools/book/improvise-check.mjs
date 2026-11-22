#!/usr/bin/env node
/**
 * The live check of a scene made at the table (design/improvised-scenes.md), in the playtest rig's Foundry (port 30100;
 * run `node tools/book/push-rig.mjs` first), as the GM, with real clicks and real typing:
 *
 *   1. New scene opens the sheet in place of the page, with "a new place near here" picked and a building found round
 *      the place the table is at; Another finds a different one.
 *   2. Make it and go live keeps a record in the rig's storage/, opens the page under "Made at the table", puts the
 *      table on it, and logs "Improvised: ..." in the session log.
 *   3. The page runs like any other: its check is a card; Edit page saves a new record and the Book shows it at once.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/improvise-check.mjs [--shots <dir>]
 *
 * It cleans up after itself: the records in the rig's storage/, the Book's state, and the active scene.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { MODULE_DIR, REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? path.resolve(REPO, args[args.indexOf("--shots") + 1]) : null;
const STORAGE = path.join(MODULE_DIR, "storage");
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const improvFiles = () => (existsSync(STORAGE) ? readdirSync(STORAGE).filter((f) => f.startsWith("book-improv-")) : []);
const before = new Set(improvFiles());

const browser = await launchChrome();
let restore = null;
try {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 2560, height: 1271 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await joinFoundry(page, "Gamemaster");
  await sleep(12000);
  const shot = async (name) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  };
  const click = async (selector) => {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await sleep(250);
    await el.click();
    await sleep(1300);
  };
  const text = (selector) => page.$eval(`#bi-book ${selector}`, (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");

  // The table at a place the map knows: a scene whose place is a published location (the Paper Lantern's if there is one).
  restore = await page.evaluate(async () => {
    const was = { scene: game.scenes.active?.id ?? null, book: game.settings.get("blank-inheritance", "bookState") };
    const withPlace = game.scenes.filter((s) => s.getFlag("blank-inheritance", "locationRef"));
    const target = withPlace.find((s) => s.getFlag("blank-inheritance", "locationRef") === "the-paper-lantern") ?? withPlace[0];
    if (target && !target.active) await target.update({ active: true });
    await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: "c1e1-the-train-back", live: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
    const api = game.modules.get("blank-inheritance").api;
    const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
    if (b && !b.isOpen) b.setOpen(true);
    await api.openBook("c1e1", "c1e1-the-train-back");
    return { ...was, at: target?.getFlag("blank-inheritance", "locationRef") ?? null };
  });
  await sleep(4000);
  check("the table is at a place on the map", Boolean(restore.at), restore.at ?? "no scene with a place");

  /* ---------------------------------------------------------------- 1. the sheet */
  await click("[data-action='improvise']");
  await sleep(2000);
  const sheet = await page.evaluate(() => ({
    open: Boolean(document.querySelector("#bi-book .bi-improv")),
    where: Boolean(document.querySelector("#bi-book .bi-improv__where"))
  }));
  check("New scene opens the sheet in place of the page", sheet.open);
  check("it asks for no place on the map (D121)", !sheet.where);
  await shot("improv-1-sheet");

  /* ---------------------------------------------------------------- 2. make it and go live */
  const title = `Live check ${Date.now() % 100000}`;
  await page.click("#bi-book .bi-improv__title");
  await page.keyboard.type(title, { delay: 10 });
  await page.select("#bi-book .bi-improv__skill[data-n='1']", "Diplomacy");
  await page.click("#bi-book .bi-improv__gets[data-n='1']");
  await page.keyboard.type("Old Lin says who else asked about the drains.", { delay: 5 });
  await page.click("#bi-book .bi-improv__people");
  await page.keyboard.type("Old Lin: keeps the noodle cart", { delay: 5 });
  await page.click("#bi-book .bi-improv__read");
  await page.keyboard.type("Steam rolls off a cart under a striped awning.", { delay: 5 });
  await shot("improv-2-filled");
  await click("[data-action='improvSave'][data-live='yes']");
  await sleep(3000);
  const made = improvFiles().filter((f) => !before.has(f));
  check("Make it keeps one record in storage/", made.length === 1, made.join(", "));
  const after = await page.evaluate(() => {
    const s = game.settings.get("blank-inheritance", "bookState");
    return {
      episode: s.episode, reading: s.reading, live: s.live,
      head: document.querySelector("#bi-book .bi-book__episode")?.textContent.replace(/\s+/g, " ").trim() ?? "",
      title: document.querySelector("#bi-book .bi-book__title")?.textContent.replace(/\s+/g, " ").trim() ?? "",
      where: document.querySelector("#bi-book .bi-book__where")?.textContent.trim() ?? "",
      read: document.querySelector("#bi-book .bi-book__part--open")?.textContent ?? ""
    };
  });
  check("the Book opens the page under Made at the table", after.episode === "improvised" && /Made at the table/.test(after.head) && after.title.includes(title), `${after.head} | ${after.title}`);
  check("the table is live on it", after.live === after.reading && /^improv-/.test(after.live ?? ""), after.live ?? "");
  check("its place is left for later", /decide later/i.test(after.where), after.where);
  check("its read-aloud is on Open", after.read.includes("Steam rolls off a cart"));
  const day = new Date().toISOString().slice(0, 10);
  const log = existsSync(path.join(STORAGE, "sessions", `${day}.json`)) ? readFileSync(path.join(STORAGE, "sessions", `${day}.json`), "utf8") : "";
  check("the session log says Improvised", log.includes(`Improvised: ${title}`));
  await shot("improv-3-page");

  /* ---------------------------------------------------------------- 3. it runs, and can be edited */
  await click("[data-action='part'][data-part='play']");
  const cards = await page.$$eval("#bi-book [data-action='focusLever']", (ns) => ns.map((n) => n.textContent.replace(/\s+/g, " ").trim()));
  check("its check is a card on Play", cards.some((c) => /Old Lin says who else asked/.test(c)), cards.join(" | ").slice(0, 120));
  await click("[data-action='editPage']");
  const area = await page.$("#bi-book .bi-book__edit-text");
  await area.evaluate((t) => {
    const n = "looks like: The party got what they came for.";
    const i = t.value.indexOf(n);
    t.focus();
    t.setSelectionRange(i, i + n.length);
  });
  await page.keyboard.type("looks like: Old Lin gave them the name.", { delay: 5 });
  await sleep(800);
  await click("[data-action='saveEdit']");
  await sleep(2500);
  const edited = improvFiles().filter((f) => !before.has(f));
  check("Edit page on it keeps a second record", edited.length === 2, `${edited.length} records`);
  await click("[data-action='part'][data-part='land']");
  const land = await text(".bi-book__part");
  check("the Book shows the edit at once", land.includes("Old Lin gave them the name"));
  check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  for (const f of improvFiles().filter((x) => !before.has(x))) rmSync(path.join(STORAGE, f), { force: true });
  if (restore) {
    try {
      const pages = await browser.pages();
      const page = pages[pages.length - 1];
      await page.evaluate(async (r) => {
        await game.settings.set("blank-inheritance", "bookState", r.book ?? {});
        if (r.scene && game.scenes.active?.id !== r.scene) await game.scenes.get(r.scene)?.update({ active: true });
      }, restore);
    } catch { /* the rig is reset by its snapshot if this fails */ }
  }
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
