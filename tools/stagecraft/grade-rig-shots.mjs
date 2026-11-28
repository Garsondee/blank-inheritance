#!/usr/bin/env node
/**
 * The cards in their light, photographed in the playtest rig (C159, bi-92s.8; core/grade.mjs): the GM views each named
 * stage scene, waits for its stage to be drawn, and takes a picture, for a before-and-after of a change to how cards take
 * the painting's light. SwiftShader only. Views (never activates) each scene, so the table's own scene is left alone.
 *
 *   node tools/stagecraft/grade-rig-shots.mjs <dir> [stage ids ...]
 *
 * It copies Stagecraft's bundle into the rig first (the live check runs the bundle: rebuild it before an "after").
 */
import path from "node:path";
import { cpSync, mkdirSync } from "node:fs";
import { joinFoundry, puppeteer } from "../playtest/browser/chrome.mjs";
import { CHROME, FOUNDRY_URL, REPO, STAGECRAFT_DIR } from "../playtest/paths.mjs";
import { chromeArgs } from "./bench/kit.mjs";

const [dir, ...ids] = process.argv.slice(2);
if (!dir) throw new Error("usage: grade-rig-shots.mjs <dir> [stage ids ...]");
const STAGES = ids.length ? ids : ["b1c1e1s1-dawn", "b1c1e1s1-late-morning", "b1c1e1s1-night", "b1c1e1s11-flood-tunnel-clearance"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(path.resolve(dir), { recursive: true });
for (const part of ["dist", "lang", "styles", "module.json"]) cpSync(path.join(REPO, "module", "stagecraft", part), path.join(STAGECRAFT_DIR, part), { recursive: true });

const status = await fetch(`${FOUNDRY_URL}/api/status`).then((r) => r.json()).catch(() => null);
if (!status) throw new Error(`the rig's Foundry is not answering on ${FOUNDRY_URL}`);
if ((status.users ?? 0) > 0) throw new Error(`somebody is in the rig (${status.users} users): stop, and ask its holder`);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: null });
try {
  const p = await browser.newPage();
  await p.setViewport({ width: 1600, height: 900 });
  await joinFoundry(p, "Gamemaster");
  await p.waitForFunction(() => game.ready && !canvas.loading, { timeout: 120000 });
  await sleep(2000);
  for (const id of STAGES) {
    const sceneId = await p.evaluate((id) => game.scenes.find((s) => s.getFlag("blank-inheritance", "sourceId") === id)?.id ?? null, id);
    if (!sceneId) { console.log(`no scene for ${id}`); continue; }
    await p.evaluate((sceneId) => new Promise((resolve) => {
      const hook = Hooks.on("stagecraft.stageReady", (h) => { if (h?.scene?.id === sceneId) { Hooks.off("stagecraft.stageReady", hook); resolve(); } });
      setTimeout(resolve, 60000);
      game.scenes.get(sceneId).view();
    }), sceneId);
    await sleep(4000);       // the cards walk to their places and their light eases in
    await p.evaluate(() => { try { ui.notifications?.clear?.(); } catch {} for (const n of document.querySelectorAll("#notifications li, #notifications .notification")) n.remove(); });
    await p.bringToFront();
    await sleep(900);
    await p.screenshot({ path: path.join(path.resolve(dir), `${id}.png`) });
    console.log(`shot ${id}`);
  }
} finally {
  await browser.close().catch(() => {});
}
