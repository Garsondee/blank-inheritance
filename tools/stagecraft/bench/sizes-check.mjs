/**
 * The stage at player sizes: everything Stagecraft puts on the page must stay inside the window and out of each other's way
 * at the windows players really have, not only the GM's 2560 x 1271. Two moments at each size, as a GM:
 *
 *   - the wing rail with its tallest panel open (Scene): inside the window, the panel beside the rail and never under it,
 *     scrolling within itself where the window is short;
 *   - the yellow chalk taken from the box: the rail steps aside, and the chalk kit and its hint fit and do not cover each other.
 *
 * Headless Chrome on SwiftShader (kit.mjs), real pointer events.
 *
 *   node tools/stagecraft/bench/sizes-check.mjs        (starts its own web server on port 4197)
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeArgs, openPanel } from "./kit.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4197;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };
const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* not yet */ } await sleep(200); }
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: [...chromeArgs(), "--hide-scrollbars"] });

const SIZES = [[1920, 1080], [1366, 768], [1280, 720], [1024, 768], [800, 600]];
const CHALK = [".stagecraft-kit", ".stagecraft-board-key", ".stagecraft-chalk-hint"];
const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
/** Where each of these is on the page, or null where it is not shown. */
const rectsOf = (page, sels) => page.evaluate((list) => Object.fromEntries(list.map((s) => {
  const el = document.querySelector(`#stagecraft-stage ${s}`);
  if (!el || el.hidden || !el.getClientRects().length) return [s, null];
  const r = el.getBoundingClientRect();
  return [s, { left: r.left, top: r.top, right: r.right, bottom: r.bottom }];
})), sels);
const fmt = (s, r) => `${s} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)}`;
/** Every one shown is inside the window, and none covers another. */
function fits(label, rects, w, h) {
  const shown = Object.entries(rects).filter(([, r]) => r);
  const out = shown.filter(([, r]) => r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1);
  check(`${label}: every one is inside the window`, out.length === 0, out.map(([s, r]) => fmt(s, r)).join("; ") || shown.map(([s]) => s).join(" "));
  const clash = [];
  for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) if (overlap(shown[i][1], shown[j][1])) clash.push(`${shown[i][0]} / ${shown[j][0]}`);
  check(`${label}: and none covers another`, clash.length === 0, clash.join("; "));
}

try {
  for (const [w, h] of SIZES) {
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=haunt-the-paper-lantern&seat=gm&tier=high`);
    await page.waitForFunction(() => window.bench?.ready === true, { timeout: 60000 });
    await page.bringToFront();
    await sleep(1500);

    /* the GM's rail, with its tallest panel open */
    check(`${w}x${h}: the Scene panel opens with a press on its key`, await openPanel(page, "scene"));
    fits(`${w}x${h}: the Stage key and the Scene panel`, await rectsOf(page, [".stagecraft-stagekey", ".stagecraft-panel"]), w, h);
    const scroll = await page.evaluate(() => { const p = document.querySelector(".stagecraft-panel"); return { scrolls: p.scrollHeight > p.clientHeight + 1, can: ["auto", "scroll"].includes(getComputedStyle(p).overflowY) }; });
    check(`${w}x${h}: a panel taller than the window scrolls within itself`, !scroll.scrolls || scroll.can, JSON.stringify(scroll));
    await page.screenshot({ path: path.join(repo, "design", "stagecraft", "lab", "shots", "bench", `size-${w}x${h}-rail.png`) });
    await page.keyboard.press("Escape");
    await sleep(200);

    /* the yellow chalk taken from the box */
    const box = await page.evaluate(() => { const h = window.bench.host; const b = h.backend; return h.chalk && b.chalkBox ? (() => { const s = b.chalkBox.sticks.find((x) => x.userData.chalk === "yellow"); const p = new (s.position.constructor)(); s.getWorldPosition(p); return b.project({ X: p.x, Y: p.y, Z: p.z }); })() : null; });
    check(`${w}x${h}: the box of chalk is on the window`, box && box.x > 0 && box.x < w && box.y > 0 && box.y < h, JSON.stringify(box && { x: Math.round(box.x), y: Math.round(box.y) }));
    if (box) { await page.mouse.move(box.x, box.y); await sleep(80); await page.mouse.down(); await page.mouse.up(); await sleep(400); }
    check(`${w}x${h}: with chalk in hand, the Stage key steps aside`, await page.evaluate(() => !!window.bench.host.chalk?.inHand && !document.querySelector(".stagecraft-stagekey").getClientRects().length));
    fits(`${w}x${h}: the chalk kit and its hint`, await rectsOf(page, CHALK), w, h);
    await page.screenshot({ path: path.join(repo, "design", "stagecraft", "lab", "shots", "bench", `size-${w}x${h}.png`) });
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
