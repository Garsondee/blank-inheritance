// Pass 3 bench proof for the cold open's stage (scene geometry, D117): the proposed stage served to the bench in place of
// stages.json, six cards at their marks, then the gnoll's walk down to the bead. SwiftShader only (no graphics card).
// Usage: node first-light-proof.mjs <repo root> <out dir>
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const [repo, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const { chromeArgs } = await import("file:///" + path.join(repo, "tools", "stagecraft", "bench", "kit.mjs").replace(/\\/g, "/"));
const PORT = 4197, W = 1920, H = 1080, ID = "b1c1e1-cold-open-first-light";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const stages = JSON.parse(readFileSync(path.join(repo, "module", "blank-inheritance", "stagecraft", "stages.json"), "utf8"));
stages.stages = { [ID]: stages.stages[ID] };
const served = JSON.stringify(stages);

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
try {
  const p = await browser.newPage();
  await p.setRequestInterception(true);
  const shapes = { hyuck: "shape-huge-stooped", rupiah: "shape-tall", shucks: "shape-very-thin", anabala: "shape-very-small" };
  const art = Object.fromEntries(Object.entries(shapes).map(([k, f]) => [k, readFileSync(path.join(repo, "module", "blank-inheritance", "assets", "stage", `${f}.webp`))]));
  p.on("request", (r) => {
    if (r.url().includes("/stagecraft/stages.json")) return r.respond({ status: 200, contentType: "application/json", body: served });
    const k = Object.keys(art).find((key) => r.url().endsWith(`/assets/stage/${key}.webp`));
    return k ? r.respond({ status: 200, contentType: "image/webp", body: art[k] }) : r.continue();
  });
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("page:", m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/index.html?stage=${ID}&party=0`);
  await p.waitForFunction(() => window.bench?.ready === true, { timeout: 60000 });
  await sleep(6000);
  await p.screenshot({ path: path.join(out, "1-at-rest.png") });
  console.log("cards:", JSON.stringify(await p.evaluate(() => window.bench.cards().map((c) => c.id))));
  await p.evaluate(() => window.bench.moment("the-gnoll-goes-down"));
  await sleep(9000);
  await p.screenshot({ path: path.join(out, "2-gnoll-at-the-bead.png") });
} finally {
  await browser.close();
  server.kill();
}
