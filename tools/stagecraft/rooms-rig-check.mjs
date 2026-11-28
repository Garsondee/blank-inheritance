#!/usr/bin/env node
/**
 * Rooms mode in the playtest rig, as the GM and two players (design/stagecraft/rooms.md §13, stage three): real Foundry on
 * port 30100, three browser contexts, real pointer events, SwiftShader only (never the graphics card she games on).
 *
 *   node tools/book/push-rig.mjs                     (the adventure's code into the rig; then start foundry-playtest)
 *   node tools/stagecraft/rooms-rig-check.mjs [--shots <dir>] [--keep]
 *
 * It copies Stagecraft (dist, lang, styles, manifest) and the stages file into the rig, and adds two things that exist in
 * the rig alone and never in the repo's module: the test house's plan (module/stagecraft/test/rooms-fixture.mjs) and a
 * stage of the rig's own, "test-bed-rooms", the tea house at night's picture with a `rooms` entry. Then:
 *
 *   0. Setup, as the GM: two test players and their characters, each with sf2e's own exploration activities on the sheet;
 *      a scene on that stage, made active; and the world's rooms switch, off until now, turned on.
 *   1. Show the rooms (the GM's desk, opened by itself): the plan on all three screens, nothing unfound on a player's.
 *   2. Where do you go?: each player's window shrinks to one line, and the places they may go light up.
 *   3. Player A presses the front office, player B the stair's Down: both picks on all three screens as they come.
 *   4. Player B reloads mid-round: the plan, both picks and B's own pick come back.
 *   5. Go: everybody moves at once; the cellar unfolds on every screen.
 *   6. Player B presses their own token and chooses Search: it is saved to B's sheet, and B's token wears its badge on
 *      every screen.
 *   7. Round two: B into the cellar room, A stays; Go. B's Search rolls a secret Perception check (the `secret` trait and
 *      the GM-only message mode) against the coal door: on the GM's screen alone, its find on her desk, the plan unchanged.
 *      (The d20 is forced to 20 on the GM's screen for that roll alone, so the find is certain; the report says so.)
 *   8. Reveal: the coal door is drawn on both players' plans.
 *   9. The GM's key for the cards, in her own panel: the cards show under the plan.
 *  10. Play this room, and Back to the plan: the plan comes down on every screen and goes up again, every token in place.
 *  11. The record: the Book's events hold the rounds, the look, the reveal and the room played.
 *  12. Back to the stage; and with the world's switch off, no screen may show a plan.
 * And on every screen, no error. Leaves the world as it found it (unless --keep).
 */
import path from "node:path";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { joinFoundry, puppeteer } from "../playtest/browser/chrome.mjs";
import { CHROME, FOUNDRY_URL, MODULE_DIR, REPO, STAGECRAFT_DIR } from "../playtest/paths.mjs";
import { chromeArgs } from "./bench/kit.mjs";

const args = process.argv.slice(2);
const SHOTS = args.includes("--shots") ? path.resolve(args[args.indexOf("--shots") + 1]) : null;
const KEEP = args.includes("--keep");
const PLAYERS = ["Rooms test player A", "Rooms test player B"];
const RECRUITS = ["Rooms test recruit A", "Rooms test recruit B"];
// --scene <stage id>: a real scene of the adventure instead of the test house: its stage, its GM Book page's `## Rooms`
// and its plan file, on a scene of the run's own carrying that stage (so the run never touches a scene the sync made)
const REAL = args.includes("--scene") ? args[args.indexOf("--scene") + 1] : null;
const SCENE = REAL ? `Rooms test: ${REAL} (rig)` : "Rooms test (rig)";
const STAGE = REAL ?? "test-bed-rooms";
// for each real scene: where the six arrive; the way A takes (its plan id) and the room it leads to; what must stay off a
// player's page until it is found; the page's words the GM's plan must carry (labels and sheet titles); someone a player
// sees once there; and what the round leaves in the record (in words, never an id)
const REAL_SCENES = {
  "b1c1e1s3-intake-medicals": {
    arrive: "intake-hall@ground", way: "behind-the-screen--intake-hall", into: "behind-the-screen@ground", intoLabel: "Behind the screen",
    leaks: ["Behind the screen", "BEHIND THE SCREEN", "behind-the-screen", "desk", "DESK", "Mordant", "MORDANT"],
    stillHidden: ["desk", "DESK", "doctors-desk"], gmWords: ["THE INTAKE HALL", "BEHIND THE SCREEN", "DESK", "MEDICAL"], person: "Mordant", place: "at-medical",
    recordWords: /Through the door/, recordIds: /behind-the-screen|doctors-desk|intake-hall@/
  },
  "b1c1e1s11-flood-tunnel-clearance": {
    arrive: "ladder-head@outside", way: "ladder", into: "panel@cellar", intoLabel: "The panel",
    leaks: ["Sanza", "SANZA", "Nib", "NEST", "OUTFALL", "Marsh", "MARSH", "Vetch", "VETCH", "nest@", "outfall@"],
    stillHidden: ["NEST", "OUTFALL", "nest@", "outfall@", "Marsh", "MARSH", "Vetch", "VETCH"],
    gmWords: ["THE LADDER HEAD", "THE PANEL", "THE SLUICE", "THE NEST", "THE OUTFALL", "THE STREET", "THE DRAIN"], person: "Sanza", place: "at-flood-tunnel",
    recordWords: /Climb down/, recordIds: /ladder-head@|panel@|@cellar|nest|outfall/
  },
  "b1c1e2s3-slack-water": {
    arrive: "wall@ground", way: "rocks--wall", into: "rocks@ground", intoLabel: "The rocks",
    leaks: ["ROCKS", "WATERLINE", "rocks@", "waterline@", "Vetch", "VETCH"],
    stillHidden: ["WATERLINE", "waterline@", "Vetch", "VETCH"],
    gmWords: ["THE WALL", "THE ROCKS", "THE WATERLINE", "THE END PIER", "THE SEA WALL"], person: "Evangeline", place: "at-sea-wall",
    recordWords: /Rooms test recruit A/, recordIds: /rocks@|wall@|waterline@|end-pier@/
  }
};
const R = REAL ? REAL_SCENES[REAL] : null;
if (REAL && !R) throw new Error(`no real-scene flow for ${REAL}: add it to REAL_SCENES`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => {
  results.push(Boolean(pass));
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

/* ---------------------------------------------------------------- the rig's own files */

const { PLAN } = await import(pathToFileURL(path.join(REPO, "module", "stagecraft", "test", "rooms-fixture.mjs")).href);
const SC = path.join(REPO, "module", "stagecraft");
for (const part of ["dist", "lang", "styles", "module.json"]) cpSync(path.join(SC, part), path.join(STAGECRAFT_DIR, part), { recursive: true });
const stages = JSON.parse(readFileSync(path.join(REPO, "module", "blank-inheritance", "stagecraft", "stages.json"), "utf8"));
const night = stages.stages["b1c1e1s1-night"];
// a stage of the rig's own: the tea house at night's picture and light, no people of the scene's, and the test house's rooms
if (!REAL) stages.stages[STAGE] = {
  description: { ...night.description, marks: [] },
  rooms: {
    plan: PLAN.id,
    arrive: "kiosk@ground",
    round: "explore",
    finds: "press",
    people: [{ id: "porter", at: "front@ground", name: "Porter" }],
    rooms: {
      store: { hidden: [{ id: "coal-door", name: "The coal door", dc: 16, reveals: "w-coal", tell: "Behind the coal heap, an iron hatch in the wall, barred from this side. It must open onto the quay." }] }
    }
  }
};
mkdirSync(path.join(MODULE_DIR, "stagecraft", "plans"), { recursive: true });
writeFileSync(path.join(MODULE_DIR, "stagecraft", "stages.json"), JSON.stringify(stages, null, 2));
writeFileSync(path.join(MODULE_DIR, "stagecraft", "plans", `${PLAN.id}.json`), JSON.stringify(PLAN, null, 2));
// the adventure's own plans (push-rig does not copy stagecraft/)
cpSync(path.join(REPO, "module", "blank-inheritance", "stagecraft", "plans"), path.join(MODULE_DIR, "stagecraft", "plans"), { recursive: true });
// a real scene's paintings, its rooms' own pictures with them (push-rig copies the backdrops and people, not the scene
// pictures; regression: the flood tunnel's new painting was not in the rig, and its scene came up a bare grid)
if (REAL) {
  mkdirSync(path.join(MODULE_DIR, "assets", "scenes"), { recursive: true });
  for (const id of [STAGE, ...Object.values(stages.stages[STAGE]?.rooms?.stages ?? {})]) {
    const src = stages.stages[id]?.description?.painting?.src;
    if (src) cpSync(path.join(REPO, "module", "blank-inheritance", "assets", "scenes", path.basename(src)), path.join(MODULE_DIR, "assets", "scenes", path.basename(src)));
  }
}
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

/* ---------------------------------------------------------------- the rig is free? */

const status = await fetch(`${FOUNDRY_URL}/api/status`).then((r) => r.json()).catch(() => null);
if (!status) throw new Error(`the rig's Foundry is not answering on ${FOUNDRY_URL}: start the foundry-playtest preview first`);
if ((status.users ?? 0) > 0) throw new Error(`somebody is in the rig (${status.users} users): stop, and ask its holder`);

/* ---------------------------------------------------------------- the seats */

const errors = [];
const watch = (p, who) => {
  p.on("pageerror", (e) => errors.push(`[${who}] ${e.stack ?? e.message}`));
  p.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/favicon|\.mp3|\.ogg|\.webm|\.webp|\.png|\.jpg|Failed to load resource|AudioContext|autoplay/i.test(t)) return;
    // Foundry's own notices about the screen it is on: below 1366 x 768 (a 1280 x 720 laptop gets it too), and the rig's CPU
    // drawing (SwiftShader); neither is a fault of anything under test
    if (/requires a screen resolution of|hardware acceleration enabled/i.test(t)) return;
    // an Error logged as an argument reads "JSHandle@error" in the text: its message and stack are fetched instead
    if (!/JSHandle@/.test(t)) return void errors.push(`[${who}] ${t.slice(0, 600)}`);
    const at = errors.push(`[${who}] ${t.slice(0, 600)}`) - 1;
    Promise.all(m.args().map((a) => a.evaluate((v) => (v instanceof Error ? v.stack ?? v.message : typeof v === "string" ? v : JSON.stringify(v))).catch(() => "?")))
      .then((parts) => { errors[at] = `[${who}] ${parts.join(" ").slice(0, 900)}`; });
  });
};
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: chromeArgs({ width: 1920, height: 1080 }), defaultViewport: null });
const seat = async (name, size, who) => {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport(size);
  watch(p, who);
  await joinFoundry(p, name);
  await sleep(3000);
  // anything a first login opens (an agreement, a welcome) is closed, as the live checks do
  await p.evaluate(() => { for (const app of foundry.applications.instances.values()) if (!["bi-command-bar", "bi-objectives", "bi-session-rail", "bi-book", "bi-rooms-desk"].includes(app.id)) app.close?.(); });
  await quiet(p);
  return p;
};
/**
 * Foundry's notices put away: on SwiftShader it warns, for good, that there is no hardware acceleration, in a banner across
 * the top of the screen that lies over the plan's top rooms (a rig's banner, never at her table).
 */
const quiet = (p) => p.evaluate(() => {
  try { ui.notifications?.clear?.(); } catch {}
  for (const n of document.querySelectorAll("#notifications .notification, #notifications li")) n.remove();
});
// a page behind the others has its animations paused (the plan's fade-in among them), so a shot brings it to the front
// first and lets the motion finish, as a real screen in front of its player would
const shot = async (p, name) => {
  if (!SHOTS) return;
  await p.bringToFront();
  await quiet(p);
  await sleep(900);
  await p.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};
const until = async (p, fn, arg, timeout = 20000) => p.waitForFunction(fn, { timeout, polling: 250 }, arg).then(() => true).catch(() => false);

/** A real press: the pointer moves to a point and presses there. Says what is under the point if it is not the target. */
async function press(p, selectorOrPoint, what) {
  await quiet(p);
  const at = typeof selectorOrPoint === "string"
    ? await p.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, selectorOrPoint)
    : selectorOrPoint;
  if (!at) throw new Error(`nothing to press for ${what}`);
  // what the pointer will really reach there: a press on the plan must reach the plan, a key its key
  const under = await p.evaluate(({ x, y, sel }) => {
    const hit = document.elementFromPoint(x, y);
    const ok = sel ? !!hit?.closest(sel) : !!hit?.closest(".stagecraft-rooms");
    return ok ? null : (hit ? `${hit.tagName.toLowerCase()}${hit.id ? "#" + hit.id : ""}.${[...hit.classList].join(".")}` : "nothing");
  }, { x: at.x, y: at.y, sel: typeof selectorOrPoint === "string" ? selectorOrPoint : null });
  if (under) console.log(`  note: the press for ${what} lands on ${under}`);
  await p.mouse.move(at.x, at.y, { steps: 6 });
  await p.mouse.down();
  await p.mouse.up();
  await sleep(300);
  return at;
}

/** A point inside a room on this screen's plan: its label's middle (no token ever stands on a label), its key, or its middle. */
const roomPoint = (p, landing) => p.evaluate((landing) => {
  const r = game.modules.get("stagecraft").api.rooms.drawn()?.report;
  const label = r?.labels.find((l) => l.landing === landing)?.box;
  if (label) return { x: label.x + label.w / 2, y: label.y + label.h / 2 };
  const key = r?.keys.find((k) => k.landing === landing)?.at;
  if (key) return { x: key[0], y: key[1] };
  const room = r?.rooms.find((x) => x.landing === landing)?.px;
  if (!room) return null;
  const xs = room.map((q) => q[0]), ys = room.map((q) => q[1]);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}, landing);

const plan = (p) => p.evaluate(() => {
  const api = game.modules.get("stagecraft").api.rooms;
  const root = document.querySelector(".stagecraft-rooms");
  const d = api.drawn();
  return {
    on: api.on(), showing: api.showing(),
    picks: root ? root.querySelectorAll(".rooms-pick").length : 0,
    lit: root ? root.querySelectorAll(".rooms-room.is-target, .rooms-chip.is-target").length : 0,
    hatches: root ? root.querySelectorAll(".rooms-hatch").length : 0,
    tokens: Object.fromEntries((d?.tokens ?? []).map((t) => [t.id, t.landing])),
    badges: Object.fromEntries([...(root?.querySelectorAll(".rooms-token") ?? [])].map((el) => [el.dataset.token, el.dataset.badge ?? ""])),
    floors: [...(root?.querySelectorAll('.rooms-sheet[data-unfolded="1"]') ?? [])].map((g) => g.dataset.floor),
    // Foundry's chat box, floated in the lower right beside a folded sidebar: how many sheets lie under it
    chatClash: (() => {
      const c = [...document.querySelectorAll("#chat-notifications .chat-input")].find((el) => !el.closest("#sidebar"))?.getBoundingClientRect();
      if (!c || !c.width) return 0;
      return [...(root?.querySelectorAll(".rooms-paper") ?? [])].map((p) => p.getBoundingClientRect()).filter((p) => c.left < p.right && c.right > p.left && c.top < p.bottom && c.bottom > p.top).length;
    })(),
    // rooms mode's own windows (the round's prompt, the activity menu, the GM's desk): how many sheets lie under them
    windowClash: (() => {
      const wins = [...document.querySelectorAll(".bi-choice-window--rooms, #bi-rooms-activity, #bi-rooms-desk")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
      const papers = [...(root?.querySelectorAll(".rooms-paper") ?? [])].map((p) => p.getBoundingClientRect());
      return papers.filter((p) => wins.some((c) => c.left < p.right && c.right > p.left && c.top < p.bottom && c.bottom > p.top)).length;
    })(),
    html: root?.innerHTML ?? "",
    window: document.querySelector(".bi-choice-window--rooms .bi-choice__hint")?.textContent?.trim() ?? null,
    mine: document.querySelector(".bi-choice__mine")?.textContent?.trim() ?? null
  };
});

const gm = await seat("Gamemaster", { width: 1920, height: 1080 }, "GM");
// a scene still loading refuses to be left (Scene#view: "You cannot switch Scenes until resources finish loading"), so the
// GM's first scene settles before the test scene is made active
await until(gm, () => !canvas.loading, null, 120000);

/* ---------------------------------------------------------------- 0. setup, as the GM */

const before = await gm.evaluate(async ({ PLAYERS, RECRUITS, SCENE, STAGE, description }) => {
  const snapshot = {
    book: foundry.utils.deepClone(game.settings.get("blank-inheritance", "bookState")),
    messages: game.messages.map((m) => m.id),
    active: game.scenes.active?.id ?? null,
    mode: game.settings.get("blank-inheritance", "roomsMode"),
    places: foundry.utils.deepClone(game.settings.get("blank-inheritance", "roomsPlaces")),
    paused: game.paused
  };
  const users = [];
  for (const name of PLAYERS) users.push(game.users.getName(name) ?? (await User.create({ name, role: CONST.USER_ROLES.PLAYER })));
  const pack = game.packs.get("sf2e.actions");
  const docs = await pack.getDocuments();
  const slug = (d) => d.system?.slug ?? d.slug;
  const items = docs.filter((d) => ["search", "avoid-notice", "investigate", "scout"].includes(slug(d))).map((d) => d.toObject());
  const actors = [];
  for (let i = 0; i < RECRUITS.length; i++) {
    let a = game.actors.getName(RECRUITS[i]);
    if (!a) {
      a = await Actor.create({ name: RECRUITS[i], type: "character" });
      await a.createEmbeddedDocuments("Item", items);
    }
    await a.update({ [`ownership.${users[i].id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER, "system.exploration": [] });
    await users[i].update({ character: a.id });
    actors.push(a);
  }
  let scene = game.scenes.getName(SCENE);
  if (!scene) {
    scene = await Scene.create({
      name: SCENE, width: 1920, height: 960, background: { src: description.painting.src },
      flags: { "blank-inheritance": { sourceId: STAGE }, stagecraft: { stage: description } }
    });
  }
  await game.settings.set("blank-inheritance", "roomsLive", { v: 1, live: null });
  await game.settings.set("blank-inheritance", "roomsPlaces", { v: 1, places: {} });
  await game.settings.set("blank-inheritance", "roomsMode", true);
  // a world left paused shows every player its pause banner over the plan: the round is played with the game running
  if (game.paused) game.togglePause(false, { broadcast: true });
  await scene.activate();
  return { snapshot, users: users.map((u) => u.id), actors: actors.map((a) => a.id), scene: scene.id, items: items.length };
}, { PLAYERS, RECRUITS, SCENE, STAGE, description: { ...stages.stages[STAGE].description, skin: stages.skin } });
const [A, B] = before.actors;
check("setup: two test players, their characters with sf2e's own exploration activities, a scene of the rig's own stage", before.items === 4 && before.actors.length === 2, `${before.items} activities each`);
try {

  // activating a scene views it on every screen; should the GM's view not follow (a canvas still busy), she views it herself
  if (!(await until(gm, (id) => canvas?.scene?.id === id, before.scene, 30000))) {
    await until(gm, () => !canvas.loading, null, 60000);
    await gm.evaluate((id) => game.scenes.get(id)?.view(), before.scene);
  }
  await until(gm, (id) => canvas?.scene?.id === id && !!document.querySelector("#stagecraft-stage"), before.scene, 60000);
  const deskUp = await until(gm, () => !!document.querySelector("#bi-rooms-desk"), null, 20000);
  check("the GM's rooms desk opens by itself on a scene with rooms, the world's switch on", deskUp);

  const pa = await seat(PLAYERS[0], { width: 1920, height: 1080 }, "A");
  const pb = await seat(PLAYERS[1], { width: 1280, height: 720 }, "B");
  for (const p of [pa, pb]) await until(p, (id) => canvas?.scene?.id === id && !!document.querySelector("#stagecraft-stage"), before.scene, 60000);
  await shot(gm, "0-gm-desk");

  /* ---------------------------------------------------------------- 1. show the rooms */

  await press(gm, '#bi-rooms-desk [data-action="show"]', "Show the rooms");
  for (const p of [gm, pa, pb]) await until(p, () => game.modules.get("stagecraft").api.rooms.showing(), null, 20000);
  let g = await plan(gm), a = await plan(pa), b = await plan(pb);
  check("Show the rooms: the plan is up on all three screens", g.showing && a.showing && b.showing);
  const LEAKS = R ? R.leaks : ["Top room", "TOP ROOM", "Outside wall", "OUTSIDE WALL", "attic@", "wall@", "w-coal", "stair:", "Cellar room", "CELLAR ROOM", "Ledger room"];
  const leaked = [a, b].flatMap((x) => LEAKS.filter((w) => x.html.includes(w)));
  check("nothing the table has not found is in a player's page", leaked.length === 0, leaked.join(",") || "clean");
  check("Foundry's chat box lies on no sheet of either player's plan", a.chatClash === 0 && b.chatClash === 0, `${a.chatClash} and ${b.chatClash} sheets under it`);
  await shot(gm, "1-gm-rooms-in"); await shot(pa, "1-player-a"); await shot(pb, "1-player-b-laptop");
  if (R) await realFlow({ gm, pa, pb, A, B });
  else {

  /* ---------------------------------------------------------------- 2. where do you go? */

  await press(gm, '#bi-rooms-desk [data-action="round"]', "Where do you go?");
  for (const p of [pa, pb]) await until(p, () => !!document.querySelector(".bi-choice-window--rooms") && document.querySelectorAll(".stagecraft-rooms .is-target").length > 0, null, 20000);
  g = await plan(gm); a = await plan(pa); b = await plan(pb);
  check("Where do you go?: each player's window is one line, and the places they may go light up", /Press a lit room/.test(a.window ?? "") && /Press a lit room/.test(b.window ?? "") && a.lit > 0 && b.lit > 0 && g.lit === 0, `lit ${a.lit} and ${b.lit}; the GM's ${g.lit}`);
  check("the round's prompt and the GM's desk lie on no sheet of the plan, on any of the three screens", a.windowClash === 0 && b.windowClash === 0 && g.windowClash === 0, `sheets under them: A ${a.windowClash}, B ${b.windowClash}, the GM ${g.windowClash}`);
  await shot(pa, "2-player-a-picking"); await shot(pb, "2-player-b-picking");

  /* ---------------------------------------------------------------- 3. picks, on the plan */

  await press(pa, await roomPoint(pa, "front@ground"), "the front office");
  const downChip = await pb.evaluate(() => {
    const chip = [...document.querySelectorAll('.stagecraft-rooms .rooms-chip[data-landing="stair@ground"]')].find((c) => /DOWN|▼/.test(c.textContent));
    const r = chip?.querySelector("rect")?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  });
  await press(pb, downChip, "the stair's Down");
  for (const p of [gm, pa, pb]) await until(p, () => document.querySelectorAll(".stagecraft-rooms .rooms-pick").length >= 2, null, 20000);
  g = await plan(gm); a = await plan(pa); b = await plan(pb);
  const deskPicks = await gm.evaluate(() => [...document.querySelectorAll("#bi-rooms-desk .bi-rooms-desk__pick")].map((li) => li.textContent.replace(/\s+/g, " ").trim()));
  check("both picks, made on the plan, are marked on all three screens as they come, and listed on the GM's desk", g.picks === 2 && a.picks === 2 && b.picks === 2 && deskPicks.filter((x) => !/still picking/.test(x)).length === 2, deskPicks.join(" | "));
  await shot(gm, "3-gm-picks"); await shot(pa, "3-player-a-picks");

  /* ---------------------------------------------------------------- 4. a reload mid-round */

  await pb.reload({ waitUntil: "domcontentloaded" });
  await until(pb, () => globalThis.game?.ready === true, null, 120000);
  await until(pb, () => game.modules.get("stagecraft")?.api?.rooms?.showing() && document.querySelectorAll(".stagecraft-rooms .rooms-pick").length >= 2 && !!document.querySelector(".bi-choice__mine"), null, 60000);
  b = await plan(pb);
  check("a reload in the middle of a round: B's plan, both picks and B's own pick come back", b.showing && b.picks === 2 && /Down the stair/.test(b.mine ?? ""), b.mine ?? "no pick shown");
  await shot(pb, "4-player-b-after-reload");

  /* ---------------------------------------------------------------- 5. Go */

  await press(gm, '#bi-rooms-desk [data-action="go"]', "Go");
  for (const p of [gm, pa, pb]) await until(p, (B) => game.modules.get("stagecraft").api.rooms.drawn()?.tokens?.find((t) => t.id === B)?.landing === "stair@cellar", B, 20000);
  g = await plan(gm); a = await plan(pa); b = await plan(pb);
  check("Go: everybody moves at once; the cellar unfolds on every screen", a.tokens[A] === "front@ground" && b.tokens[B] === "stair@cellar" && a.floors.includes("cellar") && b.floors.includes("cellar"), `A in ${a.tokens[A]}, B in ${b.tokens[B]}`);
  await sleep(1200);
  await shot(pa, "5-player-a-after-go"); await shot(pb, "5-player-b-after-go");

  /* ---------------------------------------------------------------- 6. an activity chosen on the token */

  const tokenAt = await pb.evaluate((B) => { const el = document.querySelector(`.stagecraft-rooms .rooms-token[data-token="${B}"]`); const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, B);
  await press(pb, tokenAt, "B's own token");
  await until(pb, () => !!document.querySelector("#bi-rooms-activity"), null, 10000);
  await shot(pb, "6-player-b-activity");
  const searchKey = await pb.evaluate(() => { const b = [...document.querySelectorAll('#bi-rooms-activity [data-action="choose"]')].find((x) => /Search/.test(x.textContent)); const r = b?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
  await press(pb, searchKey, "Search");
  await until(gm, (B) => (game.actors.get(B)?.system?.exploration ?? []).length === 1, B, 15000);
  await until(pa, (B) => document.querySelector(`.stagecraft-rooms .rooms-token[data-token="${B}"]`)?.dataset.badge === "fa-magnifying-glass", B, 15000);
  const sheet = await gm.evaluate((B) => { const a = game.actors.get(B); return (a.system.exploration ?? []).map((id) => a.items.get(id)?.system?.slug ?? a.items.get(id)?.slug); }, B);
  a = await plan(pa);
  check("an activity chosen on B's own token is saved to B's sheet, and B's token wears its badge on another player's screen", sheet.join() === "search" && a.badges[B] === "fa-magnifying-glass", `sheet: ${sheet.join()}; badge on A's screen: ${a.badges[B]}`);
  await pb.evaluate(() => foundry.applications.instances.get("bi-rooms-activity")?.close());

  // Avoid Notice: initiative by Stealth while it is chosen, and back to what it was when it is not (§3.2)
  const aToken = await pa.evaluate((A) => { const el = document.querySelector(`.stagecraft-rooms .rooms-token[data-token="${A}"]`); const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, A);
  await press(pa, aToken, "A's own token");
  await until(pa, () => !!document.querySelector("#bi-rooms-activity"), null, 10000);
  const avoidKey = () => pa.evaluate(() => { const b = [...document.querySelectorAll('#bi-rooms-activity [data-action="choose"]')].find((x) => /Avoid Notice/i.test(x.textContent)); const r = b?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
  await press(pa, await avoidKey(), "Avoid Notice");
  await until(gm, (A) => game.actors.get(A)?.system?.initiative?.statistic === "stealth", A, 15000);
  await until(pb, (A) => document.querySelector(`.stagecraft-rooms .rooms-token[data-token="${A}"]`)?.dataset.badge === "fa-user-secret", A, 15000);
  const stealthy = await gm.evaluate((A) => game.actors.get(A)?.system?.initiative?.statistic, A);
  b = await plan(pb);
  const shut = await until(pa, () => !document.querySelector("#bi-rooms-activity"), null, 5000);
  check("a choice shuts the activity menu, leaving the plan free to press", shut, shut ? "shut" : "still open");
  await shot(pa, "6-player-a-avoid-notice");
  await press(pa, aToken, "A's own token, again");
  await until(pa, () => !!document.querySelector("#bi-rooms-activity"), null, 10000);
  await press(pa, await avoidKey(), "Avoid Notice again (stops it)");
  await until(gm, (A) => (game.actors.get(A)?.system?.initiative?.statistic ?? "perception") === "perception", A, 15000);
  const back = await gm.evaluate((A) => game.actors.get(A)?.system?.initiative?.statistic ?? "perception", A);
  check("Avoid Notice, chosen on A's token, sets A's initiative to Stealth (her badge on B's screen); stopping it puts Perception back", stealthy === "stealth" && b.badges[A] === "fa-user-secret" && back === "perception", `initiative ${stealthy}, then ${back}; badge on B's screen ${b.badges[A]}`);
  await pa.evaluate(() => foundry.applications.instances.get("bi-rooms-activity")?.close());

  /* ---------------------------------------------------------------- 7. round two: a Searcher's secret look */

  await press(gm, '#bi-rooms-desk [data-action="round"]', "Where do you go? (round two)");
  for (const p of [pa, pb]) await until(p, () => document.querySelectorAll(".stagecraft-rooms .is-target").length > 0, null, 20000);
  await sleep(1500);
  a = await plan(pa); b = await plan(pb);
  check("round two, the cellar unfolded: the round's prompt lies on no sheet of either player's plan, nor the chat box", a.windowClash === 0 && b.windowClash === 0 && a.chatClash === 0 && b.chatClash === 0, `under the prompt: ${a.windowClash} and ${b.windowClash}; under the chat box: ${a.chatClash} and ${b.chatClash}`);
  await shot(pb, "7-player-b-round-two");
  await press(pb, await roomPoint(pb, "store@cellar"), "the cellar room");
  await press(pa, await roomPoint(pa, "front@ground"), "Stay (her own room)");
  await until(gm, () => document.querySelectorAll(".stagecraft-rooms .rooms-pick").length >= 2, null, 20000);
  const messagesBefore = await gm.evaluate(() => game.messages.map((m) => m.id));
  // the d20 is forced to 20 on the GM's screen for this roll alone, so that the find is certain (said in the report).
  // Foundry 14 maps a draw u to a face as ceil((1 - u) * faces) (client/dice/terms/dice.mjs:366), so a small u is a 20
  // (regression: 0.999 rolled a natural 1, and the look found nothing)
  await gm.evaluate(() => { globalThis.__roomsUniform = CONFIG.Dice.randomUniform; CONFIG.Dice.randomUniform = () => 0.001; });
  await press(gm, '#bi-rooms-desk [data-action="go"]', "Go (round two)");
  const found = await until(gm, () => [...document.querySelectorAll("#bi-rooms-desk .bi-rooms-desk__find-name")].some((x) => /coal door/i.test(x.textContent)), null, 30000);
  await gm.evaluate(() => { CONFIG.Dice.randomUniform = globalThis.__roomsUniform; });
  const secret = await gm.evaluate((old) => {
    const fresh = game.messages.filter((m) => !old.includes(m.id) && m.rolls?.length);
    const m = fresh.at(-1);
    const options = m?.flags?.sf2e?.context?.options ?? m?.flags?.pf2e?.context?.options ?? [];
    return m ? { id: m.id, whisper: m.whisper.length, blind: m.blind, gmOnly: m.whisper.every((id) => game.users.get(id)?.isGM), rooms: options.includes("rooms:check"), secret: options.includes("secret") } : null;
  }, messagesBefore);
  // a whispered roll is "visible" to everybody by Foundry's design (a player's chat shows that the GM rolled privately);
  // what is hidden is its content, which is what a player must not see
  const hiddenFromB = secret ? await pb.evaluate((id) => { const m = game.messages.get(id); return !m || m.isContentVisible === false; }, secret.id) : false;
  a = await plan(pa); b = await plan(pb);
  check("Round two: B's Search rolls a secret Perception check on the GM's screen alone; its find is on her desk", found && !!secret && secret.rooms && secret.secret && (secret.blind || (secret.whisper > 0 && secret.gmOnly)) && hiddenFromB, secret ? `whisper ${secret.whisper}, blind ${secret.blind}, rolled with the secret option ${secret.secret}; hidden from B: ${hiddenFromB}` : "no roll");
  check("until she reveals it, the coal door is on no player's plan", a.hatches === 0 && b.hatches === 0, `hatches drawn: ${a.hatches} and ${b.hatches}`);
  await shot(gm, "7-gm-desk-find");

  /* ---------------------------------------------------------------- 8. Reveal */

  await press(gm, '#bi-rooms-desk [data-action="reveal"]', "Reveal on the plan");
  for (const p of [pa, pb]) await until(p, () => document.querySelectorAll(".stagecraft-rooms .rooms-hatch").length > 0, null, 20000);
  a = await plan(pa); b = await plan(pb);
  check("Reveal reaches both players: the coal door is drawn on their plans", a.hatches > 0 && b.hatches > 0, `hatches drawn: ${a.hatches} and ${b.hatches}`);
  await sleep(1500);
  await shot(pa, "8-player-a-revealed"); await shot(pb, "8-player-b-revealed"); await shot(gm, "8-gm-revealed");

  /* ---------------------------------------------------------------- 9. the cards' key, in the GM's own panel */

  const panel = await gm.evaluate(() => {
    const bar = document.querySelector(".stagecraft-rooms-bar");
    const k = document.querySelector(".stagecraft-stagekey");
    return {
      here: !!bar, hidden: bar?.hidden ?? true, onPicture: !!document.querySelector(".stagecraft-rooms .rooms-cards-key"),
      book: !!document.getElementById("bi-book"), dock: !!document.querySelector("#bi-book [data-stage-dock]"), key: !!k && !k.hidden
    };
  });
  // the panel stands in the GM Book's Stage drawer (opened by the Book's Stage key, once her Book is open: folded to its
  // edge, the Book shows no keys), or, with no Book, behind the Stage key on the stage
  if (panel.book && !panel.dock) {
    if (!(await gm.evaluate(() => !!document.querySelector('#bi-book [data-action="drawer"][data-drawer="stage"]')))) {
      await gm.evaluate(() => game.modules.get("blank-inheritance").api.openBook());
      await until(gm, () => !!document.querySelector('#bi-book [data-action="drawer"][data-drawer="stage"]'), null, 15000);
      await sleep(800);
    }
    await press(gm, '#bi-book [data-action="drawer"][data-drawer="stage"]', "the Book's Stage drawer");
  } else if (!panel.book && panel.key) await press(gm, ".stagecraft-stagekey", "the Stage key");
  panel.docked = await gm.evaluate(() => !!document.querySelector(".stagecraft-rooms-bar")?.closest("#stagecraft-dock"));
  await until(gm, () => { const b = document.querySelector(".stagecraft-rooms-bar .rooms-cards-key"); return !!b && b.offsetParent !== null; }, null, 10000);
  await press(gm, ".stagecraft-rooms-bar .rooms-cards-key", "Show the cards");
  const peeking = await until(gm, () => !!document.querySelector(".stagecraft-rooms.is-peeking"), null, 10000);
  check("the GM's key for the cards is in her own panel, not on the picture, and shows the cards under the plan", panel.here && !panel.hidden && !panel.onPicture && peeking, panel.docked ? "docked in the Book's Stage drawer" : "in the panel behind the Stage key");
  await sleep(1200);
  await shot(gm, "9-gm-cards-peek");
  await press(gm, ".stagecraft-rooms-bar .rooms-cards-key", "Hide the cards");

  /* ---------------------------------------------------------------- 10. Play this room, and back */

  await press(gm, '#bi-rooms-desk [data-action="play"][data-landing="store@cellar"]', "Play this room");
  const down = (await Promise.all([gm, pa, pb].map((p) => until(p, () => !game.modules.get("stagecraft").api.rooms.showing(), null, 20000)))).every(Boolean);
  await shot(pb, "10-player-b-playing-the-room");
  await press(gm, '#bi-rooms-desk [data-action="plan"]', "Back to the plan");
  const upAgain = (await Promise.all([gm, pa, pb].map((p) => until(p, () => game.modules.get("stagecraft").api.rooms.showing(), null, 20000)))).every(Boolean);
  b = await plan(pb);
  check("Play this room takes the plan down on every screen; Back to the plan puts it up again, every token in place", down && upAgain && b.tokens[B] === "store@cellar" && b.tokens[A] === "front@ground");

  /* ---------------------------------------------------------------- 11. the record */

  const events = await gm.evaluate(() => (game.settings.get("blank-inheritance", "bookState").events ?? []).map((e) => e.text));
  const want = [/Rooms, round 1/, /Rooms, round 2/, /searched/, /Revealed on the plan: The coal door, found by/, /Played on the stage/];
  const missing = want.filter((re) => !events.some((t) => re.test(t)));
  check("the Book's record holds the rounds, the look, the reveal and the room played", missing.length === 0, missing.length ? `missing ${missing.join(", ")}` : events.filter((t) => /Rooms|searched|Revealed|Played/.test(t)).join(" | "));

  /* ---------------------------------------------------------------- 11b. the GM reloads, the rooms scene on her screen */

  await gm.reload({ waitUntil: "domcontentloaded" });
  await until(gm, () => globalThis.game?.ready === true, null, 120000);
  const deskBack = await until(gm, () => !!document.querySelector("#bi-rooms-desk"), null, 30000);
  const planBack = await until(gm, () => game.modules.get("stagecraft")?.api?.rooms?.showing(), null, 60000);
  check("the GM reloads with the rooms scene on her screen: her desk and her plan come back by themselves", deskBack && planBack, `desk ${deskBack}, plan ${planBack}`);

  /* ---------------------------------------------------------------- 12. back to the stage, and the switch off */

  await press(gm, '#bi-rooms-desk [data-action="back"]', "Back to the stage");
  const offStage = (await Promise.all([gm, pa, pb].map((p) => until(p, () => !game.modules.get("stagecraft").api.rooms.showing(), null, 20000)))).every(Boolean);
  await gm.evaluate(() => game.settings.set("blank-inheritance", "roomsMode", false));
  await until(pa, () => !game.modules.get("stagecraft").api.rooms.on(), null, 15000);
  const refused = await pa.evaluate(() => game.modules.get("stagecraft").api.rooms.show({ plan: { floors: [], rooms: [], ways: [] }, state: {} }));
  check("Back to the stage takes the plan down; with the world's switch off, no screen may show one", offStage && refused === false);
  await shot(pa, "12-player-a-back-to-the-stage");

  const distinct = [...new Set(errors.map((e) => e.split("\n")[0].slice(0, 300)))];
  check("no screen logged an error", errors.length === 0, distinct.length ? `${errors.length} errors, ${distinct.length} distinct` : "");
  for (const e of distinct) console.log(`  error: ${e}`);
  }
} catch (err) {
  check("the run reached its end", false, String(err?.stack ?? err).split("\n").slice(0, 3).join(" | "));
} finally {
  /* ---------------------------------------------------------------- leave the world as it was */
  if (!KEEP) {
    await gm.evaluate(async ({ snapshot, users, actors, scene }) => {
      await game.settings.set("blank-inheritance", "roomsMode", false);
      if (snapshot.paused && !game.paused) game.togglePause(true, { broadcast: true });
      await game.settings.set("blank-inheritance", "roomsLive", { v: 1, live: null });
      await game.settings.set("blank-inheritance", "roomsPlaces", snapshot.places);
      await game.settings.set("blank-inheritance", "choicePrompt", { version: 1, prompt: null });
      await game.settings.set("blank-inheritance", "bookState", snapshot.book);
      const fresh = game.messages.filter((m) => !snapshot.messages.includes(m.id)).map((m) => m.id);
      if (fresh.length) await ChatMessage.deleteDocuments(fresh);
      if (snapshot.active && snapshot.active !== scene) await game.scenes.get(snapshot.active)?.activate();
      await game.scenes.get(scene)?.delete();
      for (const id of users) await game.users.get(id)?.update({ character: null });
      await Actor.deleteDocuments(actors.filter((id) => game.actors.get(id)));
      await User.deleteDocuments(users.filter((id) => game.users.get(id)));
    }, before);
  }
  await browser.close().catch(() => {});
}
/**
 * A real scene, end to end (--scene): the page's words on the GM's plan; a round in which A goes through the door into a
 * room not found yet and B stays; the room and its person reach the players' plans only once found; the record names the
 * room as the page does; back to the stage keeps what was found, and the next showing starts from it.
 */
async function realFlow({ gm, pa, pb, A }) {
  // a room is named on a screen when its drawing labels it (in its room, on one line or two, or by a key in the legend)
  const named = (p) => p.evaluate((into) => { const r = game.modules.get("stagecraft").api.rooms.drawn()?.report; return !!(r?.labels?.some((l) => l.landing === into) || r?.keys?.some((k) => k.landing === into)); }, R.into);
  let g = await plan(gm);
  const gmMissing = R.gmWords.filter((w) => !g.html.toUpperCase().includes(w));
  check("the GM's plan names every room as the page does (the plan file holds no labels)", gmMissing.length === 0, gmMissing.join(", ") || R.gmWords.join(" | "));
  await press(gm, '#bi-rooms-desk [data-action="round"]', "Where do you go?");
  for (const p of [pa, pb]) await until(p, () => !!document.querySelector(".bi-choice-window--rooms") && document.querySelectorAll(".stagecraft-rooms .is-target").length > 0, null, 20000);
  await sleep(1200);
  g = await plan(gm); let a = await plan(pa), b = await plan(pb);
  check("Where do you go?: the places each player may go light up, the GM's none", a.lit > 0 && b.lit > 0 && g.lit === 0, `lit ${a.lit} and ${b.lit}; the GM's ${g.lit}`);
  check("the round's prompt, the GM's desk and the chat box lie on no sheet of the plan, on any of the three screens", [a, b, g].every((x) => x.windowClash === 0 && x.chatClash === 0), `prompt/desk: ${a.windowClash}, ${b.windowClash}, ${g.windowClash}; chat: ${a.chatClash}, ${b.chatClash}, ${g.chatClash}`);
  await shot(pa, "2-player-a-picking"); await shot(pb, "2-player-b-picking");
  // A presses the lit way the scene names (a door, the ladder's chip, the wall's foot), found by its number in the plan;
  // B presses their own room (stay)
  const door = await pa.evaluate(async ({ way, place }) => {
    const plan = await fetch(`/modules/blank-inheritance/stagecraft/plans/${place}.json`).then((r) => r.json());
    const n = game.modules.get("stagecraft").api.rooms.core.indexPlan(plan).waysById.get(way)?.n;
    const el = document.querySelector(`.stagecraft-rooms [data-way="way:${n}"].is-target`);
    const r = el?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }, { way: R.way, place: R.place });
  await press(pa, door, `the lit way, ${R.way}`);
  await press(pb, await roomPoint(pb, R.arrive), "Stay (B's own room)");
  await until(gm, () => document.querySelectorAll(".stagecraft-rooms .rooms-pick").length >= 2, null, 20000);
  await press(gm, '#bi-rooms-desk [data-action="go"]', "Go");
  await until(pa, (into) => game.modules.get("stagecraft").api.rooms.drawn()?.report?.labels?.some((l) => l.landing === into), R.into, 30000);
  await sleep(1500);
  a = await plan(pa); b = await plan(pb);
  a.named = await named(pa); b.named = await named(pb);
  const shows = (x) => x.named;
  check(`Go: A has gone by ${R.way}, and "${R.intoLabel}" is named on both players' plans now it is reached`, a.tokens[A] === R.into && shows(a) && shows(b), `A in ${a.tokens[A]}; named for A ${shows(a)}, for B ${shows(b)}`);
  const hiddenLeft = R.stillHidden.filter((w) => a.html.includes(w) || b.html.includes(w));
  check(`${R.person} is on the players' plans now, and what is still unfound is not`, [a, b].every((x) => x.html.toUpperCase().includes(R.person.toUpperCase())) && hiddenLeft.length === 0, hiddenLeft.join(",") || "clean");
  await shot(pa, "3-player-a-through"); await shot(pb, "3-player-b-laptop-after");
  // the round is in the record in words: a way into a room not found is written as what it is ("Through the door"),
  // never where it leads, and no id or landing reaches the record
  const lines = await gm.evaluate(() => JSON.stringify(game.settings.get("blank-inheritance", "bookState") ?? {}));
  const inWords = R.recordWords.test(lines) && !R.recordIds.test(lines);
  check("the record holds the round in words, and no id", inWords, inWords ? "in words" : lines.slice(-300));
  await press(gm, '#bi-rooms-desk [data-action="back"]', "Back to the stage");
  for (const p of [gm, pa, pb]) await until(p, () => !game.modules.get("stagecraft").api.rooms.showing(), null, 20000);
  const kept = await gm.evaluate((place) => game.settings.get("blank-inheritance", "roomsPlaces")?.places?.[place]?.found ?? [], R.place);
  check("back to the stage: what they found here is kept for their next visit", kept.includes(R.into.split("@")[0]), kept.join(", "));
  await gm.evaluate(() => game.settings.set("blank-inheritance", "roomsLive", { v: 1, live: null }));
  await sleep(800);
  await press(gm, '#bi-rooms-desk [data-action="show"]', "Show the rooms (a new visit)");
  for (const p of [gm, pa, pb]) await until(p, () => game.modules.get("stagecraft").api.rooms.showing(), null, 20000);
  await sleep(1500);
  b = await plan(pb);
  b.named = await named(pb);
  check(`a new visit starts from the memory: "${R.intoLabel}" is named on B's plan at once`, shows(b), shows(b) ? "named" : "not named");
  await shot(pb, "4-player-b-new-visit");
  await press(gm, '#bi-rooms-desk [data-action="back"]', "Back to the stage");
  check("no error on any of the three screens", errors.length === 0, [...new Set(errors)].slice(0, 4).join(" | ") || "none");
}

const ok = results.length > 0 && results.every(Boolean);
console.log(ok ? `ALL PASS (${results.length})` : "SOME FAILED");
process.exit(ok ? 0 : 1);
