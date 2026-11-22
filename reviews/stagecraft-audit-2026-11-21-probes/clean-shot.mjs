// Two high-tier pictures of the same stage: furniture hidden (a clean backdrop) and the GM strips open (as they are today).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const out = process.argv[2];
const stage = process.argv[3] ?? "e1-flood-tunnel";
const W = 2560, H = 1271;
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
  args: ["--hide-scrollbars", `--window-size=${W},${H}`, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"]
});
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${process.env.BENCH_PORT ?? 4197}/tools/stagecraft/bench/host.html?stage=${stage}&tier=high&fresh=1`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.bench?.ready === true, { timeout: 240000 });
await page.evaluate(() => window.host.stage.setCalm?.(true));
await sleep(5000);
await page.addStyleTag({ content: "#seat{display:none!important}" });
// current, open
await page.click(".stagecraft-gm-toggle");
await sleep(2500);
await page.screenshot({ path: path.join(out, "current-open.png") });
// clean: every piece of furniture hidden
await page.addStyleTag({ content: ".stagecraft-top-row,.stagecraft-bar,.stagecraft-wings,.stagecraft-ghosts,.stagecraft-health{display:none!important}" });
await sleep(2500);
await page.screenshot({ path: path.join(out, "clean.png") });
await browser.close();
console.log("done");
