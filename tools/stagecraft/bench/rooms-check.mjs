#!/usr/bin/env node
/**
 * Rooms mode on the host bench (design/stagecraft/rooms.md §13, stage two): the test house's floor plan over a real stage
 * picture, on a GM's screen and a player's, at 1920 x 1080 and 1280 x 720, with stand-ins for Foundry's controls, sidebar
 * and lower interface along the edges and for the adventure's olive and tan skin. The bench has no sync: both screens are
 * given the same state, as the adventure's round will give it in stage three.
 *
 *   0. The stage as it is: its picture and its cards.
 *   1. Rooms mode: the picture darkened, the cards and the party's deck hidden, the stage no longer drawn; the plan over it,
 *      the ground floor drawn and the rest labelled, the six at the kiosk.
 *   2. The round's picks, as they come.
 *   3. Go: everybody moves at once; the cellar and the first floor unfold; Dee on the quay finds the hatch, barred.
 *   4. Smoke on the first floor, the stair above it blocked, the cellar room being played.
 *   5. The GM's key: the cards for a moment, and hidden again.
 *   6. Rooms mode off: the stage and its cards back.
 * And on every screen: every label inside its room and no token on a label, measured in the page; nothing unfound in a
 * player's page; and with the switch off, nothing can be shown.
 *
 *   npm run build:stagecraft && node tools/stagecraft/bench/rooms-check.mjs [--stage <id>] [--shots <dir>]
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
const STAGE = opt("--stage", "b1c1e1s1-night");
const SHOTS = opt("--shots", null);
const require = createRequire(path.join(REPO, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const PORT = 4198;
const SIZES = [[1920, 1080], [1280, 720]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };

const server = spawn("py", [path.join(REPO, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);

/** In the page: Foundry's furniture along the edges, as margins and as faint panels, and the adventure's skin, as a stand-in. */
async function furnish(p) {
  await p.evaluate(async () => {
    const { registerMargins } = await import("/module/stagecraft/scripts/foundry/margins.mjs");
    registerMargins(() => ({ left: 60, right: 50, bottom: 70, top: 0 }));
    const panel = (css, text) => {
      const el = document.createElement("div");
      Object.assign(el.style, { position: "fixed", zIndex: 100, pointerEvents: "none", background: "rgba(16,17,13,0.92)", color: "#6f6b5c", font: "13px system-ui", display: "grid", placeItems: "center", ...css });
      el.textContent = text;
      document.body.append(el);
    };
    panel({ left: 0, top: 0, bottom: 0, width: "60px" }, "");
    panel({ right: 0, top: 0, bottom: 0, width: "50px" }, "Foundry's sidebar, folded (stand-in)");
    panel({ left: "60px", right: "50px", bottom: 0, height: "70px" }, "Foundry's lower interface (stand-in)");
    // Foundry's chat input, floated in the lower right beside the folded sidebar, as on the rig's real screens (it floats only
    // when the sidebar is folded; margins.mjs#foundryObstacles reads it)
    const chat = document.createElement("div");
    chat.id = "chat-notifications";
    const input = document.createElement("div");
    input.className = "chat-input";
    Object.assign(input.style, { position: "fixed", right: "70px", bottom: "90px", width: "290px", height: "60px", zIndex: 100, background: "rgba(16,17,13,0.92)", color: "#6f6b5c", font: "13px system-ui", display: "grid", placeItems: "center" });
    input.textContent = "Foundry's chat input (stand-in)";
    chat.append(input);
    document.body.append(chat);
    const skin = document.createElement("style");
    // a stand-in for the adventure's skin (the CSS / Style Agent's, to come): the restyle's olive and tan
    skin.textContent = `#stagecraft-stage .stagecraft-rooms { --rooms-font: "Chakra Petch", "Segoe UI", sans-serif; --rooms-wash: rgba(15,16,12,0.32);
      --rooms-paper: rgba(23,25,19,0.36); --rooms-paper-edge: rgba(220,207,171,0.20); --rooms-room: rgba(43,49,33,0.78); --rooms-wall: #dccfab;
      --rooms-wall-dim: #8f8a72; --rooms-label: #eee5cd; --rooms-title: #dccfab; --rooms-door: #171913; }`;
    document.head.append(skin);
  });
}

/** In the page: the scenario's states, worked out by the cores themselves. */
async function prepare(p) {
  await p.evaluate(async () => {
    const R = await import("/module/stagecraft/scripts/core/rooms.mjs");
    const { PLAN } = await import("/module/stagecraft/test/rooms-fixture.mjs");
    const way = (id) => `way:${R.indexPlan(PLAN).waysById.get(id).n}`;
    const six = Object.fromEntries(["ann", "bo", "cy", "dee", "eli", "fay"].map((k) => [k, {}]));
    const tokens = {
      ann: { name: "Ann", colour: "#5aa0d8" }, bo: { name: "Bo", colour: "#d8a35a" }, cy: { name: "Cy", colour: "#8fd85a" },
      dee: { name: "Dee", colour: "#c99be0" }, eli: { name: "Eli", colour: "#e06a5a" }, fay: { name: "Fay", colour: "#e3c45a" },
      // a stand-in person of the place, by role (P), so that nobody reads a second Cy
      porter: { name: "Porter" }
    };
    const s0 = R.placeToken(R.startState(PLAN, { arrive: "kiosk@ground", tokens: six }), "porter", "front@ground", { kind: "npc" });
    const picks = [{ token: "ann", target: way("stair:cellar-ground") }, { token: "bo", target: "go:front@ground" }, { token: "cy", target: way("stair:ground-first") }, { token: "dee", target: "go:quay@ground" }];
    const go = R.resolveMoves(PLAN, s0, Object.fromEntries(picks.map((x) => [x.token, x.target])));
    let s2 = R.resolveMoves(PLAN, go.state, { ann: "go:store@cellar", cy: "go:ledger@first" }).state;
    s2 = R.setCondition(s2, "floor:first", "smoke");
    s2 = R.setWayState(s2, "stair:first-top", "blocked");
    s2 = R.setFocus(s2, "store@cellar");
    window.roomsBench = { PLAN, R, tokens, s0, picks, s1: go.state, found: go.found, s2 };
    // a stand-in for the adventure's round prompt in the player's corner (core/rooms/live.mjs#ROOMS_CORNERS), given to
    // the plan through the obstacles registry, as the adventure's bridge gives it (api.rooms.setObstacles)
    const { registerObstacles } = await import("/module/stagecraft/scripts/foundry/margins.mjs");
    const prompt = document.createElement("div");
    prompt.id = "bench-rooms-prompt";
    Object.assign(prompt.style, { position: "fixed", left: "72px", top: "8px", width: "320px", height: "190px", zIndex: 100, background: "rgba(16,17,13,0.92)", color: "#6f6b5c", font: "13px system-ui", display: "grid", placeItems: "center" });
    prompt.textContent = "The round's prompt (stand-in)";
    // it only takes room: a press goes through it (on the bench GM's screen it would lie on the floating Stage key, which in
    // Foundry stands in the Book's drawer instead)
    prompt.style.pointerEvents = "none";
    document.body.append(prompt);
    registerObstacles(() => { const r = prompt.getBoundingClientRect(); return [{ x: r.left, y: r.top, w: r.width, h: r.height }]; });
  });
}

/** In the page: what the plan's layer draws, measured. */
const measure = (p) => p.evaluate(() => {
  const layer = window.host.rooms;
  const root = document.querySelector(".stagecraft-rooms");
  const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const polyOf = (landing) => { const el = root.querySelector(`.rooms-room[data-landing="${CSS.escape(landing)}"]`); return el ? el.getAttribute("points").trim().split(/\s+/).map((pt) => pt.split(",").map(Number)) : null; };
  const labelsOut = [];
  const labelRects = [];
  for (const t of root.querySelectorAll("text.rooms-label")) {
    const b = t.getBBox();
    const poly = polyOf(t.dataset.landing);
    const corners = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]];
    if (!poly || !corners.every(([x, y]) => inPoly(poly, x, y))) labelsOut.push(t.dataset.landing);
    labelRects.push(t.getBoundingClientRect());
  }
  const tokens = [...root.querySelectorAll(".rooms-token")].map((el) => el.getBoundingClientRect());
  const hit = (r, l) => r.left < l.right - 0.5 && r.right > l.left + 0.5 && r.top < l.bottom - 0.5 && r.bottom > l.top + 0.5;
  const onLabel = tokens.filter((r) => labelRects.some((l) => hit(r, l))).length;
  // nothing leaves its own sheet: a chip, a label, a key, a "+n", or a token (by the floor the drawing gave it)
  const inRect = (o, r) => r.left >= o.left - 0.5 && r.top >= o.top - 0.5 && r.right <= o.right + 0.5 && r.bottom <= o.bottom + 0.5;
  const paperOf = new Map([...root.querySelectorAll(".rooms-sheet")].map((g) => [g.dataset.floor, g.querySelector(".rooms-paper").getBoundingClientRect()]));
  const offSheet = [];
  for (const g of root.querySelectorAll(".rooms-sheet")) {
    for (const el of g.querySelectorAll(".rooms-chip rect, .rooms-crowd circle, .rooms-floor .rooms-key circle, text.rooms-label")) {
      if (!inRect(paperOf.get(g.dataset.floor), el.getBoundingClientRect())) offSheet.push(`${el.closest("[class]").getAttribute("class").split(" ")[0]} on ${g.dataset.floor}`);
    }
  }
  const drawnTokens = layer?.drawn()?.tokens ?? [];
  for (const el of root.querySelectorAll(".rooms-token")) {
    const t = drawnTokens.find((x) => x.id === el.dataset.token);
    if (t && !inRect(paperOf.get(t.floor), el.getBoundingClientRect())) offSheet.push(`token ${t.id}`);
  }
  const chipRects = [...root.querySelectorAll(".rooms-chip rect")].map((el) => el.getBoundingClientRect());
  const keyRects = [...root.querySelectorAll(".rooms-floor .rooms-key circle")].map((el) => el.getBoundingClientRect());
  const chipOn = chipRects.filter((c) => [...labelRects, ...keyRects].some((l) => hit(c, l))).length;
  // the Stage key, standing on the stage when nothing gives the controls a home, keeps its corner clear of the plan
  const stageKey = document.querySelector(".stagecraft-stagekey");
  const keyRect = stageKey && !stageKey.hidden ? stageKey.getBoundingClientRect() : null;
  const keyClash = keyRect && keyRect.width ? [...paperOf.values()].filter((p) => hit(keyRect, p)).length : 0;
  // Foundry's chat box, floated in the lower right, lies on no sheet
  const chatRect = document.querySelector("#chat-notifications .chat-input")?.getBoundingClientRect();
  const chatClash = chatRect ? [...paperOf.values()].filter((p) => hit(chatRect, p)).length : 0;
  // and the adventure's round prompt, in the upper left, given as an obstacle
  const promptRect = document.querySelector("#bench-rooms-prompt")?.getBoundingClientRect();
  const promptClash = promptRect ? [...paperOf.values()].filter((p) => hit(promptRect, p)).length : 0;
  const views = window.host.backend?.views ? [...window.host.backend.views.values()].filter((v) => v.shown !== false).length : null;
  return {
    shown: !!layer?.shown, labels: root.querySelectorAll("text.rooms-label").length, keys: root.querySelectorAll(".rooms-floor .rooms-key").length,
    labelsOut, onLabel, offSheet, chipOn, keyClash, chatClash, promptClash, tokens: tokens.length, picks: root.querySelectorAll(".rooms-pick").length,
    unfolding: [...root.querySelectorAll(".rooms-floor.is-unfolding")].map((g) => g.dataset.floor),
    hatchBarred: !!root.querySelector(".rooms-hatch.is-barred"), html: root.innerHTML, cardsShown: views,
    deckHidden: getComputedStyle(document.querySelector(".stagecraft-party-deck") ?? document.body).display === "none" || !document.querySelector(".stagecraft-party-deck"),
    report: layer?.drawn()?.report ? { k: layer.drawn().report.k, keys: layer.drawn().report.keys.length, tokens: layer.drawn().report.tokens } : null
  };
});

/** In the page: how many times the stage itself is drawn in `ms`. */
const drawsIn = (p, ms) => p.evaluate((ms) => new Promise((resolve) => {
  const b = window.host.backend;
  const draw = b.draw.bind(b);
  let n = 0;
  b.draw = (...a) => { n++; return draw(...a); };
  setTimeout(() => { b.draw = draw; resolve(n); }, ms);
}), ms);

const show = (p, seat, state, picks = []) => p.evaluate((seat, which, picks) => {
  const B = window.roomsBench;
  const payload = { plan: B.PLAN, state: B[which], seat, tokens: B.tokens, picks };
  return window.host.rooms?.shown ? window.host.rooms.update(payload) : window.host.roomsLayer.show(payload);
}, seat, state, picks);

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: chromeArgs({ width: 1920, height: 1080 }), defaultViewport: null });
try {
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const open = async (seat) => {
      const p = await browser.newPage();
      await p.setViewport({ width: W, height: H });
      p.on("pageerror", (e) => console.log(seat, tag, "page error:", String(e)));
      await p.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=${STAGE}&rooms=1${seat === "player" ? "&seat=player" : ""}`);
      await p.waitForFunction(() => window.bench?.ready === true, { timeout: 90000 });
      await furnish(p);
      await prepare(p);
      await sleep(4000);
      return p;
    };
    const shot = async (p, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await p.bringToFront(); await p.screenshot({ path: path.join(SHOTS, `${tag}-${name}.png`) }); } };
    const gm = await open("gm");
    const player = await open("player");
    await shot(player, "0-stage");

    // 1. rooms mode in
    for (const [p, seat] of [[gm, "gm"], [player, "player"]]) check(`${tag} ${seat}: rooms mode is shown`, await show(p, seat, "s0"));
    await player.bringToFront();
    await sleep(1500);
    let m = await measure(player);
    check(`${tag}: the cards and the party's deck are hidden under the plan`, m.cardsShown === 0 && m.deckHidden, `cards drawn ${m.cardsShown}`);
    const covered = await drawsIn(player, 2500);
    check(`${tag}: the stage is not drawn while the plan covers it`, covered <= 1, `${covered} draws in 2.5 s`);
    check(`${tag}: the six and the porter stand at the kiosk and in the front office, none hidden`, m.tokens === 7, `${m.tokens} tokens`);
    check(`${tag}: every label lies inside its room, and no token stands on one`, m.labelsOut.length === 0 && m.onLabel === 0, `${m.labels} labels, ${m.keys} keys${m.labelsOut.length ? `; outside: ${m.labelsOut.join(",")}` : ""}${m.onLabel ? `; ${m.onLabel} tokens on labels` : ""}`);
    check(`${tag}: the six beside the kiosk stand on its sheet, and no chip lies on a label or a key`, m.offSheet.length === 0 && m.chipOn === 0, m.offSheet.join(",") || `${m.chipOn} chips on words`);
    check(`${tag}: Foundry's chat box in the lower right lies on no sheet`, m.chatClash === 0, `${m.chatClash} sheets under it`);
    check(`${tag}: the round's prompt in the upper left lies on no sheet`, m.promptClash === 0, `${m.promptClash} sheets under it`);
    await shot(player, "1-rooms-in");

    // 2. the round's picks, as they come
    for (const [p, seat] of [[gm, "gm"], [player, "player"]]) await show(p, seat, "s0", await p.evaluate(() => window.roomsBench.picks));
    await sleep(600);
    m = await measure(player);
    const gp = await measure(gm);
    check(`${tag}: every pick is marked as it comes, on a player's screen and the GM's`, m.picks === 4 && gp.picks === 4, `${m.picks} and ${gp.picks} picks`);
    await shot(player, "2-picks");

    // 3. Go
    for (const [p, seat] of [[gm, "gm"], [player, "player"]]) await show(p, seat, "s1", []);
    await player.bringToFront();
    await sleep(450);
    m = await measure(player);
    check(`${tag}: Go: the cellar and the first floor unfold`, ["cellar", "first"].every((f) => m.unfolding.includes(f)), m.unfolding.join(","));
    await shot(player, "3-unfolding");
    await sleep(2200);
    m = await measure(player);
    check(`${tag}: Dee on the quay has found the hatch, barred from inside`, m.hatchBarred);
    check(`${tag}: after Go, every label inside its room and no token on one; nothing off its sheet`, m.labelsOut.length === 0 && m.onLabel === 0 && m.offSheet.length === 0 && m.chipOn === 0, m.offSheet.join(",") || `${m.labels} labels, ${m.keys} keys`);
    const leaks = ["OUTSIDE WALL", "Outside wall", "TOP ROOM", "attic@top", "wall@", "w-coal", "w-wall-foot", "w-window", "stair:"].filter((x) => m.html.includes(x));
    check(`${tag}: nothing unfound is in a player's page`, leaks.length === 0, leaks.join(",") || "clean");
    await shot(player, "4-after-go");

    // 4. smoke, a blocked flight, the cellar room being played
    for (const [p, seat] of [[gm, "gm"], [player, "player"]]) await show(p, seat, "s2", []);
    await sleep(2200);
    m = await measure(player);
    check(`${tag}: with smoke and a blocked flight, every label inside its room and no token on one`, m.labelsOut.length === 0 && m.onLabel === 0, `${m.labels} labels, ${m.keys} keys; ${(m.report?.k ?? 0).toFixed(1)} px a metre`);
    check(`${tag}: nothing leaves its own sheet on a player's screen, and no chip lies on a label or a key`, m.offSheet.length === 0 && m.chipOn === 0, m.offSheet.join(",") || `${m.chipOn} chips on words`);
    await shot(player, "5-smoke-blocked-focus");
    // a page behind the other has its tokens' glides paused: in front, they finish before it is measured (regression: Ann and
    // Cy were measured mid-glide, off their sheets, and the shot showed them home)
    await gm.bringToFront();
    await sleep(1500);
    const g2 = await measure(gm);
    check(`${tag}: on the GM's screen too, where the whole building is drawn`, g2.offSheet.length === 0 && g2.chipOn === 0 && g2.labelsOut.length === 0 && g2.onLabel === 0, g2.offSheet.join(",") || `${g2.labels} labels, ${g2.keys} keys, ${g2.chipOn} chips on words`);
    check(`${tag}: the GM's Stage key, on the stage, lies on no sheet`, g2.keyClash === 0, `${g2.keyClash} sheets under it`);
    await shot(gm, "5-gm-sees-everything");

    // 5. the GM's key: the cards for a moment, pressed in the GM's own panel (C146: "A key or button on the GM panel")
    await gm.bringToFront();
    const keyAt = await gm.evaluate(() => {
      const k = document.querySelector(".stagecraft-stagekey");
      const r = k && !k.hidden ? k.getBoundingClientRect() : null;
      return { r: r && { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, onPicture: !!document.querySelector(".stagecraft-rooms .rooms-cards-key"), w: innerWidth };
    });
    check(`${tag}: the Stage key stands wholly on screen, clear of the controls down the left; the cards' key is not on the picture`, !!keyAt.r && keyAt.r.left >= 60 && keyAt.r.top >= 0 && keyAt.r.right <= keyAt.w && !keyAt.onPicture, keyAt.r ? `key at ${Math.round(keyAt.r.left)},${Math.round(keyAt.r.top)}` : "no key");
    await gm.click(".stagecraft-stagekey");
    await sleep(400);
    const bar = await gm.evaluate(() => { const b = document.querySelector(".stagecraft-panel .stagecraft-rooms-bar"); return { shown: !!b && !b.hidden && b.offsetParent !== null, text: b?.textContent ?? "" }; });
    await gm.click(".stagecraft-panel .rooms-cards-key");
    await sleep(1500);
    const peeking = await measure(gm);
    const peekOn = await gm.evaluate(() => window.host.rooms.peeking);
    check(`${tag}: the GM's key, in her panel, shows the cards under the plan`, bar.shown && peekOn === true && peeking.cardsShown > 0, `${bar.text}; cards drawn ${peeking.cardsShown}`);
    await shot(gm, "6-cards-peek");
    await gm.click(".stagecraft-panel .rooms-cards-key");
    await sleep(300);
    await gm.click(".stagecraft-stagekey");

    // 6. rooms mode off
    for (const p of [gm, player]) await p.evaluate(() => window.host.rooms.hide());
    await player.bringToFront();
    await sleep(1500);
    m = await measure(player);
    check(`${tag}: rooms mode off: the stage and its cards are back`, !m.shown && m.cardsShown > 0, `cards drawn ${m.cardsShown}`);
    await shot(player, "7-rooms-out");

    // and with the switch off, nothing can be shown
    const refused = await player.evaluate(() => { globalThis.STAGECRAFT_ROOMS = false; const B = window.roomsBench; return window.host.rooms.show({ plan: B.PLAN, state: B.s0 }); });
    check(`${tag}: with rooms mode's switch off, a plan cannot be shown`, refused === false);
    await gm.close();
    await player.close();
  }
} finally {
  await browser.close();
  server.kill();
}
const ok = results.length > 0 && results.every(Boolean);
console.log(ok ? `ALL PASS (${results.length})` : "SOME FAILED");
process.exit(ok ? 0 : 1);
