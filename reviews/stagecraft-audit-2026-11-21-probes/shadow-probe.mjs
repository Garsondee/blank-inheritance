// Shadow probe: renders the bench stage (real ThreeBackend, CPU/SwiftShader), isolates the cast shadows on a flat grey,
// and compares shadow settings at runtime. Does not touch the module's sources.
// usage: node shadow-probe.mjs <outDir> <stage> <w> <h> <dpr> <variant,variant,...>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const out = process.argv[2];
const stage = process.argv[3] ?? "e1-flood-tunnel";
const W = Number(process.argv[4] ?? 1920);
const H = Number(process.argv[5] ?? 1080);
const DPR = Number(process.argv[6] ?? 1);
const variants = (process.argv[7] ?? "current").split(",");
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  defaultViewport: { width: W, height: H, deviceScaleFactor: DPR },
  args: ["--hide-scrollbars", `--window-size=${W},${H}`, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"]
});
const page = await browser.newPage();
const logs = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(`${m.type()}: ${m.text().slice(0, 240)}`); });
page.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message.slice(0, 240)));

await page.goto(`http://127.0.0.1:${process.env.BENCH_PORT ?? 4197}/tools/stagecraft/bench/?stage=${stage}&party=4&panel=0&deck=0&tier=high`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bench?.ready === true, { timeout: 240000 });
await sleep(4000);

// facts about the real light/shadow set-up
const facts = await page.evaluate(() => {
  const b = window.bench.backend;
  const r = b.renderer;
  const lights = [...b.world.lights, ...b.world.foot];
  return {
    shadowMapType: r.shadowMap.type, ratio: b.ratio, width: b.width, height: b.height,
    lights: lights.map((l) => ({ id: l.userData?.seed ?? "foot", cast: l.castShadow, visible: l.visible, intensity: Number(l.intensity.toFixed(0)), angle: l.angle, penumbra: l.penumbra, size: l.shadow?.mapSize?.toArray?.(), radius: l.shadow?.radius, bias: l.shadow?.bias, pos: l.position.toArray().map((v) => Math.round(v)) })),
    info: { calls: r.info.render.calls, triangles: r.info.render.triangles }
  };
});
fs.writeFileSync(path.join(out, "facts.json"), JSON.stringify(facts, null, 2));

// hold one party card up in the air so its stick and shadow show
await page.evaluate((look) => { window.__look = look || null;
  const b = window.bench;
  const pcs = b.cards().filter((c) => c.pc);
  const c = b.stage.cards.get(pcs[1]?.id ?? pcs[0].id);
  b.stage.hold(c.id, "me");
  b.stage.setHand(c.id, { x: c.puppet.x + 120, z: c.Z - 60 });
  b.stage.setLife(false);
  b.backend.setCalm(true);                // no grain: the shadow's own pattern only
  if (window.__look) b.stage.setLightCue({ from: window.__look, to: window.__look, t0: 0, fade: 0, rev: 1 }, []);
}, process.env.LOOK || null);
await sleep(3500);

const isolate = (on) => page.evaluate((on) => {
  const b = window.bench.backend;
  const w = b.world;
  if (on) {
    if (!b.__saved) b.__saved = { map: w.backdrop.material.map, color: w.backdrop.material.color.getHex(), vis: [] };
    w.backdrop.material.map = null; w.backdrop.material.color.setHex(0xb8b8b8); w.backdrop.material.needsUpdate = true;
    for (const c of w.group.children) {
      if (c === w.backdrop || c === w.floor || c === w.wall || c.isLight || c.isObject3D && c.type === "Object3D") continue;
      if (c.isMesh || c.isPoints) { b.__saved.vis.push([c, c.visible]); c.visible = false; }
    }
  } else if (b.__saved) {
    w.backdrop.material.map = b.__saved.map; w.backdrop.material.color.setHex(b.__saved.color); w.backdrop.material.needsUpdate = true;
    for (const [c, v] of b.__saved.vis) c.visible = v;
    b.__saved.vis = [];
  }
}, on);

const apply = (v) => page.evaluate(async (v) => {
  const THREE = await import("three");
  const b = window.bench.backend;
  const r = b.renderer;
  const table = {
    current: { type: "pcf", size: 1024, radius: 5 },
    pcf2048: { type: "pcf", size: 2048, radius: 5 },
    far12k: { type: "pcf", size: 1024, radius: 5, far: 12000 },
    vsm2048r24far: { type: "vsm", size: 2048, radius: 24, blur: 25, far: 12000 },
    pcf2048far: { type: "pcf", size: 2048, radius: 5, far: 12000 },
    pcf2048r3: { type: "pcf", size: 2048, radius: 3 },
    pcf4096r2: { type: "pcf", size: 4096, radius: 2 },
    vsm1024r6: { type: "vsm", size: 1024, radius: 6, blur: 16 },
    vsm1024r14: { type: "vsm", size: 1024, radius: 14, blur: 25 },
    vsm2048r14: { type: "vsm", size: 2048, radius: 14, blur: 25 },
    vsm2048r24: { type: "vsm", size: 2048, radius: 24, blur: 25 }
  };
  const cfg = table[v];
  r.shadowMap.type = cfg.type === "vsm" ? THREE.VSMShadowMap : THREE.PCFShadowMap;
  for (const l of [...b.world.lights, ...b.world.foot]) {
    if (!l.castShadow) continue;
    if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
    l.shadow.mapSize.set(cfg.size, cfg.size);
    l.shadow.radius = cfg.radius;
    if (cfg.blur) l.shadow.blurSamples = cfg.blur;
    if (cfg.far) { l.shadow.camera.far = cfg.far; l.shadow.camera.updateProjectionMatrix(); }
  }
  b.scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
  r.shadowMap.needsUpdate = true;
  b.shadowDirty = true;
  return cfg;
}, v);

const timing = {};
for (const v of variants) {
  const cfg = await apply(v);
  await isolate(true);
  const t0 = Date.now();
  await sleep(6500);
  await page.screenshot({ path: path.join(out, `${v}-isolated.png`) });
  await isolate(false);
  await sleep(3500);
  await page.screenshot({ path: path.join(out, `${v}-normal.png`) });
  timing[v] = { cfg, waitedMs: Date.now() - t0 };
  console.log("shot", v);
}
fs.writeFileSync(path.join(out, "timing.json"), JSON.stringify({ timing, logs: logs.slice(0, 20) }, null, 2));
await browser.close();
console.log("done");
