#!/usr/bin/env node
/**
 * Giving a paper from the GM Book opens it on the players' screens and not over the GM's Book (bd bi-1c9), checked in
 * the playtest rig's Foundry (port 30100; `node tools/book/push-rig.mjs` first) with a GM and one real player, and real
 * clicks on the Book's Give key.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/handout-live-check.mjs
 *
 * Leaves the Book's state as it found it; the paper stays filed, as giving it twice files it once.
 */

import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";

const PLAYER = process.env.BI_CHECK_PLAYER ?? "PT Player 1";
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const journalsOpen = (p) => p.evaluate(() => [...foundry.applications.instances.values()].filter((a) => /Journal/.test(a.constructor?.name ?? "") && a.rendered).map((a) => a.document?.name ?? a.id));

const browser = await launchChrome();
let gm = null;
let before = null;
try {
  gm = await (await browser.createBrowserContext()).newPage();
  await gm.setViewport({ width: 1920, height: 1080 });
  const player = await (await browser.createBrowserContext()).newPage();
  await player.setViewport({ width: 1600, height: 900 });
  await joinFoundry(gm, "Gamemaster");
  await joinFoundry(player, PLAYER);
  await sleep(4000);
  for (const p of [gm, player]) await p.evaluate(async () => { for (const a of [...foundry.applications.instances.values()]) if (/Journal/.test(a.constructor?.name ?? "")) await a.close(); });

  before = await gm.evaluate(async () => {
    const state = foundry.utils.deepClone(game.settings.get("blank-inheritance", "bookState") ?? {});
    const api = game.modules.get("blank-inheritance").api;
    const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
    if (b && !b.isOpen) b.setOpen(true);
    await api.openBook("c1e1", "c1e1-the-road-in");
    return state;
  });
  await sleep(1500);
  const click = async (selector) => {
    const el = await gm.waitForSelector(selector, { visible: true, timeout: 8000 });
    await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await el.click();
    await sleep(900);
  };
  await click('#bi-book [data-action="part"][data-part="play"]');
  const card = '#bi-book article.bi-lever:has([data-lever-id="the-acceptance-letter"])';
  if (!(await gm.$eval(card, (e) => e.classList.contains("is-focused")).catch(() => false))) await click('#bi-book [data-action="focusLever"][data-lever-id="the-acceptance-letter"]');
  await click(`${card} [data-action="give"]`);
  await click(`${card} [data-action="give"]`);
  await player.waitForFunction(() => [...foundry.applications.instances.values()].some((a) => /Journal/.test(a.constructor?.name ?? "") && a.rendered), { timeout: 15000 }).catch(() => {});
  await sleep(1500);

  const onPlayer = await journalsOpen(player);
  const onGm = await journalsOpen(gm);
  check("the paper opens on the player's screen", onPlayer.length > 0, onPlayer.join(", "));
  check("and nothing opens over the GM's Book", onGm.length === 0, onGm.join(", ") || "none");
  const giveHit = await gm.evaluate((sel) => {
    const el = document.querySelector(sel);
    const r = el?.getBoundingClientRect();
    const hit = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return Boolean(hit && (hit === el || el.contains(hit)));
  }, `${card} [data-action="focusLever"], ${card} .bi-lever__head, ${card}`);
  check("the card is still under the GM's hand", giveHit);
  const filed = await gm.evaluate(() => game.journal.contents.some((j) => j.getFlag("blank-inheritance", "handout")?.id === "acceptance-letter" && j.pages.size > 0));
  check("the paper is filed in Papers", filed);
} catch (err) {
  check("the run finished", false, String(err?.stack ?? err).slice(0, 600));
} finally {
  if (gm && before) await gm.evaluate(async (s) => game.settings.set("blank-inheritance", "bookState", s), before).catch(() => {});
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
