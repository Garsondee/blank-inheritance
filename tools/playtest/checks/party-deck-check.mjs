#!/usr/bin/env node
/**
 * The party's deck in the playtest rig (port 30100), live, as the GM and a player (module/stagecraft core/party-deck.mjs):
 *
 *   1. Six throwaway recruits, one for each of PT Players 1 to 6, so every stage has a party of six.
 *   2. On every live stage the party stands on: six tiles in the deck, and no party card drawn on the picture. On a stage
 *      the party is not in (the cold open), no deck at all.
 *   3. PT Player 1 drags their own tile onto Intake Medicals' stage: out, on the player's screen and the GM's.
 *   4. They let go over the deck: put away on both.
 *   5. Out again, and the player's screen reloaded: the card is still out, where it was put.
 *
 * The deck is turned on for these screens alone, by a page global (`STAGECRAFT_PARTY_DECK`), so the check runs before the
 * module's own switch is turned on. The world's active scene is put back; restore the world afterwards
 * (`pt world restore provisioned-2-0`) to take the recruits away.
 *
 *   npm run build:stagecraft && node tools/playtest/pt.mjs build
 *   node tools/playtest/checks/party-deck-check.mjs [--shots <dir>]
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../browser/chrome.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : null;
const URL = "http://localhost:30100";
const PARTY_STAGES = ["b1c1e1s1-close", "b1c1e1s2-ferry", "b1c1e1s2-lorry", "b1c1e1s2-tram", "b1c1e1s2-train", "b1c1e1s2-home", "b1c1e1s3-intake-medicals"];
const NO_PARTY = "b1c1e1-cold-open-first-light";
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const shot = async (p, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };

const browser = await launchChrome();
let gm, before = null;
const deckOn = (p) => p.evaluateOnNewDocument(() => { globalThis.STAGECRAFT_PARTY_DECK = true; });
// what a screen shows: the deck's tiles, and which party cards the stage draws (a background tab draws nothing, so in front)
const look = async (p) => {
  await p.bringToFront();
  await sleep(1500);
  return p.evaluate(() => {
    const tiles = [...document.querySelectorAll(".stagecraft-deck-tile")].map((t) => t.dataset.card);
    const cast = canvas.scene?.flags?.stagecraft?.published?.cards ?? [];
    const pcs = cast.filter((c) => c.pc).map((c) => c.id);
    // clear of the interface: no tile has anything of Foundry's over its middle
    const covered = [...document.querySelectorAll(".stagecraft-deck-tile")].filter((t) => { const r = t.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top && !t.contains(top); }).map((t) => t.dataset.card);
    return { tiles, pcs, covered, scene: canvas.scene?.getFlag("blank-inheritance", "sourceId") ?? null };
  });
};
try {
  gm = await (await browser.createBrowserContext()).newPage();
  await gm.setViewport({ width: 1920, height: 1080 });
  await deckOn(gm);
  await joinFoundry(gm, "Gamemaster", { url: URL });
  await sleep(12000);
  before = await gm.evaluate(() => game.scenes.active?.id ?? null);

  // 1. the recruits
  const names = await gm.evaluate(async () => {
    const out = [];
    for (let n = 1; n <= 6; n++) {
      const user = game.users.getName(`PT Player ${n}`);
      if (!user) continue;
      let actor = game.actors.getName(`Deck Recruit ${n}`);
      if (!actor) actor = await Actor.create({ name: `Deck Recruit ${n}`, type: "character", ownership: { default: 0, [user.id]: 3 } });
      await user.update({ character: actor.id });
      out.push(actor.name);
    }
    return out;
  });
  check("1. six recruits, one for each player", names.length === 6, names.join(", "));

  // 2. every party stage: six in the deck, none on the picture; the cold open: no deck
  const sceneOf = (sid) => gm.evaluate((sid) => game.scenes.find((s) => s.getFlag("blank-inheritance", "sourceId") === sid)?.id ?? null, sid);
  for (const sid of [...PARTY_STAGES, NO_PARTY]) {
    const id = await sceneOf(sid);
    if (!id) { check(`2. ${sid}`, false, "no such scene in the rig"); continue; }
    await gm.evaluate((id) => game.scenes.get(id).activate(), id);
    await sleep(14000);
    const s = await look(gm);
    // the deck draws only the cards waiting in it, and the stage leaves exactly those out (bench: party-deck-check.mjs), so six
    // tiles is six waiting and none on the picture; and nothing of the interface lies over a tile
    if (sid === NO_PARTY) check(`2. ${sid}: the party is not in it, so no deck`, s.tiles.length === 0, `tiles ${s.tiles.length}`);
    else check(`2. ${sid}: all six wait in the deck, off the picture, and no tile is covered`, s.tiles.length === 6 && s.covered.length === 0, `tiles ${s.tiles.length}, covered ${s.covered.join(",") || "none"}`);
    await shot(gm, `2-${sid}`);
  }

  // 3 to 5 on Intake Medicals, with PT Player 1
  const intake = await sceneOf("b1c1e1s3-intake-medicals");
  await gm.evaluate((id) => game.scenes.get(id).activate(), intake);
  await sleep(8000);
  const player = await (await browser.createBrowserContext()).newPage();
  await player.setViewport({ width: 1920, height: 1080 });
  await deckOn(player);
  await joinFoundry(player, "PT Player 1", { url: URL });
  await sleep(15000);
  const mineId = await player.evaluate(() => document.querySelector(".stagecraft-deck-tile.is-mine")?.dataset.card ?? null);
  check("3a. the player's own tile is lit, and only that one", !!mineId && (await player.evaluate(() => document.querySelectorAll(".stagecraft-deck-tile.is-mine").length)) === 1, mineId ?? "none lit");
  const centre = (p, id) => p.evaluate((id) => { const r = document.querySelector(`.stagecraft-deck-tile[data-card="${id}"]`)?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, id);
  const drag = async (p, from, to) => {
    await p.bringToFront();
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    for (let i = 1; i <= 14; i++) { await p.mouse.move(from.x + ((to.x - from.x) * i) / 14, from.y + ((to.y - from.y) * i) / 14); await sleep(50); }
    await p.mouse.up();
    await sleep(4000);
  };
  // a card is in the deck when its tile is (the deck draws only the waiting ones)
  const racked = (p, id) => p.evaluate((id) => !!document.querySelector(`.stagecraft-deck-tile[data-card="${id}"]`), id);
  await drag(player, await centre(player, mineId), { x: 900, y: 620 });
  const outP = !(await racked(player, mineId)), outG = !(await (async () => { await gm.bringToFront(); await sleep(1500); return racked(gm, mineId); })());
  check("3b. dragged onto the stage: out of the deck on the player's screen and the GM's", outP && outG, `player ${outP}, gm ${outG}`);
  await shot(player, "3-out");

  // 4. back over the deck: the card's foot from the stage, let go over the middle of the strip
  // a card taken from the deck stands with its foot where it was let go: take it by its face, just above
  const from = { x: 900, y: 540 };
  const strip = await player.evaluate(() => { const t = document.querySelector(".stagecraft-deck-tile")?.getBoundingClientRect(); return t ? { x: 960, y: t.y + t.height / 2 } : null; });
  if (from && strip) await drag(player, from, strip);
  const backP = await racked(player, mineId);
  await gm.bringToFront(); await sleep(1500);
  const backG = await racked(gm, mineId);
  check("4. let go over the deck: put away on both screens", backP && backG, `player ${backP}, gm ${backG}`);

  // 5. out again, then the player's screen reloaded
  await drag(player, await centre(player, mineId), { x: 900, y: 620 });
  await player.reload();
  await sleep(20000);
  const still = !(await racked(player, mineId));
  check("5. after a reload, the card is still out where it was put", still);
  await shot(player, "5-reloaded");
} finally {
  if (gm && before) await gm.evaluate((id) => game.scenes.get(id)?.activate(), before).catch(() => {});
  await browser.close();
}
const ok = results.length > 0 && results.every(Boolean);
console.log(ok ? `ALL PASS (${results.length})` : "SOME FAILED");
process.exit(ok ? 0 : 1);
