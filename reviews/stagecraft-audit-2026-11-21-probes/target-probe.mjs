// Which render targets does a real frame bind, and how many full-screen passes does it make? CPU only, small window.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const stage = process.argv[2] ?? "haunt-the-paper-lantern";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  args: ["--hide-scrollbars", "--window-size=1280,720", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
});
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${process.env.BENCH_PORT ?? 4197}/tools/stagecraft/bench/?stage=${stage}&party=4&panel=0&deck=0&tier=high`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bench?.ready === true, { timeout: 240000 });
await sleep(4000);
const r = await page.evaluate(() => {
  const b = window.bench.backend;
  const rd = b.renderer;
  const c = b.post.composer;
  const name = (t) => (t === null ? "SCREEN" : t === c.renderTarget1 ? "composer.target1(the one handed in)" : t === c.renderTarget2 ? "composer.target2(the clone)" : t.__bloom ? "bloom" : `other ${t.width}x${t.height} s${t.samples}`);
  const log = [];
  const orig = rd.setRenderTarget.bind(rd);
  rd.setRenderTarget = (t, ...a) => { log.push(name(t) + (t ? ` ${t.width}x${t.height} samples=${t.samples}` : "")); return orig(t, ...a); };
  const origRender = rd.render.bind(rd);
  let renders = 0;
  rd.render = (...a) => { renders++; return origRender(...a); };
  rd.info.reset();
  b.shadowDirty = true; rd.shadowMap.needsUpdate = true;
  b.post.render(0);
  rd.setRenderTarget = orig; rd.render = origRender;
  return { sequence: log, calls: rd.info.render.calls, triangles: rd.info.render.triangles, frameRenders: renders };
});
// summarise
const counts = {};
for (const s of r.sequence) counts[s] = (counts[s] ?? 0) + 1;
console.log(JSON.stringify({ bindsByTarget: counts, drawCalls: r.calls, triangles: r.triangles }, null, 2));
await browser.close();
