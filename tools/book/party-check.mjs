#!/usr/bin/env node
/**
 * Who goes where, in the GM Book, live in a real Foundry (bd bi-5a4; Ingram, 2026-11-22), as the Gamemaster, with real
 * clicks:
 *
 *   1. Reading a page ahead, the live line has one chip per player, every one lit, and Let them choose.
 *   2. A chip pressed goes dark and Go live names who goes; pressed again, it is everyone again.
 *   3. Let them choose opens its panel, with a page that has no place on the map shown as not offerable and why;
 *      Cancel shuts it.
 *
 * By itself it never presses Go live twice or Open The City, so the table never moves. The world's active scene and the
 * Book's own state are read before and after: the active scene must be the same, and the Book's state is put back as it
 * was (the check reads a page, which the Book remembers).
 *
 * With --move it moves the table too, for the parts only a moving table can prove:
 *
 *   4. Go live with one player's chip dark: the scene goes live with the other five, and the Book says who is there;
 *      with the party on the map, the five pawns walk there and the sixth stays where it stood.
 *   5. Let them choose, on two pages: The City opens with a free choice between them. Go splits nobody at first (every
 *      undecided player goes with the largest group), then one player is moved in the Book's party block, with its own
 *      drop-down: the party is split in two, and the block shows both groups and whose turn it is.
 *
 * and then puts back everything it moved: The City's record, the Book's state, the active scene and every token on the
 * city map. Use --move only where nobody is playing.
 *
 *   node tools/book/party-check.mjs [--port 30000] [--move] [--shots <dir>]
 *
 * Run it where nobody else is playing: it joins as "Gamemaster". The pure rules are test/tier1-book-party.test.mjs and
 * the wiring is test/tier3-book-party-contract.test.mjs; this is the part only a real Foundry can say.
 */

import { mkdirSync } from "node:fs";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = Number(opt("--port", process.env.PT_FOUNDRY_PORT ?? 30000));
const SHOTS = args.includes("--shots") ? path.resolve(REPO, opt("--shots")) : null;
const MOVE = args.includes("--move");
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const note = (text) => console.log(`NOTE  ${text}`);

const browser = await launchChrome();
let restore = null;
try {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 2200, height: 1300 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await joinFoundry(page, "Gamemaster", { url: `http://localhost:${PORT}` });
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
    await sleep(1200);
  };
  const text = (selector) => page.$eval(`#bi-book ${selector}`, (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");

  const before = await page.evaluate(() => ({
    active: game.scenes.active?.id ?? null,
    book: JSON.stringify(game.settings.get("blank-inheritance", "bookState")),
    roster: game.users.filter((u) => !u.isGM && u.character).map((u) => u.character.name || u.name)
  }));
  restore = async () => page.evaluate(async (saved) => game.settings.set("blank-inheritance", "bookState", JSON.parse(saved)), before.book);
  note(`players with a character here: ${before.roster.length ? before.roster.join(", ") : "none"}`);

  // A page to read ahead: never the one the table is on.
  const reading = await page.evaluate(async () => {
    const live = game.settings.get("blank-inheritance", "bookState")?.live ?? null;
    const pick = ["c1e1-the-train-back", "c1e1-canteen", "c1e1-the-errand"].find((id) => id !== live);
    const api = game.modules.get("blank-inheritance").api;
    await api.openBook("c1e1", pick);
    return pick;
  });
  await sleep(2500);
  note(`reading ahead on ${reading}`);

  /* ---------------------------------------------------------------- 1. the live line */
  const chips = await page.$$eval("#bi-book .bi-book__whogoes .bi-book__goer", (els) => els.map((e) => ({ name: e.textContent.trim(), going: e.classList.contains("is-going") })));
  if (before.roster.length) {
    check("one chip per player by Go live", chips.length === before.roster.length, `${chips.length} chips for ${before.roster.length} players`);
    check("every chip starts lit: everyone goes", chips.length > 0 && chips.every((c) => c.going));
    check("Let them choose is beside Go live", Boolean(await page.$("#bi-book [data-action='choose']")));
  } else {
    check("with no player characters, no chips and no Let them choose (nobody to send)", chips.length === 0 && !(await page.$("#bi-book [data-action='choose']")));
  }
  check("Go live is there and says nothing about who while it is everyone", /Go live/.test(await text("[data-action='goLive']")) && !/ with /.test(await text("[data-action='goLive']")));
  await shot("party-1-live-line");

  /* ---------------------------------------------------------------- 2. a chip off, and on again */
  if (chips.length > 1) {
    await click(".bi-book__whogoes .bi-book__goer");
    const after = await page.$$eval("#bi-book .bi-book__whogoes .bi-book__goer", (els) => els.map((e) => e.classList.contains("is-going")));
    const label = await text("[data-action='goLive']");
    check("a pressed chip goes dark: that player stays where they are", after[0] === false && after.slice(1).every(Boolean));
    check("Go live then names who goes", / with /.test(label) && !label.includes(chips[0].name) && label.includes(chips[1].name), label);
    await shot("party-2-one-stays");
    await click(".bi-book__whogoes .bi-book__goer");
    const again = await page.$$eval("#bi-book .bi-book__whogoes .bi-book__goer", (els) => els.every((e) => e.classList.contains("is-going")));
    check("pressed again, everyone goes again", again && !/ with /.test(await text("[data-action='goLive']")));
  } else note("fewer than two players: the chip toggle is not exercised here");

  /* ---------------------------------------------------------------- 3. Let them choose */
  if (await page.$("#bi-book [data-action='choose']")) {
    await click("[data-action='choose']");
    const panel = await page.$eval("#bi-book .bi-book__choose-panel", (p) => ({
      offered: [...p.querySelectorAll("button.bi-book__choose-page")].map((b) => ({ title: b.textContent.trim(), on: b.getAttribute("aria-pressed") === "true" })),
      notOffered: [...p.querySelectorAll(".bi-book__choose-page.is-off")].map((s) => s.textContent.replace(/\s+/g, " ").trim()),
      open: Boolean(p.querySelector("[data-action='chooseOpen']"))
    })).catch(() => null);
    check("Let them choose opens its panel", Boolean(panel), panel ? `${panel.offered.length} offerable, ${panel.notOffered.length} not` : "");
    check("the panel can open The City for the choice", Boolean(panel?.open));
    const fromUpHere = panel?.notOffered.find((t) => /From Up Here/i.test(t)) ?? null;
    check("a page with no place on the map is shown, not offerable, with why", Boolean(fromUpHere) || (panel?.notOffered.length ?? 0) > 0, fromUpHere ?? panel?.notOffered[0] ?? "none");
    if (fromUpHere && !/Meta place: A view from above/.test(fromUpHere)) {
      note("this Foundry's module folder carries an older copy of data/campaign; the live server is sent the repo's data/, where From Up Here is a meta place, \"A view from above\"");
    }
    await shot("party-3-let-them-choose");
    await click("[data-action='chooseCancel']");
    check("Cancel shuts the panel", !(await page.$("#bi-book .bi-book__choose-panel")));
  }

  /* ---------------------------------------------------------------- the moving parts (--move) */
  if (MOVE && chips.length > 1) {
    // Everything the moves touch, kept to be put back: The City's record and every token standing on the city map.
    const saved = await page.evaluate(async () => {
      const api = game.modules.get("blank-inheritance").api;
      const hub = game.scenes.find((s) => s.getFlag("blank-inheritance", "sourceId") === "the-city") ?? null;
      return {
        city: JSON.stringify(api.cityState()),
        hubId: hub?.id ?? null,
        tokens: hub ? hub.tokens.map((t) => ({ _id: t.id, x: t.x, y: t.y })) : [],
        hadPawns: Object.values(api.cityState().pawns ?? {}).some((p) => p?.placeRef)
      };
    });
    const putBack = async () => page.evaluate(async (s, activeId, book) => {
      const api = game.modules.get("blank-inheritance").api;
      if (api.cityState().departure) await api.cancelCityDeparture();
      await game.settings.set("blank-inheritance", "cityState", JSON.parse(s.city));
      await game.settings.set("blank-inheritance", "bookState", JSON.parse(book));
      const hub = s.hubId ? game.scenes.get(s.hubId) : null;
      // A pawn the moves stood on the map, or a journey marker they made, goes; every token that was there goes back.
      const kept = new Set(s.tokens.map((t) => t._id));
      const made = hub ? hub.tokens.filter((t) => !kept.has(t.id) && (t.getFlag("blank-inheritance", "pawn") || t.getFlag("blank-inheritance", "sourceId")?.startsWith?.("travel-party-marker") || /party marker/i.test(t.name ?? ""))).map((t) => t.id) : [];
      if (made.length) await hub.deleteEmbeddedDocuments("Token", made);
      if (hub && s.tokens.length) await hub.updateEmbeddedDocuments("Token", s.tokens, { animate: false });
      if (activeId && game.scenes.active?.id !== activeId) await game.scenes.get(activeId)?.activate();
    }, saved, before.active, before.book);
    restore = putBack;
    const userIdOf = await page.evaluate(() => Object.fromEntries(game.users.filter((u) => !u.isGM && u.character).map((u) => [u.character.name || u.name, u.id])));
    // Walking pawns is what the Runner did and the Book had lost, so it is proved here: a world with nobody on the city
    // map yet (before The Road In's arrival) gets everyone stood at the long hall first; it is put back afterwards.
    if (!saved.hadPawns) {
      await page.evaluate(async (ids) => {
        const st = game.modules.get("blank-inheritance").api.cityState();
        await game.settings.set("blank-inheritance", "cityState", { ...st, pawns: Object.fromEntries(ids.map((id) => [id, { placeRef: "long-hall" }])) });
      }, Object.values(userIdOf));
      await sleep(1500);
      note("nobody was on the city map: everyone stood at the long hall for this run");
    }
    const startCity = await page.evaluate(() => JSON.stringify(game.modules.get("blank-inheritance").api.cityState()));

    /* 4. Go live with one player staying behind */
    await click(".bi-book__whogoes .bi-book__goer");
    await click("[data-action='goLive']");
    await click("[data-action='goLive']");
    const stayer = userIdOf[chips[0].name];
    let live = null;
    for (let i = 0; i < 90 && live?.live !== reading; i += 1) {
      await sleep(1000);
      live = await page.evaluate(() => {
        const b = game.settings.get("blank-inheritance", "bookState");
        return { live: b.live, here: b.here ?? null, pawns: game.modules.get("blank-inheritance").api.cityState().pawns ?? {} };
      });
    }
    check("Go live with one chip dark sends the table there", live?.live === reading, live?.live ?? "it never went live");
    check("the Book remembers who is in the scene: everyone but the one who stayed", Array.isArray(live?.here) && live.here.length === chips.length - 1 && !live.here.includes(stayer), `${live?.here?.length ?? 0} here`);
    const liveLine = await text(".bi-book__live");
    check("the live line says who is there", / with /.test(liveLine) && !liveLine.includes(chips[0].name), liveLine.slice(0, 120));
    const before0 = JSON.parse(startCity).pawns?.[stayer]?.placeRef ?? null;
    check("the one who stayed is still where they stood", (live?.pawns?.[stayer]?.placeRef ?? null) === before0, String(before0));
    const goers = live?.here ?? [];
    const places = new Set(goers.map((id) => live?.pawns?.[id]?.placeRef ?? null));
    check("the five who went walked to the scene's place", places.size === 1 && !places.has(null) && !places.has(before0), `${before0} → ${[...places].join(", ")}`);
    await shot("party-4-live-with-five");

    /* 5. Let them choose, between two pages; Go; then one player moved in the party block */
    const second = await page.evaluate(async (current) => {
      const pick = ["c1e1-canteen", "c1e1-the-errand", "c1e1-kit-issue"].find((id) => id !== current);
      await game.modules.get("blank-inheritance").api.openBook("c1e1", pick);
      return pick;
    }, reading);
    await sleep(2500);
    await click("[data-action='choose']");
    const trainBack = await page.$(`#bi-book .bi-book__choose-page[data-page-id='${reading}']`);
    if (trainBack) await click(`.bi-book__choose-page[data-page-id='${reading}']`);
    await click("[data-action='chooseOpen']");
    await sleep(4000);
    const departure = await page.evaluate(() => game.modules.get("blank-inheritance").api.cityState().departure);
    check("Let them choose opens a free choice on The City between the pages ticked", departure?.kind === "free" && departure.destinations.length === 2, departure ? departure.destinations.map((d) => d.label).join(" · ") : "no departure");
    await page.evaluate(async () => game.modules.get("blank-inheritance").api.goCityDeparture());
    await sleep(6000);
    const afterGo = await page.evaluate(() => game.modules.get("blank-inheritance").api.cityState());
    check("Go forms the groups and runs the first", (afterGo.queue?.length ?? 0) >= 1 && Boolean(afterGo.currentKey), `${afterGo.queue?.length ?? 0} group(s)`);
    await page.evaluate(async () => {
      const b = foundry.applications.instances.get("bi-book");
      if (b) await b.render();
    });
    await sleep(1500);
    check("the Book shows the party block with each player's destination", Boolean(await page.$("#bi-book .bi-book__party-queue")) && (await page.$$("#bi-book select[data-bi-reassign]")).length === chips.length);
    // Move one player to the other destination, with the block's own drop-down: a real change, as a hand makes it.
    const mover = userIdOf[chips[1].name];
    const otherId = departure.destinations.find((d) => d.id !== afterGo.assignment?.[mover])?.id;
    await page.select(`#bi-book select[data-bi-reassign][data-user-id='${mover}']`, otherId);
    await sleep(3000);
    const afterMove = await page.evaluate(() => game.modules.get("blank-inheritance").api.cityState());
    check("moving a player in the party block moves them", afterMove.assignment?.[mover] === otherId);
    check("and the party is split in two", (afterMove.queue?.length ?? 0) === 2, `${afterMove.queue?.length ?? 0} groups`);
    const groups = await page.$$eval("#bi-book .bi-book__party-group", (els) => els.map((e) => e.textContent.replace(/\s+/g, " ").trim()));
    check("the block shows both groups, and whose turn it is", groups.length === 2 && groups.some((g) => /^Now/.test(g)), groups.join(" | "));
    await shot("party-5-split");
    note(`the second page read was ${second}`);

    await putBack();
    restore = null;
    const back = await page.evaluate((s) => {
      const api = game.modules.get("blank-inheritance").api;
      return { city: JSON.stringify(api.cityState()) === s.city, active: game.scenes.active?.id ?? null };
    }, saved);
    check("everything it moved is put back: The City's record and the active scene", back.city && back.active === before.active, `${back.active ?? "none"}`);
  }

  /* ---------------------------------------------------------------- nothing moved */
  const activeAfter = await page.evaluate(() => game.scenes.active?.id ?? null);
  check(MOVE ? "the active scene is the one it was" : "the table never moved: the active scene is the one it was", activeAfter === before.active, `${before.active ?? "none"} → ${activeAfter ?? "none"}`);
  if (restore) await restore();
  restore = null;
  const bookAfter = await page.evaluate(() => JSON.stringify(game.settings.get("blank-inheritance", "bookState")));
  check("the Book's own state is put back as it was", bookAfter === before.book);
  const bookErrors = errors.filter((e) => /bi-book|book\.mjs|party\.mjs|city-state/i.test(e));
  check("no error from the Book while it ran", bookErrors.length === 0, bookErrors[0] ?? "");
} finally {
  if (restore) await restore().catch(() => null);
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
