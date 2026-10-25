/**
 * The GM walker: a scripted game master that runs an episode of the GM Book end to end through the Book's own buttons, with real
 * clicks (design/playtest-process.md section 13). It has no judgement. On a scene page it marks every read-aloud read, presses every
 * stage cue, opens every card and presses what the card asks for (asks for the roll and closes the console once the players' rolls are
 * in, asks the players and settles the question, gives the paper, sets up the fight), presses every objective chip, stamps a landing
 * and closes the scene. On a haunt page it draws an event, records a result, plays it, deals rumours, applies the rest and closes the
 * night. The player bots at the other seats roll and pick in their own windows, so the player half of every one of those paths is
 * exercised too.
 *
 * What it reports is what a script can see (core/walk-plan.mjs#judgeScene): a card the Book never draws, a check nobody could roll, a
 * roll that was not recorded on its card, a question that would not settle, a paper that was not filed, a fight that will not set up, a
 * chip that could not be pressed, and every error the page threw while it was on a page (the hub's own monitors file those too). It
 * never fixes anything and never stops for a finding.
 *
 * Moving between pages uses the admin panel's own jump (foundry/admin-actions.mjs#jumpToScene: the Book opens on the page and the
 * table is cued to its backdrop) rather than whatever cut the story authors, so one broken transition does not end the walk; whether
 * the page OFFERS the next page is checked separately. The Book replaced the Scene Runner on 2026-10-25 (bd bi-jrj, bi-orp).
 */

import { sleep } from "../browser/chrome.mjs";
import { emptyLeverObservation, emptyObservation, judgeScene, summarizeWalk } from "../core/walk-plan.mjs";

const MODULE = "/modules/blank-inheritance/scripts/foundry";
const BOOK = "#bi-book";

/** In the GM's page: import one of the module's own files (the same URL Foundry loaded, so the same module instance). */
async function inPage(seat, fn, ...args) {
  return seat.page.evaluate(fn, MODULE, ...args);
}

async function waitFor(check, { timeout = 15000, every = 300, signal } = {}) {
  const started = Date.now();
  for (;;) {
    if (signal?.aborted) return false;
    if (await check().catch(() => false)) return true;
    if (Date.now() - started > timeout) return false;
    await sleep(every);
  }
}

const bookState = (seat) => seat.page.evaluate(() => game.settings.get("blank-inheritance", "bookState"));

/**
 * @param {{ seat: import("../browser/seat.mjs").Seat, plan: ReturnType<import("../core/walk-plan.mjs").buildWalkPlan>,
 *   signal: AbortSignal, file: (f: object) => void, log: (s: string) => void, rollWaitMs?: number, choiceWaitMs?: number }} p
 * @returns {Promise<{ observations: Record<string, object>, findings: object[], summary: string }>}
 */
export async function runGmWalker({ seat, plan, signal, file = () => {}, log = () => {}, rollWaitMs = 45000, choiceWaitMs = 20000 }) {
  const observations = {};
  const findings = [];
  const errorsSince = async () => seat.page.evaluate(() => (globalThis.__ptWalkErrors ?? []).splice(0));

  // Errors the page throws while a page is walked are charged to that page.
  await seat.page.evaluate(() => {
    if (globalThis.__ptWalkHooked) return;
    globalThis.__ptWalkHooked = true;
    globalThis.__ptWalkErrors = [];
    const push = (text) => globalThis.__ptWalkErrors.push(String(text).slice(0, 300));
    globalThis.addEventListener("error", (e) => push(e.message));
    globalThis.addEventListener("unhandledrejection", (e) => push(e.reason?.message ?? e.reason));
    const original = console.error.bind(console);
    console.error = (...args) => {
      push(args.map((a) => (a instanceof Error ? a.message : typeof a === "string" ? a : "")).join(" ").trim());
      original(...args);
    };
  });

  // The table gets characters without anyone doing the induction, and the Book is opened.
  const lent = await inPage(seat, async (mod) => {
    const admin = await import(`${mod}/admin-actions.mjs`);
    const plan = await admin.lendTestParty();
    await game.modules.get("blank-inheritance")?.api?.openBook?.();
    return plan.length;
  });
  log(`lent ${lent} test characters; walking ${plan.scenes.length} pages of ${plan.episodeId}`);
  // A world with no spare characters has the player bots do the induction first; the walk waits for every player at the table to have one.
  const allCast = () => seat.page.evaluate(() => game.users.filter((u) => !u.isGM && u.active).every((u) => u.character));
  if (!(await allCast())) {
    log("waiting for every player at the table to have a character (the player bots are doing the induction)");
    if (!(await waitFor(allCast, { timeout: 10 * 60000, every: 3000, signal }))) log("some players still have no character after ten minutes; walking anyway");
  }

  for (let i = 0; i < plan.scenes.length && !signal?.aborted; i++) {
    const scene = plan.scenes[i];
    const seen = emptyObservation();
    observations[scene.id] = seen;
    const started = Date.now();
    try {
      await walkPage({ seat, scene, seen, signal, log, rollWaitMs, choiceWaitMs, ref: plan.ref ?? "episode-c1e1-mothers-maiden-name" });
    } catch (error) {
      seen.error = seen.error ?? error.message;
      log(`${scene.id}: ${error.message}`);
    }
    seen.errors.push(...(await errorsSince().catch(() => [])));
    seen.ms = Date.now() - started;
    for (const f of judgeScene(scene, seen)) {
      findings.push(f);
      file(f);
    }
    log(`${seen.reached ? "walked" : "MISSED"} ${scene.title} in ${Math.round(seen.ms / 1000)}s`);
  }
  return { observations, findings, summary: summarizeWalk(plan, observations) };
}

/**
 * A press the way a GM makes it: if another window lies over the key (the check console over the next card, a sheet
 * someone opened), that window is moved off it first, shut with its own close key, or for the check console (which must
 * stay open) dragged aside by its title bar. Found on the first live walk of the Book (2026-10-25, run book-walk-1):
 * after The Road In's letter every press landed on the Papers journal, which giving a paper used to open over the Book
 * (fixed in foundry/handouts.mjs, bd bi-1c9).
 */
async function press(seat, selector, opts = {}) {
  for (let tries = 0; tries < 3; tries++) {
    const cover = await seat.page
      .evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: "center", inline: "center" });
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return null;
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!hit || hit === el || el.contains(hit)) return null;
        const app = hit.closest(".application, .app, .window-app");
        if (!app || app.contains(el)) return null;
        const header = app.querySelector(":scope > header, :scope > .window-header");
        const a = app.getBoundingClientRect();
        const h = header?.getBoundingClientRect();
        return {
          id: app.id || null,
          keep: app.id === "bi-check-console",
          canClose: Boolean(header?.querySelector('[data-action="close"]')),
          target: { x: r.x, w: r.width },
          app: { x: a.x, w: a.width },
          grab: h ? { x: h.x + Math.min(80, h.width / 3), y: h.y + h.height / 2 } : null,
          view: innerWidth
        };
      }, selector)
      .catch(() => null);
    if (!cover) break;
    if (!cover.keep && cover.canClose && cover.id) {
      await seat.clickSelector(`[id="${cover.id}"] > header [data-action="close"], [id="${cover.id}"] > .window-header [data-action="close"]`, { timeout: 2000 });
      await sleep(500);
      continue;
    }
    if (!cover.grab) break;
    const right = cover.target.x + cover.target.w + 24;
    const left = right + 300 <= cover.view ? right : Math.max(0, cover.target.x - cover.app.w - 24);
    await seat.page.mouse.move(cover.grab.x, cover.grab.y);
    await seat.page.mouse.down();
    await seat.page.mouse.move(cover.grab.x + (left - cover.app.x), cover.grab.y, { steps: 12 });
    await seat.page.mouse.up();
    await sleep(400);
  }
  return seat.clickSelector(selector, opts);
}

/** Go to a tab of the page (Open, Play or The night, Land or Morning). */
async function tab(seat, part) {
  await press(seat, `${BOOK} [data-action="part"][data-part="${part}"]`, { timeout: 4000 });
  await sleep(500);
}

/** A one-way key: the first press arms it, the second acts. */
async function pressTwice(seat, selector) {
  if (!(await press(seat, selector, { timeout: 4000 }))) return false;
  await sleep(400);
  return press(seat, selector, { timeout: 4000 });
}

async function walkPage({ seat, scene, seen, signal, log, rollWaitMs, choiceWaitMs, ref }) {
  const jumped = await inPage(seat, async (mod, ep, brief) => {
    const admin = await import(`${mod}/admin-actions.mjs`);
    return admin.jumpToScene(ep, brief);
  }, ref, scene.backdrop ?? scene.id);
  const onPage = () =>
    seat.page.evaluate((id, title) => {
      const s = game.settings.get("blank-inheritance", "bookState");
      const t = document.querySelector("#bi-book .bi-book__title")?.textContent ?? "";
      return s.reading === id && t.includes(title);
    }, scene.id, scene.title);
  if (!(await waitFor(onPage, { timeout: 10000, signal }))) {
    // The jump found no backdrop to open the Book by: open it on the page directly.
    await seat.page.evaluate(async (id, episode) => game.modules.get("blank-inheritance").api.openBook(episode, id), scene.id, scene.kind === "haunt" ? "haunts" : null);
    if (!(await waitFor(onPage, { timeout: 8000, signal }))) {
      seen.error = jumped ? "the GM Book never opened on its page" : "the jump found no Foundry scene for this page's backdrop, and the Book did not open on it";
      return;
    }
  }
  seen.reached = true;
  if (!jumped) seen.errors.push("jumpToScene found no Foundry scene for this page's backdrop: the table was not moved there");
  // The Book follows the table; when it has not (the backdrop was already the active scene), Go live does it.
  seen.live = await waitFor(async () => (await bookState(seat)).live === scene.id, { timeout: 15000, signal });
  if (!seen.live && (await seat.visible(`${BOOK} [data-action="goLive"]`))) {
    await pressTwice(seat, `${BOOK} [data-action="goLive"]`);
    seen.live = await waitFor(async () => (await bookState(seat)).live === scene.id, { timeout: 60000, every: 1000, signal });
  }
  await sleep(500);

  // The Open: every read-aloud block marked read, every page-level stage cue pressed.
  seen.readsShown = await seat.page.$$eval(`${BOOK} .bi-book__part--open [data-action="markRead"]`, (els) => els.length).catch(() => 0);
  for (const id of scene.reads) {
    const button = `${BOOK} .bi-book__part--open [data-action="markRead"][data-read-id="${id}"]`;
    if ((await seat.page.$eval(button, (e) => e.getAttribute("aria-pressed")).catch(() => null)) !== "true") await press(seat, button, { timeout: 3000 });
  }
  const read = (await bookState(seat)).read?.[scene.id] ?? [];
  seen.readsMarked = scene.reads.filter((id) => read.includes(id)).length;
  for (const cue of scene.stage.filter((c) => !c.lever)) {
    if (await press(seat, `${BOOK} [data-action="stageCue"][data-index="${cue.index}"]`, { timeout: 3000 })) seen.stage.pressed.push(cue.index);
  }

  // Play (or The night): every card the page draws.
  await tab(seat, "play");
  if (scene.kind === "haunt") await walkNight({ seat, scene, seen, signal });
  for (const lever of scene.levers) {
    if (signal?.aborted) return;
    const l = emptyLeverObservation();
    seen.levers[lever.id] = l;
    try {
      await walkLever({ seat, scene, lever, l, seen, signal, rollWaitMs, choiceWaitMs });
    } catch (error) {
      l.errors.push(error.message);
    }
  }
  // The chips no card names, in the page's order.
  for (const o of scene.objectives.filter((x) => !x.lever)) await pressChip(seat, o, seen);

  // Land (or Morning).
  await tab(seat, "land");
  if (scene.kind === "haunt") await walkMorning({ seat, scene, seen, signal });
  else {
    if (scene.landings.length) {
      await press(seat, `${BOOK} [data-action="stamp"][data-landing-id="${scene.landings[0]}"]`, { timeout: 4000 });
      seen.landing.stamped = await waitFor(async () => (await bookState(seat)).landings?.[scene.id]?.id === scene.landings[0], { timeout: 5000, signal });
    }
    if (scene.next) seen.nextOffered = Boolean(await seat.page.$(`${BOOK} [data-action="openScene"][data-scene-id="${scene.next}"]`));
    await pressTwice(seat, `${BOOK} [data-action="closeScene"]`);
    seen.landing.closed = await waitFor(async () => Boolean((await bookState(seat)).landings?.[scene.id]?.closed), { timeout: 6000, signal });
  }
  log(`${scene.id}: ${scene.levers.length} cards`);
}

async function walkLever({ seat, scene, lever, l, seen, signal, rollWaitMs, choiceWaitMs }) {
  const card = `${BOOK} article.bi-lever:has([data-lever-id="${lever.id}"])`;
  l.shown = Boolean(await seat.page.$(`${BOOK} [data-action="focusLever"][data-lever-id="${lever.id}"]`));
  if (!l.shown) return;
  l.available = !(await seat.page.$eval(card, (e) => e.classList.contains("is-unavailable")).catch(() => false));
  if (!l.available) return;
  if (!(await seat.page.$eval(card, (e) => e.classList.contains("is-focused")).catch(() => false))) {
    await press(seat, `${BOOK} [data-action="focusLever"][data-lever-id="${lever.id}"]`, { timeout: 3000 });
  }
  l.opened = await waitFor(() => seat.page.$eval(card, (e) => e.classList.contains("is-focused")), { timeout: 3000, signal });
  const key = `${scene.id}/${lever.id}`;
  if (lever.reads) {
    const button = `${card} [data-action="markRead"]`;
    if ((await seat.page.$eval(button, (e) => e.getAttribute("aria-pressed")).catch(() => null)) === "false") await press(seat, button, { timeout: 3000 });
  }
  if (lever.check) await runCheck({ seat, card, lever, key, l, signal, rollWaitMs });
  if (lever.choice) {
    l.choiceAsked = await press(seat, `${card} [data-action="askPlayers"]`, { timeout: 4000 });
    if (l.choiceAsked) {
      // The player bots pick an option in their own windows; give them the time a table would.
      await waitFor(() => seat.visible(`${card} [data-action="closeQuestion"]`), { timeout: 5000, signal });
      await sleep(Math.min(choiceWaitMs, 12000));
      await press(seat, `${card} [data-action="closeQuestion"]`, { timeout: 4000 });
      l.choiceSettled = await waitFor(async () => Object.keys((await bookState(seat)).picks?.[key] ?? {}).length > 0, { timeout: 6000, signal });
      l.picks = Object.keys((await bookState(seat)).picks?.[key] ?? {}).length;
    }
  }
  if (lever.handout) {
    // Filed means the paper is in the journals under its own id. A paper an earlier run already filed is shown again,
    // not filed twice (the filer keeps one), so a count of new pages would call that a failure (run book-walk-3).
    await pressTwice(seat, `${card} [data-action="give"]`);
    l.handoutGiven = await waitFor(
      () => seat.page.evaluate((id) => game.journal.contents.some((j) => j.getFlag("blank-inheritance", "handout")?.id === id && j.pages.size > 0), lever.handout),
      { timeout: 10000, signal }
    );
  }
  if (lever.fight) {
    const before = await seat.page.evaluate(() => game.combats.size);
    await pressTwice(seat, `${card} [data-action="fight"]`);
    l.fightSetUp = await waitFor(() => seat.page.evaluate((n) => game.combats.size > n, before), { timeout: 15000, signal });
    // The cue on a fight card fires with the fight (the nest wakes); the walk does not press it twice.
    for (const cue of scene.stage.filter((c) => c.lever === lever.id)) if (l.fightSetUp) seen.stage.pressed.push(cue.index);
    // The setup is finished when every creature has its initiative. Putting the combat away before that deleted it
    // under the setup's own roll (run book-walk-3: "The Combat ... does not exist in combats").
    await waitFor(
      () =>
        seat.page.evaluate((id) => {
          const c = game.combats.find((x) => x.getFlag("blank-inheritance", "fight")?.beatId === id);
          return Boolean(c) && c.combatants.contents.filter((m) => m.actor?.getFlag("blank-inheritance", "fight")).every((m) => m.initiative !== null);
        }, lever.id),
      { timeout: 15000, signal }
    );
    // The walk sets the fight up to prove it can be; it is not fought, so it is put away before the next page.
    await seat.page.evaluate(async (id) => {
      for (const c of game.combats.filter((x) => x.getFlag("blank-inheritance", "fight")?.beatId === id)) await c.delete();
    }, lever.id);
  }
  for (const cue of scene.stage.filter((c) => c.lever === lever.id && !lever.fight)) {
    if (await press(seat, `${card} [data-action="stageCue"][data-index="${cue.index}"]`, { timeout: 3000 })) seen.stage.pressed.push(cue.index);
  }
  for (const o of scene.objectives.filter((x) => x.lever === lever.id)) await pressChip(seat, o, seen, card);
}

async function runCheck({ seat, card, lever, key, l, signal, rollWaitMs }) {
  const pressed = await press(seat, `${card} [data-action="askRoll"]`, { timeout: 4000 });
  if (!pressed) return;
  if (!(await waitFor(() => seat.visible("#bi-check-console"), { timeout: 8000, signal }))) return;
  l.checksOpened = 1;
  const lights = () =>
    seat.page.evaluate(() => {
      const slots = [...document.querySelectorAll("#bi-check-console .bi-leds__slot[data-user-id]:not(.is-unasked)")];
      const state = (s) => s.querySelector(".bi-led")?.dataset.state ?? "off";
      return { asked: slots.length, rolled: slots.filter((s) => !["off", "waiting", "asked", "pending"].includes(state(s))).length };
    });
  // The players' windows roll (the player bots); the walk waits as a table would, then reads the lights.
  await waitFor(async () => {
    const x = await lights();
    return x.asked > 0 && x.rolled >= x.asked;
  }, { timeout: rollWaitMs, every: 1000, signal });
  const x = await lights().catch(() => ({ asked: 0, rolled: 0 }));
  l.asked = x.asked;
  l.rolled = x.rolled;
  // Close and record: the rolls are written onto the card as the console closes.
  await press(seat, '#bi-check-console [data-action="closeCheck"]', { timeout: 4000 });
  l.checksClosed = (await waitFor(async () => !(await seat.visible("#bi-check-console")), { timeout: 8000, signal })) ? 1 : 0;
  if (l.rolled) await waitFor(async () => ((await bookState(seat)).results?.[key] ?? []).length > 0, { timeout: 8000, signal });
  l.recorded = ((await bookState(seat)).results?.[key] ?? []).length;
  void lever;
}

/** An objective chip: pressed when it can be (a give arms first; a close asks for the Record's paragraph, which is accepted as written). */
async function pressChip(seat, o, seen, within = BOOK) {
  const button = `${within} [data-action="objectiveAct"][data-index="${o.index}"]`;
  const state = () => seat.page.$eval(button, (e) => ({ done: e.closest(".bi-objchip")?.classList.contains("is-done") ?? false, disabled: e.disabled })).catch(() => null);
  const before = await state();
  if (!before) return seen.objectives.stuck.push(o.index);
  if (before.done) return seen.objectives.done.push(o.index);
  if (before.disabled) return seen.objectives.stuck.push(o.index);
  seen.objectives.pressed.push(o.index);
  if (o.act === "give") await pressTwice(seat, button);
  else await press(seat, button, { timeout: 3000 });
  if (o.act === "close") {
    const ok = 'dialog[open] button[data-action="ok"], .application.dialog button[data-action="ok"]';
    if (await waitFor(() => seat.visible(ok), { timeout: 6000 })) await press(seat, ok, { timeout: 3000 });
  }
  if (await waitFor(async () => (await state())?.done === true, { timeout: 6000 })) seen.objectives.done.push(o.index);
}

/** The night at a haunt: draw, record a result, play it; deal rumours where there is a mill. */
async function walkNight({ seat, scene, seen, signal }) {
  if (scene.events) {
    await press(seat, `${BOOK} [data-action="hauntDraw"]`, { timeout: 4000 });
    await waitFor(() => seat.page.$$eval(`${BOOK} .bi-event`, (els) => els.length > 0), { timeout: 6000, signal });
    seen.haunt.drawn = await seat.page.$$eval(`${BOOK} .bi-event`, (els) => els.length).catch(() => 0);
    const first = await seat.page.$eval(`${BOOK} .bi-event [data-action="hauntPlayed"]`, (e) => e.dataset.eventId).catch(() => null);
    if (first) {
      const event = `${BOOK} .bi-event:has([data-event-id="${first}"])`;
      const result = await seat.page.$eval(`${event} [data-action="hauntResult"]`, (e) => e.dataset.degree).catch(() => null);
      if (result) {
        await press(seat, `${event} [data-action="hauntResult"][data-degree="${result}"]`, { timeout: 3000 });
        seen.haunt.resulted = await waitFor(async () => Boolean((await bookState(seat)).haunts?.[scene.id]?.results?.[first]), { timeout: 5000, signal });
      } else if (await seat.page.$(`${event} [data-action="hauntMove"]`)) {
        await press(seat, `${event} [data-action="hauntMove"]`, { timeout: 3000 });
        seen.haunt.resulted = await waitFor(async () => Boolean((await bookState(seat)).haunts?.[scene.id]?.moved?.[first]), { timeout: 5000, signal });
      }
      await press(seat, `${event} [data-action="hauntPlayed"]`, { timeout: 3000 });
      seen.haunt.played = await waitFor(() => seat.page.evaluate((id) => !document.querySelector(`#bi-book .bi-event [data-event-id="${id}"]`), first), { timeout: 6000, signal });
    }
  }
  if (scene.rumours) {
    await press(seat, `${BOOK} [data-action="rumourDeal"][data-degree="success"]`, { timeout: 4000 });
    await waitFor(() => seat.page.$$eval(`${BOOK} .bi-haunt__deal li`, (els) => els.length >= 3), { timeout: 6000, signal });
    seen.haunt.dealt = await seat.page.$$eval(`${BOOK} .bi-haunt__deal`, (els) => els.length).catch(() => 0);
  }
}

/** The morning at a haunt: the rest, then the night closed. */
async function walkMorning({ seat, scene, seen, signal }) {
  if (scene.rest) {
    await pressTwice(seat, `${BOOK} [data-action="hauntRest"]`);
    seen.haunt.rested = await waitFor(async () => Boolean((await bookState(seat)).haunts?.[scene.id]?.rest), { timeout: 8000, signal });
  }
  await pressTwice(seat, `${BOOK} [data-action="closeNight"]`);
  // Closing the night writes its own line in the Book's record and clears tonight's visit.
  seen.haunt.closed = await waitFor(async () => {
    const s = await bookState(seat);
    return !s.haunts?.[scene.id] && (s.events ?? []).some((e) => e.scene === scene.id && /the night is over/.test(e.text));
  }, { timeout: 8000, signal });
}
