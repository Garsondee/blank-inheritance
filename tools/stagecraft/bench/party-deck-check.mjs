#!/usr/bin/env node
/**
 * The party's deck on the host bench (core/party-deck.mjs, foundry/party-deck.mjs), with real pointer presses on two
 * screens, the GM's and a player's (the bench's tabs share the scene and the socket):
 *
 *   1. With the deck on, no party card is drawn on the stage: every one waits as a tile in the deck, off the picture.
 *   2. The player drags their own tile onto the stage: it is out on both screens, standing on the floor.
 *   3. The player cannot take another player's card from the deck.
 *   4. The player drags their card back and lets go over the deck: it is put away on both screens.
 *   5. "Back to the deck", the card menu's (host.backToDeck), puts it away too.
 *
 *   npm run build:stagecraft && node tools/stagecraft/bench/party-deck-check.mjs [--stage <id>] [--shots <dir>]
 *
 * SwiftShader only (no graphics card).
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const STAGE = opt("--stage", "b1c1e1s3-intake-medicals");
const SHOTS = opt("--shots", null);
const require = createRequire(path.join(REPO, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const PORT = 4199, W = 1920, H = 1080;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };

const server = spawn("py", [path.join(REPO, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });

const open = async (seat) => {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(seat, "page error:", String(e)));
  await p.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=${STAGE}&partydeck=1${seat === "player" ? "&seat=player" : ""}`);
  await p.waitForFunction(() => window.host?.partyDeck?.layout, { timeout: 90000 });
  await sleep(6000);
  return p;
};
// a tab in the background runs no animation frames, so what it draws is read with it in front
const state = async (p) => { await p.bringToFront(); await sleep(1500); return p.evaluate(() => {
  const cards = [...window.host.stage.cards.values()].filter((c) => c.person?.pc);
  return {
    racked: Object.fromEntries(cards.map((c) => [c.id, c.racked])),
    tiles: [...document.querySelectorAll(".stagecraft-deck-tile")].map((t) => t.dataset.card),
    drawn: window.host.backend.views ? [...window.host.backend.views].filter(([, v]) => v.shown !== false).map(([id]) => id).filter((id) => id.startsWith("pc-")) : null
  };
}); };
const tileCentre = (p, id) => p.evaluate((id) => { const r = document.querySelector(`.stagecraft-deck-tile[data-card="${id}"]`)?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, id);
const drag = async (p, from, to) => {
  await p.bringToFront();
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  for (let i = 1; i <= 12; i++) { await p.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12); await sleep(40); }
  await p.mouse.up();
  await sleep(2500);
};
const shot = async (p, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };

try {
  const gm = await open("gm");
  const player = await open("player");
  let g = await state(gm), pl = await state(player);
  check("1. with the deck on, every party card waits in the deck and none is drawn on the stage",
    Object.values(g.racked).every(Boolean) && g.tiles.length === Object.keys(g.racked).length && g.drawn?.length === 0 && pl.drawn?.length === 0,
    `tiles ${g.tiles.join(",")}; drawn on the stage: gm ${g.drawn?.join(",") || "none"}, player ${pl.drawn?.join(",") || "none"}`);
  await shot(player, "1-deck");

  // 2. the player's own card (the bench gives them pc-1) out onto the middle of the floor
  const own = await tileCentre(player, "pc-1");
  await drag(player, own, { x: W * 0.45, y: H * 0.62 });
  g = await state(gm); pl = await state(player);
  check("2. the player drags their own tile onto the stage: it is out, and drawn, on both screens",
    pl.racked["pc-1"] === false && g.racked["pc-1"] === false && pl.drawn.includes("pc-1") && g.drawn.includes("pc-1") && !pl.tiles.includes("pc-1"),
    `player racked ${pl.racked["pc-1"]}, gm racked ${g.racked["pc-1"]}, drawn: player ${pl.drawn.join(",")}, gm ${g.drawn.join(",")}; player tiles ${pl.tiles.join(",")}`);
  await shot(player, "2-out");

  // 3. someone else's card stays in the deck
  const theirs = await tileCentre(player, "pc-2");
  await drag(player, theirs, { x: W * 0.6, y: H * 0.62 });
  g = await state(gm);
  check("3. the player cannot take another player's card from the deck", g.racked["pc-2"] === true && (await state(player)).racked["pc-2"] === true);

  // 4. back onto the deck, let go over the gap between its two groups
  const foot = await player.evaluate(() => {
    const c = window.host.stage.cards.get("pc-1");
    const f = window.host.backend.project({ X: c.puppet.x, Y: 0, Z: c.Z });
    const r = window.host.backend.canvas.getBoundingClientRect();
    return { x: r.x + f.x, y: r.y + f.y - 60 };
  });
  const lay = await player.evaluate(() => window.host.partyDeck.layout.tiles.map((t) => ({ x: t.x, y: t.y, w: t.w, h: t.h })));
  const gap = { x: W / 2, y: lay[0].y + lay[0].h / 2 };
  await drag(player, foot, gap);
  g = await state(gm); pl = await state(player);
  check("4. let go over the deck, the card is put away on both screens", pl.racked["pc-1"] === true && g.racked["pc-1"] === true && pl.tiles.includes("pc-1") && !pl.drawn.includes("pc-1"),
    `player racked ${pl.racked["pc-1"]}, gm racked ${g.racked["pc-1"]}`);
  await shot(player, "4-back");

  // 5. out again, then the menu's "Back to the deck"
  await drag(player, await tileCentre(player, "pc-1"), { x: W * 0.45, y: H * 0.62 });
  const viaMenu = await player.evaluate(() => window.host.backToDeck("pc-1"));
  await sleep(2500);
  g = await state(gm); pl = await state(player);
  check("5. \"Back to the deck\" puts it away on both screens", viaMenu && pl.racked["pc-1"] === true && g.racked["pc-1"] === true);
} finally {
  await browser.close();
  server.kill();
}
const ok = results.length > 0 && results.every(Boolean);
console.log(ok ? `ALL PASS (${results.length})` : "SOME FAILED");
process.exit(ok ? 0 : 1);
