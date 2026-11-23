#!/usr/bin/env node
/**
 * Live check: the world sync RETIRES what the build no longer has, never deletes it (core/retire.mjs; D154, card bi-a67.1).
 *
 * In the playtest rig (port 30100; refresh its copy first: node tools/playtest/pt.mjs build --no-art --no-video --no-audio, then
 * node tools/book/push-rig.mjs to put back any rig-only Book pages): it makes an Actor, a JournalEntry and a Scene that look synced
 * (the sync's own flags) from sources the build does not have, runs the world sync as a GM would ("Update the World"), and checks
 * each one is in an "Old plot (retired)" folder of its type, with no module flag left but the retired record, hidden from players
 * (and a scene off the navigation bar). A second sync must leave them exactly as they are. Then it checks the release: a retired
 * document holding an id the build wants back is copied whole into the folder first, and only then removed.
 *
 *   node tools/module-sync/retire-check.mjs [--port 30100] [--keep]
 *
 * It removes only what it made (named "TEST FIXTURE — Retire proof", and their released copies), and a retired folder only if it
 * is left empty. Anything else the sync retired in the rig's world is listed, not touched.
 */

import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const argv = process.argv.slice(2);
const PORT = argv.includes("--port") ? argv[argv.indexOf("--port") + 1] : "30100";
const KEEP = argv.includes("--keep");
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", protocolTimeout: 900000, args: ["--window-size=1600,1000", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1600, height: 1000 } });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

try {
  await page.goto(`http://localhost:${PORT}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 60000 });
  if (await page.$('select[name="userid"]')) await page.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster").value; });
  else await page.type('input[name="username"]', "Gamemaster");
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 180000 });
  await sleep(25000); // the login's own world sync, when the build moved
  const others = await page.evaluate(() => game.users.filter((u) => u.active && !u.isSelf).map((u) => u.name));
  if (others.length) throw new Error(`others are connected (${others.join(", ")})`);
  errors.length = 0;

  const made = await page.evaluate(async () => {
    const M = "blank-inheritance";
    const synced = (id) => ({ [M]: { sourceId: id, sourceHash: "proof-hash", kind: "proof" } });
    const name = (what) => `TEST FIXTURE — Retire proof (${what})`;
    const actor = await Actor.create({ name: name("actor"), type: "npc", ownership: { default: 2 }, flags: synced("proof-retired-actor") });
    const journal = await JournalEntry.create({ name: name("journal"), ownership: { default: 2 }, pages: [{ name: "Page", type: "text", text: { content: "<p>Old plot words.</p>" } }], flags: synced("proof-retired-journal") });
    const scene = await Scene.create({ name: name("scene"), navigation: true, ownership: { default: 2 }, width: 1000, height: 800, flags: synced("proof-retired-scene") });
    return { actor: actor.id, journal: journal.id, scene: scene.id };
  });

  const snapshot = (ids) => page.evaluate((ids) => {
    const M = "blank-inheritance";
    const one = (doc) => doc ? {
      exists: true,
      folder: doc.folder?.name ?? null,
      folderType: doc.folder?.type ?? null,
      moduleFlags: Object.keys(doc.flags?.[M] ?? {}),
      retired: doc.flags?.[M]?.retired ?? null,
      ownershipDefault: doc.ownership?.default,
      navigation: doc.documentName === "Scene" ? doc.navigation : undefined,
      modified: doc._stats?.modifiedTime ?? null,
      pages: doc.documentName === "JournalEntry" ? doc.pages.size : undefined
    } : { exists: false };
    return { actor: one(game.actors.get(ids.actor)), journal: one(game.journal.get(ids.journal)), scene: one(game.scenes.get(ids.scene)) };
  }, ids);

  const sync = () => page.evaluate(async () => {
    const report = await game.modules.get("blank-inheritance").api.runWorldSync({ trigger: "manual" });
    return { documents: report?.documents ?? null, scenes: report?.scenes ?? null, problems: report?.problems ?? [] };
  });

  const first = await sync();
  const after1 = await snapshot(made);
  for (const kind of ["actor", "journal", "scene"]) {
    const s = after1[kind];
    const type = { actor: "Actor", journal: "JournalEntry", scene: "Scene" }[kind];
    check(`${kind}: still exists, in the "Old plot (retired)" ${type} folder`, s.exists && s.folder === "Old plot (retired)" && s.folderType === type, JSON.stringify({ exists: s.exists, folder: s.folder, type: s.folderType }));
    check(`${kind}: no module flag left but the retired record, which keeps its source and old flags`, s.exists && s.moduleFlags.length === 1 && s.moduleFlags[0] === "retired" && s.retired?.sourceId === `proof-retired-${kind}` && s.retired?.flags?.sourceHash === "proof-hash", JSON.stringify(s.moduleFlags));
    check(`${kind}: hidden from players (default ownership NONE)`, s.ownershipDefault === 0, String(s.ownershipDefault));
  }
  check("scene: off the navigation bar", after1.scene.navigation === false, String(after1.scene.navigation));
  check("journal: its pages are all still there", after1.journal.pages === 1, String(after1.journal.pages));
  const said = [...(first.documents?.retired ?? []), ...(first.scenes?.retired ?? [])].join(" | ");
  check("the sync's report says it retired them", /Retire proof \(actor\)/.test(said) && /Retire proof \(journal\)/.test(said) && /Retire proof \(scene\)/.test(said), said.slice(0, 300));
  const otherRetired = [...(first.documents?.retired ?? []), ...(first.scenes?.retired ?? [])].filter((x) => !/Retire proof/.test(x));
  if (otherRetired.length) console.log(`note: the sync also retired ${otherRetired.length} of the rig's own old documents: ${otherRetired.slice(0, 8).join("; ")}`);

  await sync();
  const after2 = await snapshot(made);
  for (const kind of ["actor", "journal", "scene"]) {
    check(`${kind}: a second sync leaves it alone (unchanged, still retired)`, after2[kind].exists && after2[kind].modified === after1[kind].modified && after2[kind].folder === "Old plot (retired)", `${after1[kind].modified} -> ${after2[kind].modified}`);
  }

  // the release: the build wants the retired actor's id back
  const release = await page.evaluate(async (id) => {
    const { releaseRetired } = await import("/modules/blank-inheritance/scripts/foundry/retire.mjs");
    const freed = await releaseRetired(game.actors, id);
    const copies = game.actors.filter((a) => a.flags?.["blank-inheritance"]?.retired?.released?.fromId === id);
    return { freed, idFree: !game.actors.get(id), copies: copies.map((c) => ({ id: c.id, folder: c.folder?.name ?? null, name: c.name })) };
  }, made.actor);
  check("release: the id is given back, and a whole copy stays in the retired folder", release.freed && release.idFree && release.copies.length === 1 && release.copies[0].folder === "Old plot (retired)", JSON.stringify(release));

  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));

  if (!KEEP) {
    const left = await page.evaluate(async () => {
      for (const coll of [game.actors, game.journal, game.scenes]) {
        for (const d of coll.filter((x) => /^TEST FIXTURE — Retire proof/.test(x.name))) await d.delete();
      }
      for (const f of game.folders.filter((x) => x.name === "Old plot (retired)" && x.flags?.["blank-inheritance"]?.kind === "retired-folder")) {
        if (!f.contents.length && !f.children.length) await f.delete();
      }
      return [game.actors, game.journal, game.scenes].reduce((n, c) => n + c.filter((x) => /^TEST FIXTURE — Retire proof/.test(x.name)).length, 0);
    });
    check("cleaned up: nothing the check made is left", left === 0, `${left} left`);
  }
} catch (err) {
  check("the check ran to the end", false, err.stack?.split("\n").slice(0, 3).join(" | "));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
