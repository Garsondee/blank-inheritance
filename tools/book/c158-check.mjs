#!/usr/bin/env node
/**
 * The GM Book after Ingram's first live test (C158, 28 November 2026), proved in a real Foundry: the playtest rig (port 30100)
 * by default, or another with --url. Run `node tools/book/push-rig.mjs` first, so the rig has this tree's Book.
 *
 *   node tools/book/c158-check.mjs [--url http://localhost:30100] [--out reviews/feedback-2026-11-28-book-test/after]
 *
 * Joins as Gamemaster in a headless Chrome on SwiftShader (the CPU, never her GPU), at her window's 2560 x 1271, opens the cold
 * open, and checks, with a picture of each:
 *   1-2  the tabs say Intro, Main and Outro, with no numbered circles or counts;
 *   3    the words are drawn at 0.9 when they say 100%;
 *   4    the bold labels (If they, a person's facts) carry no shadow, and what font weight they are drawn at;
 *   5    one scroll: nothing in the Book scrolls but the Book itself;
 *   6-7  with the page scrolled down, each of Stage, Episode, Bring on, Trackers, Record and Notes opens a window on screen;
 *   8    a tick leaves Lately alone;
 *   9    the founders, played by players, have no attitude dial;
 *   10   the Map, and the way back; closing the live scene takes the table to the next page.
 * It changes the rig's world (the Book's state, the viewed and active scene); the rig is the place for that.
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
const OUT = path.resolve(REPO, opt("out", "reviews/feedback-2026-11-28-book-test/after"));
const VIEW = { width: Number(opt("width", 2560)), height: Number(opt("height", 1271)) };
const COLD_OPEN = "b1c1e1-cold-open-first-light";

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  defaultViewport: null,
  args: ["--hide-scrollbars", "--force-device-scale-factor=1", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--window-size=${VIEW.width},${VIEW.height}`]
});
const page = await browser.newPage();
await page.setViewport(VIEW);
page.on("pageerror", (err) => console.log("page error:", err.message));
const shot = async (name, clip = null) => {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, ...(clip ? { clip } : {}) });
  return file;
};
const settle = (ms = 700) => sleep(ms);
const book = (fn, ...a) => page.evaluate(fn, ...a);
const press = async (sel) => {
  const ok = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel);
  if (!ok) throw new Error(`nothing to press: ${sel}`);
};

try {
  await joinFoundry(page, "Gamemaster", { url: URL });
  await settle(3000);
  // a clean Book, so each run starts from the same place (the rig is the place for that): nothing closed, nothing ticked
  await book(async () => {
    const m = await import("/modules/blank-inheritance/scripts/foundry/book.mjs");
    const { emptyBookState } = await import("/modules/blank-inheritance/scripts/core/book/state.mjs");
    await m.updateBook(() => ({ ...emptyBookState(), episode: "b1c1e1" }));
  });
  await settle(1000);
  // the Book open on the cold open, on its Intro, the page at the top
  await book(async (id) => {
    const m = await import("/modules/blank-inheritance/scripts/foundry/book.mjs");
    await m.openBook("b1c1e1", id);
    const app = m.getBook();
    if (!app.isOpen) app.setOpen(true);
  }, COLD_OPEN);
  await settle(1500);

  // 1-2: the tabs
  const tabs = await book(() => [...document.querySelectorAll("#bi-book .bi-book__tab")].map((t) => ({ text: t.textContent.trim(), circles: t.querySelectorAll("span").length })));
  check("the tabs say Intro, Main and Outro", tabs.map((t) => t.text).join("|") === "Intro|Main|Outro", tabs.map((t) => t.text).join(", "));
  check("no numbered circle or count on a tab", tabs.every((t) => t.circles === 0));
  const tabsBox = await book(() => {
    const r = document.querySelector("#bi-book .bi-book__tabs").getBoundingClientRect();
    return { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16 };
  });
  await shot("01-tabs", tabsBox);

  // 3: the size
  const zoom = await book(() => ({ label: document.querySelector("#bi-book .bi-book__textsize-now")?.textContent.trim(), zoom: getComputedStyle(document.body).getPropertyValue("--bi-book-zoom").trim() }));
  check("100% is drawn at 0.9", zoom.label === "100%" && Number(zoom.zoom) === 0.9, `${zoom.label}, zoom ${zoom.zoom}`);
  await shot("02-intro");

  // 5: one scroll
  const scrollers = () =>
    book(() =>
      [...document.querySelectorAll("#bi-book *")]
        .filter((el) => {
          const s = getComputedStyle(el);
          return /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 40;
        })
        .map((el) => el.className.split(" ")[0])
    );
  const one = await scrollers();
  check("one scroll in the Book", one.length === 1 && one[0] === "bi-book", one.join(", ") || "none scrolls");

  // 6-7: each drawer, from a scrolled page, on each tab
  for (const part of ["open", "play", "land"]) {
  await press(`#bi-book [data-action="part"][data-part="${part}"]`);
  await settle(700);
  for (const drawer of ["stage", "episode", "people", "trackers", "record", "notes"]) {
    await book(() => {
      const b = document.querySelector("#bi-book .bi-book");
      b.scrollTop = b.scrollHeight;
    });
    await settle(300);
    await press(`#bi-book [data-action="drawer"][data-drawer="${drawer}"]`);
    await settle(900);
    const seen = await book(() => {
      const w = document.querySelector("#bi-book .bi-book__window");
      if (!w) return null;
      const r = w.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), height: Math.round(r.height), onScreen: r.height > 40 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth };
    });
    check(`${part} tab, ${drawer}: pressed on a scrolled page, its window is on screen`, seen?.onScreen, seen ? `top ${seen.top}, height ${seen.height}, left ${seen.left}` : "no window");
    await shot(`03-${part}-drawer-${drawer}`);
    const twoScrolls = await scrollers();
    check(`${part} tab, ${drawer}: still one scroll in the page (the window scrolls by itself only if it must)`, twoScrolls.filter((c) => c !== "bi-book__window").length <= 1, twoScrolls.join(", "));
    await press(`#bi-book [data-action="drawer"][data-drawer="${drawer}"]`);
    await settle(600);
  }
  }

  // 4: the bold labels, on Main and on a person's card
  await press('#bi-book [data-action="part"][data-part="play"]');
  await settle(900);
  const labels = await book(() =>
    [...document.querySelectorAll("#bi-book .bi-book__ifthey dt, #bi-book .bi-person__facts dt")].slice(0, 4).map((el) => {
      const s = getComputedStyle(el);
      const before = getComputedStyle(el, "::before");
      return { text: el.textContent.trim().slice(0, 24), shadow: s.textShadow, beforeShadow: before.textShadow, weight: s.fontWeight, family: s.fontFamily.split(",")[0], synthesis: s.fontSynthesis, stroke: s.webkitTextStroke ?? s.getPropertyValue("-webkit-text-stroke-width") };
    })
  );
  for (const l of labels) check(`no shadow on the label "${l.text}"`, l.shadow === "none" && (l.beforeShadow === "none" || !l.beforeShadow), `shadow ${l.shadow}; weight ${l.weight}; ${l.family}; synthesis ${l.synthesis}`);
  const ifThey = await book(() => {
    const el = document.querySelector("#bi-book .bi-book__ifthey");
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 500) };
  });
  await settle(300);
  if (ifThey) await shot("04-if-they", ifThey);
  await shot("05-main");

  // 9: the founders' cards
  const founders = await book(() =>
    [...document.querySelectorAll("#bi-book .bi-person")].map((card) => ({ name: card.querySelector(".bi-person__name")?.textContent.trim(), dial: !!card.querySelector(".bi-dial"), played: card.querySelector(".bi-person__played")?.textContent.trim() ?? null }))
  );
  for (const f of founders.filter((x) => /Hyuck|Rupiah|Shucks|Anabala/.test(x.name ?? ""))) check(`${f.name}: no attitude dial, played by a player`, !f.dial && /Played by/.test(f.played ?? ""), f.played ?? "no line");
  const hyuckCard = await book(() => {
    const el = [...document.querySelectorAll("#bi-book .bi-person")].find((c) => /Hyuck/.test(c.textContent));
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 600) };
  });
  await settle(300);
  if (hyuckCard) await shot("06-founder-card", hyuckCard);

  // 8: a tick leaves Lately alone
  await press('#bi-book [data-action="part"][data-part="open"]');
  await settle(700);
  const before = await book(async () => (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().events.length);
  await press('#bi-book .bi-book__say [data-action="tick"]').catch(async () => page.click('#bi-book [data-action="tick"]'));
  await settle(900);
  const after = await book(async () => {
    const st = (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState();
    return { n: st.events.length, last: st.events.at(-1)?.text ?? null, ticks: Object.keys(st.ticks ?? {}).length };
  });
  check("a tick is kept, and Lately is not told of it", after.ticks > 0 && after.n === before && !/Ticked/.test(after.last ?? ""), `events ${before} → ${after.n}`);

  // 10: live on the cold open, the Map, and the way back
  const backdropId = await book(async (id) => {
    const ok = game.scenes.find((s) => s.getFlag("blank-inheritance", "briefRef") === id || s.getFlag("blank-inheritance", "sourceId") === id);
    return ok?.id ?? null;
  }, COLD_OPEN);
  check("the cold open has its own scene in the rig", Boolean(backdropId));
  await book(async () => {
    const m = await import("/modules/blank-inheritance/scripts/foundry/book.mjs");
    const live = m.bookState().live;
    return live;
  });
  // Go live (two presses), if the cold open is not live already
  const isLive = async () => book(async (id) => (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live === id, COLD_OPEN);
  if (!(await isLive())) {
    await press('#bi-book [data-action="goLive"]');
    await settle(400);
    await press('#bi-book [data-action="goLive"]');
    // Go live goes through the curtain now (about 11.5 s off the first scene): wait for the move, not a fixed time
    await page.waitForFunction(async (id) => (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live === id, { timeout: 90000, polling: 1000 }, COLD_OPEN).catch(() => {});
    await settle(1500);
  }
  check("the cold open is live", await isLive());
  await press('#bi-book [data-action="locations"]');
  await settle(6000);
  const away = await book(() => ({ scene: canvas?.scene?.name, back: !!document.querySelector("#bi-book .bi-book__back"), label: document.querySelector("#bi-book .bi-book__back")?.textContent.trim() }));
  check("on the map, the Book offers the way back", away.back, `${away.scene}: ${away.label ?? "no key"}`);
  await shot("07-on-the-map");
  if (away.back) {
    await press("#bi-book .bi-book__back");
    await settle(5000);
    const home = await book(() => ({ id: canvas?.scene?.id, back: !!document.querySelector("#bi-book .bi-book__back") }));
    check("the way back returns to the cold open's scene, and the key goes", home.id === backdropId && !home.back, `viewing ${home.id}`);
    await shot("08-back");
  }
  // close the live scene: the table goes to the next page
  await press('#bi-book [data-action="part"][data-part="land"]');
  await settle(800);
  const keys = await book(() => [...document.querySelectorAll('#bi-book [data-action="closeScene"]')].map((b) => ({ then: b.dataset.then, text: b.textContent.trim() })));
  check("two closing keys: read the next page, or go live on it", keys.some((k) => k.then === "read") && keys.some((k) => k.then === "live"), keys.map((k) => k.text).join(" | "));
  await press('#bi-book [data-action="closeScene"][data-then="live"]');
  await settle(500);
  const armed = await book(() => document.querySelector('#bi-book [data-action="closeScene"][data-then="live"]')?.textContent.trim());
  check("Close the scene says it will take the table on", /then activate/.test(armed ?? ""), armed ?? "");
  await shot("09-close-armed");
  await press('#bi-book [data-action="closeScene"][data-then="live"]');
  await page.waitForFunction(async (id) => { const m = await import("/modules/blank-inheritance/scripts/foundry/book.mjs"); const l = m.bookState().live; return l && l !== id; }, { timeout: 90000, polling: 1000 }, COLD_OPEN).catch(() => {});
  await settle(2000);
  const moved = await book(async () => {
    const st = (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState();
    return { live: st.live, reading: st.reading, active: game.scenes.active?.name };
  });
  check("closing the cold open took the table to the next page", moved.live && moved.live !== COLD_OPEN && moved.live === moved.reading, `live ${moved.live}, active scene ${moved.active}`);
  await shot("10-after-close");
} catch (err) {
  check("the run finished", false, err.message);
  await shot("99-error").catch(() => {});
} finally {
  await writeFile(path.join(OUT, "results.json"), JSON.stringify(results, null, 2) + "\n");
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} of ${results.length} passed. Pictures in ${path.relative(REPO, OUT)}.`);
  process.exitCode = failed ? 1 : 0;
}
