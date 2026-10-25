#!/usr/bin/env node
/**
 * The review's own measure, taken again: how many screens of scrolling it costs to read Episode One's GM material,
 * the old Scene Runner beside the GM Book, in the same Foundry and the same window (her 2560 x 1271).
 *
 *   PT_FOUNDRY_PORT=30101 node tools/book/measure.mjs [--out reviews/gm-book-shots/measure.json]
 *
 * A "screen" is the scrolling box's own visible height: scrollHeight / clientHeight, summed over a scene's parts.
 * The Runner is measured as it ships (compact) and as the review found it ("show every beat in full"); the Book over
 * its three tabs with every card closed, its default. The old briefs and Runner are untouched on this branch, so both
 * run on the same build.
 */

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";
import { readBook } from "./build.mjs";

const out = path.resolve(REPO, process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "reviews/gm-book-shots/measure.json");
const EP1 = "episode-c1e1-mothers-maiden-name";
const BRIEFS = ["from-up-here", "the-road-in", "intake-medicals", "assembly", "school-first-period", "kit-issue", "school-second-period", "the-errand", "the-tram-back", "canteen", "the-walk-down", "flood-tunnel"].map((s) => `episode-c1e1--${s}`);

const { books } = await readBook();
const scenes = books.find((b) => b.episode.id === "c1e1").scenes.map((s) => s.id);

const browser = await launchChrome();
const result = { window: "2560 x 1271", runnerCompact: {}, runnerShowAll: {}, book: {} };
try {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 2560, height: 1271 });
  await joinFoundry(page, "Gamemaster");
  await sleep(12000);

  // The old Scene Runner: the tallest scrolling box inside the drawer is its script column.
  const runnerScreens = async () =>
    page.evaluate(() => {
      const boxes = [...document.querySelectorAll("#bi-scene-runner *")].filter((el) => el.clientHeight > 200 && el.scrollHeight > el.clientHeight - 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY));
      const box = boxes.sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
      return box ? Math.round((box.scrollHeight / box.clientHeight) * 10) / 10 : null;
    });
  await page.evaluate(async () => {
    const b = foundry.applications.instances.get("bi-book");
    if (b?.isOpen) b.setOpen(false);
  });
  for (const [mode, folds] of [["runnerCompact", {}], ["runnerShowAll", { detail: true }]]) {
    await page.evaluate(async (f) => {
      await game.settings.set("blank-inheritance", "runnerFolds", f);
      await game.settings.set("blank-inheritance", "runnerWidth", 0);
    }, folds);
    for (const brief of BRIEFS) {
      await page.evaluate(async (ep, b) => game.modules.get("blank-inheritance").api.openSceneRunner(ep, b), EP1, brief);
      await sleep(1800);
      result[mode][brief] = await runnerScreens();
    }
  }
  await page.evaluate(async () => {
    await game.settings.set("blank-inheritance", "runnerFolds", {});
    const { unmountSceneRunner } = await import("/modules/blank-inheritance/scripts/foundry/scene-runner.mjs");
    unmountSceneRunner();
  });

  // The GM Book: each of the three tabs, every card closed.
  await page.evaluate(async () => {
    await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
    await game.settings.set("blank-inheritance", "bookSize", "comfortable");
  });
  for (const scene of scenes) {
    await page.evaluate(async (s) => game.modules.get("blank-inheritance").api.openBook("c1e1", s), scene);
    await sleep(1500);
    const parts = {};
    for (const part of ["open", "play", "land"]) {
      await page.evaluate((p) => document.querySelector(`#bi-book [data-action='part'][data-part='${p}']`)?.click(), part);
      await sleep(900);
      parts[part] = await page.evaluate(() => {
        const body = document.querySelector("#bi-book .bi-book__body");
        return body ? Math.round((body.scrollHeight / body.clientHeight) * 10) / 10 : null;
      });
    }
    result.book[scene] = parts;
  }
} finally {
  await browser.close();
}

const sum = (o) => Math.round(Object.values(o).reduce((n, v) => n + (typeof v === "number" ? v : Object.values(v).reduce((m, x) => m + (x ?? 0), 0)), 0) * 10) / 10;
result.totals = { runnerCompact: sum(result.runnerCompact), runnerShowAll: sum(result.runnerShowAll), book: sum(result.book) };
await writeFile(out, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result.totals));
