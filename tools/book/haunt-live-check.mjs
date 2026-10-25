#!/usr/bin/env node
/**
 * The GM Book's haunts, checked live in the playtest rig's Foundry (port 30100; run `node tools/book/push-rig.mjs`
 * first), as the GM, with real clicks (design/gm-book.md §9, bd bi-jrj):
 *
 *   1. A haunt page opens in the Book: the night's rests, the place on every visit, its regulars as they stand.
 *   2. The deck: Draw puts one event on the table; a result moves the regular it names, in the place's own attitudes,
 *      and pressing it again takes it back; Done plays it so it never comes back.
 *   3. A regular's ▲ moves their standing at this place; an upgrade toggles.
 *   4. The rumour mill deals three rumours for a result, each marked true or false for the GM.
 *   5. The morning: Apply the rest arms, then heals a hurt character by the night's fraction; Close the night arms,
 *      then puts unplayed events back and clears the night.
 *   6. When the table is moved to a haunt's Foundry scene, the Book opens that haunt's page by itself.
 *   7. Edit page on a haunt reads the page as a haunt.
 *   8. The whole rest flow: Flood Tunnel's card opens The City, two groups pick two rests, Go takes the first group to
 *      its rest and the Book opens it, closing that night takes the table and the Book to the second, and closing the
 *      last night ends the departure.
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/haunt-live-check.mjs [--shots reviews/gm-book-shots/haunts]
 *
 * It puts back what it changed: the haunt settings, the Book's state, The City's state, the stand-in character and the
 * active scene.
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
  const click = async (selector) => {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await sleep(250);
    await el.click();
    await sleep(1300);
  };
  const text = (selector) => page.$eval(`#bi-book ${selector}`, (n) => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  const settings = () =>
    page.evaluate(() => ({
      decks: foundry.utils.deepClone(game.settings.get("blank-inheritance", "runnerDecks")),
      places: foundry.utils.deepClone(game.settings.get("blank-inheritance", "hauntAttitudes")),
      factions: foundry.utils.deepClone(game.settings.get("blank-inheritance", "hauntFactions")),
      book: foundry.utils.deepClone(game.settings.get("blank-inheritance", "bookState")),
      city: foundry.utils.deepClone(game.settings.get("blank-inheritance", "cityState")),
      scene: game.scenes.active?.id ?? null
    }));
  const saved = await settings();
  const openOn = async (episode, scene) => {
    await page.evaluate(async (e, s) => {
      await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: e, reading: s, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [], story: "c1e1", haunts: {} });
      await game.settings.set("blank-inheritance", "bookSize", "comfortable");
      const api = game.modules.get("blank-inheritance").api;
      const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
      if (b && !b.isOpen) b.setOpen(true);
      await api.openBook(e, s);
    }, episode, scene);
    await sleep(2000);
  };
  // The rig's characters are empty sheets with no HP, so one player is lent a hurt stand-in (an NPC sheet, whose HP is
  // its own) for the rest; it is deleted and the player's own character given back at the end.
  const hurt = await page.evaluate(async () => {
    const user = game.users.find((u) => !u.isGM && u.character);
    if (!user) return null;
    const [actor] = await Actor.createDocuments([{ name: "Rest stand-in", type: "npc", system: { attributes: { hp: { value: 1, max: 20 } } } }]);
    const own = user.character.id;
    await user.update({ character: actor.id });
    return { id: actor.id, name: actor.name, max: actor.system.attributes.hp.max, user: user.id, own };
  });

  try {
    // Every haunt setting starts clean, so the check is exact.
    await page.evaluate(async () => {
      await game.settings.set("blank-inheritance", "runnerDecks", {});
      await game.settings.set("blank-inheritance", "hauntAttitudes", {});
      await game.settings.set("blank-inheritance", "hauntFactions", {});
    });

    /* ---------------------------------------------------------------- 1. the page */
    await openOn("haunts", "rest--crew-mess");
    const head = { episode: await text(".bi-book__episode"), title: await text(".bi-book__title"), every: await text(".bi-haunt__place") };
    check("a haunt page opens in the Book, under the night's rests", /The night's rests/.test(head.episode) && /The Crew Mess/.test(head.title), `${head.episode} / ${head.title}`);
    check("its Open says what the place is like on every visit", /Every visit/.test(head.every) && head.every.length > 80);
    const faces = await page.$$eval("#bi-book .bi-book__faces .bi-book__face-name", (n) => n.map((x) => x.textContent.trim()));
    check("the Open shows its regulars", faces.length >= 3, faces.join(", "));
    const tabs = await page.$$eval("#bi-book .bi-book__tab", (n) => n.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
    check("its tabs are Open, The night and Morning", /The night/.test(tabs[1] ?? "") && /Morning/.test(tabs[2] ?? ""), tabs.join(" | "));
    await shot("40-haunt-open");

    /* ---------------------------------------------------------------- 2. the deck */
    await click("[data-action='part'][data-part='play']");
    const count0 = await text(".bi-haunt__count");
    await click("[data-action='hauntDraw']");
    const drawn = await page.evaluate(() => game.settings.get("blank-inheritance", "runnerDecks")?.["rest--crew-mess"]?.drawn ?? []);
    const cards = await page.$$eval("#bi-book .bi-event", (n) => n.length);
    check("Draw puts one event on the table, in the haunt's own deck", drawn.length === 1 && cards === 1, `${count0} -> ${drawn.join(", ")}`);
    // The rest of the check needs particular events: put them on the table directly.
    await page.evaluate(async () => {
      await game.settings.set("blank-inheritance", "runnerDecks", { "rest--crew-mess": { drawn: ["stand-a-round", "two-crews"], witnessed: [] } });
    });
    await sleep(1500);
    const alert = await text(".bi-haunt__alert");
    check("a danger on the table raises the alert", /danger/i.test(alert), alert.slice(0, 70));
    await shot("41-haunt-night");
    await click(".bi-event[data-kind='roll'] [data-action='hauntResult'][data-degree='crit']");
    const tomoe1 = await page.evaluate(() => game.settings.get("blank-inheritance", "hauntAttitudes")?.["the-crew-mess"]?.attitudes?.tomoe ?? null);
    check("a critical success moves the regular it names, at this place", tomoe1 === "friendly", `tomoe ${tomoe1}`);
    const marked = await text(".bi-event[data-kind='roll'] .bi-result");
    check("the card says what the result was", /Critical success/.test(marked), marked);
    await click(".bi-event[data-kind='roll'] [data-action='hauntResult'][data-degree='crit']");
    const tomoe2 = await page.evaluate(() => game.settings.get("blank-inheritance", "hauntAttitudes")?.["the-crew-mess"]?.attitudes?.tomoe ?? null);
    check("pressing it again takes it back", tomoe2 === "indifferent", `tomoe ${tomoe2}`);
    await click(".bi-event[data-kind='roll'] [data-action='hauntResult'][data-degree='success']");
    await click(".bi-event[data-kind='roll'] [data-action='hauntPlayed']");
    const deck = await page.evaluate(() => game.settings.get("blank-inheritance", "runnerDecks")?.["rest--crew-mess"]);
    check("Done plays it: off the table, and never drawn again", !deck.drawn.includes("stand-a-round") && deck.witnessed.includes("stand-a-round"), JSON.stringify(deck));

    /* ---------------------------------------------------------------- 3. regulars and the place */
    await click(".bi-regular [data-action='regularShift'][data-regular-id='petr'][data-change='1']");
    const petr = await page.evaluate(() => game.settings.get("blank-inheritance", "hauntAttitudes")?.["the-crew-mess"]?.attitudes?.petr ?? null);
    const petrShown = await text(".bi-regular[data-attitude] .bi-standing");
    check("▲ moves a regular one step warmer at this place", Boolean(petr) && petr !== "indifferent", `petr ${petr}`);
    await click("[data-action='hauntUpgrade']");
    const unlocked = await page.evaluate(() => game.settings.get("blank-inheritance", "hauntAttitudes")?.["the-crew-mess"]?.unlocked ?? []);
    check("an upgrade toggles on, kept with the place", unlocked.length === 1, unlocked.join(", "));
    await shot("42-haunt-regulars");
    void petrShown;

    /* ---------------------------------------------------------------- 5. the morning */
    await click("[data-action='part'][data-part='land']");
    await click("[data-action='hauntRest']");
    const restArmed = await text("[data-action='hauntRest']");
    check("Apply the rest arms on the first press and says so", /Press again/.test(restArmed), restArmed);
    await click("[data-action='hauntRest']");
    await sleep(1000);
    const healed = hurt ? await page.evaluate((id) => game.actors.get(id)?.system?.attributes?.hp?.value, hurt.id) : null;
    const expect = hurt ? Math.min(hurt.max, 1 + Math.max(1, Math.floor(hurt.max * 0.25))) : null;
    check("the second press heals a hurt character by the night's fraction", Boolean(hurt) && hurt.max > 0 && healed === expect, hurt ? `${hurt.name} 1 -> ${healed} (max ${hurt.max}, expected ${expect})` : "no player with a character in the rig");
    const applied = await text(".bi-haunt__rest .bi-book__closed");
    check("the page says the rest is applied, and to whom", /Applied/.test(applied), applied.slice(0, 80));
    await shot("43-haunt-morning");
    await click("[data-action='closeNight']");
    await click("[data-action='closeNight']");
    await sleep(1500);
    const after = await page.evaluate(() => ({
      deck: game.settings.get("blank-inheritance", "runnerDecks")?.["rest--crew-mess"],
      visit: game.settings.get("blank-inheritance", "bookState")?.haunts?.["rest--crew-mess"] ?? null
    }));
    check("Close the night puts the unplayed event back and clears the night", after.deck.drawn.length === 0 && !after.deck.witnessed.includes("two-crews") && after.visit === null, JSON.stringify(after.deck));

    /* ---------------------------------------------------------------- 4. the rumour mill */
    await openOn("haunts", "rest--rumour-mill");
    await click("[data-action='part'][data-part='play']");
    await click("[data-action='rumourDeal'][data-degree='success']");
    const deal = await page.$$eval("#bi-book .bi-haunt__deal li", (n) => n.map((x) => x.getAttribute("data-true")));
    check("a success at the rumour mill deals two true rumours and one lie, each marked", deal.length === 3 && deal.filter((t) => t === "true").length === 2, deal.join(", "));
    await shot("44-haunt-rumours");

    /* ---------------------------------------------------------------- 7. editing a haunt */
    await click("[data-action='editPage']");
    await sleep(800);
    const status = await text(".bi-book__edit-status");
    check("Edit page reads the page as a haunt", /Reads as a haunt/.test(status), status);
    await click("[data-action='cancelEdit']");

    /* ---------------------------------------------------------------- 6. following the table */
    const target = await page.evaluate(() => game.scenes.find((s) => s.getFlag("blank-inheritance", "briefRef") === "rest--bathhouse")?.id ?? null);
    if (target) {
      await openOn("c1e1", "c1e1-flood-tunnel");
      await page.evaluate(async (id) => game.scenes.get(id).activate(), target);
      await sleep(6000);
      const followed = await page.evaluate(() => game.settings.get("blank-inheritance", "bookState"));
      check("when the table goes to a haunt, the Book opens that haunt's page", followed.episode === "haunts" && followed.reading === "rest--bathhouse" && followed.live === "rest--bathhouse", `${followed.episode} / ${followed.reading}`);
      await shot("45-haunt-followed");
    } else check("when the table goes to a haunt, the Book opens that haunt's page", false, "the rig has no Foundry scene for rest--bathhouse");

    /* ---------------------------------------------------------------- 8. the whole rest flow, through The City */
    await openOn("c1e1", "c1e1-flood-tunnel");
    await click("[data-action='part'][data-part='play']");
    await click("[data-action='focusLever'][data-lever-id='where-do-you-spend-the-night']");
    await click("[data-action='departure']");
    await sleep(2000);
    const departure = await page.evaluate(() => game.settings.get("blank-inheritance", "cityState")?.departure ?? null);
    check("Flood Tunnel's card opens The City for the night's rests", departure?.kind === "free" && departure.destinations.some((d) => d.briefRef === "rest--crew-mess"), departure?.question ?? "none");
    if (departure) {
      // Half the players pick the Crew Mess, half the Bathhouse (the players' own picks, made here for them), then Go.
      await page.evaluate(async () => {
        const state = foundry.utils.deepClone(game.settings.get("blank-inheritance", "cityState"));
        const players = game.users.filter((u) => !u.isGM && u.character).map((u) => u.id);
        state.departure.picks = Object.fromEntries(players.map((id, i) => [id, i < players.length / 2 ? "crew-mess" : "bathhouse"]));
        await game.settings.set("blank-inheritance", "cityState", state);
        await game.modules.get("blank-inheritance").api.goCityDeparture();
      });
      const waitReading = async (not = null) => {
        for (let i = 0; i < 40; i++) {
          const s = await page.evaluate(() => game.settings.get("blank-inheritance", "bookState"));
          if (s.episode === "haunts" && s.reading && s.reading !== not && s.live === s.reading) return s.reading;
          await sleep(1500);
        }
        return null;
      };
      const first = await waitReading();
      check("Go on The City takes the first group to its rest, and the Book opens that page", ["rest--crew-mess", "rest--bathhouse"].includes(first), first ?? "the Book did not follow");
      await shot("46-haunt-first-group");
      await click("[data-action='part'][data-part='land']");
      await click("[data-action='closeNight']");
      await click("[data-action='closeNight']");
      const second = await waitReading(first);
      check("closing the first night takes the table to the second group's rest, and the Book follows", Boolean(second) && second !== first, `${first} -> ${second}`);
      await click("[data-action='part'][data-part='land']");
      await click("[data-action='closeNight']");
      await click("[data-action='closeNight']");
      await sleep(2000);
      const city = await page.evaluate(() => game.settings.get("blank-inheritance", "cityState"));
      check("closing the last night ends the departure", !city.departure && !(city.queue ?? []).length, JSON.stringify({ departure: Boolean(city.departure), queue: (city.queue ?? []).length }));
    }

    check("no page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
  } finally {
    await page.evaluate(async (s, h) => {
      await game.settings.set("blank-inheritance", "runnerDecks", s.decks ?? {});
      await game.settings.set("blank-inheritance", "hauntAttitudes", s.places ?? {});
      await game.settings.set("blank-inheritance", "hauntFactions", s.factions ?? {});
      await game.settings.set("blank-inheritance", "bookState", s.book);
      await game.settings.set("blank-inheritance", "cityState", s.city);
      if (s.scene && game.scenes.active?.id !== s.scene) await game.scenes.get(s.scene)?.activate();
      if (h) {
        await game.users.get(h.user)?.update({ character: h.own });
        await game.actors.get(h.id)?.delete();
      }
    }, saved, hurt).catch((err) => console.log("could not put the rig back:", err.message));
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} of ${results.length} checks FAILED.` : `\nAll ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
