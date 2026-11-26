#!/usr/bin/env node
/**
 * The GM Book's live check, in the playtest rig's Foundry (port 30100; run `node tools/book/push-rig.mjs` first), as the
 * GM, with real clicks and real typing:
 *
 *   1. First Contact's fight: open the fight card, press Set up the fight twice (it is one-way, so the first press
 *      arms it). The combat has the party and three tracks named the way Wren calls them, each with the shipped
 *      Ferrofluid Ooze's own numbers.
 *   2. Editing a page: Edit page on The Train Back; a line that breaks the page is refused under the box; a real edit
 *      saves into the rig's storage/ and the Book shows it at once, marked as her edit.
 *   3. Her seal (D097): Seal this page arms, then seals the page as she sees it (her edit included); the Book shows it
 *      sealed at once.
 *   4. Home: `tools/book/edits.mjs pull --rig` merges the edit into gm-book/ word for word, then records the seal
 *      through tools/book/seal.mjs: the page says status: live and its review record says who sealed it in the Book.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/live-check.mjs [--shots reviews/gm-book-shots/after]
 *
 * It cleans up after itself: the combat and the actors it made, the record in the rig's storage/, and the page,
 * harvest copy and ledger entry on this side.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { MODULE_DIR, REPO } from "../playtest/paths.mjs";
import { BOOK_HOME } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? path.resolve(REPO, args[args.indexOf("--shots") + 1]) : null;
// The old plot's page, retired on 23 November 2026 (D154): this check needs a 2.0 page before it can run again.
const PAGE_FILE = `${BOOK_HOME}/c1e1/09-the-train-back.md`;
const STORAGE = path.join(MODULE_DIR, "storage");
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const browser = await launchChrome();
const pageBefore = readFileSync(path.join(REPO, PAGE_FILE), "utf8");
const LEDGER = path.join(REPO, "data", "book", "edits.json");
const ledgerBefore = existsSync(LEDGER) ? readFileSync(LEDGER, "utf8") : null;
let recordName = null;
let sealName = null;
const REVIEW = path.join(REPO, BOOK_HOME, "reviews", "c1e1-the-train-back.json");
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
  const openOn = async (episode, scene) => {
    await page.evaluate(async (e, s) => {
      await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: e, reading: s, live: s, liveSince: Date.now() - 14 * 60000, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
      await game.settings.set("blank-inheritance", "bookWidth", 0);
      const api = game.modules.get("blank-inheritance").api;
      const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
      if (b && !b.isOpen) b.setOpen(true);
      await api.openBook(e, s);
    }, episode, scene);
    await sleep(2000);
  };

  /* ---------------------------------------------------------------- 1. First Contact's fight */
  const fightFlag = "c1e2-first-contact";
  await page.evaluate(async (id) => {
    for (const c of game.combats.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === id)) await c.delete();
    for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === id)) await a.delete();
  }, fightFlag);
  await openOn("c1e2", "c1e2-first-contact");
  await click("[data-action='part'][data-part='play']");
  await click("[data-action='focusLever'][data-lever-id='the-fight']");
  await click("[data-action='fight']");
  const armed = await page.$eval("#bi-book [data-action='fight']", (b) => b.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  check("Set up the fight arms on the first press and says so", /again/i.test(armed), armed.slice(0, 80));
  await click("[data-action='fight']");
  await sleep(4000);
  const fight = await page.evaluate((id) => {
    const combat = game.combats.find((c) => c.getFlag("blank-inheritance", "fight")?.encounterId === id);
    if (!combat) return null;
    const tracks = game.actors.filter((a) => a.getFlag("blank-inheritance", "fight")?.encounterId === id);
    return {
      names: combat.combatants.map((c) => c.name),
      tracks: tracks.map((a) => ({ name: a.name, ac: a.system?.attributes?.ac?.value, hp: a.system?.attributes?.hp?.max, level: a.system?.details?.level?.value })),
      party: combat.combatants.filter((c) => c.actor?.type === "character").length
    };
  }, fightFlag);
  check("the second press makes the combat", Boolean(fight));
  check("the three tracks are named as Wren calls them", ["Track one", "Track two", "Track three"].every((n) => fight?.names.includes(n)), fight?.names.join(", "));
  check("each track has the shipped Ferrofluid Ooze's numbers (level 2, AC 13, HP 60)", fight?.tracks.length === 3 && fight.tracks.every((t) => t.level === 2 && t.ac === 13 && t.hp === 60));
  check("the party is in the fight too", (fight?.party ?? 0) >= 1, `${fight?.party ?? 0} characters`);
  await page.evaluate(() => ui.combat?.renderPopout?.() ?? ui.sidebar?.changeTab?.("combat", "primary"));
  await sleep(1500);
  await shot("24-book-first-contact-fight");
  await page.evaluate(async (id) => {
    for (const c of game.combats.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === id)) await c.delete();
    for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === id)) await a.delete();
    for (const f of game.folders.filter((x) => x.getFlag("blank-inheritance", "fight") === id)) await f.delete();
  }, fightFlag);
  // Every window but the Book's own, so the next shots show the Book (the encounter tracker this opened, and any
  // system notice that appeared meanwhile).
  await page.evaluate(async () => {
    for (const w of Object.values(ui.windows ?? {})) await w.close?.({ force: true });
    for (const w of [...foundry.applications.instances.values()]) if (w.id !== "bi-book" && w.options?.window?.frame !== false && w.rendered) await w.close?.();
  });
  await sleep(800);

  /* ---------------------------------------------------------------- 2. editing a page */
  await openOn("c1e1", "c1e1-the-train-back");
  await click("[data-action='editPage']");
  const area = await page.$("#bi-book .bi-book__edit-text");
  check("Edit page opens the page's own text", Boolean(area) && (await area.evaluate((t) => t.value.startsWith("---\nid: c1e1-the-train-back"))));
  await shot("25-book-edit-page");

  const select = async (needle) => {
    await area.evaluate((t, n) => {
      const i = t.value.indexOf(n);
      t.focus();
      t.setSelectionRange(i, i + n.length);
    }, needle);
  };
  // A line that breaks the page: refused under the box, Save off.
  await select("## Landings");
  await page.keyboard.type("## Landingz", { delay: 15 });
  await sleep(700);
  const bad = await page.evaluate(() => ({ text: document.querySelector("#bi-book .bi-book__edit-status")?.textContent ?? "", disabled: document.querySelector("#bi-book .bi-book__edit-save")?.disabled }));
  check("a page that no longer reads is refused, with the line, and Save is off", /Line \d+/.test(bad.text) && bad.disabled === true, bad.text.slice(0, 100));
  await shot("26-book-edit-refused");
  await select("## Landingz");
  await page.keyboard.type("## Landings", { delay: 15 });
  // A real edit.
  await select("A quiet ride back");
  await page.keyboard.type("A slow, quiet ride back", { delay: 15 });
  await sleep(700);
  const good = await page.evaluate(() => ({ text: document.querySelector("#bi-book .bi-book__edit-status")?.textContent ?? "", disabled: document.querySelector("#bi-book .bi-book__edit-save")?.disabled }));
  check("the edited page reads, and Save is on", /Reads as a page/.test(good.text) && good.disabled === false, good.text);
  const before = new Set(existsSync(STORAGE) ? readdirSync(STORAGE) : []);
  await click("[data-action='saveEdit']");
  await sleep(2500);
  const after = existsSync(STORAGE) ? readdirSync(STORAGE) : [];
  recordName = after.find((n) => n.startsWith("book-edit-c1e1-the-train-back-") && !before.has(n)) ?? null;
  check("Save writes one record into the module's storage/", Boolean(recordName), recordName ?? "none");
  const shown = await page.evaluate(() => ({
    point: document.querySelector("#bi-book .bi-book__point")?.textContent ?? "",
    chip: document.querySelector("#bi-book .bi-book__edited")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
    editing: Boolean(document.querySelector("#bi-book .bi-book__edit-text"))
  }));
  check("the Book shows her version at once", /A slow, quiet ride back/.test(shown.point) && !shown.editing);
  check("the page is marked as her edit, with when", /Your edit · saved just now/.test(shown.chip), shown.chip);
  await shot("27-book-edit-saved");
  // 3. her seal
  await click("[data-action='sealPage']");
  const sealArmed = await page.$eval("#bi-book [data-action='sealPage']", (b) => b.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  check("Seal this page arms on the first press and says what it means", /Press again: seal The Train Back/.test(sealArmed), sealArmed);
  await click("[data-action='sealPage']");
  await sleep(1500);
  const afterSeal = await page.evaluate(() => ({
    sealed: document.querySelector("#bi-book .bi-book__sealed")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
    draft: Boolean(document.querySelector("#bi-book .bi-book__draft")),
    key: Boolean(document.querySelector("#bi-book [data-action='sealPage']"))
  }));
  check("the second press seals it: the Book says Sealed and the Draft mark and key are gone", /Sealed · saved just now/.test(afterSeal.sealed) && !afterSeal.draft && !afterSeal.key, afterSeal.sealed);
  sealName = (existsSync(STORAGE) ? readdirSync(STORAGE) : []).find((n) => n.startsWith("book-seal-c1e1-the-train-back-")) ?? null;
  check("the seal is one record in the module's storage/", Boolean(sealName), sealName ?? "none");
  await shot("28-book-sealed");
  await page.evaluate(() => location.reload());
  await sleep(14000);
  await openOn("c1e1", "c1e1-the-train-back");
  const reloaded = await page.evaluate(() => document.querySelector("#bi-book .bi-book__point")?.textContent ?? "");
  check("after a reload (a deploy, another day) the Book still shows her version", /A slow, quiet ride back/.test(reloaded));
  check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
} finally {
  await browser.close();
}

/* ---------------------------------------------------------------- 3. home */
if (recordName) {
  const pull = spawnSync(process.execPath, [path.join(REPO, "tools", "book", "edits.mjs"), "pull", "--rig"], { cwd: REPO, encoding: "utf8" });
  console.log(pull.stdout.split("\n").map((l) => `      ${l}`).join("\n"));
  const merged = readFileSync(path.join(REPO, PAGE_FILE), "utf8");
  check("the pull merges her record into the page, word for word", merged.includes("A slow, quiet ride back") && merged.replace("status: live", "status: drafted") === pageBefore.replace("A quiet ride back", "A slow, quiet ride back"));
  if (sealName) {
    const review = existsSync(REVIEW) ? JSON.parse(readFileSync(REVIEW, "utf8")) : null;
    check("the pull records her seal through seal.mjs: the page says live", /^status: live$/m.test(merged));
    check("its review record says it was sealed by reading in the Book, by whom", review?.authoring?.status === "live" && review.authoring.review?.route === "read-in-the-book" && review.authoring.gradedBy === "Gamemaster");
  }
  if (SHOTS) writeFileSync(path.join(SHOTS, "29-book-edit-pull.txt"), pull.stdout);

  // Clean up: this was a test edit.
  writeFileSync(path.join(REPO, PAGE_FILE), pageBefore);
  rmSync(path.join(STORAGE, recordName), { force: true });
  rmSync(path.join(REPO, "harvest", "book-edits", recordName), { force: true });
  if (sealName) {
    rmSync(path.join(STORAGE, sealName), { force: true });
    rmSync(path.join(REPO, "harvest", "book-edits", sealName), { force: true });
  }
  rmSync(REVIEW, { force: true });
  // The ledger goes back exactly as it was before the run (it is a tracked file the Book deploys; found 2026-10-25:
  // deleting it when its test entries were gone left the repo without one).
  if (ledgerBefore !== null) writeFileSync(LEDGER, ledgerBefore);
  else rmSync(LEDGER, { force: true });
  spawnSync(process.execPath, [path.join(REPO, "tools", "book", "build.mjs")], { cwd: REPO, encoding: "utf8" });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length) process.exit(1);
