#!/usr/bin/env node
/**
 * Live check, D154 step 2 (card bi-a67): the old plot has left the build, and the world sync has RETIRED every old document
 * it had made, never deleted one. Run in the playtest rig (port 30100) after refreshing its copy:
 *   node tools/playtest/pt.mjs build --no-art --no-video --no-audio && node tools/book/push-rig.mjs
 *   node tools/module-sync/old-plot-check.mjs [--port 30100]
 *
 * The old ids are read from attic/quarantine/old-plot/ (every JSON file's `id`, its file name, and the ids in the old scene-set and
 * stages). As the GM it checks: no live synced document (Actor, JournalEntry, Scene) comes from an old id; the "Old plot
 * (retired)" folders hold the old documents, unflagged but for the retired record, hidden from players, scenes off the
 * navigation; a second sync changes none of them; the GM Book has no episode and shows none; the landing scene is the 2.0 lobby
 * ("Blank Inheritance", kind landing, sourceId lobby, in "Lobby", place-from-up-here.webp), the table is on a live scene, and
 * no fallback "Directorate HQ — Lobby" was made. Step 3 (the cut-over, core/retire.mjs#CUTOVER_SETTING): the cut-over has run;
 * the live Notebook, The Story So Far, Objectives and Codex hold no page from before it nor one tied to an old scene or objective;
 * the Codex holds only what the build ships; no Papers handout from an old id is live; no retired page grants a player; and, after
 * the admin panel's reset (run it first), no RESET_SETTINGS value holds an old id. Then it joins as a player and checks they can
 * see no retired document and can open no page of the old plot's play.
 * It changes nothing in the world but what the sync itself does.
 */

import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const argv = process.argv.slice(2);
const PORT = argv.includes("--port") ? argv[argv.indexOf("--port") + 1] : "30100";
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the build was deployed shortly before this run; anything made before the last hour is not this sync's
const STARTED = Date.now() - 60 * 60 * 1000;

// --- the old ids, from the attic's quarantine----------------------------------------------------------------------------------------
const OLD = path.join(repo, "attic", "quarantine", "old-plot");
const oldIds = new Set();
const walkIds = (v) => {
  if (Array.isArray(v)) return v.forEach(walkIds);
  if (v && typeof v === "object") {
    for (const k of ["id", "sourceId", "handoutId"]) if (typeof v[k] === "string") oldIds.add(v[k]);
    Object.values(v).forEach(walkIds);
  }
};
const walkDir = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkDir(p);
    else if (e.name.endsWith(".json")) {
      oldIds.add(e.name.replace(/\.json$/, ""));
      try {
        const data = JSON.parse(fs.readFileSync(p, "utf8"));
        // the whole-file ids only, except the registries whose entries are each a synced document, and the old GM Book, whose
        // scene ids key The Story So Far's pages and whose handoutIds name the Papers (step 3)
        if (/scene-set\.json$|stages\.json$|npc-roster\.json$/.test(e.name) || p.includes(`${path.sep}book${path.sep}`)) walkIds(data);
        else if (typeof data?.id === "string") oldIds.add(data.id);
      } catch { /* not JSON we can read: its file name is enough */ }
    }
  }
};
walkDir(path.join(OLD, "data"));
walkDir(path.join(OLD, "module"));
walkDir(path.join(OLD, "canon"));
// what the 2.0 build still has wins: an id the live build ships is not an old id (the lobby landing, the-city hub, test beds)
const liveIds = new Set();
for (const f of [path.join(repo, "data", "campaign", "scene-set.json"), path.join(repo, "module", "blank-inheritance", "stagecraft", "stages.json")]) {
  try { const before = oldIds.size; const keep = new Set(oldIds); oldIds.clear(); walkIds(JSON.parse(fs.readFileSync(f, "utf8"))); for (const id of oldIds) liveIds.add(id); oldIds.clear(); keep.forEach((id) => oldIds.add(id)); void before; } catch { /* absent */ }
}
for (const id of liveIds) oldIds.delete(id);
console.log(`old ids from the attic's quarantine: ${oldIds.size} (live ids kept out: ${liveIds.size})`);

// --- the rig ----------------------------------------------------------------------------------------------------------------
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", protocolTimeout: 900000, args: ["--window-size=1600,1000", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1600, height: 1000 } });
const errors = [];

async function join(name) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 60000 });
  if (await page.$('select[name="userid"]')) {
    const ok = await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); const o = [...s.options].find((x) => x.textContent.trim() === n); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); return true; }, name);
    if (!ok) throw new Error(`no user "${name}" on the join page`);
  } else await page.type('input[name="username"]', name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 180000 });
  return page;
}

const census = (page, ids) => page.evaluate((ids) => {
  const M = "blank-inheritance";
  const old = new Set(ids);
  const out = {};
  for (const [type, coll] of [["Actor", game.actors], ["JournalEntry", game.journal], ["Scene", game.scenes]]) {
    const live = coll.filter((d) => d.flags?.[M]?.sourceId && !d.flags[M].retired);
    const retired = coll.filter((d) => d.flags?.[M]?.retired);
    out[type] = {
      total: coll.size,
      live: live.length,
      liveOld: live.filter((d) => old.has(d.flags[M].sourceId)).map((d) => `${d.name} [${d.flags[M].sourceId}]`),
      retired: retired.length,
      retiredOld: retired.filter((d) => old.has(d.flags[M].retired.sourceId)).length,
      retiredOutsideFolder: retired.filter((d) => !(d.folder?.name === "Old plot (retired)" && d.folder?.type === type)).map((d) => d.name),
      retiredExtraFlags: retired.filter((d) => Object.keys(d.flags[M]).some((k) => k !== "retired")).map((d) => d.name),
      retiredVisible: retired.filter((d) => (d.ownership?.default ?? 0) > 0 || Object.entries(d.ownership ?? {}).some(([u, lvl]) => u !== "default" && lvl > 0 && !game.users.get(u)?.isGM)).map((d) => d.name),
      retiredOnNav: type === "Scene" ? retired.filter((d) => d.navigation).map((d) => d.name) : [],
      stamps: Object.fromEntries(retired.map((d) => [d.id, d._stats?.modifiedTime ?? null]))
    };
  }
  return out;
}, ids);

try {
  const gm = await join("Gamemaster");
  const others = await gm.evaluate(() => game.users.filter((u) => u.active && !u.isSelf).map((u) => u.name));
  if (others.length) throw new Error(`others are connected (${others.join(", ")})`);
  const ids = [...oldIds];

  // the login's own world sync: wait until the retired count stops moving
  let last = -1;
  for (let i = 0; i < 40; i++) {
    await sleep(6000);
    const c = await census(gm, ids);
    const n = c.Actor.retired + c.JournalEntry.retired + c.Scene.retired;
    if (n === last && n > 0) break;
    last = n;
    process.stdout.write(`  waiting for the login sync: ${n} retired so far\n`);
  }
  errors.length = 0;
  const report = await gm.evaluate(async () => {
    const r = await game.modules.get("blank-inheritance").api.runWorldSync({ trigger: "manual" });
    return { retiredDocs: (r?.documents?.retired ?? []).length, retiredScenes: (r?.scenes?.retired ?? []).length, problems: (r?.problems ?? []).map(String).slice(0, 10) };
  });
  console.log(`a manual sync after the login's: ${JSON.stringify(report)}`);
  const c1 = await census(gm, ids);
  for (const type of ["Actor", "JournalEntry", "Scene"]) {
    const c = c1[type];
    console.log(`${type}: ${c.total} in the world, ${c.live} live synced, ${c.retired} retired (${c.retiredOld} of them from an old id)`);
    check(`${type}: no live synced document comes from the old plot`, c.liveOld.length === 0, c.liveOld.slice(0, 6).join("; "));
    check(`${type}: every retired document is in its "Old plot (retired)" folder`, c.retiredOutsideFolder.length === 0, c.retiredOutsideFolder.slice(0, 6).join("; "));
    check(`${type}: no retired document keeps a module flag but its retired record`, c.retiredExtraFlags.length === 0, c.retiredExtraFlags.slice(0, 6).join("; "));
    check(`${type}: no retired document is visible to a player`, c.retiredVisible.length === 0, c.retiredVisible.slice(0, 6).join("; "));
  }
  check("Actors and journals of the old plot were retired, not deleted", c1.Actor.retiredOld > 0 && c1.JournalEntry.retiredOld > 0, `${c1.Actor.retiredOld} actors, ${c1.JournalEntry.retiredOld} journals`);
  check("Scene: no retired scene is on the navigation bar", c1.Scene.retiredOnNav.length === 0, c1.Scene.retiredOnNav.slice(0, 6).join("; "));
  check("the sync reports no problem", report.problems.length === 0, report.problems.join(" | "));

  // a second sync leaves the retired alone
  await gm.evaluate(() => game.modules.get("blank-inheritance").api.runWorldSync({ trigger: "manual" }));
  const c2 = await census(gm, ids);
  for (const type of ["Actor", "JournalEntry", "Scene"]) {
    const moved = Object.keys(c1[type].stamps).filter((id) => c2[type].stamps[id] !== c1[type].stamps[id]);
    check(`${type}: a further sync leaves every retired document exactly as it was`, moved.length === 0 && c2[type].retired === c1[type].retired, `${moved.length} changed; ${c1[type].retired} -> ${c2[type].retired}`);
  }

  // the GM Book
  const book = await gm.evaluate(async () => {
    const index = await fetch("/modules/blank-inheritance/data/campaign/book/index.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const api = game.modules.get("blank-inheritance").api;
    const b = await api.openBook();
    await new Promise((r) => setTimeout(r, 2500));
    const el = b?.element ?? document.querySelector("[id*='book'], .bi-book");
    const text = (el?.innerText ?? el?.textContent ?? "").replace(/\s+/g, " ").trim();
    return { indexEpisodes: index?.episodes?.length ?? null, open: Boolean(b?.isOpen), text: text.slice(0, 400) };
  });
  check("GM Book: its index has no episode", book.indexEpisodes === 0 || book.indexEpisodes === null, String(book.indexEpisodes));
  check("GM Book: opens", book.open, book.text.slice(0, 160));
  check("GM Book: shows no old episode", !/Mother's Maiden Name|Head Height|Intake Medicals|The Road In|Kit Issue|Flood Tunnel/i.test(book.text), book.text.slice(0, 200));

  // step 3: the journals made in play, the Papers and the Codex (the one-shot cut-over, core/retire.mjs#CUTOVER_SETTING)
  const play = await gm.evaluate((ids) => {
    const M = "blank-inheritance";
    const old = new Set(ids);
    const cut = game.settings.get(M, "oldPlotCutover") ?? {};
    const at = Date.parse(cut.at ?? "") || null;
    const live = ["notebook", "storySoFar", "objectives", "codex"].map((flag) => {
      const j = game.journal.find((x) => x.getFlag(M, flag) === true && !x.flags?.[M]?.retired);
      const pages = j ? j.pages.contents.map((p) => ({ name: p.name, created: p._stats?.createdTime ?? 0, scene: p.flags?.[M]?.scene ?? null, objective: p.flags?.[M]?.objective?.id ?? null })) : [];
      return {
        flag, name: j?.name ?? null, total: pages.length,
        beforeCut: pages.filter((p) => !at || p.created < at).map((p) => p.name),
        oldTies: pages.filter((p) => old.has(p.scene) || old.has(p.objective)).map((p) => `${p.name} [${p.scene ?? p.objective}]`)
      };
    });
    const handoutsLive = game.journal.filter((j) => j.flags?.[M]?.handout && !j.flags[M].retired).map((j) => ({ name: j.name, id: j.flags[M].handout.id ?? null }));
    const retired = game.journal.filter((j) => j.flags?.[M]?.retired);
    const copies = retired.filter((j) => j.flags[M].retired.pagesFrom).map((j) => `${j.name}: ${j.pages.size} page(s), in ${j.folder?.name ?? "no folder"}`);
    const grants = (o) => Object.entries(o ?? {}).some(([k, v]) => v > 0 && (k === "default" || !game.users.get(k)?.isGM));
    const pageLeaks = retired.flatMap((j) => j.pages.filter((p) => grants(p.ownership)).map((p) => `${j.name} / ${p.name}`));
    return { cut, at, live, handoutsLive, copies, pageLeaks };
  }, ids);
  console.log(`cut-over: ${JSON.stringify({ at: play.cut.at ?? null, pages: play.cut.pages ?? [], journals: play.cut.journals ?? [] })}`);
  for (const c of play.copies) console.log(`  retired copy: ${c}`);
  check("the cut-over has run, once, and recorded it (oldPlotCutover)", Boolean(play.at), JSON.stringify(play.cut).slice(0, 200));
  for (const j of play.live) {
    if (!j.name) { console.log(`  ${j.flag}: no live journal in this world`); continue; }
    check(`${j.name}: no live page from before the cut-over (the old plot's play)`, j.beforeCut.length === 0, `${j.beforeCut.length} of ${j.total}: ${j.beforeCut.slice(0, 5).join("; ")}`);
    check(`${j.name}: no live page tied to an old scene or objective`, j.oldTies.length === 0, j.oldTies.slice(0, 5).join("; "));
  }
  const shippedCodex = JSON.parse(fs.readFileSync(path.join(repo, "data", "campaign", "codex.json"), "utf8"));
  const codexLive = play.live.find((j) => j.flag === "codex");
  check("the Codex holds only what the build ships (empty since the old plot left; tools/story/codex.mjs#shippedCodex)", !codexLive.name || codexLive.total === shippedCodex.entries.length, `${codexLive.total} page(s), the build ships ${shippedCodex.entries.length}`);
  const oldHandouts = play.handoutsLive.filter((h) => oldIds.has(h.id));
  check("no live Papers handout from the old plot (each retired whole, taken back from the players)", oldHandouts.length === 0, oldHandouts.map((h) => `${h.name} [${h.id}]`).join("; "));
  check("no retired journal's page still grants a player its own level", play.pageLeaks.length === 0, play.pageLeaks.slice(0, 5).join("; "));

  // the old run's play state: after the admin reset, no setting a reset returns to the start holds an old id
  const { RESET_SETTINGS } = await import(pathToFileURL(path.join(repo, "module", "blank-inheritance", "scripts", "core", "admin.mjs")).href);
  const state = await gm.evaluate((keys) => Object.fromEntries(keys.map((k) => { try { return [k, JSON.stringify(game.settings.get("blank-inheritance", k) ?? null)]; } catch { return [k, null]; } })), [...RESET_SETTINGS]);
  // compound ids only (a hyphen): a bare word like "morning" is a value, not a sign of the old plot
  const compound = ids.filter((id) => id.includes("-"));
  for (const [key, json] of Object.entries(state)) {
    const found = json ? compound.filter((id) => json.includes(`"${id}"`)) : [];
    check(`play state "${key}" holds no old id`, found.length === 0, found.slice(0, 5).join(", "));
  }

  // the landing
  const landing = await gm.evaluate((since) => {
    const M = "blank-inheritance";
    const s = game.scenes.find((x) => x.flags?.[M]?.kind === "landing" && !x.flags[M].retired);
    // made by this run's syncs, not an old stray the rig world already had (the first landing code's, 2026-10-06, unflagged)
    const fallback = game.scenes.filter((x) => /Directorate HQ — Lobby/.test(x.name) && !x.flags?.[M]?.retired && (x._stats?.createdTime ?? 0) >= since).map((x) => x.name);
    const strays = game.scenes.filter((x) => /Directorate HQ — Lobby/.test(x.name) && (x._stats?.createdTime ?? 0) < since).map((x) => ({ name: x.name, made: new Date(x._stats?.createdTime ?? 0).toISOString().slice(0, 10), folder: x.folder?.name ?? null, retired: Boolean(x.flags?.[M]?.retired), nav: x.navigation, own: x.ownership?.default ?? 0 }));
    const active = game.scenes.active;
    const raw = s ? JSON.stringify(s.toObject()) : "";
    return {
      name: s?.name ?? null, sourceId: s?.flags?.[M]?.sourceId ?? null, folder: s?.folder?.name ?? null,
      art: /place-from-up-here\.webp/.test(raw), src: s?.background?.src ?? null, soundscape: s?.flags?.[M]?.audio?.soundscape ?? null,
      active: active ? { name: active.name, retired: Boolean(active.flags?.[M]?.retired), id: active.id } : null,
      activeIsLanding: Boolean(s && active && active.id === s.id), fallback, strays
    };
  }, STARTED);
  // the first landing code's old "Directorate HQ — Lobby" (2026-10-06): retired by the sync since 2026-11-23 (core/retire.mjs#isStrayFallbackLobby)
  for (const x of landing.strays) check(`the old stray "${x.name}" (made ${x.made}) is retired: in "Old plot (retired)", off the nav bar, hidden`, x.retired && x.folder === "Old plot (retired)" && !x.nav && x.own === 0, JSON.stringify(x));
  check("landing: the 2.0 lobby, \"Blank Inheritance\" (kind landing, sourceId lobby)", landing.name === "Blank Inheritance" && landing.sourceId === "lobby", JSON.stringify({ name: landing.name, sourceId: landing.sourceId }));
  check("landing: sits in the \"Lobby\" folder", landing.folder === "Lobby", String(landing.folder));
  check("landing: shows place-from-up-here.webp", landing.art, String(landing.src));
  check("landing: bound to its soundscape, Ingram's overture (data/audio/soundscapes/lobby.json, D159)", landing.soundscape === "lobby", String(landing.soundscape));
  check("the table is on a live scene, never a retired one", landing.active && !landing.active.retired, JSON.stringify(landing.active));
  console.log(`  the active scene ${landing.activeIsLanding ? "is" : "is not"} the landing`);
  check("no fallback \"Directorate HQ — Lobby\" was made", landing.fallback.length === 0, landing.fallback.join("; "));

  // a player sees nothing old
  const playerName = await gm.evaluate(() => game.users.find((u) => !u.isGM && !u.active)?.name ?? null);
  await gm.close();
  if (!playerName) check("a player to look through", false, "no player user");
  else {
    const p = await join(playerName);
    await sleep(4000);
    const seen = await p.evaluate((cutAt) => {
      const M = "blank-inheritance";
      const vis = (coll) => coll.filter((d) => d.visible !== false && (d.testUserPermission ? d.testUserPermission(game.user, "LIMITED") : true));
      const retiredSeen = [game.actors, game.journal, game.scenes].flatMap((c) => vis(c).filter((d) => d.flags?.[M]?.retired).map((d) => d.name));
      // any page this player can open, in any journal, made before the cut-over: the old plot's play (the Notebook, the recaps, the letters)
      const oldPages = game.journal.contents.flatMap((j) => j.pages.contents.filter((pg) => pg.testUserPermission(game.user, "LIMITED") && (!cutAt || (pg._stats?.createdTime ?? 0) < cutAt) && (j.flags?.[M]?.retired || ["notebook", "storySoFar", "objectives", "handout"].some((f) => j.flags?.[M]?.[f]))).map((pg) => `${j.name} / ${pg.name}`));
      const folderSeen = game.folders.filter((f) => f.name === "Old plot (retired)" && f.displayed).map((f) => f.type);
      const nav = game.scenes.filter((s) => s.navigation && s.visible).map((s) => s.name);
      return { retiredSeen, folderSeen, nav, oldPages, actors: vis(game.actors).length, journals: vis(game.journal).length };
    }, play.at);
    console.log(`  ${playerName} sees ${seen.actors} actor(s), ${seen.journals} journal(s); navigation: ${seen.nav.join(", ") || "(none)"}`);
    check(`player (${playerName}): sees no retired document`, seen.retiredSeen.length === 0, seen.retiredSeen.slice(0, 6).join("; "));
    check(`player (${playerName}): no "Old plot (retired)" folder is shown`, seen.folderSeen.length === 0, seen.folderSeen.join(", "));
    check(`player (${playerName}): can open no page of the old plot's play (Notebook, Story So Far, Objectives, Papers)`, seen.oldPages.length === 0, seen.oldPages.slice(0, 6).join("; "));
    await p.close();
  }
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
} catch (err) {
  check("the check ran to the end", false, err.stack?.split("\n").slice(0, 3).join(" | "));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
