/**
 * An actor dragged from Foundry's Actors list onto the stage, in the playtest rig (port 30100), as the Gamemaster on
 * SwiftShader. Her word, 2026-12-01: "Ideally I should be able to drag a token from the Foundry VTT actors area onto the
 * Stagecraft scene and have it's Card appear in the scene right."
 *
 * The drag is Foundry's own: a dragstart on the actor's entry in the sidebar fills the drag data as Foundry does, then a
 * dragover and a drop on the stage's picture. Checked:
 *   - a world NPC (made for the check) comes on as itself, standing where it was dropped;
 *   - a person the scene names, dropped as the actor the world sync made for them, comes on as that person (their card id);
 *   - dropping someone already on the stage moves them to the new spot, with no second card;
 *   - a compendium's actor is refused with a word why, and no card comes;
 *   - a drop off the picture (on the sidebar) brings nobody.
 * Everything the check put on the stage is taken off again, and the temporary actor deleted.
 *
 *   node tools/book/push-rig.mjs   (first; it carries Stagecraft's bundle too)
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/actor-drop-check.mjs [--shots=<dir>]
 *
 * Use the rig only when no one holds it (users 0).
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const { chromeArgs } = await import(pathToFileURL(path.join(REPO, "tools", "stagecraft", "bench", "kit.mjs")).href);
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "stagecraft", "actor-drop"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: 1600, height: 900 }), defaultViewport: { width: 1600, height: 900 } });
const logs = [];
const BI = "/modules/blank-inheritance/scripts";
const TEMP = "Actor drop check (temporary)";

const gm = await (await browser.createBrowserContext()).newPage();
gm.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
gm.on("console", (m) => { if (/could not bring|Blank Inheritance \|.*(warn|error)/i.test(m.text())) logs.push(`[console] ${m.text().slice(0, 200)}`); });
let ctx = null;
try {
  await gm.goto("http://localhost:30100/join", { waitUntil: "domcontentloaded" });
  await gm.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await gm.$('input[name="username"]')) await gm.type('input[name="username"]', "Gamemaster");
  else await gm.evaluate(() => { const s = document.querySelector('select[name="userid"]'); s.value = [...s.options].find((o) => o.textContent.trim() === "Gamemaster")?.value; });
  await Promise.all([gm.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), gm.$eval('button[name="join"]', (b) => b.click())]);
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(4000);
  await gm.evaluate(() => { for (const id of ["bi-sound-levels", "bi-book"]) foundry.applications.instances.get(id)?.close?.(); });

  // a stage scene of the adventure's, with someone in its brief who has a synced actor and is not on the stage yet
  ctx = await gm.evaluate(async (BI, TEMP) => {
    const { briefOfScene, portraitIdFor } = await import(`${BI}/foundry/stage-cast.mjs`);
    const { deriveFoundryId } = await import(`${BI}/core/ids.mjs`);
    const { rawStageId } = await import(`${BI}/core/stage-names.mjs`);
    for (const scene of game.scenes.filter((s) => s.flags?.stagecraft?.stage && s.getFlag("blank-inheritance", "sourceId"))) {
      const brief = await briefOfScene(scene).catch(() => null);
      const on = new Set((scene.getFlag("blank-inheritance", "stage")?.cast ?? []).map((m) => m.portraitId));
      for (const m of brief?.cast ?? []) {
        const actorId = await deriveFoundryId(rawStageId(m)).catch(() => null);
        const card = portraitIdFor(m);
        if (actorId && game.actors.get(actorId) && card && !on.has(card)) {
          const temp = await Actor.create({ name: TEMP, type: "npc" });
          return { sceneId: scene.id, sceneName: scene.name, before: [...on], person: { actorId, card, name: game.actors.get(actorId).name }, tempId: temp.id };
        }
      }
    }
    return null;
  }, BI, TEMP);
  if (!ctx) throw new Error("no stage scene with a person waiting who has a synced actor");
  await gm.evaluate(async (id) => { await game.scenes.get(id).view(); }, ctx.sceneId);
  await gm.waitForSelector("#stagecraft-stage canvas", { timeout: 60000 });
  await sleep(5000);
  await gm.evaluate(() => ui.sidebar?.changeTab?.("actors", "primary"));
  await sleep(1500);

  const wasPaused = await gm.evaluate(() => game.paused);
  ctx.wasPaused = wasPaused;
  if (wasPaused) { await gm.evaluate(() => game.togglePause(false, { broadcast: true })); await sleep(1500); }
  /** Three spots on the stage's picture a drop would land on (the canvas itself under each), on one row: middle, right, left. */
  const spots = await gm.evaluate(() => {
    const c = document.querySelector("#stagecraft-stage canvas");
    const r = c.getBoundingClientRect();
    for (const fy of [0.6, 0.55, 0.65, 0.5]) {
      const at = (fx) => { const x = Math.round(r.left + r.width * fx), y = Math.round(r.top + r.height * fy); return document.elementFromPoint(x, y) === c ? { x, y } : null; };
      const mid = at(0.5), right = at(0.62), left = at(0.38);
      if (mid && right && left) return { mid, right, left };
    }
    return null;
  });
  if (!spots) throw new Error("no open row on the stage's picture");
  const spot = spots.mid;

  /** Foundry's own drag: dragstart on the sidebar entry (Foundry fills the data), then dragover and drop at (x, y). */
  const drag = (actorId, { x, y }) => gm.evaluate(async (actorId, x, y) => {
    const entry = document.querySelector(`#actors [data-entry-id="${actorId}"]`);
    if (!entry) return { error: "the actor is not in the sidebar list" };
    const dt = new DataTransfer();
    entry.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: dt }));
    const data = dt.getData("text/plain");
    const target = document.elementFromPoint(x, y) ?? entry;
    const over = new DragEvent("dragover", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt });
    target.dispatchEvent(over);
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
    entry.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: dt }));
    return { data, accepted: over.defaultPrevented };
  }, actorId, x, y);
  // the GM's own authored cast: the drop point (stageAt) is kept there, never published
  const cast = () => gm.evaluate(async (BI, id) => (await (await import(`${BI}/foundry/stage.mjs`)).readAuthoredCast(id)).map((m) => ({ id: m.portraitId, actorId: m.actorId ?? null, at: m.stageAt ?? null })), BI, ctx.sceneId);
  const cardsOnStage = () => gm.evaluate(() => game.modules.get("stagecraft")?.api?.cards?.visibleText?.() ?? []);

  // a world NPC, as itself
  let d = await drag(ctx.tempId, spot);
  await gm.waitForFunction((sid, aid) => (game.scenes.get(sid).getFlag("blank-inheritance", "stage")?.cast ?? []).some((m) => m.actorId === aid), { timeout: 15000, polling: 300 }, ctx.sceneId, ctx.tempId).catch(() => {});
  await sleep(2500);
  let c = await cast();
  const temp = c.find((m) => m.actorId === ctx.tempId);
  check("Foundry's own drag data is an Actor's, and the stage offers to take it", /"type":"Actor"/.test(d.data ?? "") && d.accepted, JSON.stringify(d));
  check("a world NPC dropped on the stage comes on as itself, where it was dropped", !!temp && Array.isArray(temp.at) && temp.at.every((n) => n >= 0 && n <= 1), JSON.stringify(temp));
  check("its card is drawn on the stage", (await cardsOnStage()).some((s) => s.includes("Actor drop check")), JSON.stringify((await cardsOnStage()).slice(0, 12)));
  await gm.screenshot({ path: path.join(SHOTS, "01-npc-dropped.png") });

  // dropped again somewhere else: moved, not doubled
  // where every screen walks the card: its published place (Stagecraft's blocking move, core/sync.mjs#commitMoves)
  const placeOf = () => gm.evaluate((sid, card) => (game.scenes.get(sid).flags?.stagecraft?.published?.cards ?? []).find((c) => c.id === card)?.at ?? null, ctx.sceneId, temp.id);
  await drag(ctx.tempId, spots.right);
  await gm.waitForFunction((sid, card, x0) => { const at = (game.scenes.get(sid).flags?.stagecraft?.published?.cards ?? []).find((c) => c.id === card)?.at; return Array.isArray(at) && at[0] > x0 + 0.05; }, { timeout: 20000, polling: 500 }, ctx.sceneId, temp.id, temp.at[0]).catch(() => {});
  await sleep(4000);
  const place = await placeOf();
  c = await cast();
  const again = c.filter((m) => m.actorId === ctx.tempId);
  check("dropping someone already on the stage walks their card there, with no second card", again.length === 1 && Array.isArray(place) && place[0] > temp.at[0] + 0.05, JSON.stringify({ was: temp.at, walksTo: place, cards: again.length }));
  await gm.screenshot({ path: path.join(SHOTS, "01b-npc-moved.png") });

  // a person the scene names, as their synced actor
  await drag(ctx.person.actorId, spots.left);
  await gm.waitForFunction((sid, card) => (game.scenes.get(sid).getFlag("blank-inheritance", "stage")?.cast ?? []).some((m) => m.portraitId === card), { timeout: 15000, polling: 300 }, ctx.sceneId, ctx.person.card).catch(() => {});
  c = await cast();
  check(`a scene's person (${ctx.person.name}) dropped as their actor comes on as that person`, c.some((m) => m.id === ctx.person.card) && !c.some((m) => m.id === ctx.person.actorId), JSON.stringify({ want: ctx.person.card, have: c.map((m) => m.id) }));
  await sleep(2000);
  await gm.screenshot({ path: path.join(SHOTS, "02-person-dropped.png") });

  // a compendium's actor: refused, with a word why
  const before = (await cast()).length;
  const refused = await gm.evaluate(async (sid, x, y) => {
    const pack = game.packs.find((p) => p.documentName === "Actor");
    const idx = pack ? await pack.getIndex() : null;
    const first = idx?.contents?.[0];
    if (!first) return { skipped: true };
    const uuid = `Compendium.${pack.collection}.Actor.${first._id}`;
    const dt = new DataTransfer();
    dt.setData("text/plain", JSON.stringify({ type: "Actor", uuid }));
    const c = document.querySelector("#stagecraft-stage canvas");
    c.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
    await new Promise((r) => setTimeout(r, 2500));
    return { uuid, notes: [...document.querySelectorAll("#notifications .notification")].map((n) => n.textContent.trim()) };
  }, ctx.sceneId, spot.x, spot.y + 40);
  check("a compendium's actor is refused with a word why, and no card comes", refused.skipped || (refused.notes.some((n) => /in a compendium/.test(n)) && (await cast()).length === before), JSON.stringify(refused).slice(0, 300));

  // a drop off the picture brings nobody
  const offBefore = (await cast()).length;
  const tempAgain = await gm.evaluate(async (TEMP) => (await Actor.create({ name: `${TEMP} 2`, type: "npc" })).id, TEMP);
  await sleep(1500);
  const off = await gm.evaluate((id) => { const r = document.querySelector(`#actors [data-entry-id="${id}"]`)?.getBoundingClientRect(); return r && r.width ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null; }, tempAgain);
  check("the sidebar entry is where a drop off the picture is tried", !!off);
  if (off) {
    await drag(tempAgain, off);
    await sleep(2500);
    check("a drop off the picture brings nobody", (await cast()).length === offBefore);
  }

  // 2026-12-01, her word: "I tried to use the Stagecraft stuff to summon a PC to the stage Chk Chk but nothing appeared"
  const party = await gm.evaluate((sid) => game.scenes.get(sid).flags?.stagecraft?.stage?.party ?? null, ctx.sceneId);
  const pcId = await gm.evaluate(async (TEMP) => { const u = game.users.getName("PT Player 1"); return (await Actor.create({ name: `${TEMP} PC`, type: "character", ownership: { default: 0, [u.id]: 3 } })).id; }, TEMP);
  await sleep(1500);
  await drag(pcId, spots.right);
  await gm.waitForFunction(() => (game.modules.get("stagecraft")?.api?.cards?.visibleText?.() ?? []).some((t) => t.includes("Actor drop check (temporary) PC")), { timeout: 20000, polling: 500 }).catch(() => {});
  const pcCard = await gm.evaluate((sid, aid) => (game.scenes.get(sid).flags?.stagecraft?.published?.cards ?? []).find((c) => c.id === `summon-${aid}`) ?? null, ctx.sceneId, pcId);
  check(`a player's character dropped on a stage the party is not in (party: ${party}) comes on, drawn`, pcCard?.pc === true && pcCard?.byHand === true && (await cardsOnStage()).some((t) => t.includes("Actor drop check (temporary) PC")), JSON.stringify({ party, card: pcCard && { pc: pcCard.pc, byHand: pcCard.byHand, at: pcCard.at } }));
  await gm.screenshot({ path: path.join(SHOTS, "04-pc-on-a-party-less-stage.png") });
  await gm.evaluate(async (BI) => { const b = await import(`${BI}/foundry/book.mjs`); await b.updateBook((st) => ({ ...st, probeTick: Date.now() })); return null; }, BI);
  await sleep(3000);
  check("the Book moving its party leaves a character put on by hand", (await cast()).some((m) => m.actorId === pcId));

  // 2026-12-01, her word: "if I hit delete on a character on stage that should get rid of them from the scene"
  /** The GM chooses the card (its token controlled, as a click on it does), rests the pointer on bare floor, and presses Delete. */
  const pressDeleteOn = async (cardId) => {
    await sleep(2000);
    const chosen = await gm.evaluate((sid, cardId) => {
      const t = canvas.tokens?.placeables?.find((p) => p.document.getFlag("stagecraft", "card") === cardId);
      if (!t) return false;
      t.control({ releaseOthers: true });
      return true;
    }, ctx.sceneId, cardId);
    const bare = await gm.evaluate(() => { const r = document.querySelector("#stagecraft-stage canvas").getBoundingClientRect(); return { x: Math.round(r.left + r.width * 0.08), y: Math.round(r.top + r.height * 0.2) }; });
    await gm.mouse.move(bare.x, bare.y);
    await sleep(400);
    await gm.keyboard.press("Delete");
    await gm.waitForFunction(async (BI, sid, cardId) => !(await (await import(`${BI}/foundry/stage.mjs`)).readAuthoredCast(sid)).some((m) => m.portraitId === cardId), { timeout: 10000, polling: 400 }, BI, ctx.sceneId, cardId).catch(() => {});
    return chosen && !(await cast()).some((m) => m.id === cardId);
  };
  // the Boss's guard: with the card chosen but the GM typing (focus in a text field), Delete is the field's own
  await gm.evaluate((cardId) => { canvas.tokens?.placeables?.find((p) => p.document.getFlag("stagecraft", "card") === cardId)?.control({ releaseOthers: true }); }, `summon-${pcId}`);
  const field = await gm.evaluate(() => { const el = document.querySelector("#chat-message, textarea[name=content], .chat-form textarea, input[type=search]"); if (!el) return null; el.focus(); return el.tagName + (el.id ? "#" + el.id : ""); });
  await gm.keyboard.press("Delete");
  await gm.keyboard.press("Backspace");
  await sleep(2500);
  check(`typing in a text field (${field}), Delete and Backspace leave the chosen card`, !!field && (await cast()).some((m) => m.actorId === pcId));
  await gm.evaluate(() => document.activeElement?.blur?.());
  const pcGone = await pressDeleteOn(`summon-${pcId}`);
  check("Delete on a character put on by hand takes them off the stage", pcGone && !(await cast()).some((m) => m.actorId === pcId));
  const personGone = await pressDeleteOn(ctx.person.card);
  check(`Delete on one of the scene's people (${ctx.person.name}) takes them off the stage`, personGone);
  await gm.screenshot({ path: path.join(SHOTS, "05-after-delete.png") });

  // "though we should remember who is specified as being in the scene in case we want to reset that"
  const label = await gm.evaluate(() => game.i18n.localize("BLANKINHERITANCE.Wings.PeopleBack"));
  await gm.evaluate(async (BI, sid) => { await (await import(`${BI}/foundry/stagecraft-bridge.mjs`)).scenePeopleBack(game.scenes.get(sid)); return null; }, BI, ctx.sceneId);
  await sleep(3000);
  const after = (await cast()).map((m) => m.id).sort();
  const present = await gm.evaluate(async (BI, sid) => { const { briefOfScene, portraitIdFor } = await import(`${BI}/foundry/stage-cast.mjs`); const b = await briefOfScene(game.scenes.get(sid)); return (b?.cast ?? []).filter((m) => m.present === true).map((m) => portraitIdFor(m)).sort(); }, BI, ctx.sceneId);
  check(`"${label}" leaves exactly the people the scene begins with`, JSON.stringify(after) === JSON.stringify(present), JSON.stringify({ after, present }));
  await gm.screenshot({ path: path.join(SHOTS, "06-people-back.png") });
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  try {
    if (ctx) await gm.evaluate(async (BI, sid, before, TEMP) => {
      const { removeFromStage } = await import(`${BI}/foundry/stage.mjs`);
      const scene = game.scenes.get(sid);
      const keep = new Set(before);
      for (const m of scene.getFlag("blank-inheritance", "stage")?.cast ?? []) if (!keep.has(m.portraitId)) await removeFromStage(scene, m.portraitId);
      for (const a of game.actors.filter((x) => x.name.startsWith(TEMP))) await a.delete();
    }, BI, ctx.sceneId, ctx.before, TEMP);
    if (ctx.wasPaused) await gm.evaluate(() => game.togglePause(true, { broadcast: true }));
  } catch (err) { console.log("could not tidy the rig:", err.message); }
  if (logs.length) console.log(logs.slice(0, 10).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
