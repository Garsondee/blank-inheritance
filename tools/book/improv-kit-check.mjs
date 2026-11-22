#!/usr/bin/env node
/**
 * The live check of the improv kit (design/improv-kit.md), in the playtest rig's Foundry (port 30100; run
 * `node tools/book/push-rig.mjs` first), as the GM, with real clicks and real typing:
 *
 *   1. New scene: a category of backdrops, a backdrop picked, Make it and go live: a Foundry scene with that picture, a
 *      Stagecraft stage, the table on it, and the backdrop no longer offered.
 *   2. Bring on: someone made from GM Core's numbers with a portrait is an Actor on the stage; someone from SF2E's
 *      compendium too.
 *   3. Trackers: a Progress tracker shown to the table as a strip and moved with +; a Countdown; End and Remove.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/improv-kit-check.mjs [--shots <dir>]
 *
 * It cleans up after itself: the scene, the actors, the folders, the records in storage/, the trackers and the Book.
 */

import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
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
let page = null;
let restore = null;
try {
  page = await (await browser.createBrowserContext()).newPage();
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
  const click = async (selector, wait = 1300) => {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await sleep(250);
    await el.click();
    await sleep(wait);
  };
  const type = async (selector, text) => {
    await page.click(`#bi-book ${selector}`);
    await page.keyboard.type(text, { delay: 5 });
  };

  restore = await page.evaluate(async () => {
    const was = { scene: game.scenes.active?.id ?? null, book: game.settings.get("blank-inheritance", "bookState"), trackers: game.settings.get("blank-inheritance", "trackers") };
    await game.settings.set("blank-inheritance", "trackers", { version: 1, list: [] });
    await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: "c1e1-the-train-back", live: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
    const api = game.modules.get("blank-inheritance").api;
    const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
    if (b && !b.isOpen) b.setOpen(true);
    await api.openBook("c1e1", "c1e1-the-train-back");
    return was;
  });
  await sleep(3000);

  /* ---------------------------------------------------------------- 1. a scene from a backdrop */
  await click("[data-action='improvise']", 2500);
  const shelf = await page.$$eval("#bi-book [data-action='improvBackdropCat']", (ns) => ns.map((n) => n.dataset.category));
  check("New scene offers the backdrops by category", shelf.length >= 8, shelf.join(", "));
  await click("[data-action='improvBackdropCat'][data-category='shopfronts']", 1500);
  const thumbs = await page.$$eval("#bi-book [data-action='improvBackdrop']", (ns) => ns.map((n) => n.dataset.backdrop));
  check("a category shows its backdrops as pictures", thumbs.length > 3 && thumbs.every((t) => t.startsWith("shopfronts-")), `${thumbs.length}`);
  const picked = thumbs[0];
  await type(".bi-improv__title", "Kit check: the shopfront");
  await click(`[data-action='improvBackdrop'][data-backdrop='${picked}']`, 1500);
  const kept = await page.$eval("#bi-book .bi-improv__title", (n) => n.value);
  check("picking a backdrop keeps what was typed", kept === "Kit check: the shopfront", kept);
  await shot("kit-1-backdrops");
  await click("[data-action='improvSave'][data-live='yes']", 6000);
  const made = await page.evaluate((id) => {
    const s = game.scenes.find((x) => x.getFlag("blank-inheritance", "backdropId") === id);
    return s ? { id: s.id, active: s.active, briefRef: s.getFlag("blank-inheritance", "briefRef"), stage: Boolean(s.flags?.stagecraft?.stage), src: s.levels?.contents?.[0]?.background?.src ?? s.background?.src ?? null, folder: s.folder?.name ?? null } : null;
  }, picked);
  check("Make it makes a scene with the backdrop as its picture", Boolean(made) && String(made.src).endsWith(`/backdrops/${picked}.webp`), made?.src ?? "no scene");
  check("the scene is a Stagecraft stage, in Made at the table", made?.stage === true && made?.folder === "Made at the table");
  check("the table is on it (Go live found it by its page)", made?.active === true && /^improv-/.test(made?.briefRef ?? ""), made?.briefRef ?? "");
  await sleep(4000);
  await shot("kit-2-scene");
  await click("[data-action='improvise']", 2500);
  await click("[data-action='improvBackdropCat'][data-category='shopfronts']", 1500);
  const after = await page.$$eval("#bi-book [data-action='improvBackdrop']", (ns) => ns.map((n) => n.dataset.backdrop));
  check("a backdrop used once is not offered again", !after.includes(picked));
  await click("[data-action='improvCancel']");

  /* ---------------------------------------------------------------- 2. bring someone on */
  await click("[data-action='drawer'][data-drawer='people']", 3000);
  await type(".bi-people__name", "Old Lin");
  await type(".bi-people__is", "keeps the noodle cart");
  const portrait = await page.$eval("#bi-book [data-action='peoplePortrait']", (n) => n.dataset.portrait).catch(() => null);
  if (portrait) await click(`[data-action='peoplePortrait'][data-portrait='${portrait}']`, 1200);
  await shot("kit-3-make");
  await click("[data-action='peopleMake']", 6000);
  const lin = await page.evaluate(() => {
    const a = game.actors.find((x) => x.name === "Old Lin" && x.getFlag("blank-inheritance", "madeAtTheTable"));
    const cast = game.scenes.active?.getFlag("blank-inheritance", "stage")?.cast ?? [];
    return a ? { id: a.id, type: a.type, hp: a.system?.attributes?.hp?.max, ac: a.system?.attributes?.ac?.value, img: a.img, onStage: cast.some((m) => m.actorId === a.id) } : null;
  });
  check("Make them makes an SF2E NPC from GM Core's numbers", lin?.type === "npc" && lin.hp > 0 && lin.ac > 0, lin ? `HP ${lin.hp}, AC ${lin.ac}` : "no actor");
  check("with the portrait picked", !portrait || String(lin?.img).includes(`/people/${portrait}.webp`), lin?.img ?? "");
  check("and puts them on the stage", lin?.onStage === true);
  await click("[data-action='peopleTab'][data-tab='compendium']", 1500);
  await click("[data-action='peopleSearch']", 15000);
  const found = await page.$$eval("#bi-book [data-action='peopleFromCompendium']", (ns) => ns.length);
  check("the compendium search finds creatures near the party's level", found > 0, `${found}`);
  await shot("kit-4-compendium");
  if (found) {
    await click("[data-action='peopleFromCompendium']", 6000);
    const brought = await page.evaluate(() => {
      const a = game.actors.find((x) => x.getFlag("blank-inheritance", "fromCompendium"));
      const cast = game.scenes.active?.getFlag("blank-inheritance", "stage")?.cast ?? [];
      return a ? { name: a.name, onStage: cast.some((m) => m.actorId === a.id) } : null;
    });
    check("one brought from the compendium is on the stage too", brought?.onStage === true, brought?.name ?? "none");
  }

  /* ---------------------------------------------------------------- 3. trackers */
  await click("[data-action='drawer'][data-drawer='trackers']", 1500);
  await type(".bi-trkform__name", "Fix the pump");
  await click("[data-action='trkAdd']:not([data-kind])", 2000);
  let strip = await page.$eval("#bi-trackers", (n) => ({ hidden: n.hidden, text: n.textContent.replace(/\s+/g, " ").trim() })).catch(() => null);
  check("a tracker is shown to the table as a strip", strip && !strip.hidden && /Fix the pump/.test(strip.text) && /0 of 4/.test(strip.text), strip?.text.slice(0, 80) ?? "");
  await click("[data-action='trkNudge'][data-delta='1']", 1500);
  strip = await page.$eval("#bi-trackers", (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  check("+ moves it, and every screen's strip follows", /1 of 4/.test(strip), strip.slice(0, 80));
  await click("[data-action='trkAdd'][data-kind='countdown']", 1200);
  await type(".bi-trkform__name", "The tide");
  await type(".bi-trkform__then", "the tunnel floods");
  await click("[data-action='trkAdd']:not([data-kind])", 2000);
  strip = await page.$eval("#bi-trackers", (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  check("a Countdown says how long is left and what then", /6 rounds left · then the tunnel floods/.test(strip), strip.slice(0, 140));
  await shot("kit-5-trackers");
  const id = await page.evaluate(() => game.settings.get("blank-inheritance", "trackers").list[0].id);
  await click(`[data-action='trkEnd'][data-id='${id}']`, 1500);
  strip = await page.$eval("#bi-trackers", (n) => n.textContent).catch(() => "");
  check("End takes it off the table's strip", !/Fix the pump/.test(strip));
  await click(`[data-action='trkRemove'][data-id='${id}']`, 500);
  await click(`[data-action='trkRemove'][data-id='${id}']`, 1500);
  const left = await page.evaluate(() => game.settings.get("blank-inheritance", "trackers").list.map((t) => t.name));
  check("Remove (pressed twice) takes it away", left.length === 1 && left[0] === "The tide", left.join(", "));
  check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  for (const f of improvFiles().filter((x) => !before.has(x))) rmSync(path.join(STORAGE, f), { force: true });
  if (page && restore) {
    try {
      await page.evaluate(async (r) => {
        if (r.scene && game.scenes.active?.id !== r.scene) await game.scenes.get(r.scene)?.update({ active: true });
        for (const s of game.scenes.filter((x) => x.getFlag("blank-inheritance", "kind") === "improvised")) await s.delete();
        for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "madeAtTheTable") || x.getFlag("blank-inheritance", "fromCompendium"))) await a.delete();
        for (const f of game.folders.filter((x) => x.getFlag("blank-inheritance", "improv"))) await f.delete();
        await game.settings.set("blank-inheritance", "trackers", r.trackers ?? { version: 1, list: [] });
        await game.settings.set("blank-inheritance", "bookState", r.book ?? {});
      }, restore);
    } catch (err) {
      console.log(`cleanup did not finish: ${err.message}`);
    }
  }
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
