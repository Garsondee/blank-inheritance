/**
 * The host check: the module's real host and the GM's real controls (tools/stagecraft/bench/host.html), driven in headless
 * Chrome with real mouse clicks and keys, as a GM and as a player in two pages that share scene updates. It proves, without a
 * licensed Foundry, that the GM's controls are the GM's alone, open from one small Stage key on the stage or stand in a home
 * another module gives them (Ingram, 2026-11-21: "a button inside that Scene Runner perhaps at the top to open it"), that
 * each of their keys shows its own section and every word on them is 14 px or more, that each screen's view holds the whole
 * stage with room round it, inside whatever the interface leaves, that a formation pressed and placed with the mouse is published and walked out on both screens to the
 * identical place, that a moment does the same, that the switches reach the player, that the cards the GM chooses get their
 * own toolbar over them, and that what cannot be taken back asks for a second press. The live checks against the real
 * Foundry (foundry-check.mjs) remain the proof that it works in Foundry itself.
 *
 * It draws with SwiftShader, Chrome's own processor-only renderer, so it never takes the graphics card from whoever is using
 * it (the bench's tier is set to high, so the 3D stage is still the one drawn).
 *
 *   node tools/stagecraft/bench/host-check.mjs                  (starts its own little web server on port 4193)
 *   node tools/stagecraft/bench/host-check.mjs --shots <dir>    (and saves pictures of the GM's controls there, at 2x)
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeArgs, railKey as key, bareSpot, openPanel, STAGE_KEY } from "./kit.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4193;
const W = 1920;
const H = 1080;
const shotsAt = (() => { const i = process.argv.indexOf("--shots"); return i > 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : null; })();
if (shotsAt) mkdirSync(shotsAt, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: chromeArgs({ width: W, height: H }),
  defaultViewport: { width: W, height: H, deviceScaleFactor: shotsAt ? 2 : 1 }
});

/** A picture of a page, when asked for (--shots). */
const shot = async (p, name) => { if (!shotsAt) return; await p.bringToFront(); await sleep(500); await p.screenshot({ path: path.join(shotsAt, `${name}.png`) }); };

/**
 * A real press with the mouse in the middle of what matches, once it is on the screen and nothing else covers it (a page
 * behind another gets no frames, so the page comes to the front first). A press that cannot be made is a failed check.
 */
const press = async (p, selector, { keys = [] } = {}) => {
  await p.bringToFront();
  const at = await p.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { missing: true };
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return { x, y, shown: r.width > 0 && r.height > 0, reachable: !!top && (top === el || el.contains(top)), over: top ? String(top.className || top.tagName) : null };
  }, selector);
  if (at.missing || !at.shown || !at.reachable) {
    check(`${selector} can be pressed`, false, at.missing ? "it is not there" : !at.shown ? "it is not on the screen" : `something covers it: ${at.over}`);
    return null;
  }
  for (const k of keys) await p.keyboard.down(k);
  await p.mouse.click(at.x, at.y);
  for (const k of [...keys].reverse()) await p.keyboard.up(k);
  await sleep(150);
  return at;
};

/** Which of the controls' sections is open, and where the panel and the Stage key stand. */
const panel = (p) => p.evaluate(() => {
  const el = document.querySelector(".stagecraft-panel");
  const open = [...document.querySelectorAll(".stagecraft-panel .panel-body")].filter((b) => !b.hidden).map((b) => b.dataset.key);
  const box = (e) => { const r = e?.getBoundingClientRect(); return r && r.width ? { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) } : null; };
  return { shown: !!el && !el.hidden, open, box: el && !el.hidden ? box(el) : null, key: box(document.querySelector(".stagecraft-stagekey")) };
});

/** Where the stage's page lands in a screen's window, and the window: the whole page at home, with room round it. */
const pageBox = (p) => p.evaluate(() => {
  const v = window.bench.host.backend.view;
  return { left: (0 - v.ox) * v.s, right: (2560 - v.ox) * v.s, top: (0 - v.oy) * v.s, bottom: (1440 - v.oy) * v.s, w: innerWidth, h: innerHeight };
});

/** Every word the GM's controls show, at the size it is drawn: any under 14 px ("It could go as small as 14 px"). */
const smallWords = (p) => p.evaluate(() => {
  const small = [];
  for (const root of document.querySelectorAll(".stagecraft-stagekey, .stagecraft-panel, .stagecraft-seltool, .stagecraft-hint")) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.textContent.trim() || !el?.getClientRects().length) continue;      // nothing to read, or not drawn
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 14) small.push(`${el.className || el.tagName.toLowerCase()} "${n.textContent.trim().slice(0, 24)}" ${px}px`);
    }
  }
  return small;
});

/** A point on a card the pointer can reach: the picture shows that card there, and nothing covers it. */
const cardSpot = (p, id) => p.evaluate((id) => {
  const host = window.bench.host;
  const c = host.stage.cards.get(id);
  if (!c) return null;
  for (let y = 260; y >= 40; y -= 12) {
    const at = host.backend.project({ X: c.puppet.x, Y: y, Z: c.Z });
    if (document.elementFromPoint(at.x, at.y)?.tagName === "CANVAS" && host.backend.pick(at.x, at.y)?.id === id) return { x: at.x, y: at.y };
  }
  return null;
}, id);

try {
  const url = (seat) => `http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=haunt-the-paper-lantern&seat=${seat}&titles=1`;
  const gm = await browser.newPage();
  const player = await browser.newPage();
  const errors = [];
  const logs = [];
  for (const [name, p] of [["gm", gm], ["player", player]]) {
    p.on("pageerror", (e) => errors.push(`${name}: ${e}`));
    p.on("console", (m) => { if (m.type() === "error" || m.type() === "warn") logs.push(`${name} [${m.type()}] ${m.text().slice(0, 200)}`); });
  }
  await gm.goto(url("gm"));
  await player.goto(url("player"));
  for (const [name, p] of [["gm", gm], ["player", player]]) {
    try {
      await p.bringToFront();
      await p.waitForFunction(() => window.bench?.ready === true, { timeout: 60000 });
    } catch (err) {
      console.log(`${name} did not get ready:`, await p.evaluate(() => ({ bench: !!window.bench, ready: window.bench?.ready, seat: document.getElementById("seat")?.textContent })));
      console.log([...errors, ...logs].slice(0, 12).join("\n"));
      throw err;
    }
  }
  await sleep(1500);
  const drawn = await Promise.all([gm, player].map((p) => p.evaluate(() => window.bench.host.backend?.name)));
  check("both screens draw the 3D stage", drawn.every((d) => d === "three"), drawn.join(" / "));

  /* the GM's controls: one small Stage key on the stage, opening a panel of keys under it */
  await gm.bringToFront();
  const rest = await gm.evaluate(() => {
    const stageKey = document.querySelector(".stagecraft-stagekey");
    const keys = [...document.querySelectorAll(".stagecraft-tabs .rail-key")].filter((k) => !k.hidden).map((k) => k.dataset.key);
    // what can be pressed on the GM's stage now (the faded cards in the wings are part of the picture, not controls)
    const pressable = [...document.querySelectorAll("#stagecraft-stage button, #stagecraft-stage [role=button]")]
      .filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden" && !b.closest(".stagecraft-ghost"));
    const outside = pressable.filter((b) => b !== stageKey).map((b) => String(b.className || b.dataset.act || b.tagName));
    const inTopMiddle = pressable.filter((b) => { const r = b.getBoundingClientRect(); return r.right > innerWidth * 0.3 && r.left < innerWidth * 0.7 && r.top < 160; }).map((b) => String(b.className || b.dataset.act));
    return { key: !!stageKey?.getClientRects().length, keys, panelShut: document.querySelector(".stagecraft-panel")?.hidden === true, outside, inTopMiddle, old: !!document.querySelector(".stagecraft-rail, .stagecraft-blocking, .stagecraft-gm-toggle, .stagecraft-bar") };
  });
  check("the GM has one small Stage key, six keys behind it in the order a GM reaches for them, and the panel shut", rest.key && rest.keys.join() === "scene,cast,light,chalk,table,more" && rest.panelShut, rest.keys.join(" "));
  check("at rest the Stage key is the only control on the GM's stage: no rail, no strips across the top", rest.outside.length === 0 && !rest.old, rest.outside.join(", "));
  check("nothing the GM can press stands over the top middle of the stage", rest.inTopMiddle.length === 0, rest.inTopMiddle.join(", "));
  // each screen's view holds the whole stage at home, with room round it (core/look.mjs: "show as much of the scene as possible
  // with a margin around the edge to give a little breathing room", Ingram, 2026-11-21)
  for (const [name, p] of [["the GM's", gm], ["a player's", player]]) {
    const b = await pageBox(p);
    const room = Math.min(b.left, b.top, b.w - b.right, b.h - b.bottom);
    check(`${name} view holds the whole stage, with room round it`, room >= 13.5 && (Math.abs(b.left - (b.w - b.right)) < 1.5 && Math.abs(b.top - (b.h - b.bottom)) < 1.5), JSON.stringify(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)]))));
  }
  const playerHas = await player.evaluate(() => [".stagecraft-stagekey", ".stagecraft-panel", ".stagecraft-scene-tools", ".stagecraft-chalk-tools", ".stagecraft-seltool", ".stagecraft-hint"].filter((s) => document.querySelector(s)));
  check("a player has no Stage key, no panel and none of the GM's controls", playerHas.length === 0, playerHas.join(", "));
  let small = await smallWords(gm);
  check("every word on the Stage key is 14 px or more", small.length === 0, small.slice(0, 4).join("; "));
  await shot(gm, "00-stage-key-at-rest");

  /* the Scene key */
  await press(gm, STAGE_KEY);
  let state = await panel(gm);
  check("one press on the Stage key opens the controls on the Scene section, under the key and on the screen", state.shown && state.open.join() === "scene" && state.box && state.key && state.box.top >= state.key.bottom && state.box.bottom <= H, JSON.stringify(state.box));
  const forms = await gm.$$eval("#stagecraft-panel-scene [data-act=form]", (b) => b.filter((x) => x.getClientRects().length).length);
  const moments = await gm.$$eval("#stagecraft-panel-scene [data-act=moment]", (b) => b.map((x) => x.textContent));
  check("the Scene section offers every formation", forms === 11, `${forms} formations`);
  check("and the scene's own moments", moments.length === 3, moments.join(" / "));
  check("the Board switch is not offered where the scene has no fight board", await gm.$eval('#stagecraft-panel-scene [data-act="board"]', (b) => b.hidden && !b.getClientRects().length));
  small = await smallWords(gm);
  check("every word on the Scene section is 14 px or more", small.length === 0, small.slice(0, 4).join("; "));
  await shot(gm, "01-scene-panel");

  /* a formation pressed and placed with the mouse */
  await press(gm, '#stagecraft-panel-scene [data-act="form"][data-kind="huddle"]');
  const waiting = await gm.$eval(".stagecraft-hint", (h) => (h.hidden ? null : h.textContent));
  const lit = await gm.$eval('#stagecraft-panel-scene [data-act="form"][data-kind="huddle"]', (b) => b.classList.contains("on"));
  check("pressing a formation arms it and says what it is waiting for", lit && /click the floor/.test(waiting ?? ""), waiting ?? "no line");
  await shot(gm, "02-formation-waiting");
  await gm.mouse.click(W * 0.56, H * 0.8);
  await sleep(4500);
  check("once it is placed the line goes", await gm.$eval(".stagecraft-hint", (h) => h.hidden));
  // Only the page in front gets animation frames, so each page is stepped on to the present before it is read: the walks run
  // on the shared clock, so a page that has stood still catches up to where it would have been.
  const settle = (p) => p.evaluate(() => { const s = window.bench.host.stage; for (let i = 0; i < 240; i++) s.step(); });
  // A point found on a card holds only while the cards stand still: on a slow renderer someone still walking out (a moment's
  // person) can step between the pointer and the card meant, and the click lands on them instead.
  const still = (p) => p.waitForFunction(() => [...window.bench.host.stage.cards.values()].every((c) => !c.walk), { timeout: 30000 }).catch(() => {});
  const where = async (p) => { await settle(p); return p.evaluate(() => Object.fromEntries([...window.bench.host.stage.cards.values()].filter((c) => !c.person.pc).map((c) => [c.id, [c.puppet.x, c.Z, c.yaw]]))); };
  const a = await where(gm);
  const b = await where(player);
  const ids = Object.keys(a);
  const same = ids.every((id) => Math.abs(a[id][0] - b[id][0]) < 1 && Math.abs(a[id][1] - b[id][1]) < 1);
  check("the huddle walked out to the identical place on both screens", same, ids.map((id) => `${id.replace("summon-", "")} ${Math.round(a[id][0])}/${Math.round(b[id][0])}`).join(", "));
  // a huddle is shoulder to shoulder: neighbours less than one card width apart, measured at the depth they stand
  const spread = Math.max(...ids.map((id) => a[id][0])) - Math.min(...ids.map((id) => a[id][0]));
  const cardW = await gm.evaluate((list) => Math.max(...list.map((id) => { const c = window.bench.host.stage.cards.get(id); return c.w * c.grow; })), ids);
  check("and it is a huddle: shoulder to shoulder", spread < (ids.length - 1) * cardW && spread > (ids.length - 1) * cardW * 0.6, `${Math.round(spread)} across, cards ${Math.round(cardW)} wide`);
  const packed = await player.evaluate(() => window.bench.scene.flags.stagecraft.published.cards.filter((c) => c.packed && c.still && c.move).length);
  check("the player's copy of the scene carries the moves, set aside and packed", packed === 3, `${packed}`);

  /* a moment, pressed on the Scene panel, which placing a formation leaves open for the next press */
  check("the Scene panel is still open after a formation is placed", (await panel(gm)).open.join() === "scene");
  await press(gm, '#stagecraft-panel-scene [data-act=moment][data-i="1"]');
  await sleep(4000);
  for (const p of [gm, player]) await settle(p);
  const sanzo = await Promise.all([gm, player].map((p) => p.evaluate(() => { const c = window.bench.host.stage.cards.get("summon-sanzo"); return [c.puppet.x, c.Z, c.walk === null]; })));
  check("a moment walks its person out on both screens alike", Math.abs(sanzo[0][0] - sanzo[1][0]) < 1 && sanzo[0][2] && sanzo[1][2], `${Math.round(sanzo[0][0])} / ${Math.round(sanzo[1][0])}`);

  /* giving someone the floor: a real Alt-click on their card */
  await gm.bringToFront();
  await settle(gm);
  await still(gm);
  const kiku = await cardSpot(gm, "summon-kiku");
  if (kiku) { await gm.keyboard.down("Alt"); await gm.mouse.click(kiku.x, kiku.y); await gm.keyboard.up("Alt"); }
  await sleep(600);
  for (const p of [gm, player]) await settle(p);
  const floor = await Promise.all([gm, player].map((p) => p.evaluate(() => { const s = window.bench.host.stage; return { speaker: s.speaker, look: s.cards.get("pc-1").look, speaking: s.snapshot().cards.find((c) => c.id === "summon-kiku").speaking }; })));
  check("an Alt-click gives someone the floor on both screens", !!kiku && floor.every((f) => f.speaker === "summon-kiku" && f.speaking), floor.map((f) => f.speaker).join(" / "));
  check("and the others turn their heads to them", floor.every((f) => Math.abs(f.look) > 3), floor.map((f) => f.look.toFixed(1)).join(" / "));

  /* knocking someone down: a real Ctrl-click on their card */
  await gm.bringToFront();
  await settle(gm);
  await still(gm);
  const tama = await cardSpot(gm, "summon-tama");
  if (tama) { await gm.keyboard.down("Control"); await gm.mouse.click(tama.x, tama.y); await gm.keyboard.up("Control"); }
  await sleep(700);
  for (const p of [gm, player]) await settle(p);
  const fallen = await Promise.all([gm, player].map((p) => p.evaluate(() => { const c = window.bench.host.stage.snapshot().cards.find((x) => x.id === "summon-tama"); return { down: c.down, pitch: c.pitch }; })));
  check("a Ctrl-click knocks someone down on both screens", !!tama && fallen.every((f) => f.down > 0.95 && f.pitch < -70), fallen.map((f) => f.pitch.toFixed(0)).join(" / "));
  check("and the scene remembers it", await player.evaluate(() => window.bench.scene.flags.stagecraft.published.cards.find((c) => c.id === "summon-tama").down === true));

  /* the switches, on the Scene panel */
  await openPanel(gm, "scene");
  // the Board switch is hidden on this scene (no positions); pressed all the same, it reaches the player as anywhere else
  await gm.$eval('#stagecraft-panel-scene [data-act="board"]', (bt) => bt.click());
  await sleep(400);
  check("the Board switch reaches the player", await player.evaluate(() => window.bench.host.stage.board === true));
  await press(gm, '#stagecraft-panel-scene [data-act="life"]');
  await sleep(400);
  check("the Life switch reaches the player", await player.evaluate(() => window.bench.host.stage.lifeOn === false));
  await press(gm, '#stagecraft-panel-scene [data-act="hands"]');
  await sleep(400);
  check("Hands off reaches the player", await player.evaluate(() => window.bench.scene.flags.stagecraft.live?.handsOff === true));
  await press(gm, '#stagecraft-panel-scene [data-act="hands"]');
  await sleep(400);
  check("and a second press gives the players their hands back", await player.evaluate(() => window.bench.scene.flags.stagecraft.live?.handsOff === false));

  /* each key opens its own panel, alone; the same key again, Escape, or a click on the bare stage puts it away */
  const contents = { cast: ".stagecraft-wings.docked", light: "#stagecraft-light-desk.docked", chalk: ".stagecraft-chalk-tools", table: ".stagecraft-health-board", more: ".stagecraft-prep-tools" };
  for (const [k, inside] of Object.entries(contents)) {
    await press(gm, key(k));
    await sleep(250);
    const s = await panel(gm);
    const has = await gm.evaluate((k, inside) => !!document.querySelector(`#stagecraft-panel-${k} ${inside}`)?.getClientRects().length, k, inside);
    check(`the ${k} key shows its own section alone, with what belongs there, under the Stage key and on the screen`, s.open.join() === k && has && !!s.box && !!s.key && s.box.top >= s.key.bottom && s.box.right <= W && s.box.bottom <= H, JSON.stringify(s.box));
    small = await smallWords(gm);
    check(`every word on the ${k} panel is 14 px or more`, small.length === 0, small.slice(0, 4).join("; "));
    await shot(gm, `03-${k}-panel`);
  }
  await press(gm, key("more"));
  check("the same key again puts the panel away", !(await panel(gm)).shown);
  await openPanel(gm, "cast");
  await gm.keyboard.press("Escape");
  await sleep(150);
  check("Escape puts the open panel away", !(await panel(gm)).shown);
  await openPanel(gm, "cast");
  const bare = await bareSpot(gm);
  if (bare) await gm.mouse.click(bare.x, bare.y);
  await sleep(250);
  check("a click on the bare stage puts it away", !!bare && !(await panel(gm)).shown, JSON.stringify(bare));

  /* the Chalk panel: who may draw reaches every screen, and Wipe asks for a second press instead of a dialog */
  await openPanel(gm, "chalk");
  await press(gm, '#stagecraft-panel-chalk [data-act="mode"][data-mode="off"]');
  await sleep(400);
  check("choosing who may draw reaches the player", await player.evaluate(() => window.bench.scene.flags.stagecraft.live?.chalk?.mode === "off"));
  await press(gm, '#stagecraft-panel-chalk [data-act="mode"][data-mode=""]');
  await sleep(400);
  check("and pressing 'as the scene says' hands the choice back to the scene", await player.evaluate(() => (window.bench.scene.flags.stagecraft.live?.chalk?.mode ?? null) === null));
  await press(gm, '#stagecraft-panel-chalk [data-act="wipe"]');
  const asked = await gm.$eval('#stagecraft-panel-chalk [data-act="wipe"]', (b) => ({ text: b.textContent, arming: b.classList.contains("arming") }));
  check("the first press on Wipe only asks for a second", asked.arming && /again/.test(asked.text), asked.text);
  await shot(gm, "04-wipe-asks");
  await sleep(3800);
  const lapsed = await gm.$eval('#stagecraft-panel-chalk [data-act="wipe"]', (b) => ({ text: b.textContent, arming: b.classList.contains("arming") }));
  check("and when no second press comes, it goes back to itself", !lapsed.arming && lapsed.text === "Wipe…", lapsed.text);
  await gm.keyboard.press("Escape");
  await sleep(150);

  /* the cards the GM chooses (shift-click) get a toolbar of their own, over them */
  await settle(gm);
  await still(gm);
  const standing = await gm.evaluate(() => [...window.bench.host.stage.cards.values()].filter((c) => !c.person.pc && !c.downTo).map((c) => c.id));
  const chosen = [];
  for (const id of standing) {
    const s = await cardSpot(gm, id);
    if (s) chosen.push({ id, ...s });
    if (chosen.length === 2) break;
  }
  for (const c of chosen) { await gm.keyboard.down("Shift"); await gm.mouse.click(c.x, c.y); await gm.keyboard.up("Shift"); await sleep(200); }
  await sleep(300);
  const tool = await gm.evaluate((list) => {
    const host = window.bench.host;
    const el = document.querySelector(".stagecraft-seltool");
    const r = el.getBoundingClientRect();
    const y = (id, high) => { const c = host.stage.cards.get(id); return host.backend.project({ X: c.puppet.x, Y: high ? c.h * c.grow : 0, Z: c.Z }).y; };
    return {
      chosen: host.selected.size, line: document.querySelector(".stagecraft-hint")?.textContent ?? "", shown: !el.hidden,
      count: el.querySelector(".chosen")?.textContent ?? "", forms: el.querySelectorAll('[data-act="form"]').length,
      above: r.bottom <= Math.min(...list.map((id) => y(id, true))) + 1, below: r.top >= Math.max(...list.map((id) => y(id, false))) - 1,
      inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    };
  }, chosen.map((c) => c.id));
  check("shift-clicking two people chooses them, and the line at the top says so", chosen.length === 2 && tool.chosen === 2 && /2 chosen/.test(tool.line), tool.line);
  check("the chosen get a toolbar of their own, over them, with every formation", tool.shown && /2 chosen/.test(tool.count) && tool.forms === 11 && (tool.above || tool.below) && tool.inside, JSON.stringify(tool));
  small = await smallWords(gm);
  check("every word on the toolbar is 14 px or more", small.length === 0, small.slice(0, 4).join("; "));
  await shot(gm, "05-chosen-toolbar");
  await press(gm, '.stagecraft-seltool [data-act="form"][data-kind="line"]');
  check("a formation on the toolbar waits to be placed for the chosen", await gm.evaluate(() => window.bench.host.blocking.armed === "line" && document.querySelector('.stagecraft-seltool [data-kind="line"]')?.classList.contains("on")));
  await gm.keyboard.press("Escape");
  await sleep(150);
  check("Escape puts the waiting formation away and keeps the choice", await gm.evaluate(() => !window.bench.host.blocking.armed && window.bench.host.selected.size === 2));
  await press(gm, '.stagecraft-seltool [data-act="clear"]');
  check("Clear lets go of them, and the toolbar goes", await gm.evaluate(() => window.bench.host.selected.size === 0 && document.querySelector(".stagecraft-seltool").hidden));

  /* the GM's left drawer (in Foundry, the adventure's GM Book, which reports its edge through api.view.setMargins) */
  const drawer = await gm.evaluate(async () => {
    const { registerMargins } = await import("/module/stagecraft/scripts/foundry/margins.mjs");
    const book = Object.assign(document.createElement("div"), { id: "drawer-stand-in", textContent: "The GM's drawer (a stand-in for the GM Book)" });
    Object.assign(book.style, { position: "fixed", left: "0", top: "0", bottom: "0", width: "520px", zIndex: "60", padding: "28px", boxSizing: "border-box", background: "#1d1712", borderRight: "1px solid #4a3c28", color: "#cdbb94", font: "600 18px system-ui, sans-serif", overflowY: "auto" });
    document.body.append(book);
    window.dropDrawer = registerMargins(() => ({ left: 520 }));
    // the host notices the margin by itself, within a quarter of a second, and glides home beside it (on the processor the
    // picture draws slowly, so wait for the glide to end rather than for a fixed time)
    const host = window.bench.host;
    for (let i = 0; i < 75 && (host.homeMargins?.left !== 520 || host.tween); i++) await new Promise((r) => setTimeout(r, 200));
    const k = document.querySelector(".stagecraft-stagekey").getBoundingClientRect();
    const top = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
    const v = window.bench.host.backend.view;
    return { left: Math.round(k.left), reachable: !!top?.closest(".stagecraft-stagekey"), page: Math.round((0 - v.ox) * v.s), right: Math.round((2560 - v.ox) * v.s) };
  });
  check("with the GM's drawer open to 520 px, the Stage key stands just past its edge and nothing covers it", drawer.left === 530 && drawer.reachable, JSON.stringify(drawer));
  check("and the view glides home by itself to the whole stage beside the drawer, with room round it", drawer.page >= 520 + 14 && drawer.right <= W - 13.5, `the page runs ${drawer.page} to ${drawer.right}`);
  await openPanel(gm, "scene");
  const under = await panel(gm);
  check("and its panel opens under it, clear of the drawer", !!under.box && under.box.left >= 530, JSON.stringify(under.box));
  await shot(gm, "06-beside-the-drawer");
  await gm.keyboard.press("Escape");

  /* a home of their own: the GM's controls stand in a drawer another module gives them (the adventure's GM Book) */
  const home = await gm.evaluate(async () => {
    const { setControlsHome } = await import("/module/stagecraft/scripts/foundry/rail.mjs");
    const dock = Object.assign(document.createElement("div"), { id: "dock-stand-in" });
    document.getElementById("drawer-stand-in").append(dock);
    let open = true;
    window.shutHome = () => { open = false; };
    window.dropHome = setControlsHome(() => (open ? dock : null));
    await new Promise((r) => setTimeout(r, 300));
    const panelEl = document.querySelector(".stagecraft-panel");
    const host = window.bench.host;
    return {
      inDock: !!dock.querySelector("#stagecraft-dock .stagecraft-panel"), shown: !panelEl.hidden, docked: panelEl.classList.contains("docked"),
      noKey: !document.querySelector(".stagecraft-stagekey").getClientRects().length, open: host.rail.openKey, mode: host.rail.state().mode,
      offStage: !document.querySelector("#stagecraft-stage .stagecraft-panel")
    };
  });
  check("given a home, the controls stand in it, open on the section last used, and no key of their own stands on the stage", home.inDock && home.shown && home.docked && home.noKey && !!home.open && home.mode === "docked" && home.offStage, JSON.stringify(home));
  await openPanel(gm, "cast");
  const docked = await gm.evaluate(() => ({ cast: !!document.querySelector("#stagecraft-dock #stagecraft-panel-cast .stagecraft-wings.docked")?.getClientRects().length, keys: [...document.querySelectorAll("#stagecraft-dock .stagecraft-tabs .rail-key")].filter((k) => k.getClientRects().length).length }));
  check("its keys show their sections in the home, with real presses", docked.cast && docked.keys === 6, JSON.stringify(docked));
  small = await smallWords(gm);
  check("every word on the controls in their home is 14 px or more", small.length === 0, small.slice(0, 4).join("; "));
  const looks = await gm.evaluate(() => {
    const tab = document.querySelector('#stagecraft-dock .stagecraft-tabs .rail-key[data-key="cast"]');
    const cs = getComputedStyle(tab);
    const panelCs = getComputedStyle(document.querySelector("#stagecraft-dock .stagecraft-panel"));
    return { tabFont: cs.fontSize, tabHeight: Math.round(tab.getBoundingClientRect().height), panelBg: panelCs.backgroundColor, position: panelCs.position };
  });
  check("in its home the panel keeps its own look: compact keys, its dark ground, standing in the page", looks.tabFont === "14px" && looks.tabHeight <= 34 && /rgb\(22, 16, 9\)/.test(looks.panelBg) && looks.position === "static", JSON.stringify(looks));
  await gm.keyboard.press("Escape");
  check("Escape on the stage leaves the controls in their home alone", await gm.evaluate(() => !document.querySelector(".stagecraft-panel").hidden && !!window.bench.host.rail.openKey));
  await shot(gm, "07-controls-in-a-home");
  const parked = await gm.evaluate(async () => {
    window.shutHome();
    const { refreshControls } = await import("/module/stagecraft/scripts/foundry/rail.mjs");
    refreshControls();
    await new Promise((r) => setTimeout(r, 200));
    return { panelHidden: document.querySelector(".stagecraft-panel").hidden, noKey: !document.querySelector(".stagecraft-stagekey").getClientRects().length, mode: window.bench.host.rail.state().mode };
  });
  check("the home shut: the controls are put away, and still no key of their own on the stage (the home has the way in)", parked.panelHidden && parked.noKey && parked.mode === "parked", JSON.stringify(parked));
  const shut = await gm.evaluate(async () => {
    window.dropHome();
    document.getElementById("drawer-stand-in").remove();
    window.dropDrawer();
    const host = window.bench.host;
    for (let i = 0; i < 75 && (host.homeMargins?.left !== 0 || host.tween); i++) await new Promise((r) => setTimeout(r, 200));
    const k = document.querySelector(".stagecraft-stagekey");
    return { left: Math.round(k.getBoundingClientRect().left), shown: !!k.getClientRects().length, mode: window.bench.host.rail.state().mode };
  });
  check("with no home and the drawer shut, the Stage key is back, clear of the window's edge", shut.shown && shut.left === 16 && shut.mode === "floating", JSON.stringify(shut));
  await shot(player, "08-player");

  /* a card's words change on the scene (a name learned, a line of text edited): its face is drawn again, on the same texture */
  const renamed = await gm.evaluate(async () => {
    const { host, scene } = window.bench;
    const list = scene.flags.stagecraft.published.cards;
    const card = list.find((c) => !c.pc);
    const view = host.backend.views.get(card.id);
    const before = view.faceTex.image;
    const beforeUrl = before.toDataURL();
    const texture = view.faceTex;
    card.name = "Renamed Person\nwho was renamed on the scene, and has a good deal to say about it";
    Hooks.callAll("updateScene", scene, { flags: { stagecraft: { published: { cards: list } } } });
    await new Promise((r) => setTimeout(r, 1500));
    const after = view.faceTex.image;
    return { newCanvas: after !== before, differs: after.toDataURL() !== beforeUrl, sameTexture: view.faceTex === texture, name: host.stage.cards.get(card.id).person.name };
  });
  check("a card renamed on the scene is drawn again: its face texture gets a new picture, on the same texture", renamed.newCanvas && renamed.differs && renamed.sameTexture && /Renamed Person/.test(renamed.name), JSON.stringify(renamed));

  /* conditions as badges, and the turn lit: written on the scene, drawn on the face on every screen */
  const badged = await gm.evaluate(async () => {
    const { host, scene } = window.bench;
    const list = scene.flags.stagecraft.published.cards;
    const card = list.find((c) => !c.pc && c.id !== host.stage.speaker);   // the bench scene already has a speaker, who is lit anyway
    const view = host.backend.views.get(card.id);
    // the picture to come back to is the face drawn again from the same words: the first face, drawn while the stage was being
    // built, can differ from any later drawing of the same data by a few pixels of a corner's smoothing (measured on SwiftShader)
    await view.refresh({});
    const beforeUrl = view.faceTex.image.toDataURL();
    card.badges = ["Frightened 2", "Prone"];
    scene.flags.stagecraft.live = { ...(scene.flags.stagecraft.live ?? {}), turn: card.id };
    Hooks.callAll("updateScene", scene, { flags: { stagecraft: { published: { cards: list }, live: { turn: card.id } } } });
    await new Promise((r) => setTimeout(r, 1500));
    const lit = host.stage.snapshot().cards.find((c) => c.id === card.id).speaking;
    const url = view.faceTex.image.toDataURL();
    card.badges = [];
    scene.flags.stagecraft.live.turn = null;
    Hooks.callAll("updateScene", scene, { flags: { stagecraft: { published: { cards: list }, live: { turn: null } } } });
    await new Promise((r) => setTimeout(r, 1500));
    return { drawn: url !== beforeUrl, lit, unlit: host.stage.snapshot().cards.find((c) => c.id === card.id).speaking === false, gone: view.faceTex.image.toDataURL() === beforeUrl };
  });
  check("badges are drawn on a card's face, the turn lights it, and both go again", badged.drawn && badged.lit && badged.unlit && badged.gone, JSON.stringify(badged));
  /* a card with a line of text speaks when the pointer has rested on it: the whole of what its plate may have cut */
  await gm.bringToFront();
  const spot = await gm.evaluate(() => {
    const { host, titled } = window.bench;
    const c = host.stage.cards.get(titled);
    for (let y = 260; y >= 40; y -= 12) {
      const p = host.backend.project({ X: c.puppet.x, Y: y, Z: c.Z });
      if (document.elementFromPoint(p.x, p.y)?.tagName === "CANVAS" && host.backend.pick(p.x, p.y)?.id === titled) return { x: p.x, y: p.y };
    }
    return null;
  });
  check("a point on the titled card can be reached by the pointer", !!spot, JSON.stringify(spot));
  const shown = () => gm.evaluate(() => { const el = document.querySelector(".stagecraft-tip.shown"); if (!el) return null; const r = el.getBoundingClientRect(); return { text: el.textContent, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, events: getComputedStyle(el).pointerEvents }; });
  // Read on the page's own clock, not this script's: on a slow renderer each move waits for the page to take it, so a pause
  // measured here can be far longer there. Two readings are set going in the page at the first move, 200 ms and 900 ms on;
  // the browser runs timers in the order they fall due, so the first always comes before the tip's own (450 ms).
  await gm.evaluate(() => {
    window.__tipSeen = {};
    const read = () => { const el = document.querySelector(".stagecraft-tip.shown"); if (!el) return null; const r = el.getBoundingClientRect(); return { text: el.textContent, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, events: getComputedStyle(el).pointerEvents }; };
    window.addEventListener("pointermove", () => {
      setTimeout(() => { window.__tipSeen.early = read(); }, 200);
      setTimeout(() => { window.__tipSeen.late = read(); }, 900);
    }, { capture: true, once: true });
  });
  await gm.mouse.move(spot.x - 4, spot.y - 4);
  await gm.mouse.move(spot.x, spot.y);
  await gm.waitForFunction(() => "late" in (window.__tipSeen ?? {}), { timeout: 20000 });
  const { early, late: tip } = await gm.evaluate(() => window.__tipSeen);
  check("it says nothing at first, and its full words once the pointer has rested", early === null && tip && /read in full on hover/.test(tip.text), JSON.stringify({ early, tip }));
  check("the tip stays inside the window and never takes a click", tip?.inside === true && tip?.events === "none", JSON.stringify(tip));
  await gm.mouse.move(5, 5);
  await sleep(300);
  check("it goes when the pointer moves off the card", (await shown()) === null);
  await gm.mouse.move(spot.x, spot.y);
  await sleep(800);
  check("it comes back when the pointer returns and rests", (await shown()) !== null);
  await gm.mouse.down();
  await sleep(250);
  check("and goes at once when the card is taken hold of", (await shown()) === null);
  await gm.mouse.up();
  await sleep(300);

  /* a change that lands while the stage is still being built */
  const late = await browser.newPage();
  late.on("pageerror", (e) => errors.push(`late: ${e}`));
  await late.goto(`${url("gm")}&midbuild=1`);
  await late.bringToFront();
  await late.waitForFunction(() => window.bench?.ready === true, { timeout: 60000 });
  await sleep(2500);
  await settle(late);
  const caught = await late.evaluate(() => {
    const { id, at } = window.midbuild;
    const s = window.bench.host.stage;
    const c = s.cards.get(id);
    const f = s.rig.fractionOf(c.walk ? c.walk.to.X : c.puppet.restX, c.walk ? c.walk.to.Z : c.restZ);
    return { id, want: at, got: f.map((n) => +n.toFixed(3)) };
  });
  check("a change made while the stage was still being built is taken up once it is ready", Math.abs(caught.got[0] - caught.want[0]) < 0.01 && Math.abs(caught.got[1] - caught.want[1]) < 0.01, `${caught.id} ${caught.got} (wanted ${caught.want})`);
  check("no page threw", errors.length === 0, errors.slice(0, 2).join(" | "));
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
