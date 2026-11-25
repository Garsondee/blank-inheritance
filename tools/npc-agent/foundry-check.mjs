#!/usr/bin/env node
/**
 * The NPC Agent's live check (design/npc-agent.md, bi-my1.4): in a real, running, local Foundry, make every test recipe in
 * test/fixtures/npc-agent/ into an Actor the way the sync does (Actor.create with the generator's data), and check what sf2e
 * itself makes of it: the prepared numbers, the Strike the sheet rolls, the hazard's Stealth DC and complexity, that @Check and
 * @Damage enrich into real inline rolls, the prototype token's size, disposition and link, a token placed on a scratch scene, and
 * that each sheet opens without an error. Then it deletes exactly what it made (every document carries the flag
 * blank-inheritance.npcAgentCheck), and nothing else.
 *
 *   node tools/npc-agent/foundry-check.mjs [--port 30000] [--user Gamemaster] [--keep] [--shots <folder>]
 *
 * Start the local Foundry first (the launch config `foundry-local`, port 30000; or the playtest rig's on 30100). Its
 * modules/blank-inheritance folder must be this repo's (the local install links it), because the page imports the generators
 * from there: what is checked is the code in this tree.
 */

import { createRequire } from "node:module";
import path from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { make, actorFor } from "./agent.mjs";
import { treeHonesty } from "./honesty.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : fallback);
const PORT = opt("port", "30000");
const USER = opt("user", "Gamemaster");
const KEEP = argv.includes("--keep");
const SHOTS = opt("shots", null); // a folder: one picture of each sheet, taken before the clean-up
const VOCAB = path.join(repo, "test", "fixtures", "npc-agent", "sf2e-vocabulary.json");

const fixtures = path.join(repo, "test", "fixtures", "npc-agent");
const entities = readdirSync(fixtures).filter((f) => f.endsWith(".recipe.json")).sort()
  .map((f) => make(JSON.parse(readFileSync(path.join(fixtures, f), "utf8"))));

// art: the Dock Tough borrows a portrait the module already ships (only for this scratch run), to prove a token and a sheet show
// staged art; the others keep sf2e's default icon. Every Actor is built here in Node, exactly as `npm run npc-agent -- actor` does
// (a reskin's links are mended against sf2e's packs, which only Node can read).
const ART = { "npc-agent-fixture-dock-tough": { tokenImage: "modules/blank-inheritance/assets/tokens/portrait-0ada2bfb.webp", portraitImage: "modules/blank-inheritance/assets/stage/portrait-0ada2bfb.webp" } };
const actorData = await Promise.all(entities.map((e) => actorFor(e, ART[e.id] ?? { tokenImage: null, portraitImage: null })));

const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`); };

// before Foundry, read from the files: a warning, never a failure (Ingram approved it on 25 November). A phrase can be caught,
// but only the person's story says whether it is wrong, so each hit is read against their brief (tools/npc-agent/honesty.mjs)
const dishonest = treeHonesty(repo);
for (const f of dishonest.slice(0, 10)) console.log(`WARN  ${f.where}: ${f.text} (read it against their story)`);
if (dishonest.length > 10) console.log(`WARN  ...and ${dishonest.length - 10} more`);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  protocolTimeout: 600000,
  args: ["--hide-scrollbars", "--window-size=1600,1000", "--enable-unsafe-swiftshader"],
  defaultViewport: { width: 1600, height: 1000 }
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });

try {
  await page.goto(`http://localhost:${PORT}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 60000 });
  if (await page.$('select[name="userid"]')) {
    await page.evaluate((user) => {
      const sel = document.querySelector('select[name="userid"]');
      const o = [...sel.options].find((x) => x.textContent.trim() === user);
      if (o) sel.value = o.value;
    }, USER);
  } else {
    await page.type('input[name="username"]', USER);
  }
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 180000 });
  check("joined the world as a GM", await page.evaluate(() => game.user.isGM), `${await page.evaluate(() => `${game.world.id}, sf2e ${game.system.version}, Foundry ${game.version}`)}`);
  errors.length = 0; // a world's own start-up noise is not ours

  // sf2e's own word lists, from the running system's CONFIG: the offline tests check every word the generators write against them
  // (test/npc-agent.test.mjs). Rewritten on every run, so an sf2e upgrade shows up as a diff of this file.
  const vocabulary = await page.evaluate(() => {
    const keys = (o) => Object.keys(o ?? {}).sort();
    const P = CONFIG.PF2E;
    return {
      sf2e: game.system.version,
      foundry: game.version,
      immunityTypes: keys(P.immunityTypes), weaknessTypes: keys(P.weaknessTypes), resistanceTypes: keys(P.resistanceTypes),
      senses: keys(P.senses), languages: keys(P.languages), creatureTraits: keys(P.creatureTraits), hazardTraits: keys(P.hazardTraits),
      npcAttackTraits: keys(P.npcAttackTraits), actionTraits: keys(P.actionTraits), damageTypes: keys(P.damageTypes),
      frequencies: keys(P.frequencies), actorSizes: keys(P.actorSizes), skills: keys(P.skills)
    };
  });
  const { writeFileSync: write } = await import("node:fs");
  write(VOCAB, `${JSON.stringify(vocabulary, null, 1)}
`);
  check("sf2e's word lists exported for the offline tests", vocabulary.immunityTypes.length > 20 && vocabulary.hazardTraits.length > 5, path.relative(repo, VOCAB));

  // every word each fixture writes is one sf2e knows (the sheet shows "undefined" for one it does not: found 2026-11-22, "drowning")
  for (const [n, e] of entities.entries()) {
    const bad = await page.evaluate(async (a) => {
      const P = CONFIG.PF2E;
      const miss = (list, words, what) => words.filter((w) => !(w in (list ?? {}))).map((w) => `${what} ${w}`);
      const at = a.system.attributes;
      return [
        ...miss(P.immunityTypes, (at.immunities ?? []).map((x) => x.type), "immunity"),
        ...miss(P.weaknessTypes, (at.weaknesses ?? []).map((x) => x.type), "weakness"),
        ...miss(P.resistanceTypes, (at.resistances ?? []).map((x) => x.type), "resistance"),
        ...miss(P.senses, (a.system.perception?.senses ?? []).map((x) => x.type), "sense"),
        ...miss(P.languages, a.system.details.languages?.value ?? [], "language"),
        ...miss(a.type === "hazard" ? P.hazardTraits : P.creatureTraits, a.system.traits.value, "trait")
      ];
    }, actorData[n]);
    check(`${e.name}: every immunity, weakness, resistance, sense, language and trait is in sf2e's CONFIG`, bad.length === 0, bad.join(", "));
  }

  // a run that stopped half way leaves flagged documents: take them away first
  await page.evaluate(async () => {
    for (const s of game.scenes.filter((x) => x.getFlag("blank-inheritance", "npcAgentCheck"))) await s.delete();
    for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "npcAgentCheck"))) await a.delete();
  });
  const report = await page.evaluate(async (entities, actorData) => {
    const out = { actors: [], made: { actors: [], scenes: [] }, failures: [] };
    const FLAG = { "blank-inheritance": { npcAgentCheck: true } };
    for (const [n, e] of entities.entries()) {
      const data = actorData[n];
      data.flags = { ...(data.flags ?? {}), "blank-inheritance": { ...(data.flags?.["blank-inheritance"] ?? {}), ...FLAG["blank-inheritance"] } };
      if (game.actors.get(data._id)) await game.actors.get(data._id).delete();
      const actor = await Actor.create(data, { keepId: true });
      out.made.actors.push(actor.id);
      const enrich = async (html) => (await foundry.applications.ux.TextEditor.implementation.enrichHTML(html ?? "", { rollData: actor.getRollData() }));
      const row = {
        id: e.id, kind: e.type, name: actor.name, level: actor.level,
        token: { width: actor.prototypeToken.width, height: actor.prototypeToken.height, disposition: actor.prototypeToken.disposition, actorLink: actor.prototypeToken.actorLink, displayName: actor.prototypeToken.displayName, ring: actor.prototypeToken.ring.enabled },
        items: actor.items.map((i) => `${i.type}:${i.name}`)
      };
      if (e.type === "creature") {
        row.ac = actor.attributes.ac.value;
        row.hp = actor.hitPoints?.max ?? actor.system.attributes.hp.max;
        row.perception = actor.perception?.mod ?? actor.system.perception.mod;
        row.fort = actor.saves.fortitude.mod;
        row.size = actor.size;
        row.strikes = (actor.system.actions ?? []).map((a) => ({ label: a.label, mod: a.totalModifier }));
        row.lore = actor.itemTypes.lore.map((l) => [l.name, actor.skills?.[l.slug]?.mod ?? null]);
        row.resistances = actor.attributes.resistances.map((r) => `${r.type} ${r.value}`);
        row.weaknesses = actor.attributes.weaknesses.map((r) => `${r.type} ${r.value}`);
        row.immunities = actor.attributes.immunities.map((r) => r.type);
        row.senses = actor.perception?.senses?.map((s) => s.type) ?? [];
        // stored as attributes.speed.otherSpeeds (as the packs are); sf2e derives system.movement.speeds from it when it prepares
        row.speeds = Object.entries(actor.system.movement?.speeds ?? {}).filter(([, s]) => s).map(([type, s]) => `${type} ${s.total ?? s.value}`);
        row.alliance = actor.alliance;
        const ability = actor.itemTypes.action.find((a) => /@Check|@Damage/.test(a.system.description.value));
        if (ability) row.enriched = await enrich(ability.system.description.value);
      } else {
        row.complex = actor.isComplex;
        row.stealthDc = actor.system.attributes.stealth.dc ?? null;
        row.stealthMod = actor.system.attributes.stealth.value;
        row.ac = actor.attributes.ac?.value ?? null;
        row.hp = actor.system.attributes.hp.max;
        row.hardness = actor.system.attributes.hardness;
        row.enriched = await enrich(actor.system.details.disable + (actor.system.details.routine ?? "") + actor.itemTypes.action.map((a) => a.system.description.value).join(""));
      }
      try {
        const sheet = actor.sheet;
        await sheet.render(true);
        await new Promise((r) => setTimeout(r, 600));
        const el = sheet.element?.[0] ?? sheet.element;
        row.sheet = { open: !!sheet.rendered, text: (el?.innerText ?? "").slice(0, 4000) };
        await sheet.close();
      } catch (err) {
        row.sheet = { open: false, error: String(err?.message ?? err) };
      }
      out.actors.push(row);
    }

    // a token on a scratch scene: sf2e's own sizing, and two unlinked copies of the same foe keep two sets of hit points
    const scene = await Scene.create({ name: "NPC Agent check (scratch)", width: 2000, height: 1500, grid: { size: 100 }, flags: FLAG });
    out.made.scenes.push(scene.id);
    // as a GM would: look at the scene, then put the tokens on it
    const before = canvas.scene?.id ?? null;
    while (canvas.loading) await new Promise((r) => setTimeout(r, 100));
    await scene.view();
    for (let i = 0; i < 100 && (canvas.loading || canvas.scene?.id !== scene.id || !canvas.ready); i++) await new Promise((r) => setTimeout(r, 200));
    out.viewedBefore = before;
    const crab = game.actors.find((a) => a.getFlag("blank-inheritance", "npcAgentCheck") && /Harbour Crab/.test(a.name));
    const docs = [];
    for (const x of [300, 700]) docs.push((await crab.getTokenDocument({ x, y: 300 })).toObject());
    const tokens = await scene.createEmbeddedDocuments("Token", docs);
    await tokens[0].actor.update({ "system.attributes.hp.value": 1 });
    const tough = game.actors.find((a) => a.getFlag("blank-inheritance", "npcAgentCheck") && /Dock Tough/.test(a.name));
    const [toughToken] = await scene.createEmbeddedDocuments("Token", [(await tough.getTokenDocument({ x: 1200, y: 300 })).toObject()]);
    for (let i = 0; i < 50 && !toughToken.object?.mesh?.texture?.valid; i++) await new Promise((r) => setTimeout(r, 100));
    out.art = { src: toughToken.texture.src, img: tough.img, loaded: !!toughToken.object?.mesh?.texture?.valid, w: toughToken.object?.mesh?.texture?.width ?? 0 };
    out.tokens = tokens.map((t) => ({ w: t.width, h: t.height, linked: t.actorLink, disposition: t.disposition, hp: t.actor.system.attributes.hp.value }));
    out.crabSourceHp = crab.system.attributes.hp.value;
    out.tokenObjects = tokens.map((t) => !!t.object);
    if (before && game.scenes.get(before)) await game.scenes.get(before).view();
    return out;
  }, entities, actorData);

  const by = Object.fromEntries(report.actors.map((r) => [r.id, r]));
  const want = Object.fromEntries(entities.map((e) => [e.id, e]));
  for (const r of report.actors) {
    const e = want[r.id];
    check(`${r.name}: sf2e makes it at level ${e.level}`, r.level === e.level, `got ${r.level}`);
    check(`${r.name}: its sheet opens and shows its name`, r.sheet?.open && r.sheet.text.toUpperCase().includes(e.name.toUpperCase().slice(-10)), r.sheet?.error ?? "");
    check(`${r.name}: token is ringed, GM-only name, ${e.type === "hazard" || e.type === "creature" ? "hostile, unlinked" : ""}`, r.token.ring && r.token.displayName === 40 && r.token.disposition === -1 && r.token.actorLink === false, JSON.stringify(r.token));
    if (r.enriched !== undefined) check(`${r.name}: inline @Check/@Damage enrich into rolls`, /inline-check|data-pf2-check|inline-roll/.test(r.enriched ?? "") && !/@Check|@Damage/.test(r.enriched ?? ""), (r.enriched ?? "").slice(0, 160));
  }
  const tough = by["npc-agent-fixture-dock-tough"];
  const toughE = want["npc-agent-fixture-dock-tough"];
  check("Dock Tough: AC, HP, Perception, Fortitude as the recipe made them", tough.ac === toughE.ac && tough.hp === toughE.hitPoints.max && tough.perception === toughE.perception.proficiency.modifier && tough.fort === toughE.savingThrows.fortitude.modifier, JSON.stringify({ ac: tough.ac, hp: tough.hp, per: tough.perception, fort: tough.fort }));
  check("Dock Tough: both Strikes are on the sheet at their attack bonus", ["Boathook", "Thrown Hook"].every((n, i) => tough.strikes.some((s) => s.label === n && s.mod === toughE.strikes[i].attackBonus)), JSON.stringify(tough.strikes));
  check("Dock Tough: the Lore skill rolls at its modifier", tough.lore.some(([n, m]) => n === "Dock Lore" && m === toughE.skills.lore[0].proficiency.modifier), JSON.stringify(tough.lore));
  check("Dock Tough: the reaction and the two-action ability are on it", tough.items.includes("action:Reactive Strike") && tough.items.includes("action:Haul In"), tough.items.join(", "));
  check("Dock Tough: alliance is opposition", tough.alliance === "opposition", tough.alliance);
  const crab = by["npc-agent-fixture-harbour-crab"];
  check("Harbour Crab: Large, so its prototype token is 2 by 2 (sf2e's own sizing)", crab.size === "lg" && crab.token.width === 2 && crab.token.height === 2, `${crab.size} ${crab.token.width}x${crab.token.height}`);
  check("Harbour Crab: resistance, weakness, immunity, senses and swim Speed all arrive", crab.resistances.includes("piercing 3") && crab.weaknesses.includes("electricity 3") && crab.immunities.includes("inhaled") && crab.senses.includes("tremorsense") && crab.speeds.some((s) => s.startsWith("swim 30")), JSON.stringify({ r: crab.resistances, w: crab.weaknesses, i: crab.immunities, s: crab.senses, sp: crab.speeds }));
  check("Harbour Crab: two tokens on a scene are 2 by 2, hostile and unlinked", report.tokens.every((t) => t.w === 2 && t.h === 2 && !t.linked && t.disposition === -1), JSON.stringify(report.tokens));
  check("Harbour Crab: hurting one copy leaves the other and the sidebar actor whole", report.tokens[0].hp === 1 && report.tokens[1].hp === crab.hp && report.crabSourceHp === crab.hp, `${report.tokens.map((t) => t.hp)} / ${report.crabSourceHp}`);
  check("Dock Tough: a staged portrait is its token's art and its sheet's picture, and the texture loads", /assets\/tokens\/portrait-0ada2bfb\.webp$/.test(report.art.src) && /assets\/stage\/portrait-0ada2bfb\.webp$/.test(report.art.img) && report.art.loaded && report.art.w > 0, JSON.stringify(report.art));
  const bosun = by["npc-agent-fixture-smugglers-bosun"];
  if (bosun) {
    // a reskin of NPC Core's Pirate (pf2e, level 2, AC 17, HP 32), made Weak: sf2e's own rules make it level 1, AC 15, HP 22
    check("Smuggler's Bosun (reskinned pf2e Pirate, weak): sf2e makes it level 1, AC 15, HP 22", bosun.level === 1 && bosun.ac === 15 && bosun.hp === 22, JSON.stringify({ level: bosun.level, ac: bosun.ac, hp: bosun.hp }));
    check("Smuggler's Bosun: renamed strike and ability, added ability, kept Reactive Strike", bosun.items.includes("melee:Boathook") && bosun.items.includes("action:Over the Gunwale") && bosun.items.includes("action:Douse the Lamp") && bosun.items.includes("action:Reactive Strike") && !bosun.items.some((i) => /:Cutlass$/.test(i)), bosun.items.join(", "));
    check("Smuggler's Bosun: its Strikes roll on the sheet", bosun.strikes.some((s) => s.label === "Boathook" && Number.isFinite(s.mod)), JSON.stringify(bosun.strikes));
    check("Smuggler's Bosun: the sheet says bosun and barge, not pirate", /bosun/i.test(bosun.sheet.text) && !/\bpirate\b/i.test(bosun.sheet.text), "");
  } else {
    check("the reskin fixture was made", false, "no compendium index? run node tools/npc-agent/compendium.mjs index");
  }
  const box = by["npc-agent-fixture-junction-box"];
  const boxE = want["npc-agent-fixture-junction-box"];
  check("Junction Box: simple, Stealth DC 17, AC, HP and Hardness from GM Core", box.complex === false && (box.stealthDc ?? box.stealthMod + 10) === boxE.stealth.dc && box.ac === boxE.defenses.ac && box.hp === boxE.defenses.hitPoints && box.hardness === boxE.defenses.hardness, JSON.stringify({ c: box.complex, dc: box.stealthDc, mod: box.stealthMod, ac: box.ac, hp: box.hp, h: box.hardness }));
  const tide = by["npc-agent-fixture-rising-tide"];
  check("Rising Tide: complex, Stealth DC 18, no physical part", tide.complex === true && (tide.stealthDc ?? tide.stealthMod + 10) === 18 && tide.ac === null && tide.hp === 0, JSON.stringify({ c: tide.complex, dc: tide.stealthDc, ac: tide.ac, hp: tide.hp }));
  check("Rising Tide: its sheet shows the routine and both ways to disable it", /rises a step/i.test(tide.sheet.text) && /sluice/i.test(tide.sheet.text), "");

  // people are neutral by default (Ingram, 2026-11-22): sf2e must read alliance null as neutral, and a person made before then
  // (no alliance, a hostile prototype token) must be put right in place by the sync's side update
  {
    const side = await page.evaluate(async () => {
      const { buildNpcActorData, sideUpdate } = await import("/modules/blank-inheritance/scripts/core/generators/npc.mjs");
      const FLAG = { "blank-inheritance": { npcAgentCheck: true } };
      const data = await buildNpcActorData({ id: "npc-agent-fixture-clerk", name: "TEST FIXTURE — Clerk", statblock: { level: 0, ac: 13, hitPoints: { max: 8 } } });
      const fresh = await Actor.create({ ...data, flags: FLAG }, { keepId: true });
      // an old person: what the sync made before 2026-11-22
      const { _id, ...rest } = data;
      const oldData = { ...rest, name: "TEST FIXTURE — Old Clerk", flags: FLAG, system: { ...data.system, details: { ...data.system.details } }, prototypeToken: { ...data.prototypeToken, disposition: -1 } };
      delete oldData.system.details.alliance;
      const old = await Actor.create(oldData);
      const before = old.alliance;
      const update = sideUpdate(old._source, data);
      if (update) await old.update(update);
      const out = { freshAlliance: fresh.alliance, freshDisposition: fresh.prototypeToken.disposition, oldBefore: before, oldAfter: old.alliance, oldDisposition: old.prototypeToken.disposition, again: sideUpdate(old._source, data) };
      await fresh.delete();
      await old.delete();
      return out;
    });
    check("a person is neutral in sf2e (alliance null), with a neutral token", side.freshAlliance === null && side.freshDisposition === 0, JSON.stringify(side));
    check("a person made before the change was opposition, and the side update makes them neutral in place, once", side.oldBefore === "opposition" && side.oldAfter === null && side.oldDisposition === 0 && side.again === null, JSON.stringify(side));
  }

  // the real sync path (foundry/sync.mjs#runRealFoeCase, what the world sync runs for data/creatures and data/hazards): the made
  // files go in the module's storage/ (never pushed to the server, tools/module-sync/sync-module.mjs), the page syncs them as the
  // world sync would, and the check reads what it made
  {
    const { mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const dir = path.join(repo, "module", "blank-inheritance", "storage", "npc-agent-check");
    mkdirSync(dir, { recursive: true });
    for (const e of entities) writeFileSync(path.join(dir, `${e.id}.json`), JSON.stringify(e));
    try {
      const synced = await page.evaluate(async (ids) => {
        const sync = await import("/modules/blank-inheritance/scripts/foundry/sync.mjs");
        const relink = await sync.sf2eRelinker();
        const out = [];
        for (const id of ids) {
          const first = await sync.runRealFoeCase(`storage/npc-agent-check/${id}.json`, { relink });
          const again = await sync.runRealFoeCase(`storage/npc-agent-check/${id}.json`, { relink });
          const actor = game.actors.get(first.actualId);
          const text = JSON.stringify(actor?.items?.map((i) => i.system?.description?.value ?? "") ?? []);
          out.push({
            id, label: first.entityLabel, pass: first.checks.every((c) => c.pass), failed: first.checks.filter((c) => !c.pass).map((c) => c.label),
            skippedSecond: again.skipped === true,
            flagged: actor?.getFlag("blank-inheritance", "sourceId") === id && typeof actor?.getFlag("blank-inheritance", "sourceHash") === "string",
            gmOnly: (actor?.ownership?.default ?? 0) === 0 && !game.users.some((u) => !u.isGM && actor?.testUserPermission(u, "LIMITED")),
            pf2eLinks: (text.match(/Compendium\.pf2e\./g) ?? []).length,
            sf2eLinks: (text.match(/Compendium\.sf2e\./g) ?? []).length,
            actorId: first.actualId
          });
        }
        for (const r of out) await game.actors.get(r.actorId)?.delete();
        return out;
      }, entities.map((e) => e.id));
      for (const r of synced) {
        check(`sync: ${r.id} (${r.label}) is made by the world sync's own case, matches what was sent, flagged for the clean-up`, r.pass && r.flagged, r.failed.join(", "));
        check(`sync: ${r.id} is GM-only, and unchanged it is skipped next time`, r.gmOnly && r.skippedSecond, JSON.stringify({ gmOnly: r.gmOnly, skipped: r.skippedSecond }));
        if (r.label === "reskin") check(`sync: ${r.id}'s pf2e links are mended against this world's sf2e packs`, r.pf2eLinks === 0 && r.sf2eLinks > 0, `${r.pf2eLinks} pf2e, ${r.sf2eLinks} sf2e`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const ours = errors.filter((e) => !/favicon|404 \(Not Found\)/.test(e));
  check("no page errors while making, opening and placing them", ours.length === 0, ours.slice(0, 3).join(" | "));

  if (SHOTS) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(SHOTS, { recursive: true });
    for (const id of report.made.actors) {
      const sel = await page.evaluate(async (id) => {
        const sheet = game.actors.get(id).sheet;
        await sheet.render(true);
        await new Promise((r) => setTimeout(r, 900));
        const el = sheet.element?.[0] ?? sheet.element;
        el.style.height = "860px";
        el.style.width = "720px";
        el.id ||= `npc-agent-${id}`;
        return { sel: `#${CSS.escape(el.id)}`, name: game.actors.get(id).name.replace(/^TEST FIXTURE — /, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") };
      }, id);
      await new Promise((r) => setTimeout(r, 500));
      const el = await page.$(sel.sel);
      if (el) await el.screenshot({ path: path.join(SHOTS, `${sel.name}.png`) });
      await page.evaluate((id) => game.actors.get(id).sheet.close(), id);
    }
    console.log(`sheets photographed into ${SHOTS}`);
  }

  if (!KEEP) {
    const left = await page.evaluate(async (made) => {
      for (const id of made.scenes) await game.scenes.get(id)?.delete();
      for (const id of made.actors) await game.actors.get(id)?.delete();
      return game.actors.filter((a) => a.getFlag("blank-inheritance", "npcAgentCheck")).length + game.scenes.filter((s) => s.getFlag("blank-inheritance", "npcAgentCheck")).length;
    }, report.made);
    check("cleaned up: nothing the check made is left", left === 0, `${left} left`);
  } else {
    console.log(`kept: actors ${report.made.actors.join(", ")}; scene ${report.made.scenes.join(", ")}`);
  }
} catch (err) {
  check("the check ran to the end", false, err.stack?.split("\n").slice(0, 3).join(" | "));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
