/**
 * A live check of the Music Lab (lab.html): the real engine (core/music-score.mjs, core/music-transport.mjs), the
 * real analysis data, real decoded audio, driven in headless Chrome the same way every other Stagecraft bench check
 * is. Proves the step ladder, the presence/ownership gate and the held-card boost all work through the actual page,
 * not just in the pure unit tests.
 *
 *   node tools/music-lab/lab-check.mjs
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4198;
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: "new",
  args: ["--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader"]
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (m) => { if (m.type() === "error" && !(m.location()?.url ?? "").includes("favicon")) errors.push(m.text()); });

  await page.goto(`http://127.0.0.1:${PORT}/tools/music-lab/lab.html`, { waitUntil: "networkidle0" });
  for (let i = 0; i < 100; i++) { if (await page.evaluate(() => !!window.__lab)) break; await sleep(100); }
  const stemCount = await page.evaluate(() => document.querySelectorAll("[data-present]").length);
  check("the page loads a set and lists its loop stems", stemCount > 0, `${stemCount} stems`);

  await page.click("#playBtn");
  await sleep(500);
  const playing = await page.evaluate(() => document.getElementById("playBtn").textContent.includes("Stop"));
  check("Start begins playback", playing);

  const hushOn = await page.evaluate(() => Object.values(window.__lab.mix()).filter((v) => v > 0).length);
  check("at Hush, only some stems are audible (the ladder builds, not everything at once)", hushOn > 0 && hushOn < stemCount, `${hushOn}/${stemCount}`);

  await page.click('[data-step="full"]');
  await sleep(300);
  const fullOn = await page.evaluate(() => Object.values(window.__lab.mix()).filter((v) => v > 0).length);
  check("at Full, every stem in the ladder is audible", fullOn === stemCount, `${fullOn}/${stemCount}`);

  const firstFile = await page.evaluate(() => document.querySelector("[data-present]").dataset.present);
  await page.evaluate((f) => {
    const cb = document.querySelector(`[data-present="${CSS.escape(f)}"]`);
    cb.checked = false;
    cb.dispatchEvent(new Event("change"));
  }, firstFile);
  await sleep(300);
  const afterUncheck = await page.evaluate((f) => window.__lab.mix()[f], firstFile);
  check("unchecking a stem's presence silences it even while its step is on", afterUncheck === 0, `level ${afterUncheck}`);

  await page.evaluate((f) => {
    const cb = document.querySelector(`[data-present="${CSS.escape(f)}"]`);
    cb.checked = true;
    cb.dispatchEvent(new Event("change"));
    const radio = document.querySelector(`[data-held="${CSS.escape(f)}"]`);
    radio.checked = true;
    radio.dispatchEvent(new Event("change"));
  }, firstFile);
  await sleep(300);
  const held = await page.evaluate((f) => window.__lab.mix()[f], firstFile);
  check("holding a stem boosts it above its plain level 1", held > 1, `level ${held.toFixed(3)}`);

  check("no page errors the whole time", errors.length === 0, errors.slice(0, 3).join(" | "));
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
