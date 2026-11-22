// Memory/target probe: what the post-processing chain really allocates at a given window size and pixel ratio. CPU only.
// usage: node mem-probe.mjs <stage> <w> <h> <dpr> <tier>
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const stage = process.argv[2] ?? "haunt-the-paper-lantern";
const W = Number(process.argv[3] ?? 2560), H = Number(process.argv[4] ?? 1271), DPR = Number(process.argv[5] ?? 1.5), tier = process.argv[6] ?? "high";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  defaultViewport: { width: W, height: H, deviceScaleFactor: DPR },
  args: ["--hide-scrollbars", `--window-size=${W},${H}`, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
});
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${process.env.BENCH_PORT ?? 4197}/tools/stagecraft/bench/?stage=${stage}&party=6&panel=0&deck=0&tier=${tier}`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bench?.ready === true, { timeout: 240000 });
await sleep(6000);
const r = await page.evaluate(() => {
  const b = window.bench.backend;
  const rd = b.renderer;
  const gl = rd.getContext();
  const props = rd.properties;
  const info = {
    window: [b.width, b.height], ratio: b.ratio, drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    maxSamples: gl.getParameter(gl.MAX_SAMPLES), tier: b.tier, settings: b.settings,
    memory: { ...rd.info.memory }, shadowMapType: rd.shadowMap.type
  };
  if (b.post) {
    const c = b.post.composer;
    const dump = (t) => {
      const pr = props.get(t);
      const keys = Object.keys(pr).filter((k) => k.startsWith("__webgl"));
      return { w: t.width, h: t.height, samples: t.samples, type: t.texture.type, depthBuffer: t.depthBuffer, stencil: t.stencilBuffer, allocated: keys.filter((k) => !!pr[k]), };
    };
    info.target1 = dump(c.renderTarget1);
    info.target2 = dump(c.renderTarget2);
    info.passes = c.passes.map((p) => p.constructor.name + (p.enabled === false ? "(off)" : ""));
    info.bloomMips = b.post.bloom.nMips;
    info.bloomRes = [b.post.bloom.resolution.x, b.post.bloom.resolution.y];
  }
  // shadow maps actually allocated
  info.shadowMaps = [...b.world.lights, ...b.world.foot].filter((l) => l.castShadow).map((l) => ({ size: l.shadow.mapSize.toArray(), allocated: !!l.shadow.map, mapW: l.shadow.map?.width }));
  return info;
});
console.log(JSON.stringify(r, null, 2));
await browser.close();
