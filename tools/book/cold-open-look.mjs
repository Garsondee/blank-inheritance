#!/usr/bin/env node
/**
 * The cold open's Intro as the GM sees it, in the playtest rig (port 30100): opens the Book on the cold open, counts its
 * read-aloud blocks and its running time, and photographs the Intro, scrolled through. Run `node tools/book/push-rig.mjs`
 * first. Headless, on SwiftShader.
 *
 *   node tools/book/cold-open-look.mjs [--out reviews/...]
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { puppeteer, joinFoundry, sleep } from "../playtest/browser/chrome.mjs";
import { CHROME, REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const URL = opt("url", "http://localhost:30100");
const OUT = path.resolve(REPO, opt("out", "reviews/feedback-2026-11-28-book-test/cold-open-read-aloud"));
const MOD = "/modules/blank-inheritance/scripts";
const VIEW = { width: 2560, height: 1271 };
await mkdir(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", defaultViewport: null, args: ["--hide-scrollbars", "--force-device-scale-factor=1", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--window-size=${VIEW.width},${VIEW.height}`] });
const out = {};
try {
  const page = await browser.newPage();
  await page.setViewport(VIEW);
  page.on("pageerror", (err) => console.log("page error:", err.message));
  await joinFoundry(page, "Gamemaster", { url: URL });
  await sleep(3000);
  await page.evaluate(async (mod) => {
    const m = await import(`${mod}/foundry/book.mjs`);
    const { emptyBookState } = await import(`${mod}/core/book/state.mjs`);
    await m.updateBook(() => ({ ...emptyBookState(), episode: "b1c1e1" }));
    await m.openBook("b1c1e1", "b1c1e1-cold-open-first-light");
  }, MOD);
  await page.waitForSelector("#bi-book", { timeout: 30000 });
  await sleep(2000);
  Object.assign(out, await page.evaluate(() => {
    const b = document.querySelector("#bi-book .bi-book");
    const reads = [...b.querySelectorAll(".bi-book__read:not(.bi-lever__read) p")].map((e) => e.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
    return {
      title: b.querySelector(".bi-book__titlekey")?.textContent.replace(/\s+/g, " ").trim() ?? null,
      runtime: b.querySelector(".bi-book__runtime")?.textContent.trim() ?? null,
      meta: b.querySelector(".bi-book__meta")?.textContent.replace(/\s+/g, " ").trim() ?? null,
      reads: reads.length,
      first: reads[0]?.slice(0, 80) ?? null,
      last: reads.at(-1)?.slice(0, 100) ?? null,
      descent: reads.some((r) => r.startsWith("Then the one in the horsehide coat leaves the others on the rim")),
      scroll: { top: b.scrollTop, height: b.scrollHeight, view: b.clientHeight }
    };
  }));
  // the Intro, top to bottom, one screen at a time
  const steps = Math.min(8, Math.ceil(out.scroll.height / Math.max(1, out.scroll.view - 120)));
  for (let i = 0; i < steps; i++) {
    await page.evaluate((y) => { document.querySelector("#bi-book .bi-book").scrollTop = y; }, i * (out.scroll.view - 120));
    await sleep(500);
    await page.screenshot({ path: path.join(OUT, `intro-${String(i + 1).padStart(2, "0")}.png`) });
  }
  out.shots = steps;
  console.log(JSON.stringify(out, null, 2));
} finally {
  await writeFile(path.join(OUT, "results.json"), JSON.stringify(out, null, 2) + "\n");
  await browser.close();
}
