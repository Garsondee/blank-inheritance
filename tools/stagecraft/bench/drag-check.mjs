/**
 * The drag check: a card carried by the real mouse in a painting seen from low down (the atrium test bed: the eye lower than a
 * card is tall, the floor the bottom fifth of the picture, the vanishing point left of the middle). Ingram, 2026-11-21: "When I
 * drag a card towards the back of the 'the atrium' scene instead of going towards the back it ends up moving right. The pillar
 * on the left makes it hard to place a card in front of it, but I love that I can partially hide a card behind it."
 *
 * It proves, as a GM with the real pointer: a card taken by its head and pushed straight up the screen goes back into the room,
 * as far as the scene's own mark at the foot of the stair, and stays under the hand across; and a card can be put down in front
 * of the front-left column, and behind it. The stand-in cast is served to the bench alone (the test bed itself has no cast).
 * Drawn with SwiftShader (no graphics card).   node tools/stagecraft/bench/drag-check.mjs [--shots <dir>]
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeArgs } from "./kit.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4195;
const W = 1920;
const H = 1080;
const STAGE = "test-bed-atrium";
const shotsAt = (() => { const i = process.argv.indexOf("--shots"); return i > 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : null; })();
if (shotsAt) mkdirSync(shotsAt, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };

// a stand-in cast for the bench (the bench names each placed person's card summon-<name>): one at the front middle, one in the open on the right
const stages = JSON.parse(readFileSync(path.join(repo, "module", "blank-inheritance", "stagecraft", "stages.json"), "utf8"));
Object.assign(stages.stages[STAGE], { places: { "front-one": [0.5, 0.925], "right-one": [0.7, 0.9] }, yaws: { "front-one": 0, "right-one": -10 } });
const served = JSON.stringify(stages);

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H, deviceScaleFactor: shotsAt ? 2 : 1 } });
const shot = async (p, name) => { if (!shotsAt) return; await sleep(400); await p.screenshot({ path: path.join(shotsAt, `${name}.png`) }); };

/** Where a card stands, and where its foot is on the window. */
const where = (p, id) => p.evaluate((id) => {
  const h = window.bench.host;
  const c = h.stage.cards.get(id);
  const foot = h.backend.project({ X: c.puppet.x, Y: 0, Z: c.Z });
  return { X: c.puppet.x, Z: c.Z, footX: foot.x, footY: foot.y, held: c.holder !== null };
}, id);

/** A point on a card's head that the pointer reaches: the card, not anything over it. */
const headOf = (p, id) => p.evaluate((id) => {
  const h = window.bench.host;
  const c = h.stage.cards.get(id);
  for (let y = (c.h ?? 468) * (c.grow ?? 1) * 0.92; y > 40; y -= 8) {
    const q = h.backend.project({ X: c.puppet.x, Y: y, Z: c.Z });
    if (document.elementFromPoint(q.x, q.y)?.tagName === "CANVAS" && h.backend.pick(q.x, q.y)?.id === id) return { x: q.x, y: q.y, horizon: h.backend.project({ X: 0, Y: h.stage.rig.cam.floorY - h.stage.rig.cam.cy, Z: 0 }).y };
  }
  return null;
}, id);

/** Settle the stage: the card comes to rest where it was let go. */
const settle = (p) => p.evaluate(() => { const s = window.bench.host.stage; for (let i = 0; i < 360; i++) s.step(); });

try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.setRequestInterception(true);
  p.on("request", (r) => (r.url().includes("/stagecraft/stages.json") ? r.respond({ status: 200, contentType: "application/json", body: served }) : r.continue()));
  await p.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=${STAGE}&seat=gm`);
  await p.waitForFunction(() => window.bench?.ready === true, { timeout: 90000 });
  await settle(p);
  await sleep(1200);
  await shot(p, "00-atrium");

  /* taken by the head and pushed straight up the screen */
  const head = await headOf(p, "summon-front-one");
  check("the front card's head can be reached by the pointer", !!head, JSON.stringify(head));
  const start = await where(p, "summon-front-one");
  if (head) {
    await p.mouse.move(head.x, head.y);
    await p.mouse.down();
    const footPath = [];
    for (let i = 1; i <= 26; i++) {
      await p.mouse.move(head.x, head.y - i * 12);
      await sleep(25);
      await p.evaluate(() => { const s = window.bench.host.stage; for (let k = 0; k < 4; k++) s.step(); });
      const hand = await p.evaluate(() => { const c = window.bench.host.stage.cards.get("summon-front-one"); const h = window.bench.host; const f = h.backend.project({ X: c.hand.x, Y: 0, Z: c.hand.z }); return { Z: c.hand.z, x: f.x }; });
      footPath.push(hand);
    }
    await shot(p, "01-pushed-back");
    await p.mouse.up();
    await settle(p);
    const zs = footPath.map((f) => f.Z);
    const deeper = zs.every((z, i) => i === 0 || z <= zs[i - 1] + 0.5);
    const drift = Math.max(...footPath.map((f) => Math.abs(f.x - start.footX)));
    const end = await where(p, "summon-front-one");
    check("pushed straight up the screen, the card only ever goes further back", deeper, zs.map((z) => Math.round(z)).join(" "));
    check("and stays under the hand across: it does not slide away sideways", drift < 6, `${drift.toFixed(1)} px at most from where it started`);
    const stair = await p.evaluate(() => window.bench.host.stage.rig.place([0.68, 0.835]).Z);
    check("and the hand can carry it as deep as the scene's own mark at the foot of the stair", Math.min(...zs) <= stair, `deepest ${Math.round(Math.min(...zs))}, the stair ${Math.round(stair)}, the old limit -2300`);
    check("let go, it rests at the back where the hand left it", end.Z <= stair && Math.abs(end.footX - start.footX) < 10, JSON.stringify({ Z: Math.round(end.Z), footX: Math.round(end.footX) }));
  }

  /* in front of the front-left column, and behind it */
  const spot = (f) => p.evaluate((f) => { const h = window.bench.host; const at = h.stage.rig.place(f); const q = h.backend.project({ X: at.X, Y: 0, Z: at.Z }); return { x: q.x, y: q.y, Z: at.Z }; }, f);
  const column = await p.evaluate(() => window.bench.host.stage.rig.standing([0.062, 0.88]).Z);
  for (const [name, target, inFront] of [["in front of the front-left column", [0.07, 0.925], true], ["behind it", [0.07, 0.86], false]]) {
    const head2 = await headOf(p, "summon-right-one");
    const from = await where(p, "summon-right-one");
    const to = await spot(target);
    if (!head2 || !to) { check(`a card can be put ${name}`, false, "no spot"); continue; }
    await p.mouse.move(head2.x, head2.y);
    await p.mouse.down();
    const dx = to.x - from.footX;
    const dy = to.y - from.footY;
    for (let i = 1; i <= 24; i++) { await p.mouse.move(head2.x + (dx * i) / 24, head2.y + (dy * i) / 24); await sleep(25); await p.evaluate(() => { const s = window.bench.host.stage; for (let k = 0; k < 4; k++) s.step(); }); }
    await p.mouse.up();
    await settle(p);
    const put = await where(p, "summon-right-one");
    check(`a card can be put ${name}`, inFront ? put.Z > column : put.Z < column, `the card at ${Math.round(put.Z)}, the column at ${Math.round(column)}`);
    await shot(p, inFront ? "02-in-front-of-the-column" : "03-behind-the-column");
  }
  check("no page threw", errors.length === 0, errors.slice(0, 3).join(" | "));
} finally {
  await browser.close();
  server.kill();
}
const passed = results.filter(Boolean).length;
console.log(`${passed}/${results.length} passed`);
process.exitCode = passed === results.length ? 0 : 1;
