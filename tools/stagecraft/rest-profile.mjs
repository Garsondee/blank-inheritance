/**
 * Where a GM's screen spends its time on a Stagecraft scene at rest, in the playtest rig (port 30100) on SwiftShader. Made for
 * her report of 1 Dec ("FPS dropped below 20. Something we've done recently caused this massive performance loss"): the page's
 * frame rate, Foundry's canvas ticker, Stagecraft's own frames, then a CPU profile of the rest, by function and by file, and
 * the same again with each suspect switched off from outside (no module edit): CSS animations, Foundry's canvas ticker,
 * Stagecraft's host loop.
 *
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/rest-profile.mjs [--scene=<name part>] [--seconds=6]
 *
 * Relative numbers only: SwiftShader is not her GPU. Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SECONDS = Number(args.get("seconds") ?? 6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });

const gm = await (await browser.createBrowserContext()).newPage();
const cdp = await gm.createCDPSession();
try {
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster")?.value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  await gm.evaluate(async (tier) => { await game.settings.set("stagecraft", "tier", tier); for (const id of ["bi-sound-levels"]) foundry.applications.instances.get(id)?.close?.(); }, args.get("tier") ?? "high");
  const part = args.get("scene") ?? "Intake Medicals";
  const scene = await gm.evaluate(async (part) => { const s = game.scenes.find((x) => x.flags?.stagecraft?.stage && x.name.includes(part)) ?? game.scenes.find((x) => x.flags?.stagecraft?.stage); await s.view(); return s.name; }, part);
  await gm.waitForSelector("#stagecraft-stage canvas", { timeout: 60000 });
  await sleep(12000);
  console.log(`scene: ${scene}`);

  /** Frames over SECONDS: the page's (rAF), Foundry's ticker, Stagecraft's host. */
  const measure = (label) => gm.evaluate(async (ms) => {
    let raf = 0; let on = true;
    const tick = () => { raf++; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const ticker = canvas?.app?.ticker;
    let pixi = 0; const count = () => pixi++;
    ticker?.add?.(count);
    const longs = []; const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) longs.push(e.duration); });
    try { obs.observe({ entryTypes: ["longtask"] }); } catch { /* none */ }
    await new Promise((r) => setTimeout(r, ms));
    on = false; ticker?.remove?.(count); obs.disconnect();
    const s = ms / 1000;
    return { raf: +(raf / s).toFixed(1), pixi: +(pixi / s).toFixed(1), tickerStarted: !!ticker?.started, maxFPS: ticker?.maxFPS ?? null, longTasks: longs.length, longMs: Math.round(longs.reduce((a, b) => a + b, 0)) };
  }, SECONDS * 1000).then((m) => { console.log(`${label.padEnd(40)} ${JSON.stringify(m)}`); return m; });

  /** A CPU profile over SECONDS: self time by function and by file. */
  async function profile(label) {
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
    await cdp.send("Profiler.start");
    await sleep(SECONDS * 1000);
    const { profile: p } = await cdp.send("Profiler.stop");
    const byId = new Map(p.nodes.map((n) => [n.id, n]));
    const self = new Map();
    const dt = p.timeDeltas ?? [];
    p.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (dt[i] ?? 0)));
    const fn = new Map(); const file = new Map();
    let total = 0;
    for (const [id, us] of self) {
      const n = byId.get(id); const cf = n.callFrame;
      total += us;
      if (cf.functionName === "(idle)" || cf.functionName === "(program)") { fn.set(cf.functionName, (fn.get(cf.functionName) ?? 0) + us); continue; }
      const url = (cf.url || "").replace(/^.*?\/(modules|systems|scripts|common|client)\//, "$1/").replace(/\?.*$/, "");
      const k = `${cf.functionName || "(anon)"} @ ${url}:${cf.lineNumber + 1}`;
      fn.set(k, (fn.get(k) ?? 0) + us);
      const fk = url || "(native/gc)";
      file.set(fk, (file.get(fk) ?? 0) + us);
    }
    const pct = (us) => `${(100 * us / total).toFixed(1)}%`;
    console.log(`\n--- ${label}: top self time (of ${(total / 1e6).toFixed(1)} s sampled)`);
    for (const [k, us] of [...fn].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`  ${pct(us).padStart(6)}  ${k}`);
    console.log(`--- ${label}: by file`);
    for (const [k, us] of [...file].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`  ${pct(us).padStart(6)}  ${k}`);
  }

  await measure("at rest");
  await profile("at rest");

  // CSS animations off (stagecraft.css's infinite animations among them)
  const anims = await gm.evaluate(() => document.getAnimations().map((a) => `${a.animationName ?? a.constructor.name}@${a.effect?.target?.id || a.effect?.target?.className?.toString?.().slice(0, 40) || "?"}`));
  console.log(`\nrunning CSS/Web animations: ${anims.length}`, JSON.stringify(anims.slice(0, 25)));
  await gm.evaluate(() => { const st = document.createElement("style"); st.id = "probe-no-anim"; st.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}"; document.head.append(st); });
  await sleep(1500);
  await measure("CSS animations off");
  await gm.evaluate(() => document.getElementById("probe-no-anim")?.remove());

  // Foundry's canvas ticker off (the board under the stage)
  await gm.evaluate(() => canvas.app.ticker.stop());
  await sleep(1500);
  await measure("Foundry's canvas ticker stopped");
  await profile("Foundry's ticker stopped");
  await gm.evaluate(() => canvas.app.ticker.start());
} catch (err) {
  console.log("could not finish:", err.message);
} finally {
  await gm.evaluate(() => game.settings.set("stagecraft", "tier", "auto")).catch(() => {});
  await browser.close();
}
