/**
 * The spike gate (plan step 0, design/dynamic-music.md §0): before any of the music engine is built, answers the one
 * real unknown the design names — does Chrome's `decodeAudioData` trim an Ogg Opus file's pre-skip silence correctly,
 * so a decoded stem starts at its true first sample and its length matches its authored bar count exactly? Both are
 * empirical, not spec guarantees; `AudioBufferSourceNode#start(when)`'s own sample-accuracy is a Web Audio guarantee
 * and is not re-tested here. See spike.html for the checks themselves.
 *
 *   node tools/music-lab/spike-check.mjs
 *
 * Needs the two test stems already encoded (spike/*.opus, spike/*.flac) — see the header of spike.html for how they
 * were made (ffmpeg from audio/in-tray/music/modular_music/, never that in-tray source itself).
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4196;
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    if ((m.location()?.url ?? "").includes("favicon")) return;   // the bare page has none; not a real failure
    errors.push(m.text());
  });

  await page.goto(`http://127.0.0.1:${PORT}/tools/music-lab/spike.html`, { waitUntil: "networkidle0" });
  for (let i = 0; i < 100; i++) {
    const done = await page.evaluate(() => document.getElementById("out")?.dataset.done === "1");
    if (done) break;
    await sleep(100);
  }
  const result = await page.evaluate(() => window.__spikeResult ?? null);

  if (!result) {
    console.log("FAIL  the page never finished — see errors below");
    console.log(errors.join("\n"));
    process.exitCode = 1;
  } else if (result.error) {
    console.log("FAIL  the page threw:", result.error);
    process.exitCode = 1;
  } else {
    for (const c of result.checks) console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.name}  ${c.detail}`);
    const failed = result.checks.filter((c) => !c.ok).length;
    console.log(`${result.checks.length - failed}/${result.checks.length} passed`);
    if (errors.length) { console.log("console errors:", errors.join(" | ")); process.exitCode = 1; }
    else process.exitCode = failed ? 1 : 0;
  }
} finally {
  await browser.close();
  server.kill();
}
