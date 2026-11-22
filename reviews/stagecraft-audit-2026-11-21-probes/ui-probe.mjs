// UI probe: drives the real StageHost GM furniture (tools/stagecraft/bench/host.html) through each state,
// measures every visible element's footprint, and takes screenshots. CPU rendering only (SwiftShader).
// usage: node ui-probe.mjs <outDir> [width] [height] [stage] [tier]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const out = process.argv[2];
const W = Number(process.argv[3] ?? 2560);
const H = Number(process.argv[4] ?? 1271);
const stage = process.argv[5] ?? "e1-flood-tunnel";
const tier = process.argv[6] ?? "low";
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
  args: ["--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${W},${H}`, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"]
});
const page = await browser.newPage();
const logs = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
page.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message.slice(0, 200)));

await page.goto(`http://127.0.0.1:${process.env.BENCH_PORT ?? 4197}/tools/stagecraft/bench/host.html?stage=${stage}&tier=${tier}&fresh=1`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bench?.ready === true, { timeout: 180000 });
await sleep(3000);

/** Everything on the page that belongs to the module's furniture, with its rect and how many live controls it holds. */
const inventory = () => page.evaluate(() => {
  const vw = innerWidth, vh = innerHeight;
  const visible = (el) => {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    for (let p = el.parentElement; p; p = p.parentElement) { if (p.hidden) return false; const c = getComputedStyle(p); if (c.display === "none" || c.visibility === "hidden") return false; }
    return true;
  };
  const rootEl = document.getElementById("stagecraft-stage");
  const tops = [...(rootEl?.children ?? [])].filter((e) => e.tagName !== "CANVAS");
  const extra = [...document.body.children].filter((e) => e !== rootEl && e.id !== "board" && e.id !== "seat" && !["SCRIPT", "STYLE"].includes(e.tagName));
  const rows = [];
  for (const el of [...tops, ...extra]) {
    const r = el.getBoundingClientRect();
    const name = (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : "") || el.tagName;
    const controls = [...el.querySelectorAll("button, input, select, textarea, a[href], [role=button], [role=option]")].filter(visible);
    const labels = controls.slice(0, 40).map((c) => (c.textContent || c.title || c.placeholder || c.getAttribute("aria-label") || c.type || "").trim().replace(/\s+/g, " ").slice(0, 28));
    rows.push({
      name, vis: visible(el), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      pctOfViewport: Number(((r.width * r.height) / (vw * vh) * 100).toFixed(2)),
      controls: controls.length, labels
    });
  }
  return rows;
});

const shot = async (name, clip = null) => {
  const file = path.join(out, `${name}.png`);
  await page.screenshot({ path: file, ...(clip ? { clip } : {}) });
  return file;
};
const report = { viewport: [W, H], stage, tier, states: {} };
const record = async (state) => {
  const rows = (await inventory()).filter((r) => r.vis);
  const shownControls = rows.reduce((s, r) => s + r.controls, 0);
  const union = (() => { // bounding union of visible furniture
    if (!rows.length) return null;
    const x0 = Math.min(...rows.map((r) => r.x)), y0 = Math.min(...rows.map((r) => r.y));
    const x1 = Math.max(...rows.map((r) => r.x + r.w)), y1 = Math.max(...rows.map((r) => r.y + r.h));
    return { x0, y0, x1, y1 };
  })();
  report.states[state] = { visibleBlocks: rows.length, controlsOnScreen: shownControls, totalPctOfViewport: Number(rows.reduce((s, r) => s + r.pctOfViewport, 0).toFixed(2)), union, rows };
  return rows;
};

// 1. As the GM first sees it: folded
await record("1-folded");
await shot("1-folded");

// 2. Strips open
await page.click(".stagecraft-gm-toggle");
await sleep(900);
await record("2-open");
await shot("2-open");

// totals of every control the GM has anywhere, open or not (every button/input/select under the stage root + bodies)
report.everyControl = await page.evaluate(() => {
  const root = document.getElementById("stagecraft-stage");
  const all = [...root.querySelectorAll("button, input, select, textarea")];
  const byBlock = {};
  for (const c of all) {
    const block = c.closest(".stagecraft-blocking") ? "blocking strip" : c.closest(".stagecraft-bar") ? "chalk strip" : c.closest(".stagecraft-wings") ? "wings tray" : c.closest(".stagecraft-kit") ? "chalk kit" : c.closest(".stagecraft-health") ? "health" : c.closest(".stagecraft-top-row") ? "top row" : c.closest(".stagecraft-edit") ? "edit" : "other";
    byBlock[block] = (byBlock[block] ?? 0) + 1;
  }
  return { total: all.length, byBlock };
});

// 3. the lamp panel
await page.click(".stagecraft-light-key");
await sleep(700);
await record("3-lamp-panel");
await shot("3-lamp-panel");
await page.click(".stagecraft-light-key");
await sleep(300);

// 4. the health board
await page.click(".stagecraft-health .pill");
await sleep(700);
await record("4-health-board");
await shot("4-health-board");
await page.click(".stagecraft-health .pill");
await sleep(300);

// 5. a formation armed (hint line)
await page.click('.stagecraft-blocking [data-act="form"][data-kind="huddle"]');
await sleep(500);
await record("5-formation-armed");
await shot("5-formation-armed");
await page.click('.stagecraft-blocking [data-act="form"][data-kind="huddle"]');
await sleep(300);

// 6. Edit stage on
await page.click('.stagecraft-blocking [data-act="edit"]');
await sleep(900);
await record("6-edit-stage");
await shot("6-edit-stage");
await page.click('.stagecraft-blocking [data-act="edit"]');
await sleep(500);

// 7. chalk in hand: kit rail + strips step aside
await page.evaluate(() => window.host.chalk?.take("white"));
await sleep(900);
await record("7-chalk-in-hand");
await shot("7-chalk-in-hand");
// colour pop-out too
await page.evaluate(() => document.querySelector('.stagecraft-kit [data-act="colour"]')?.click());
await sleep(500);
await record("7b-chalk-colour-popout");
await shot("7b-chalk-colour-popout");
await page.evaluate(() => window.host.chalk?.putAway());
await sleep(500);

// 8. a card's menu (right-click)
await page.evaluate(() => {
  const h = window.host;
  const id = [...h.stage.cards.keys()][0];
  const c = h.stage.cards.get(id);
  const p = h.backend.project({ X: c.puppet.x, Y: c.h * 0.5, Z: c.Z });
  window.__menuAt = { id, x: p.x, y: p.y };
  h.menu.open(id, p.x, p.y);
});
await sleep(600);
await record("8-card-menu");
await shot("8-card-menu");
await page.keyboard.press("Escape");
await sleep(300);

// moments row detail and strip layout, dumped plainly
report.stripLayout = await page.evaluate(() => {
  const dump = (sel) => [...document.querySelectorAll(sel)].map((el) => ({ sel, x: Math.round(el.getBoundingClientRect().left), y: Math.round(el.getBoundingClientRect().top), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 60) }));
  return {
    chalkStrip: dump(".stagecraft-bar:not(.stagecraft-blocking) button"),
    blockingStrip: dump(".stagecraft-blocking .row:not(.moments) button"),
    momentsRow: dump(".stagecraft-blocking .moments button"),
    wingsPeople: dump(".stagecraft-wings .wings-person"),
    topRow: dump(".stagecraft-top-row > *")
  };
});
report.buttonSizes = await page.evaluate(() => {
  const sizes = [...document.querySelectorAll("#stagecraft-stage .stagecraft-bar button, #stagecraft-stage .stagecraft-top-row button")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { h: Math.round(r.height), w: Math.round(r.width), font: cs.fontSize }; });
  return { count: sizes.length, minH: Math.min(...sizes.map((s) => s.h)), maxH: Math.max(...sizes.map((s) => s.h)), fonts: [...new Set(sizes.map((s) => s.font))] };
});
report.logs = logs.slice(0, 20);
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
await browser.close();
console.log("done", out);
