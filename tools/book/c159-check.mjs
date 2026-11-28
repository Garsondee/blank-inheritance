#!/usr/bin/env node
/**
 * The GM Book after Ingram's second live test (C159, 28 November 2026), proved in a real Foundry: the playtest rig (port 30100)
 * by default. Run `node tools/book/push-rig.mjs` first.
 *
 *   node tools/book/c159-check.mjs [--url http://localhost:30100] [--out reviews/feedback-2026-11-28-book-test/c159] [--height 1271]
 *
 * Joins as Gamemaster on SwiftShader at her window, from a clean Book, and checks with a picture of each: the title bar and the
 * keys' row; the title key and the scene list (its size, its dividers, Preview and Activate on each row); the Outro's
 * Preview and Activate; the Induction's close leading on; Foundry's Activate moving the Book, and View Scene, a scene of her own
 * and a room's own picture not; green for done; the text size; the day ring outside the story's clock; the boxes' titles; and
 * no "arrival" chip. It changes the rig's world (the Book's state, the active scene); the rig is the place for that.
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
const OUT = path.resolve(REPO, opt("out", "reviews/feedback-2026-11-28-book-test/c159"));
const VIEW = { width: Number(opt("width", 2560)), height: Number(opt("height", 1271)) };
const MOD = "/modules/blank-inheritance/scripts";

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
const shot = (name, clip = null) => page.screenshot({ path: path.join(OUT, `${name}.png`), ...(clip ? { clip } : {}) });
const settle = (ms = 700) => sleep(ms);
const book = (fn, ...a) => page.evaluate(fn, ...a);
const press = async (sel) => {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.click();
    return true;
  }, sel);
  if (!ok) throw new Error(`nothing to press: ${sel}`);
};
const state = () => book(async (mod) => {
  const s = (await import(`${mod}/foundry/book.mjs`)).bookState();
  return { live: s.live, reading: s.reading, episode: s.episode, liveAside: s.liveAside ?? null, ticks: s.ticks };
}, MOD);
const boxOf = (sel, pad = 8) => book((s, p) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.max(0, r.x - p), y: Math.max(0, r.y - p), width: Math.min(innerWidth, r.width + 2 * p), height: Math.min(innerHeight - Math.max(0, r.y - p), r.height + 2 * p) };
}, sel, pad);
const openOn = (episodeId, sceneId) => book(async (mod, ep, id) => {
  const m = await import(`${mod}/foundry/book.mjs`);
  await m.openBook(ep, id);
}, MOD, episodeId, sceneId);
const waitLive = (id) => page.waitForFunction(async (mod, want) => (await import(`${mod}/foundry/book.mjs`)).bookState().live === want, { timeout: 90000, polling: 1000 }, MOD, id).then(() => true, () => false);

try {
  await joinFoundry(page, "Gamemaster", { url: URL });
  await settle(3000);
  // a clean Book on the cold open
  await book(async (mod) => {
    const m = await import(`${mod}/foundry/book.mjs`);
    const { emptyBookState } = await import(`${mod}/core/book/state.mjs`);
    await m.updateBook(() => ({ ...emptyBookState(), episode: "b1c1e1" }));
  }, MOD);
  // a neutral scene active, so that a later Activate of a page's scene is a real change in Foundry
  await book(() => game.scenes.find((s) => !s.getFlag("blank-inheritance", "briefRef") && !s.getFlag("blank-inheritance", "sourceId"))?.activate() ?? game.scenes.find((s) => /Test bed/.test(s.name))?.activate());
  await settle(3000);
  await book(async (mod) => {
    const m = await import(`${mod}/foundry/book.mjs`);
    const { emptyBookState } = await import(`${mod}/core/book/state.mjs`);
    await m.updateBook(() => ({ ...emptyBookState(), episode: "b1c1e1" }));
  }, MOD);
  await settle(800);
  await openOn("b1c1e1", "b1c1e1-cold-open-first-light");
  await settle(1500);

  // 5, 6, 9: the title bar, the keys' row, the size; no "arrival" chip
  const head = await book(() => ({
    bar: document.querySelector("#bi-book .bi-book__episode")?.textContent.trim(),
    runtime: document.querySelector("#bi-book .bi-book__runtime")?.textContent.trim() ?? null,
    sizeOnBar: !!document.querySelector("#bi-book .bi-book__topline .bi-book__textsize, #bi-book .bi-book__topline .bi-book__admin"),
    sizeAfterEdit: (() => {
      const row = document.querySelector("#bi-book .bi-book__toolrow");
      const keys = [...(row?.querySelectorAll("button, .bi-book__corner") ?? [])];
      const edit = keys.findIndex((k) => k.dataset?.action === "editPage");
      const corner = keys.findIndex((k) => k.classList?.contains("bi-book__corner"));
      return corner > edit && edit >= 0;
    })(),
    size: document.querySelector("#bi-book .bi-book__textsize-now")?.textContent.trim(),
    meta: document.querySelector("#bi-book .bi-book__meta")?.textContent.replace(/\s+/g, " ").trim()
  }));
  check("the title bar says where the page is", head.bar === "Book One · Chapter One · Episode One · Cold open", head.bar);
  check("the running time is in the title bar", head.runtime === "5 min", head.runtime ?? "none");
  check("the text size and Admin are off the title bar, after Edit page", !head.sizeOnBar && head.sizeAfterEdit);
  check("the words say 100% (the old 90%)", head.size === "100%", head.size);
  check("no 'arrival' chip", !/arrival/i.test(head.meta ?? ""), head.meta);
  await shot("01-header", await boxOf("#bi-book .bi-book__head", 0));

  // 7: the boxes on Main lead with their words; no bold title on a short card
  await press('#bi-book [data-action="part"][data-part="play"]');
  await settle(900);
  const cards = await book(() => [...document.querySelectorAll("#bi-book .bi-lever")].map((c) => ({ title: !!c.querySelector(".bi-lever__title"), lead: c.querySelector(".bi-lever__lead")?.textContent.trim().slice(0, 40) ?? null })));
  check("the short cards carry no bold title, and lead with their words", cards.length > 0 && cards.every((c) => !c.title && c.lead), cards.map((c) => c.lead).join(" | "));
  await shot("02-main-cards", await boxOf("#bi-book .bi-book__levers", 4));

  // 8: green for done
  const leverTick = '#bi-book .bi-lever [data-action="tick"]';
  await press(leverTick);
  await settle(900);
  const ticked = await book(() => {
    const c = document.querySelector("#bi-book .bi-lever");
    const s = getComputedStyle(c);
    return { ticked: c.classList.contains("is-ticked"), bg: s.backgroundColor, folded: [...c.children].filter((ch) => !ch.matches(".bi-tick, .bi-lever__head")).every((ch) => getComputedStyle(ch).display === "none") };
  });
  check("a ticked card turns green and folds", ticked.ticked && /220, 239, 225|rgb\(220/.test(ticked.bg) && ticked.folded, `${ticked.bg}, folded ${ticked.folded}`);
  await shot("03-ticked-green", await boxOf("#bi-book .bi-book__levers", 4));
  await press(leverTick);
  await settle(900);
  const unticked = await book(() => {
    const c = document.querySelector("#bi-book .bi-lever");
    return { ticked: c.classList.contains("is-ticked"), open: [...c.children].some((ch) => !ch.matches(".bi-tick, .bi-lever__head") && getComputedStyle(ch).display !== "none") };
  });
  check("unticking opens it again", !unticked.ticked && unticked.open);

  // 1: the title key opens the scene list; it fits, scrolls inside itself, and is divided
  await press("#bi-book .bi-book__titlekey");
  await settle(1200);
  const list = await book(() => {
    const w = document.querySelector("#bi-book .bi-book__window");
    if (!w) return null;
    const r = w.getBoundingClientRect();
    return {
      fits: r.bottom <= innerHeight + 1 && r.top >= 0,
      rect: `top ${Math.round(r.top)}, bottom ${Math.round(r.bottom)}, of ${innerHeight}`,
      scrolls: w.scrollHeight > w.clientHeight ? getComputedStyle(w).overflowY : "no need",
      books: [...w.querySelectorAll(".bi-scenes__book")].map((h) => h.textContent.trim()),
      episodes: [...w.querySelectorAll(".bi-scenes__episode")].map((h) => h.textContent.trim()),
      rows: w.querySelectorAll(".bi-scenes__row").length,
      keys: [...w.querySelectorAll(".bi-scenes__row")].every((row) => row.querySelector(".bi-go--preview") && row.querySelector(".bi-go--activate, .bi-go--none")),
      rowIsKey: [...w.querySelectorAll(".bi-scenes__row")].some((row) => row.dataset.action || row.querySelector(".bi-scenes__title")?.closest("button"))
    };
  });
  check("the title is a key: it opens the scene list", Boolean(list));
  check("the list fits the screen, and scrolls inside itself", list?.fits && (list.scrolls === "auto" || list.scrolls === "no need"), `${list?.scrolls}; ${list?.rect}`);
  check("divided by Book, Chapter and Episode", list?.books?.includes("Before the story") && list?.books?.includes("Book One") && list?.episodes?.length >= 2, `${list?.books?.join(" / ")}; ${list?.episodes?.join(" / ")}`);
  check("every row has its Preview and Activate keys, and the row itself is no key", list?.keys && !list?.rowIsKey, `${list?.rows} rows`);
  await shot("04-scene-list");
  const listBox = await boxOf("#bi-book .bi-book__window", 0);
  if (listBox) await shot("04b-scene-list-close", listBox);

  // Preview from the list: the page opens, the table stays
  const before = await state();
  await press('#bi-book .bi-scenes__row .bi-go--preview[data-scene-id="b1c1e1s1-dawn"]');
  await settle(1200);
  const previewed = await state();
  check("Preview reads the page, and the table stays where it is", previewed.reading === "b1c1e1s1-dawn" && previewed.live === before.live, `reading ${previewed.reading}, live ${previewed.live}`);
  // Preview opened the page, which closes the list so the page is seen. Its state comes back through the server: wait for the
  // Book to show the page before opening the list again for Activate, or a late render clears the list and the armed key
  await page.waitForFunction(() => document.querySelector("#bi-book .bi-book__titlekey")?.textContent.includes("Dawn"), { timeout: 30000 }).catch(() => {});
  await settle(2500);
  await press("#bi-book .bi-book__titlekey");
  await settle(1200);
  // Activate from the list: armed, then the table goes
  await press('#bi-book .bi-scenes__row .bi-go--activate[data-scene-id="b1c1e1-cold-open-first-light"]');
  await settle(700);
  const armed = await book(() => document.querySelector('#bi-book .bi-scenes__row .bi-go--activate[data-scene-id="b1c1e1-cold-open-first-light"]')?.classList.contains("is-armed"));
  check("Activate arms on the first press", armed);
  await shot("05-activate-armed", await boxOf("#bi-book .bi-book__window", 0));
  // an armed key lets go after six seconds, and a picture on the CPU can take longer: arm it again if it has let go
  const stillArmed = await book(() => document.querySelector('#bi-book .bi-scenes__row .bi-go--activate[data-scene-id="b1c1e1-cold-open-first-light"]')?.classList.contains("is-armed"));
  if (!stillArmed) {
    await press('#bi-book .bi-scenes__row .bi-go--activate[data-scene-id="b1c1e1-cold-open-first-light"]');
    await settle(500);
  }
  await press('#bi-book .bi-scenes__row .bi-go--activate[data-scene-id="b1c1e1-cold-open-first-light"]');
  const went = await waitLive("b1c1e1-cold-open-first-light");
  await settle(1500);
  const why = went ? "" : await book(async (mod) => { const s = (await import(`${mod}/foundry/book.mjs`)).bookState(); return `live ${s.live}, reading ${s.reading}, active scene ${game.scenes.active?.name}, viewed ${canvas?.scene?.name}, armed ${document.querySelector('#bi-book .bi-go--activate.is-armed')?.dataset.sceneId ?? "none"}, moving ${document.querySelector('#bi-book .bi-book__moving')?.textContent?.trim() ?? "no"}`; }, MOD);
  check("Activate takes the table there", went, why);
  // 10: the day ring outside the story's clock
  const ring = await book(() => {
    const orb = document.querySelector(".bi-orb-deck");
    return { aside: orb?.dataset.aside ?? null, caption: document.querySelector(".bi-orb__engraving")?.getAttribute("aria-label") ?? null };
  });
  const st = await state();
  check("the cold open live: the ring shows the page's own words, dimmed", ring.aside === "1" && /Two hundred years ago/.test(ring.caption ?? "") && /Two hundred years ago/.test(st.liveAside ?? ""), `${ring.caption}; aside ${ring.aside}`);
  const orbBox = await boxOf(".bi-orb-deck", 10);
  if (orbBox) await shot("06-ring-outside-the-clock", orbBox);
  await press('#bi-book [data-action="drawer"][data-drawer="episode"]');
  await settle(600);

  // 2, 3: the Outro's two keys; the Induction's close leads on
  await openOn("e0", "e0-the-induction");
  await settle(1200);
  await press('#bi-book [data-action="part"][data-part="land"]');
  await settle(900);
  const outro = await book(() => [...document.querySelectorAll('#bi-book [data-action="closeScene"]')].map((b) => ({ then: b.dataset.then, text: b.textContent.replace(/\s+/g, " ").trim(), cls: b.className })));
  check("the Induction's Outro offers Preview and Activate of the cold open", outro.some((o) => /^Preview: Cold open · First light$/.test(o.text) && /bi-go--preview/.test(o.cls)) && outro.some((o) => /^Activate: Cold open · First light$/.test(o.text) && /bi-go--activate/.test(o.cls)), outro.map((o) => o.text).join(" | "));
  await shot("07-induction-outro", await boxOf("#bi-book .bi-book__closerow", 12));
  await press('#bi-book [data-action="closeScene"][data-then="read"]');
  await settle(500);
  await press('#bi-book [data-action="closeScene"][data-then="read"]');
  await settle(2500);
  const led = await state();
  check("closing the Induction leads on: the cold open is open to read, in Episode One", led.reading === "b1c1e1-cold-open-first-light" && led.episode === "b1c1e1", `reading ${led.reading}, episode ${led.episode}`);
  await shot("08-after-the-induction");

  // 4: Foundry's Activate moves the Book; View Scene, her own battlemap and a room's own picture do not
  const dawnScene = await book(() => game.scenes.find((s) => (s.getFlag("blank-inheritance", "briefRef") ?? s.getFlag("blank-inheritance", "sourceId")) === "b1c1e1s1-dawn" && s.getFlag("blank-inheritance", "kind") !== "sub")?.id ?? null);
  check("Dawn has its scene in the rig", Boolean(dawnScene));
  const lastLive = (await state()).live;
  await book((id) => game.scenes.get(id).view(), dawnScene);
  await settle(4000);
  check("View Scene changes nothing in the Book", (await state()).live === lastLive);
  await book((id) => game.scenes.get(id).activate(), dawnScene);
  const followed = await waitLive("b1c1e1s1-dawn");
  await settle(1500);
  const after = await state();
  check("Foundry's Activate moves the Book: Dawn is live, and open to read", followed && after.reading === "b1c1e1s1-dawn", `live ${after.live}, reading ${after.reading}`);
  check("and the ring reads the story's clock again", after.liveAside === null);
  await shot("09-after-foundry-activate");
  const own = await book(async () => {
    const made = await Scene.create({ name: "C159 check: a battlemap of her own" });
    await made.activate();
    await new Promise((r) => setTimeout(r, 4000));
    const live = (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live;
    await game.scenes.find((s) => (s.getFlag("blank-inheritance", "briefRef") ?? s.getFlag("blank-inheritance", "sourceId")) === "b1c1e1s1-dawn" && s.getFlag("blank-inheritance", "kind") !== "sub")?.activate();
    await new Promise((r) => setTimeout(r, 2000));
    await made.delete();
    return live;
  });
  check("a scene of her own changes nothing in the Book", own === "b1c1e1s1-dawn", `live ${own}`);
  const sub = await book(async () => {
    const s = game.scenes.find((x) => x.getFlag("blank-inheritance", "kind") === "sub");
    if (!s) return "no sub scene in the rig";
    const before = (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live;
    await s.activate();
    await new Promise((r) => setTimeout(r, 4000));
    const live = (await import("/modules/blank-inheritance/scripts/foundry/book.mjs")).bookState().live;
    return live === before ? "unchanged" : `moved to ${live}`;
  });
  check("a room's own picture (a sub scene) changes nothing in the Book", sub === "unchanged" || sub === "no sub scene in the rig", sub);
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
