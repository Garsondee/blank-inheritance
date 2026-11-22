#!/usr/bin/env node
/**
 * The review's own measure, taken again and made fair: how much scrolling it costs to read Episode One's GM material,
 * the old Scene Runner beside the GM Book, in the same Foundry and the same window (her 2560 x 1271).
 *
 *   PT_FOUNDRY_PORT=30100 node tools/book/measure.mjs [--out reviews/gm-book-shots/measure.json]
 *
 * For every scrolling box a GM reads a scene in (the Runner's script, people and kit columns; the Book's Open, Play and
 * Land tabs), two numbers are taken from scrollHeight / clientHeight:
 *   pages   the whole of it, in screens (a box that fits counts as one);
 *   scroll  the screens you have to scroll past to see all of it (pages minus one, never below zero).
 * The Runner is measured as it ships (compact), with "show every beat in full" on, and as the review found it (show-all
 * at 24% width). The Book at its Comfortable and Wide sizes, every card closed (its default). The old briefs and Runner
 * are untouched on this branch, so both run on the same build.
 */

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";
import { readBook } from "./build.mjs";

// The Runner half of this measure has nothing to measure since the Scene Runner was retired (bd bi-jrj); its result is
// kept in reviews/gm-book-shots/measure.json, which the review's report cites.
if (!process.env.BI_RUN_RETIRED_RUNNER_TOOL) {
  console.error("measure.mjs compared the retired Scene Runner with the GM Book; its result is kept in reviews/gm-book-shots/measure.json.");
  process.exit(2);
}

const out = path.resolve(REPO, process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "reviews/gm-book-shots/measure.json");
const EP1 = "episode-c1e1-mothers-maiden-name";
const BRIEFS = ["from-up-here", "the-road-in", "intake-medicals", "assembly", "school-first-period", "kit-issue", "school-second-period", "the-errand", "the-tram-back", "canteen", "the-walk-down", "flood-tunnel"].map((s) => `episode-c1e1--${s}`);
const RUNNER_MODES = { runnerCompact: { folds: {}, width: 0 }, runnerShowAll: { folds: { detail: true }, width: 0 }, runnerAsFound: { folds: { detail: true }, width: 0.2424 } };
// the Book at its usual width, and drawn wide (half the window) with the grip on its edge
const BOOK_SIZES = { comfortable: 0, wide: 0.5 };

const { books } = await readBook();
const scenes = books.find((b) => b.episode.id === "c1e1").scenes.map((s) => s.id);
const r1 = (n) => Math.round(n * 10) / 10;
const measureOf = (ratios) => ({ pages: r1(ratios.reduce((n, r) => n + Math.max(1, r), 0)), scroll: r1(ratios.reduce((n, r) => n + Math.max(0, r - 1), 0)), boxes: ratios.map(r1) });

const browser = await launchChrome();
const result = { window: "2560 x 1271", runner: {}, book: {} };
try {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 2560, height: 1271 });
  await joinFoundry(page, "Gamemaster");
  await sleep(12000);

  // Every scrolling box in the Runner's drawer that is tall enough to read in, outermost only.
  const runnerRatios = async () =>
    page.evaluate(() => {
      const scrolls = (el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.clientHeight > 200;
      const boxes = [...document.querySelectorAll("#bi-scene-runner *")].filter(scrolls);
      const outer = boxes.filter((el) => !boxes.some((o) => o !== el && o.contains(el)));
      return outer.map((el) => el.scrollHeight / el.clientHeight);
    });
  await page.evaluate(async () => {
    const b = foundry.applications.instances.get("bi-book");
    if (b?.isOpen) b.setOpen(false);
  });
  for (const [mode, { folds, width }] of Object.entries(RUNNER_MODES)) {
    result.runner[mode] = {};
    await page.evaluate(async (f, w) => {
      await game.settings.set("blank-inheritance", "runnerFolds", f);
      await game.settings.set("blank-inheritance", "runnerWidth", w);
    }, folds, width);
    for (const brief of BRIEFS) {
      await page.evaluate(async (ep, b) => game.modules.get("blank-inheritance").api.openSceneRunner(ep, b), EP1, brief);
      await sleep(1800);
      result.runner[mode][brief] = measureOf(await runnerRatios());
    }
  }
  await page.evaluate(async () => {
    await game.settings.set("blank-inheritance", "runnerFolds", {});
    await game.settings.set("blank-inheritance", "runnerWidth", 0);
    const { unmountSceneRunner } = await import("/modules/blank-inheritance/scripts/foundry/scene-runner.mjs");
    unmountSceneRunner();
  });

  // The GM Book: each of the three tabs, every card closed, at each size.
  await page.evaluate(async () => {
    await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
  });
  for (const [size, share] of Object.entries(BOOK_SIZES)) {
    result.book[size] = {};
    await page.evaluate(async (s) => game.settings.set("blank-inheritance", "bookWidth", Math.round(window.innerWidth * s)), share);
    for (const scene of scenes) {
      await page.evaluate(async (s) => game.modules.get("blank-inheritance").api.openBook("c1e1", s), scene);
      await sleep(1500);
      const ratios = [];
      for (const part of ["open", "play", "land"]) {
        await page.evaluate((p) => document.querySelector(`#bi-book [data-action='part'][data-part='${p}']`)?.click(), part);
        await sleep(900);
        ratios.push(await page.evaluate(() => {
          const body = document.querySelector("#bi-book .bi-book__body");
          return body ? body.scrollHeight / body.clientHeight : 1;
        }));
      }
      result.book[size][scene] = measureOf(ratios);
    }
  }
  await page.evaluate(async () => game.settings.set("blank-inheritance", "bookWidth", 0));
} finally {
  await browser.close();
}

const total = (o) => ({ pages: r1(Object.values(o).reduce((n, v) => n + v.pages, 0)), scroll: r1(Object.values(o).reduce((n, v) => n + v.scroll, 0)) });
result.totals = {
  ...Object.fromEntries(Object.entries(result.runner).map(([k, v]) => [k, total(v)])),
  ...Object.fromEntries(Object.entries(result.book).map(([k, v]) => [`book-${k}`, total(v)]))
};
await writeFile(out, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result.totals));
