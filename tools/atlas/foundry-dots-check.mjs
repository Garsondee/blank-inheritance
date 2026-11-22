/**
 * Check the Atlas's scene dots in a real, running Foundry, driven from headless Chrome with REAL mouse input (design/atlas.md section 8; the
 * editor's own rule, design/location-editor.md section 11: calling handlers proves the handler, not the tool).
 *
 * It does what the GM does: opens the Location Editor on the Campaign Map and sees every GM Book scene as a dot; presses one (its place opens
 * in the Story tab); drags one onto another place (the move is staged, its journeys judged, nothing written) and cancels it; drags the map
 * from empty ground (it pans, nothing is staged); switches the dots off and on; closes the editor (the dots go). It never presses Save, and
 * removes anything the editor wrote to its storage while it ran.
 *
 *   node tools/atlas/foundry-dots-check.mjs [--url http://localhost:30100] [--storage <module storage dir>] [--shots <dir>]
 *
 * By default the playtest rig's Foundry (port 30100, world blank-inheritance-playtest: `node tools/playtest/pt.mjs build`, then the
 * `foundry-playtest` preview). Rendering is software (SwiftShader): nothing here needs the GPU, and Ingram games on it.
 */

import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const { values } = parseArgs({ options: { url: { type: "string" }, storage: { type: "string" }, shots: { type: "string" }, scene: { type: "string" }, to: { type: "string" } } });
const URL = values.url ?? "http://localhost:30100";
const STORAGE = values.storage ?? (URL.endsWith(":30000") ? path.join(repo, "module", "blank-inheritance", "storage") : path.join(repo, "tools", "playtest", "foundry-data", "Data", "modules", "blank-inheritance", "storage"));
const SCENE = values.scene ?? "c1e2-the-range"; // a Book page whose dot is dragged (The Range: approximate, at The Proving Ground)
const TARGET = values.to ?? "the-muster-yard"; // the place it is dragged onto
if (values.shots) mkdirSync(values.shots, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let step = "start";
const check = (name, pass, detail = "") => { step = name; results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };
const before = new Set(existsSync(STORAGE) ? readdirSync(STORAGE) : []);

const browser = await puppeteer.launch({
  executablePath: process.env.PT_CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  protocolTimeout: 600000,
  args: ["--hide-scrollbars", "--window-size=1600,1000", "--force-device-scale-factor=1", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  defaultViewport: { width: 1600, height: 1000 }
});
const page = await browser.newPage();
const logs = [];
page.on("console", (m) => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) logs.push(m.text().slice(0, 300)); });
// Foundry's own SceneControls#activate reads its toolbar element, which this adventure's world never renders, whenever the editor claims the canvas
// (foundry.mjs, "this.element.querySelector(`button.layer...`)"): known, older than the dots, and the journeys check meets it too. Said, not counted.
const known = [];
const isKnown = (e) => /reading 'querySelector'/.test(e.message) && /at activate \(.*\/scripts\/foundry\.mjs/.test(String(e.stack ?? "").split("\n")[1] ?? "");
page.on("pageerror", (e) => (isKnown(e) ? known : logs).push(`pageerror during "${step}": ${e.message} @ ${String(e.stack ?? "").split("\n").slice(1, 3).map((l) => l.trim()).join(" < ")}`));
// a missing file is named by its address (the console line alone does not say which)
// Two files the editor asks for before they exist, by design (it reads a missing one as empty): its save ledger and its session autosave.
const OPTIONAL = [/\/data\/campaign\/campaign\/location-edits\.json$/, /\/storage\/location-draw-session\.json$/];
page.on("response", (r) => {
  const where = r.url().replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (r.status() === 404 && !OPTIONAL.some((re) => re.test(where))) logs.push(`404 during "${step}": ${where}`);
});
const shot = async (name) => { if (values.shots) await page.screenshot({ path: path.join(values.shots, `${name}.png`) }); };
const $ = (sel) => `#bi-location-editor ${sel}`;
const exists = (sel) => page.evaluate((s) => Boolean(document.querySelector(s)), $(sel));
const waitFor = (fn, arg, timeout = 30000) => page.waitForFunction(fn, { timeout, polling: 200 }, arg).then(() => true).catch(() => false);
const toClient = (p) => page.evaluate((pt) => { const c = canvas.clientCoordinatesFromCanvas(pt); return { x: c.x, y: c.y }; }, p);
const onBoard = (c) => page.evaluate((pt) => document.elementFromPoint(pt.x, pt.y)?.id === "board", c);
const managerIdle = () => page.evaluate(() => ({ state: canvas.mouseInteractionManager?.state, current: canvas.currentMouseManager ?? null }));
const dotOf = (sceneId) => page.evaluate((id) => { const d = canvas.locationDraw.sceneDots.find((x) => x.sceneId === id); return d ? { x: d.x, y: d.y, key: d.key, label: d.label, locationId: d.locationId } : null; }, sceneId);

/** A real drag with the mouse: press, move in small steps (Foundry throttles drag moves to its ticker), release. */
async function drag(from, to, steps = 14) {
  await page.mouse.move(from.x, from.y);
  await sleep(120);
  await page.mouse.down();
  await sleep(120);
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    await sleep(45);
  }
  await sleep(150);
  await page.mouse.up();
  await sleep(600);
}

try {
  // ---- in, as the GM, on the Campaign Map
  await page.goto(`${URL}/join`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 60000 });
  if (await page.$('select[name="userid"]')) {
    await page.evaluate(() => { const s = document.querySelector('select[name="userid"]'); const o = [...s.options].find((x) => x.textContent.trim() === "Gamemaster"); s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); });
  } else {
    await page.type('input[name="username"]', "Gamemaster");
  }
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 180000 });
  await sleep(2000);
  await page.evaluate(() => { for (const app of foundry.applications.instances.values()) app.close?.(); });
  const hub = await page.evaluate(() => game.scenes.find((s) => s.getFlag("blank-inheritance", "sourceId") === "the-city")?.id ?? null);
  check("the world has the Campaign Map hub scene", !!hub);
  step = "viewing the hub";
  await page.evaluate(async (id) => { const idle = async () => { while (canvas.loading) await new Promise((r) => setTimeout(r, 100)); }; await idle(); await game.scenes.get(id).view(); await idle(); }, hub);
  await page.waitForFunction((id) => canvas.scene?.id === id && canvas.ready, { timeout: 120000, polling: 500 }, hub);
  await sleep(4000);
  const hubErrors = logs.splice(0); // viewing this world's hub throws in Foundry's own scene-controls code before the editor is involved (the journeys check says the same)
  if (hubErrors.length) console.log(`(viewing the hub, before the editor: ${hubErrors.length} error(s) of Foundry's own, not counted: ${hubErrors[0].slice(0, 160)})`);

  step = "opening the editor";
  await page.evaluate(() => game.modules.get("blank-inheritance").api.openLocationEditor());
  await page.waitForFunction(() => canvas.locationDraw?.active === true, { timeout: 30000 });
  await page.waitForFunction(() => canvas.locationDraw.publishedSummary.state === "ok", { timeout: 120000, polling: 500 });
  const dotsCame = await waitFor(() => canvas.locationDraw.sceneDots?.length > 0, null, 90000);
  const dots = await page.evaluate(() => canvas.locationDraw.sceneDots.map((d) => ({ id: d.sceneId, n: d.number, sev: d.severity, place: d.locationId })));
  check("every GM Book scene that stands somewhere is a dot on the map", dotsCame && dots.length >= 20, `${dots.length} dots; ${dots.filter((d) => d.sev).length} ringed (${[...new Set(dots.filter((d) => d.sev).map((d) => d.sev))].join(", ")})`);
  const switchOn = await page.evaluate((s) => document.querySelector(s)?.checked === true, $('[data-action="toggleDots"]'));
  check("the Story tab has the Scene dots switch, on", switchOn);

  // ---- frame the dragged scene and its target, clear of the panel
  const target = await page.evaluate((id) => { const s = canvas.locationDraw.publishedShapes.find((x) => x.id === id); if (!s) return null; const b = s.bounds; return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, name: s.name ?? s.id }; }, TARGET);
  let dot = await dotOf(SCENE);
  check(`the dot for ${SCENE} and the place ${TARGET} are both on the map`, !!dot && !!target, JSON.stringify({ dot: dot?.label, at: dot?.locationId, target: target?.name }));
  await page.evaluate(async ({ a, b }) => {
    const panel = document.querySelector("#bi-location-editor")?.getBoundingClientRect();
    const free = window.innerWidth - (panel ? panel.right : 0);
    const scale = 0.5;
    // centre the pair in the part of the screen the panel leaves free
    const shift = (panel ? panel.right / 2 : 0) / scale;
    await canvas.animatePan({ x: (a.x + b.x) / 2 - shift, y: (a.y + b.y) / 2, scale, duration: 0 });
    void free;
  }, { a: dot, b: target });
  await sleep(900);
  dot = await dotOf(SCENE);
  const dotClient = await toClient(dot);
  const targetClient = await toClient(target);
  check("both are on screen, clear of the panel", (await onBoard(dotClient)) && (await onBoard(targetClient)), JSON.stringify({ dotClient, targetClient }));
  await shot("dots-1-shown");

  // ---- a press on a dot opens its scene's place in the Story tab
  const editorBefore = await exists(".bi-story__editor-title");
  await page.mouse.click(dotClient.x, dotClient.y);
  const opened = await waitFor((sel) => Boolean(document.querySelector(sel)), $(".bi-story__editor-title"), 10000);
  const title = await page.evaluate((sel) => document.querySelector(sel)?.textContent?.trim() ?? "", $(".bi-story__editor-title"));
  check("pressing a dot opens that scene's place in the Story tab", !editorBefore && opened, title);

  // ---- dragged onto another place: staged with its journeys judged, nothing written
  const filesBefore = new Set(existsSync(STORAGE) ? readdirSync(STORAGE) : []);
  await drag(dotClient, targetClient);
  const staged = await waitFor((sel) => Boolean(document.querySelector(sel)), $('[data-action="confirmStage"]'), 15000);
  const card = await page.evaluate((sel) => document.querySelector(sel)?.closest(".bi-story__editor")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 400) ?? "", $('[data-action="confirmStage"]'));
  check("dragging the dot onto a place stages the move, as Pick on the map does", staged && card.includes(target.name), card.slice(0, 160));
  const whatIf = await waitFor((sel) => Boolean(document.querySelector(sel)), $(".bi-story__whatif"), 20000);
  check("its journeys are judged before anything is saved", whatIf);
  const idle1 = await managerIdle();
  check("the canvas's mouse manager is back at rest (no wedge)", idle1.state === 1 && idle1.current === null, JSON.stringify(idle1));
  const filesAfter = existsSync(STORAGE) ? readdirSync(STORAGE).filter((f) => !filesBefore.has(f) && /^location-edit-/.test(f)) : [];
  check("nothing was written by the drag alone", filesAfter.length === 0, filesAfter.join(", "));
  await shot("dots-2-staged");
  await page.evaluate((sel) => document.querySelector(sel)?.click(), $('[data-action="cancelStage"]'));
  check("Cancel lets the staged move go", await waitFor((sel) => !document.querySelector(sel), $('[data-action="confirmStage"]'), 10000));

  // ---- a drag from empty ground still pans the map
  const pivot0 = await page.evaluate(() => ({ x: canvas.stage.pivot.x, y: canvas.stage.pivot.y }));
  const empty = { x: Math.min(1500, targetClient.x + 220), y: Math.max(120, targetClient.y - 200) };
  const emptyHasDot = await page.evaluate((pt) => { const p = canvas.canvasCoordinatesFromClient(pt); const r = 14 / canvas.stage.scale.x; return canvas.locationDraw.sceneDots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) <= r); }, empty);
  await drag(empty, { x: empty.x - 160, y: empty.y + 90 }, 10);
  const pivot1 = await page.evaluate(() => ({ x: canvas.stage.pivot.x, y: canvas.stage.pivot.y }));
  check("a drag from empty ground still pans the map, and stages nothing", !emptyHasDot && Math.hypot(pivot1.x - pivot0.x, pivot1.y - pivot0.y) > 50 && !(await exists('[data-action="confirmStage"]')), JSON.stringify({ pivot0, pivot1 }));

  // ---- the switch
  await page.evaluate((sel) => document.querySelector(sel)?.click(), $('[data-action="toggleDots"]'));
  check("switching the dots off takes them off the map", await waitFor(() => canvas.locationDraw.sceneDots.length === 0, null, 10000));
  await page.evaluate((sel) => document.querySelector(sel)?.click(), $('[data-action="toggleDots"]'));
  check("and on again brings them back", await waitFor(() => canvas.locationDraw.sceneDots.length > 0, null, 10000));

  // ---- leaving the editor
  await page.evaluate(() => { for (const app of foundry.applications.instances.values()) if (app.id === "bi-location-editor") app.close(); });
  check("closing the editor takes the dots with it", await waitFor(() => canvas.locationDraw?.sceneDotsShown === false, null, 10000));
  if (known.length) console.log(`(Foundry's own scene-controls error, known and not counted, ${known.length}x: ${known[0].slice(0, 140)})`);
  check("no errors in the page while it ran", logs.length === 0, logs.slice(0, 3).join(" | "));
} catch (err) {
  check(`no exception (at "${step}")`, false, String(err?.message ?? err).slice(0, 300));
} finally {
  // anything the editor wrote while this ran (its session autosave, a record) goes
  for (const f of existsSync(STORAGE) ? readdirSync(STORAGE) : []) if (!before.has(f)) rmSync(path.join(STORAGE, f), { force: true });
  await browser.close();
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exitCode = passed === results.length ? 0 : 1;
