/**
 * What a GM's stage draws at rest, as her machine would draw it (the 3D renderer, forced on this test browser's own client
 * setting, since a software GPU would otherwise get the flat stage), in the playtest rig on SwiftShader. Made for her report of
 * 1 Dec ("FPS dropped below 20. Something we've done recently caused this massive performance loss").
 *
 * Counts, over a quiet stretch: the frames the stage drew (WebGL clears of its canvas), the draw calls, the draw calls per frame,
 * how often the stage was woken from its 20-a-second idle (Stagecraft's pace), and how busy the main thread was. With
 * --bundle=<commit> the rig's copy of Stagecraft (dist, styles, lang) is first taken from that commit, for a bisection; the
 * working tree is never touched, and the rig is put back to the working tree's copy afterwards.
 *
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/rest-census.mjs [--bundle=<commit>] [--tier=high|low|flat] [--scene=<name part>]
 *
 * Relative numbers only. Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RIG = path.join(REPO, "tools", "playtest", "foundry-data", "Data", "modules", "stagecraft");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const TIER = args.get("tier") ?? "high";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The rig's Stagecraft from a commit: its built bundle, styles and words (git show, file by file). */
function rigFrom(commit) {
  const files = execFileSync("git", ["ls-tree", "-r", "--name-only", commit, "module/stagecraft/dist", "module/stagecraft/styles", "module/stagecraft/lang", "module/stagecraft/module.json"], { cwd: REPO, encoding: "utf8" }).split("\n").filter(Boolean);
  for (const f of files) {
    const out = path.join(RIG, path.relative("module/stagecraft", f));
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, execFileSync("git", ["show", `${commit}:${f}`], { cwd: REPO, maxBuffer: 64 * 1024 * 1024 }));
  }
}
function rigFromTree() {
  for (const d of ["dist", "styles", "lang"]) cpSync(path.join(REPO, "module", "stagecraft", d), path.join(RIG, d), { recursive: true });
  cpSync(path.join(REPO, "module", "stagecraft", "module.json"), path.join(RIG, "module.json"));
}

const bundle = args.get("bundle");
if (bundle) rigFrom(bundle);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const gm = await (await browser.createBrowserContext()).newPage();
const errors = [];
gm.on("pageerror", (e) => errors.push(e.message));
await gm.evaluateOnNewDocument(() => {
  const stats = new Map();
  globalThis.__glStats = stats;
  const idOf = (gl) => { const c = gl.canvas; if (!c.__glid) c.__glid = c.id || (c.parentElement?.id ? `in #${c.parentElement.id}` : "canvas"); return c.__glid; };
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear"]) {
      const orig = P[name]; if (!orig) continue;
      P[name] = function (...a) { const id = idOf(this); const s = stats.get(id) ?? { draws: 0, clears: 0 }; if (name === "clear") s.clears++; else s.draws++; stats.set(id, s); return orig.apply(this, a); };
    }
  }
});
try {
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster")?.value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  const version = await gm.evaluate(async (tier) => { await game.settings.set("stagecraft", "tier", tier); for (const id of ["bi-sound-levels"]) foundry.applications.instances.get(id)?.close?.(); return game.modules.get("stagecraft")?.version; }, TIER);
  const part = args.get("scene") ?? "Intake Medicals";
  const scene = await gm.evaluate(async (part) => { const s = game.scenes.find((x) => x.flags?.stagecraft?.stage && x.name.includes(part)); await s.view(); return s.name; }, part);
  await gm.waitForSelector("#stagecraft-stage canvas", { timeout: 60000 });
  await gm.mouse.move(5, 450);
  await sleep(20000);
  const quiet = () => gm.evaluate(async () => {
    const snap = () => new Map([...globalThis.__glStats].map(([k, v]) => [k, { ...v }]));
    let busy = 0; const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) busy += e.duration; });
    try { obs.observe({ entryTypes: ["longtask"] }); } catch { /* none */ }
    const t0 = performance.now(); const a = snap();
    await new Promise((r) => setTimeout(r, 10000));
    const b = snap(); const s = (performance.now() - t0) / 1000; obs.disconnect();
    const out = {};
    for (const [k, v] of b) { const p = a.get(k) ?? { draws: 0, clears: 0 }; const frames = (v.clears - p.clears) / s; const draws = (v.draws - p.draws) / s; if (frames || draws) out[k] = { clearsPerS: +frames.toFixed(1), drawsPerS: +draws.toFixed(0), drawsPerClear: frames ? +(draws / frames).toFixed(0) : null }; }
    return { gl: out, longTaskMs: Math.round(busy), seconds: +s.toFixed(1) };
  });

  const extra = () => gm.evaluate(() => ({ diceCards: document.querySelectorAll(".stagecraft-dice-results > *").length, luck: !!document.getElementById("stagecraft-luck"), ticker: canvas?.app?.ticker?.started ?? null, anims: document.getAnimations().length }));
  const m = await quiet();
  const rest = { ...m, ...(await extra()) };
  // a real roll, as a player's would come: its dice thrown on the stage, its result card up, then gone
  await gm.evaluate(async () => { const r = await new Roll("1d20 + 2d6").evaluate(); await r.toMessage({ flavor: "rest-census" }); return null; });
  await sleep(25000);
  const afterRoll = { ...(await quiet()), ...(await extra()) };
  // a Luck wheel up and put away again
  await gm.evaluate(async () => { const p = game.users.find((u) => !u.isGM); game.modules.get("stagecraft").api.luck.start(p?.id ?? game.user.id, "rest-census"); return null; });
  await sleep(6000);
  const wheelUp = await extra();
  await gm.evaluate(() => { game.modules.get("stagecraft").api.luck.close(); return null; });
  await sleep(12000);
  const afterLuck = { ...(await quiet()), ...(await extra()) };
  console.log(JSON.stringify({ bundle: bundle ?? "working tree", tier: TIER, scene, rest, afterRoll, wheelUp, afterLuck, errors: errors.slice(0, 3) }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ bundle: bundle ?? "working tree", error: e.message }));
} finally {
  await gm.evaluate(() => game.settings.set("stagecraft", "tier", "auto")).catch(() => {});
  await browser.close();
  if (bundle) rigFromTree();
}
