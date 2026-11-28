#!/usr/bin/env node
/**
 * Two Book handouts as a player sees them, in the playtest rig (port 30100): the GM gives each the way the Book's Give card
 * does (foundry/handouts.mjs#fileHandout, to the table), then one player opens each from their Papers, and its page is
 * photographed on that player's screen. Run `node tools/book/push-rig.mjs` first.
 *
 *   node tools/book/handout-look.mjs [--ids e0/the-page-for-the-players,b1c1e1/liberty-for-the-players] [--out reviews/...]
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { puppeteer, joinFoundry, sleep } from "../playtest/browser/chrome.mjs";
import { CHROME, REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const URL = opt("url", "http://localhost:30100");
const IDS = opt("ids", "e0/the-page-for-the-players,b1c1e1/liberty-for-the-players").split(",").map((s) => s.split("/"));
const OUT = path.resolve(REPO, opt("out", "reviews/feedback-2026-11-28-book-test/handouts"));
const VIEW = { width: 2560, height: 1271 };
await mkdir(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", defaultViewport: null, args: ["--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--window-size=${VIEW.width},${VIEW.height}`] });
const results = [];
try {
  const gmCtx = await browser.createBrowserContext();
  const gm = await gmCtx.newPage();
  await gm.setViewport(VIEW);
  await joinFoundry(gm, "Gamemaster", { url: URL });
  await sleep(3000);
  const player = await gm.evaluate(() => game.users.find((u) => !u.isGM)?.name ?? null);
  if (!player) throw new Error("the rig has no player user");
  // the GM gives each paper to the table, as the Give card does
  const titles = await gm.evaluate(async (ids) => {
    const { fileHandout } = await import("/modules/blank-inheritance/scripts/foundry/handouts.mjs");
    const out = [];
    for (const [ep, id] of ids) {
      const book = await (await fetch(`/modules/blank-inheritance/data/campaign/book/${ep}.json`)).json();
      const h = (book.handouts ?? []).find((x) => x.id === id);
      out.push({ id, title: h?.title ?? null, filed: h ? await fileHandout(h, { audience: "table", confirm: false }) : false });
    }
    return out;
  }, IDS);
  for (const t of titles) console.log(`${t.filed ? "PASS" : "FAIL"}  given to the table: ${t.title ?? t.id}`);
  // a player opens each from their Papers
  const pCtx = await browser.createBrowserContext();
  const p = await pCtx.newPage();
  await p.setViewport(VIEW);
  await joinFoundry(p, player, { url: URL });
  await sleep(3000);
  for (const t of titles) {
    const seen = await p.evaluate(async (title) => {
      for (const app of [...(foundry.applications.instances?.values?.() ?? [])]) if (app.options?.window?.frame !== false) await app.close({ animate: false }).catch(() => {});
      const page = game.journal.contents.flatMap((e) => e.pages.contents).find((pg) => pg.name === title && pg.testUserPermission(game.user, "OBSERVER"));
      if (!page) return null;
      await page.parent.sheet.render({ force: true, pageId: page.id });
      await new Promise((r) => setTimeout(r, 1500));
      const text = page.text?.content ?? "";
      return { name: page.name, words: text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), watcher: /watcher/i.test(text) };
    }, t.title);
    const file = path.join(OUT, `${t.id}.png`);
    await p.screenshot({ path: file });
    results.push({ ...t, player, seen });
    console.log(`${seen ? "PASS" : "FAIL"}  ${player} sees "${t.title}"${seen ? `: ${seen.words.slice(0, 140)}…` : ""}`);
    if (seen) console.log(`${seen.watcher ? "FAIL" : "PASS"}  "${t.title}" never names the Watcher`);
  }
} finally {
  await writeFile(path.join(OUT, "results.json"), JSON.stringify(results, null, 2) + "\n");
  await browser.close();
}
