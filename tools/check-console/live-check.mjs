/**
 * The check console, checked live (foundry/check-console.mjs, 2026-10-05; driven from the GM Book since 2026-10-25, bd
 * bi-orp), with a GM and two real players in three browsers, and real pointer, wheel and key events: never by calling a
 * window's handlers.
 *
 *   node tools/check-console/live-check.mjs        (the playtest rig's Foundry, port 30100; PT_FOUNDRY_PORT for another)
 *   node tools/check-console/live-check.mjs --keep (leave the test players and their characters in the world)
 *
 * Run `node tools/book/push-rig.mjs` first, so the rig has this working tree's module.
 *
 * What it proves:
 *   - a card's "Ask for the roll" in the GM Book opens the GM's console and a window on each player's screen, with
 *     every way the card offers, and the card says the check is open on every screen
 *   - the console names the check as the card does and shows the card's own result for each degree, best first
 *   - the DC knob turns by a click on either half, by the wheel and by the arrow keys; Show DC reaches the players
 *   - the DC's screen says how hard it is for the party's level (GM Core's DCs by level), and its scale is banded
 *   - a way added on the spot from the dropdown arrives as a new key on the players' windows
 *   - the bank of six lights on both screens: lit in its colour by each result, purple for a blind roll on the
 *     players' screens, the GM's tagged hidden; Open and Blind as a lit switch, pressed for real
 *   - the main deck's skill keys carry a ribbed grip at each end (D063); a pill label on black has a dark shadow
 *   - a player's press rolls through their character's own statistic, and their gem lights on every screen
 *   - a degree marked as the outcome lands on the card at once (and the card's Undo takes it back); a result set by
 *     hand lands on the card for that character at once; every other roll lands on the card when the check closes
 *   - Ask again reopening a closed window; the deck's Ask keys making up a check (a second press adds another way)
 *   - Close and record clears every window and writes one line to the log
 *   - nothing logs an error
 *
 * Leaves the world as it found it: the Book's state put back, its own chat messages and log lines removed, the test
 * players and characters deleted (unless --keep).
 */

import path from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO, STORAGE_DIR } from "../playtest/paths.mjs";

const SHOTS = path.join(REPO, "design", "ui", "shots", "check-console");
const KEEP = process.argv.includes("--keep");
const PLAYERS = ["Console test player A", "Console test player B"];
const EPISODE = "c1e1";
const SCENE = "c1e1-the-errand";
const OPEN_LEVER = "the-instrument-maker"; // diplomacy, deception or intimidation, DC 13, open
const BLIND_LEVER = "the-mark-at-the-tram-stop"; // occultism, crafting or society, DC 17, rolled in secret
const DEGREES = ["criticalFailure", "failure", "success", "criticalSuccess"];
const FROM_CONSOLE = { criticalSuccess: "crit", success: "success", failure: "fail", criticalFailure: "critfail" };
const BOOK = JSON.parse(readFileSync(path.join(REPO, "data", "book", `${EPISODE}.json`), "utf8"));
const leverOf = (id) => BOOK.scenes.find((p) => p.id === SCENE).levers.find((l) => l.id === id);
const OPEN_NAME = leverOf(OPEN_LEVER).title;
const BLIND_NAME = leverOf(BLIND_LEVER).title;
const card = (id) => `#bi-book article.bi-lever:has([data-lever-id="${id}"])`;
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass: Boolean(pass) });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
};
const errors = [];
const watch = (p, who) => {
  p.on("pageerror", (e) => errors.push(`[${who}] ${e.stack ?? e.message}`));
  p.on("console", async (m) => {
    if (m.type() !== "error") return;
    const stacks = await Promise.all(m.args().map((a) => a.evaluate((v) => (v && typeof v === "object" && v.stack) || "").catch(() => "")));
    const t = [m.text(), ...stacks.filter(Boolean)].join("\n");
    if (/favicon|\.mp3|\.ogg|\.webm|\.webp|\.png|Failed to load resource/i.test(t)) return; // missing media in a test world
    errors.push(`[${who}] ${t.slice(0, 900)}`);
  });
};

async function join(p, name) {
  await joinFoundry(p, name);
  await sleep(2500);
  await p.evaluate(() => { for (const app of foundry.applications.instances.values()) if (!["bi-command-bar", "bi-objectives", "bi-session-rail", "bi-book"].includes(app.id)) app.close?.(); });
}

/**
 * If another window lies over the element (the console over the Book's next card, say), drag that window aside by its
 * title bar, as a GM would, so the press lands where it is meant to.
 */
async function uncover(p, el) {
  const cover = await el.evaluate((node) => {
    const r = node.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!hit || node === hit || node.contains(hit)) return null;
    const app = hit.closest(".application, .app");
    const header = app?.querySelector(":scope > .window-header, :scope > header");
    if (!app || !header || app.contains(node)) return null;
    const a = app.getBoundingClientRect();
    const h = header.getBoundingClientRect();
    return { target: { x: r.x, w: r.width }, app: { x: a.x, w: a.width }, grab: { x: h.x + Math.min(80, h.width / 3), y: h.y + h.height / 2 }, view: innerWidth };
  });
  if (!cover) return;
  const right = cover.target.x + cover.target.w + 24;
  const left = right + 300 <= cover.view ? right : Math.max(0, cover.target.x - cover.app.w - 24);
  const dx = left - cover.app.x;
  await p.mouse.move(cover.grab.x, cover.grab.y);
  await p.mouse.down();
  await p.mouse.move(cover.grab.x + dx, cover.grab.y, { steps: 12 });
  await p.mouse.up();
  await sleep(400);
}

/** A real click: the mouse moves to the element (or a point in it) and presses, so Foundry sees pointer events. */
async function click(p, selector, { timeout = 10000, at = null } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const el = await p.waitForSelector(selector, { visible: true, timeout });
      await el.evaluate((node) => node.scrollIntoView({ block: "center", inline: "center" }));
      await uncover(p, el);
      if (at) {
        const box = await el.boundingBox();
        await p.mouse.click(box.x + box.width * at[0], box.y + box.height * at[1]);
      } else {
        await el.click();
      }
      break;
    } catch (err) {
      if (attempt >= 3 || !/detached|not clickable|Node is|null/i.test(String(err?.message))) throw err;
      await sleep(250);
    }
  }
  await sleep(450);
}

const sessionOf = (p) => p.evaluate(() => game.settings.get("blank-inheritance", "checkConsole")?.session ?? null);
const lightStates = (p, root) => p.evaluate((r) => [...document.querySelectorAll(`${r} .bi-leds__slot:not(.is-empty) .bi-led`)].map((g) => g.dataset.state), root);
const recorded = (p, lever) => p.evaluate((key) => game.settings.get("blank-inheritance", "bookState")?.results?.[key] ?? [], `${SCENE}/${lever}`);
/** Open a card in the Book (a real press on its head) unless it is already the open one. */
async function focus(p, lever) {
  if (!(await p.$eval(card(lever), (e) => e.classList.contains("is-focused")).catch(() => false))) await click(p, `#bi-book [data-action="focusLever"][data-lever-id="${lever}"]`);
  await p.waitForFunction((sel) => document.querySelector(sel)?.classList.contains("is-focused"), { timeout: 5000 }, card(lever));
}
const playerWindow = '[id^="bi-check-player-"]';
const gmWindow = "#bi-check-console";

const SESSION_LOG = path.join(STORAGE_DIR, "sessions", `${new Date().toISOString().slice(0, 10)}.json`);
const logBefore = existsSync(SESSION_LOG) ? readFileSync(SESSION_LOG, "utf8") : null;

const browser = await launchChrome();
const gm = await (await browser.createBrowserContext()).newPage();
await gm.setViewport({ width: 1920, height: 1080 });
watch(gm, "gm");
const players = [];
let before = null;
const started = Date.now();
try {
  await join(gm, "Gamemaster");

  /* --- the world as it was, and two test players with characters --------------------------------------------- */
  before = await gm.evaluate(async (names) => {
    const out = {
      messages: game.messages.contents.map((m) => m.id),
      book: foundry.utils.deepClone(game.settings.get("blank-inheritance", "bookState") ?? {}),
      users: [],
      actors: []
    };
    for (const name of names) {
      let user = game.users.getName(name);
      const made = !user;
      if (!user) user = await User.create({ name, role: CONST.USER_ROLES.PLAYER });
      const actorName = `${name} (character)`;
      let actor = game.actors.getName(actorName);
      const madeActor = !actor;
      if (!actor) actor = await Actor.create({ name: actorName, type: "character" });
      await actor.update({ [`ownership.${user.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
      if (user.character?.id !== actor.id) await user.update({ character: actor.id });
      out.users.push({ id: user.id, made });
      out.actors.push({ id: actor.id, made: madeActor, name: actorName });
    }
    await game.settings.set("blank-inheritance", "checkConsole", { session: null });
    return out;
  }, PLAYERS);
  const [A, B] = before.users.map((u) => u.id);
  const [nameA, nameB] = before.actors.map((a) => a.name);

  for (const name of PLAYERS) {
    const context = await browser.createBrowserContext();
    const p = await context.newPage();
    await p.setViewport({ width: 1920, height: 1080 });
    watch(p, name.slice(-1));
    await join(p, name);
    players.push(p);
  }
  const [pa, pb] = players;

  /* --- the card in the Book ----------------------------------------------------------------------------------- */
  await gm.evaluate(async (e, s) => {
    const state = game.settings.get("blank-inheritance", "bookState") ?? {};
    await game.settings.set("blank-inheritance", "bookState", { ...state, version: 1, episode: e, reading: s, live: s, liveSince: Date.now(), results: {}, picks: {} });
    const api = game.modules.get("blank-inheritance").api;
    const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
    if (b && !b.isOpen) b.setOpen(true);
    await api.openBook(e, s);
  }, EPISODE, SCENE);
  await gm.waitForSelector("#bi-book", { visible: true, timeout: 30000 });
  await click(gm, '#bi-book [data-action="part"][data-part="play"]');
  await focus(gm, OPEN_LEVER);
  const line = await gm.evaluate((sel) => document.querySelector(`${sel} .bi-lever__checkline`)?.textContent?.replace(/\s+/g, " ").trim() ?? "", card(OPEN_LEVER));
  check("the card says its ways and its DC", /Diplomacy.*Deception.*Intimidation/.test(line) && /DC 13/.test(line), line);
  await gm.screenshot({ path: path.join(SHOTS, "01-book-card.png") });

  /* --- Ask for the roll opens the console on every screen ------------------------------------------------------ */
  await click(gm, `${card(OPEN_LEVER)} [data-action="askRoll"]`);
  await gm.waitForSelector(`${gmWindow} .bi-check--gm`, { timeout: 10000 });
  await Promise.all(players.map((p) => p.waitForSelector(`${playerWindow} .bi-check--player`, { timeout: 10000 })));
  let s = await sessionOf(gm);
  check("the console's check belongs to the card", s?.source?.kind === "book" && s.source.sceneId === SCENE && s.source.leverId === OPEN_LEVER && s.key === OPEN_LEVER, JSON.stringify(s?.source));
  await gm.waitForFunction((sel) => Boolean(document.querySelector(`${sel} .bi-lever__status`)), { timeout: 5000 }, card(OPEN_LEVER)).catch(() => {});
  check("the card says the check is open on every screen", await gm.evaluate((sel) => /open on every screen/i.test(document.querySelector(`${sel} .bi-lever__status`)?.textContent ?? ""), card(OPEN_LEVER)));
  const gmView = await gm.evaluate((w) => ({
    title: document.querySelector(`${w} .bi-check__title`)?.textContent?.trim(),
    lcd: document.querySelector(`${w} .bi-check__lcd`)?.textContent?.trim(),
    ways: [...document.querySelectorAll(`${w} .bi-check__pills .bi-deck-pill.is-on .bi-deck-pill__label`)].map((n) => n.textContent.trim()),
    results: document.querySelector(`${w} .bi-check__results .bi-check__legend`)?.textContent?.trim(),
    difficulty: document.querySelector(`${w} .bi-check__difficulty`)?.textContent?.replace(/\s+/g, " ").trim() ?? "",
    lights: document.querySelectorAll(`${w} .bi-leds .bi-led`).length,
    outcomes: [...document.querySelectorAll(`${w} .bi-check__outcome`)].map((n) => ({ degree: n.dataset.degree, text: n.textContent.replace(/\s+/g, " ").trim() }))
  }), gmWindow);
  check("the GM's console names the check as the card does", gmView.title === OPEN_NAME, `${gmView.title} / ${OPEN_NAME}`);
  check("the DC reads 13 on its screen, and every way is on", gmView.lcd === "13" && gmView.ways.length === 3, JSON.stringify(gmView.ways));
  check("each degree's result reads best first", gmView.outcomes.map((o) => o.degree).join(",") === "criticalSuccess,success,failure,criticalFailure");
  const cardSuccess = leverOf(OPEN_LEVER).outcomes.success.text.replace(/\s+/g, " ").trim().slice(0, 40);
  check("Results are called Results, and say what the card says for each degree", gmView.results === "Results" && gmView.outcomes.find((o) => o.degree === "success")?.text.includes(cardSuccess), JSON.stringify([gmView.results, cardSuccess]));
  check("the DC's screen says how hard it is for a level-1 party: DC 13 is easy", /^Easy\s*-2 · Lv 1$/.test(gmView.difficulty), gmView.difficulty);
  check("the bank along the bottom has six lights", gmView.lights === 6, String(gmView.lights));
  check("the player's bank has six lights too", (await pa.evaluate((w) => document.querySelectorAll(`${w} .bi-leds .bi-led`).length, playerWindow)) === 6);
  const playerKeys = await pa.evaluate((w) => [...document.querySelectorAll(`${w} .bi-deck-key`)].map((k) => k.dataset.slug), playerWindow);
  check("each player's window offers every way as its own key", playerKeys.join(",") === "diplomacy,deception,intimidation", playerKeys.join(","));
  check("a player's window never names the check or what a degree means", await pa.evaluate((w, name) => !(document.querySelector(w)?.textContent ?? "").includes(name) && !document.querySelector(`${w} .bi-check__outcome`), playerWindow, OPEN_NAME));

  /* --- who is asked: anyone else at this (shared) world's table is taken off with a real press on their pill ----- */
  // A world with more people than lights shows the asked ones first (core/check-console.mjs#bankOrder), so whoever is
  // still asked is always on the bank to be taken off.
  const takeOthersOff = async () => {
    const off = [];
    for (let n = 0; n < 16; n++) {
      const id = await gm.evaluate((w, ids) => {
        const asked = game.settings.get("blank-inheritance", "checkConsole")?.session?.asked ?? [];
        return [...document.querySelectorAll(`${w} .bi-leds__slot[data-user-id]`)].map((li) => li.dataset.userId).find((u) => !ids.includes(u) && asked.includes(u)) ?? null;
      }, gmWindow, [A, B]);
      if (!id) break;
      await click(gm, `${gmWindow} .bi-leds__slot[data-user-id="${id}"] [data-action="toggleAsked"]`);
      off.push(id);
    }
    await sleep(500);
    return off;
  };
  const others = await takeOthersOff();
  s = await sessionOf(gm);
  check("the GM takes someone off the check with their Asked pill", [...s.asked].sort().join(",") === [A, B].sort().join(","), `${others.length} taken off`);
  const bankNow = await gm.evaluate((w) => [...document.querySelectorAll(`${w} .bi-leds__slot[data-user-id]`)].map((li) => li.dataset.userId), gmWindow);
  check("and the two still asked have the first lights of the GM's bank", bankNow.slice(0, 2).sort().join(",") === [A, B].sort().join(","), `${bankNow.length} lights in use`);
  await gm.screenshot({ path: path.join(SHOTS, "02-gm-console.png") });

  /* --- the DC knob ------------------------------------------------------------------------------------------- */
  await click(gm, `${gmWindow} .bi-check__dc-knob`, { at: [0.85, 0.5] });
  await sleep(500);
  s = await sessionOf(gm);
  check("a click on the knob's right half raises the DC", s.dc === 14, String(s.dc));
  await click(gm, `${gmWindow} .bi-check__dc-knob`, { at: [0.15, 0.5] });
  await sleep(500);
  s = await sessionOf(gm);
  check("a click on its left half lowers it", s.dc === 13, String(s.dc));
  const knob = await (await gm.$(`${gmWindow} .bi-check__dc-knob`)).boundingBox();
  await gm.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2);
  await gm.mouse.wheel({ deltaY: -120 });
  await sleep(500);
  await gm.mouse.wheel({ deltaY: -120 });
  await sleep(600);
  s = await sessionOf(gm);
  check("the wheel turns it", s.dc === 15, String(s.dc));
  await gm.focus(`${gmWindow} .bi-check__dc-knob`);
  await gm.keyboard.press("ArrowUp");
  await sleep(600);
  s = await sessionOf(gm);
  check("and the arrow keys", s.dc === 16, String(s.dc));
  const lcd = await gm.evaluate((w) => document.querySelector(`${w} .bi-check__lcd`)?.textContent?.trim(), gmWindow);
  const tick = await gm.evaluate((w) => document.querySelectorAll(`${w} .bi-check__tick.is-active`).length, gmWindow);
  check("its screen and its printed scale follow it", lcd === "16" && tick === 1, `${lcd} ${tick}`);
  const hardness = await gm.evaluate((w) => document.querySelector(`${w} .bi-check__difficulty b`)?.textContent?.trim(), gmWindow);
  check("and so does how hard it is: DC 16 is standard for level 1", hardness === "Standard", hardness);
  check("the scale is printed with a band for each difficulty and a notch at the standard DC", await gm.evaluate((w) => document.querySelectorAll(`${w} .bi-check__band`).length >= 5 && Boolean(document.querySelector(`${w} .bi-check__notch`)), gmWindow));
  const playerDc = await pa.evaluate((w) => document.querySelector(`${w} .bi-deck__chip b`)?.textContent?.trim(), playerWindow);
  check("an open check shows the players its DC as it changes", playerDc === "16", playerDc);
  await click(gm, `${gmWindow} [data-action="resetDc"]`);
  await sleep(500);
  check("the reset key puts back the DC the card sets", (await sessionOf(gm)).dc === 13);

  /* --- a way added on the spot --------------------------------------------------------------------------------- */
  const choices = await gm.evaluate((w) => [...document.querySelectorAll(`${w} select[data-bi-add-way] optgroup`)].map((g) => `${g.label}:${g.querySelectorAll("option").length}`), gmWindow);
  check("the Add dropdown lists every way not yet offered, in three groups", choices.join(",") === "Perception:1,Skills:15,Saves:3", choices.join(","));
  await gm.select(`${gmWindow} select[data-bi-add-way]`, "perception");
  await sleep(700);
  s = await sessionOf(gm);
  check("choosing a way in the dropdown adds it to the check", s.skills.includes("perception"), s.skills.join(","));
  check("and the dropdown goes back to its prompt", (await gm.evaluate((w) => document.querySelector(`${w} select[data-bi-add-way]`)?.value, gmWindow)) === "");
  await pa.waitForFunction((w) => document.querySelectorAll(`${w} .bi-deck-key`).length === 4, { timeout: 5000 }, playerWindow).catch(() => {});
  check("and it arrives on the players' windows as a new key", (await pa.evaluate((w) => document.querySelectorAll(`${w} .bi-deck-key`).length, playerWindow)) === 4);
  await click(gm, `${gmWindow} [data-action="toggleWay"][data-slug="perception"]`);
  await sleep(500);
  check("a way's pill takes it off again", !(await sessionOf(gm)).skills.includes("perception"));

  /* --- a player rolls --------------------------------------------------------------------------------------------- */
  await click(pa, `${playerWindow} .bi-deck-key[data-slug="intimidation"]`);
  await gm.waitForFunction((a) => game.settings.get("blank-inheritance", "checkConsole")?.session?.rolls?.[a], { timeout: 15000 }, A);
  await sleep(1200);
  s = await sessionOf(gm);
  const rollA = s.rolls[A];
  check("a player's press rolls their character's own Intimidation, tagged for this check", rollA?.skill === "intimidation" && DEGREES.includes(rollA?.degree) && Number.isFinite(rollA?.total), JSON.stringify(rollA));
  const gmGems = await lightStates(gm, gmWindow);
  check("their gem lights on the GM's console in its degree's colour", gmGems.includes(rollA.degree), gmGems.join(","));
  const paGems = await lightStates(pa, playerWindow);
  const pbGems = await lightStates(pb, playerWindow);
  check("and on both players' windows", paGems.includes(rollA.degree) && pbGems.includes(rollA.degree), `${paGems} / ${pbGems}`);
  check("their keys are spent until the GM clears their result", await pa.evaluate((w) => [...document.querySelectorAll(`${w} .bi-deck-key`)].every((k) => k.disabled), playerWindow));
  await pa.screenshot({ path: path.join(SHOTS, "03-player-rolled.png") });
  await click(pb, `${playerWindow} .bi-deck-key[data-slug="diplomacy"]`);
  await gm.waitForFunction((b) => game.settings.get("blank-inheritance", "checkConsole")?.session?.rolls?.[b], { timeout: 15000 }, B);
  await sleep(1500);
  const rollB = (await sessionOf(gm)).rolls[B];
  const done = await gm.evaluate((w) => document.querySelector(`${w} .bi-check__count`)?.classList.contains("is-done"), gmWindow);
  check("with everyone in, the count says so", done);
  check("while the check is open, nothing is written on the card yet", (await recorded(gm, OPEN_LEVER)).length === 0);
  await gm.screenshot({ path: path.join(SHOTS, "04-gm-results.png") });

  /* --- a degree marked as the outcome, then taken back on the card ------------------------------------------------- */
  await click(gm, `${gmWindow} .bi-check__mark[data-degree="criticalSuccess"]`);
  await sleep(1200);
  let onCard = await recorded(gm, OPEN_LEVER);
  check("a degree marked in the console lands on the card at once, as the table's result", onCard.length === 1 && onCard[0].degree === "crit" && onCard[0].who === null, JSON.stringify(onCard));
  await focus(gm, OPEN_LEVER);
  await click(gm, `${card(OPEN_LEVER)} [data-action="undoResult"]`);
  await sleep(1000);
  check("the card's Undo takes it back", (await recorded(gm, OPEN_LEVER)).length === 0, JSON.stringify(await recorded(gm, OPEN_LEVER)));

  /* --- a blind check replaces it -------------------------------------------------------------------------------- */
  await focus(gm, BLIND_LEVER);
  const blindLabel = await gm.evaluate((sel) => document.querySelector(`${sel} [data-action="askRoll"]`)?.textContent?.trim() ?? "", card(BLIND_LEVER));
  check("a card rolled in secret says so on its key", /secret/i.test(blindLabel), blindLabel);
  await click(gm, `${card(BLIND_LEVER)} [data-action="askRoll"]`);
  await gm.waitForFunction((lever) => game.settings.get("blank-inheritance", "checkConsole")?.session?.key === lever, { timeout: 10000 }, BLIND_LEVER);
  await sleep(2000);
  s = await sessionOf(gm);
  check("another card's check replaces the open one", s.blind === true && Object.keys(s.rolls).length === 0);
  await takeOthersOff();
  onCard = await recorded(gm, OPEN_LEVER);
  check(
    "and the one it replaced is closed and written onto its card: each player's roll, by character",
    onCard.length === 2 && onCard.some((r) => r.who === nameA && r.degree === FROM_CONSOLE[rollA.degree]) && onCard.some((r) => r.who === nameB && r.degree === FROM_CONSOLE[rollB.degree]),
    JSON.stringify(onCard)
  );
  await focus(gm, OPEN_LEVER);
  const shownOnCard = await gm.evaluate((sel) => [...document.querySelectorAll(`${sel} .bi-lever__results .bi-result`)].map((n) => n.textContent.trim()), card(OPEN_LEVER));
  check("the card shows who rolled what", shownOnCard.length === 2 && shownOnCard.some((t) => t.startsWith(`${nameA}:`)), JSON.stringify(shownOnCard));
  const blindKeys = await pa.evaluate((w) => [...document.querySelectorAll(`${w} .bi-deck-key`)].map((k) => k.dataset.slug), playerWindow);
  check("the players' windows follow to the new check", blindKeys.join(",") === "occultism,crafting,society", blindKeys.join(","));
  check("a blind check never shows the players its DC", await pa.evaluate((w) => !/\b17\b/.test(document.querySelector(`${w} .bi-check__head`)?.textContent ?? ""), playerWindow));
  await click(pa, `${playerWindow} .bi-deck-key[data-slug="society"]`);
  await gm.waitForFunction((a) => game.settings.get("blank-inheritance", "checkConsole")?.session?.rolls?.[a], { timeout: 15000 }, A);
  await sleep(1500);
  s = await sessionOf(gm);
  check("the record keeps only that a blind roll was made", s.rolls[A]?.rolled === true && !("degree" in s.rolls[A]) && !("total" in s.rolls[A]), JSON.stringify(s.rolls[A]));
  const blindPlayer = await lightStates(pa, playerWindow);
  const blindOther = await lightStates(pb, playerWindow);
  const blindGm = await lightStates(gm, gmWindow);
  check("on the players' screens a blind roll lights purple, never its degree", blindPlayer.includes("rolled") && blindOther.includes("rolled") && !blindPlayer.some((g) => DEGREES.includes(g)), `${blindPlayer} / ${blindOther}`);
  const purple = await pa.evaluate((w) => getComputedStyle(document.querySelector(`${w} .bi-led[data-state="rolled"]`)).getPropertyValue("--led").trim(), playerWindow);
  check("and purple is #8a3dff", purple === "#8a3dff", purple);
  check("on the GM's it is its degree, tagged hidden", blindGm.some((g) => DEGREES.includes(g)) && (await gm.evaluate((w) => Boolean(document.querySelector(`${w} .bi-led[data-hidden] .bi-led__tag`)), gmWindow)), blindGm.join(","));
  check("the GM's head says the check is blind", await gm.evaluate((w) => Boolean(document.querySelector(`${w} .bi-check__blind-tag`)), gmWindow));
  check("the Blind side of its switch is the lit one", await gm.evaluate((w) => document.querySelector(`${w} [data-action="setBlind"][data-value="1"]`)?.classList.contains("is-on") && !document.querySelector(`${w} [data-action="setBlind"][data-value="0"]`)?.classList.contains("is-on"), gmWindow));
  check("the player who rolled is told the GM will say how it went", /GM will tell you/i.test(await pa.evaluate((w) => document.querySelector(`${w} .bi-check__result`)?.textContent ?? "", playerWindow)));
  await pa.screenshot({ path: path.join(SHOTS, "05-player-blind.png") });
  await gm.screenshot({ path: path.join(SHOTS, "06-gm-blind.png") });

  /* --- a result set by hand ------------------------------------------------------------------------------------- */
  await click(gm, `${gmWindow} .bi-leds__slot[data-user-id="${B}"] [data-action="setResult"][data-degree="success"]`);
  await sleep(1200);
  s = await sessionOf(gm);
  check("a result set by hand on a blind check is kept blind in the record", s.rolls[B]?.via === "gm" && s.rolls[B]?.rolled === true && !("degree" in s.rolls[B]), JSON.stringify(s.rolls[B]));
  const seatB = await gm.evaluate((w, b) => document.querySelector(`${w} .bi-leds__slot[data-user-id="${b}"] .bi-led`)?.dataset.state, gmWindow, B);
  check("the GM's light shows it", seatB === "success", seatB);
  onCard = await recorded(gm, BLIND_LEVER);
  check("and it lands on the card at once, for that character", onCard.length === 1 && onCard[0].who === nameB && onCard[0].degree === "success", JSON.stringify(onCard));
  const blindA = await gm.evaluate((a) => {
    const session = game.settings.get("blank-inheritance", "checkConsole")?.session;
    return session?.rolls?.[a] ?? null;
  }, A);

  /* --- a window closed, and Ask again ---------------------------------------------------------------------------- */
  await click(pb, `${playerWindow} .window-header [data-action="close"]`);
  await sleep(800);
  check("a player can close their window", !(await pb.$(playerWindow)));
  await click(gm, `${gmWindow} [data-action="askAgain"]`);
  const back = await pb.waitForSelector(`${playerWindow} .bi-check--player`, { timeout: 8000 }).catch(() => null);
  check("Ask again puts it back on their screen", Boolean(back));

  /* --- Close and record ----------------------------------------------------------------------------------------- */
  await click(gm, `${gmWindow} [data-action="closeCheck"]`);
  await sleep(2000);
  check("Close and record clears the check", (await sessionOf(gm)) === null);
  check("every window closes with it", !(await gm.$(gmWindow)) && !(await pa.$(playerWindow)) && !(await pb.$(playerWindow)));
  onCard = await recorded(gm, BLIND_LEVER);
  check(
    "the blind roll is written onto the card when it closes, and the hand-set one is not written twice",
    onCard.length === 2 && onCard.filter((r) => r.who === nameB).length === 1 && onCard.some((r) => r.who === nameA && ["crit", "success", "fail", "critfail"].includes(r.degree)),
    JSON.stringify([onCard, blindA])
  );
  const lines = await gm.evaluate(async () => (await import("/modules/blank-inheritance/scripts/foundry/session-log.mjs")).currentEntries().filter((e) => /::check$/.test(e?.context?.subject ?? "")).map((e) => e.text));
  check(
    "the log keeps one line for each check closed, saying who rolled what",
    lines.some((t) => t.startsWith(`${OPEN_NAME} (DC 13): `) && /Intimidation/.test(t)) && lines.some((t) => t.startsWith(`${BLIND_NAME} (DC 17): `) && /Society/.test(t)),
    JSON.stringify(lines)
  );

  /* --- the main deck: tactile skill keys (D062's nubs and ribs became D063's two grips) --------------------------- */
  // The whole of the deck's keys is checked by tools/deck-keys/live-check.mjs; this keeps the tactile part in view here.
  const deckLook = await gm.evaluate(() => {
    const key = document.querySelector("#bi-command-bar .bi-deck-key");
    const ribbed = (pseudo) => (key ? /repeating-linear-gradient/.test(getComputedStyle(key, pseudo).backgroundImage) : false);
    return { grips: [ribbed("::before"), ribbed("::after")].filter(Boolean).length };
  });
  check("the deck's skill keys carry a ribbed grip at each end", deckLook.grips === 2, JSON.stringify(deckLook));

  /* --- a check made up on the spot: the deck's Ask keys --------------------------------------------------------- */
  await gm.evaluate(() => canvas?.tokens?.releaseAll?.());
  const askKey = (slug) => `#bi-command-bar .bi-deck-key--ask[data-action="rollCheck"][data-slug="${slug}"]`;
  if (await gm.$(askKey("athletics"))) {
    await click(gm, askKey("athletics"));
    await gm.waitForFunction(() => game.settings.get("blank-inheritance", "checkConsole")?.session, { timeout: 8000 });
    await sleep(800);
    s = await sessionOf(gm);
    check("the deck's Ask key puts a made-up check to the table at the standard DC", s?.source?.kind === "adhoc" && s.skills.join(",") === "athletics" && s.dc === 15, JSON.stringify([s?.skills, s?.dc]));
    await click(gm, askKey("acrobatics"));
    await sleep(900);
    s = await sessionOf(gm);
    check("and a second Ask key adds another way to it", s?.source?.kind === "adhoc" && s.skills.join(",") === "athletics,acrobatics", JSON.stringify(s?.skills));
    check("the players' windows open on it", Boolean(await pa.waitForSelector(`${playerWindow} .bi-deck-key[data-slug="acrobatics"]`, { timeout: 8000 }).catch(() => null)));
    await click(gm, `${gmWindow} [data-action="setBlind"][data-value="1"]`);
    await sleep(600);
    check("pressing Blind makes it blind", (await sessionOf(gm)).blind === true);
    check("and the players' DC switch can no longer be set", await gm.evaluate((w) => document.querySelector(`${w} [data-action="setShowDc"][data-value="1"]`)?.disabled === true, gmWindow));
    await click(gm, `${gmWindow} [data-action="setBlind"][data-value="0"]`);
    await sleep(600);
    check("pressing Open makes it open again", (await sessionOf(gm)).blind === false);
    await click(pa, `${playerWindow} .bi-deck-key[data-slug="athletics"]`);
    await gm.waitForFunction((a) => game.settings.get("blank-inheritance", "checkConsole")?.session?.rolls?.[a], { timeout: 15000 }, A);
    await sleep(1500);
    s = await sessionOf(gm);
    check("a player rolls the made-up check, and their light comes on in its colour", DEGREES.includes(s.rolls[A]?.degree) && (await lightStates(pb, playerWindow)).includes(s.rolls[A]?.degree), JSON.stringify(s.rolls[A]));
    await gm.screenshot({ path: path.join(SHOTS, "07-gm-adhoc.png") });
    await pb.screenshot({ path: path.join(SHOTS, "08-other-player-adhoc.png") });
    // Measured while the way's pill is on screen: a pill label on black (Ingram's "Perception") must carry a dark
    // shadow, never the pale offset one a pill on the light plate has. No pill to measure is a failure, not a pass.
    const pillShadow = await gm.evaluate((w) => {
      const label = document.querySelector(`${w} .bi-check__pills .bi-deck-pill__label`);
      return label ? getComputedStyle(label).textShadow : null;
    }, gmWindow);
    check("a pill's label on black has a dark shadow, not a light one", /^rgba\(0, 0, 0, 0\.7\)/.test(pillShadow ?? ""), String(pillShadow));
    await click(gm, `${gmWindow} [data-action="closeCheck"]`);
    await sleep(1200);
    check("and it closes the same way", (await sessionOf(gm)) === null);
  } else {
    check("the deck's Ask keys are on the GM's deck with nothing selected", false, "no Ask key for Athletics");
  }
} catch (err) {
  check("the run finished", false, String(err?.stack ?? err).slice(0, 1200));
} finally {
  /* --- leave the world as it was ------------------------------------------------------------------------------------ */
  try {
    if (before) {
      await gm.evaluate(async (b, keep, since) => {
        await game.settings.set("blank-inheritance", "checkConsole", { session: null });
        const known = new Set(b.messages);
        const mine = game.messages.contents.filter((m) => {
          // The card this run's own GM login whispered lands before the snapshot is taken, so it is picked by when
          // it was posted rather than by being new to the snapshot.
          const syncCard = m.author?.id === game.user.id && (m.whisper ?? []).length && /bi-sync|world|new content/i.test(m.content ?? "");
          if (syncCard && m.timestamp >= since) return true;
          if (known.has(m.id)) return false;
          const options = m.flags?.sf2e?.context?.options ?? m.flags?.pf2e?.context?.options ?? [];
          const fromTest = b.users.some((u) => u.id === (m.author?.id ?? m.author));
          return options.some((o) => String(o).startsWith("bi-check:")) || fromTest || syncCard;
        });
        if (mine.length) await ChatMessage.deleteDocuments(mine.map((m) => m.id));
        await game.settings.set("blank-inheritance", "bookState", b.book);
        if (!keep) {
          const actors = b.actors.filter((a) => a.made).map((a) => a.id).filter((id) => game.actors.get(id));
          const users = b.users.filter((u) => u.made).map((u) => u.id).filter((id) => game.users.get(id));
          if (actors.length) await Actor.deleteDocuments(actors);
          if (users.length) await User.deleteDocuments(users);
        }
      }, before, KEEP, started);
    }
  } catch (err) {
    console.error("Could not put the world back:", err);
  }
  await browser.close();
  // The log lines this run wrote: today's file back to what it was.
  try {
    if (logBefore === null && existsSync(SESSION_LOG)) {
      const entries = JSON.parse(readFileSync(SESSION_LOG, "utf8"));
      const others = (Array.isArray(entries) ? entries : entries.entries ?? []).filter((e) => Date.parse(e?.at ?? 0) < started);
      if (!others.length) unlinkSync(SESSION_LOG);
    } else if (logBefore !== null) {
      writeFileSync(SESSION_LOG, logBefore, "utf8");
    }
  } catch (err) {
    console.error("Could not put the session log back:", err);
  }
}

console.log(errors.length ? `\nErrors:\n${errors.join("\n")}` : "\nNo errors logged.");
check("nothing logged an error", errors.length === 0);
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed. Screenshots in ${path.relative(REPO, SHOTS)}`);
process.exit(failed ? 1 : 0);
