#!/usr/bin/env node
/**
 * The jobs the GM Book took over from the Scene Runner, checked live in the playtest rig's Foundry (port 30100; run
 * `node tools/book/push-rig.mjs` first), as the GM, with real clicks (bd bi-jrj):
 *
 *   1. Objectives: giving the acceptance letter gives "Report for enrolment"; a tick chip ticks its part; a close chip
 *      asks for the Record's paragraph and closes it.
 *   2. The compactor: the fight card shows its clock, ▲ moves it, and a real round ending in the fight set up from the
 *      card raises it by itself; switched off on the card, the next round leaves it alone.
 *   3. The day ring: going live on the Canteen moves the ring forward to Day 1, evening.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/jobs-live-check.mjs [--shots reviews/gm-book-shots/jobs]
 *
 * It puts back what it changed: the objectives, the Papers it filed, the combat and its actors, the Book's state, the
 * day ring and the active scene.
 */

import { mkdirSync } from "node:fs";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? path.resolve(REPO, args[args.indexOf("--shots") + 1]) : null;
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const STORE = "/modules/blank-inheritance/scripts/foundry/objectives-store.mjs";
const CAMPAIGN = "/modules/blank-inheritance/scripts/foundry/campaign-state.mjs";

const browser = await launchChrome();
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
  const click = async (selector, wait = 1300) => {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await sleep(250);
    await el.click();
    await sleep(wait);
  };
  const text = (selector) => page.$eval(`#bi-book ${selector}`, (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  const openOn = async (episode, scene, part = null) => {
    await page.evaluate(async (e, s) => {
      const was = game.settings.get("blank-inheritance", "bookState");
      await game.settings.set("blank-inheritance", "bookState", { ...was, version: 1, episode: e, reading: s });
      const api = game.modules.get("blank-inheritance").api;
      const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
      if (b && !b.isOpen) b.setOpen(true);
      await api.openBook(e, s);
    }, episode, scene);
    await sleep(2000);
    if (part) await click(`[data-action='part'][data-part='${part}']`);
  };
  const objective = (id) =>
    page.evaluate(async (store, oid) => {
      const m = await import(store);
      return m.pageForObjective(oid)?.getFlag("blank-inheritance", "objective") ?? null;
    }, STORE, id);

  const saved = await page.evaluate(async (store, campaign) => {
    const m = await import(store);
    const c = await import(campaign);
    return {
      objectives: m.snapshotObjectives(),
      journals: game.journal.contents.map((j) => j.id),
      pages: game.journal.contents.flatMap((j) => j.pages.contents.map((p) => `${j.id}/${p.id}`)),
      book: foundry.utils.deepClone(game.settings.get("blank-inheritance", "bookState")),
      moment: c.currentMoment(),
      scene: game.scenes.active?.id ?? null
    };
  }, STORE, CAMPAIGN);

  try {
    await page.evaluate(async (store) => {
      const m = await import(store);
      await m.clearObjectives();
      await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [], story: "c1e1", haunts: {}, clocks: {} });
    }, STORE);
    await sleep(1500);

    /* ---------------------------------------------------------------- 1. objectives */
    await openOn("c1e1", "c1e1-the-road-in", "play");
    await click("[data-action='focusLever'][data-lever-id='the-acceptance-letter']");
    const chip = await text(".bi-lever.is-focused .bi-objchip");
    check("the letter's card carries its objective chip", /Give.*Report for enrolment/i.test(chip), chip.slice(0, 90));
    await click("[data-action='give'][data-lever-id='the-acceptance-letter']");
    await click("[data-action='give'][data-lever-id='the-acceptance-letter']", 4000);
    const given = await objective("c1e1-report-for-enrolment");
    check("giving the letter gives Report for enrolment", given?.status === "active", given?.status ?? "not given");
    const chipDone = await page.$eval("#bi-book .bi-lever.is-focused .bi-objchip", (n) => n.classList.contains("is-done")).catch(() => false);
    check("the chip shows it has happened", chipDone);
    await shot("50-objective-given");

    await openOn("c1e1", "c1e1-intake-medicals", "play");
    const strip = await page.$$eval("#bi-book section.bi-objectives .bi-objchip__key", (n) => n.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
    check("the scene's other chips sit at the top of Play, pressable now the objective is given", strip.length === 2, strip.join(" | "));
    await click("section.bi-objectives [data-action='objectiveAct'][data-index='0']", 2500);
    const ticked = await objective("c1e1-report-for-enrolment");
    check("a tick chip ticks its part", ticked?.parts?.find((p) => p.id === "report")?.state === "done", JSON.stringify(ticked?.parts?.map((p) => `${p.id}:${p.state}`)));

    await openOn("c1e1", "c1e1-kit-issue", "play");
    const closeIndex = await page.$$eval("#bi-book section.bi-objectives [data-action='objectiveAct']", (n) => n.find((x) => /Close/.test(x.textContent))?.dataset.index ?? null);
    await click(`section.bi-objectives [data-action='objectiveAct'][data-index='${closeIndex}']`, 2000);
    const dialog = await page.$("dialog[open] button[data-action='ok'], .application.dialog button[data-action='ok']");
    check("closing asks for the Record's paragraph first", Boolean(dialog));
    if (dialog) {
      await dialog.click();
      await sleep(2500);
    }
    const closed = await objective("c1e1-report-for-enrolment");
    check("and then closes the objective", closed?.status === "done", closed?.status ?? "none");
    await shot("51-objective-closed");

    /* ---------------------------------------------------------------- 2. the compactor */
    await page.evaluate(async () => {
      for (const c of game.combats.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === "c1e1-flood-tunnel")) await c.delete();
      for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === "c1e1-flood-tunnel")) await a.delete();
    });
    await openOn("c1e1", "c1e1-flood-tunnel", "play");
    await click("[data-action='focusLever'][data-lever-id='the-nest']");
    const clock0 = await text(".bi-lever.is-focused .bi-clock__value");
    check("the fight card shows the compactor's clock", /0 of 5/.test(clock0), clock0);
    await click(".bi-lever.is-focused [data-action='clockNudge'][data-delta='1']");
    const clock1 = await text(".bi-lever.is-focused .bi-clock__value");
    const now1 = await text(".bi-lever.is-focused .bi-clock__now");
    check("▲ raises it, and the card says what the floor does now", /1 of 5/.test(clock1) && /grinding/.test(now1), `${clock1} · ${now1.slice(0, 60)}`);
    await page.evaluate(() => {
      window.__biCues = [];
      Hooks.on("blankInheritance.triggerFired", (e) => window.__biCues.push(e?.trigger?.id));
    });
    await click(".bi-lever.is-focused [data-action='fight']");
    await click(".bi-lever.is-focused [data-action='fight']", 5000);
    const cues = await page.evaluate(() => window.__biCues);
    check("setting up the fight wakes the nest on the stage", cues.includes("nest-wakes"), cues.join(", "));
    const round = async () => {
      await page.evaluate(async () => {
        const combat = game.combats.find((c) => c.getFlag("blank-inheritance", "fight")?.encounterId === "c1e1-flood-tunnel");
        if (!combat.started) await combat.startCombat();
        await combat.nextRound();
      });
      await sleep(3000);
      return page.evaluate(() => {
        const s = game.settings.get("blank-inheritance", "bookState");
        return s.clocks?.["c1e1-flood-tunnel/the-nest"]?.adjust?.encroachment ?? 0;
      });
    };
    const afterRound = await round();
    check("a round of the fight ending raises the clock by itself", afterRound === 2, `adjust ${afterRound}`);
    await shot("52-compactor");
    await click(".bi-lever.is-focused [data-action='clockAuto']");
    const offRound = await round();
    check("switched off on the card, the next round leaves it alone", offRound === 2, `adjust ${offRound}`);
    await page.evaluate(async () => {
      for (const c of game.combats.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === "c1e1-flood-tunnel")) await c.delete();
      for (const a of game.actors.filter((x) => x.getFlag("blank-inheritance", "fight")?.encounterId === "c1e1-flood-tunnel")) await a.delete();
      for (const f of game.folders.filter((x) => x.getFlag("blank-inheritance", "fight") === "c1e1-flood-tunnel")) await f.delete();
    });

    /* ---------------------------------------------------------------- 3. the day ring */
    await page.evaluate(async (campaign) => {
      const c = await import(campaign);
      await c.setMoment({ day: 1, quarter: "morning" });
    }, CAMPAIGN);
    await openOn("c1e1", "c1e1-canteen");
    await click("[data-action='goLive']");
    await click("[data-action='goLive']", 2000);
    let moment = null;
    for (let i = 0; i < 30; i++) {
      moment = await page.evaluate(async (campaign) => (await import(campaign)).currentMoment(), CAMPAIGN);
      if (moment.quarter !== "morning") break;
      await sleep(1500);
    }
    check("going live on the Canteen moves the day ring to Day 1, evening", moment?.day === 1 && moment?.quarter === "evening", JSON.stringify(moment));
    await openOn("c1e1", "c1e1-intake-medicals");
    await page.evaluate(async () => {
      const api = game.modules.get("blank-inheritance").api;
      await api.openBook("c1e1", "c1e1-intake-medicals");
    });
    await click("[data-action='goLive']");
    await click("[data-action='goLive']", 2000);
    await sleep(8000);
    const back = await page.evaluate(async (campaign) => (await import(campaign)).currentMoment(), CAMPAIGN);
    check("going back to an earlier scene never winds the ring back", back.quarter === "evening", JSON.stringify(back));

    check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
  } finally {
    await page.evaluate(async (store, campaign, s) => {
      const m = await import(store);
      const c = await import(campaign);
      await m.clearObjectives();
      await m.restoreObjectives(s.objectives);
      const entry = m.objectivesEntry();
      for (const j of game.journal.contents.filter((x) => !s.journals.includes(x.id))) await j.delete();
      for (const j of game.journal.contents.filter((x) => x.id !== entry?.id)) {
        const fresh = j.pages.contents.filter((p) => !s.pages.includes(`${j.id}/${p.id}`)).map((p) => p.id);
        if (fresh.length) await j.deleteEmbeddedDocuments("JournalEntryPage", fresh);
      }
      await game.settings.set("blank-inheritance", "bookState", s.book);
      await c.setMoment(s.moment);
      if (s.scene && game.scenes.active?.id !== s.scene) await game.scenes.get(s.scene)?.activate();
    }, STORE, CAMPAIGN, saved).catch((err) => console.log("could not put the rig back:", err.message));
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} of ${results.length} checks FAILED.` : `\nAll ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
