#!/usr/bin/env node
/**
 * Luck Throws in a real Foundry (design/stagecraft/luck.md): the playtest rig (port 30100), a GM and two players in headless
 * browsers on SwiftShader (never the graphics card). The GM brings out the wheel for the first player; every screen goes to
 * black and the wheel comes up; the second player can neither grab the wheel nor spin it by a message of its own; the first
 * flings it; every screen lands on the same outcome; the acting GM keeps it in the chat once; the GM puts it away.
 *
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/luck-rig-check.mjs [--push] [--shots=<dir>]
 *
 * --push first copies Stagecraft's release files into the rig. Use the rig only when no one holds it (users 0).
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
import { chromeArgs } from "./bench/kit.mjs";
import { MODULE_DIR, REPO } from "../playtest/paths.mjs";

const puppeteer = createRequire(path.join(REPO, "module", "stagecraft", "package.json"))("puppeteer-core");
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const URL_ = "http://localhost:30100";
const SHOTS = path.resolve(REPO, args.get("shots") ?? path.join("reviews", "stagecraft", "luck-rig"));
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 1600;
const H = 900;

if (args.get("push")) {
  const sc = path.join(REPO, "module", "stagecraft");
  const to = path.join(path.dirname(MODULE_DIR), "stagecraft");
  for (const part of ["dist", "lang", "styles", "module.json", "assets"]) cpSync(path.join(sc, part), path.join(to, part), { recursive: true });
  // the music under the wheel: until assets/luck has its own, the rig is given one cut from the same track by the Audio
  // Technician's tool, so the hush and the fades can be checked (it lives in the rig alone)
  const luck = path.join(to, "assets", "luck");
  const list = JSON.parse(readFileSync(path.join(luck, "sounds.json"), "utf8"));
  if (!list["luck-music"]) {
    if (!existsSync(path.join(luck, "luck-music.ogg"))) execFileSync(process.execPath, [path.join(REPO, "tools", "audio-sketches", "luck-throw.mjs"), "--music", luck], { stdio: "inherit" });
    writeFileSync(path.join(luck, "sounds.json"), JSON.stringify({ ...list, "luck-music": "luck-music.ogg" }, null, 2));
  }
}
/** What this screen hears: Foundry's music and ambience channels' own levels, and whether the wheel's music plays. */
const hearing = (page) => page.evaluate(() => ({
  music: game.audio.music?.gainNode?.gain.value ?? null,
  ambience: game.audio.environment?.gainNode?.gain.value ?? null,
  playlistSetting: game.settings.get("core", "globalPlaylistVolume"),
  wheelMusic: [...game.audio.playing.values()].some((s) => /luck-music/.test(s.src) && s.playing)
}));

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: chromeArgs({ width: W, height: H }), defaultViewport: { width: W, height: H } });
const logs = [];

/** One user's screen, in a browser context of its own (a login's cookie is its own). */
async function open(name) {
  const context = browser.createBrowserContext ? await browser.createBrowserContext() : await browser.createIncognitoBrowserContext();
  const page = await context.newPage();
  page.on("pageerror", (e) => logs.push(`[${name} pageerror] ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) logs.push(`[${name} error] ${m.text().slice(0, 300)}`); });
  await page.goto(`${URL_}/join`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('select[name="userid"], input[name="username"]', { timeout: 30000 });
  if (await page.$('input[name="username"]')) await page.type('input[name="username"]', name);
  else await page.evaluate((n) => { const s = document.querySelector('select[name="userid"]'); const o = [...s.options].find((x) => x.textContent.trim() === n); s.value = o?.value; }, name);
  await Promise.all([page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {}), page.$eval('button[name="join"]', (b) => b.click())]);
  await page.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(1500);
  return page;
}

const state = (page) => page.evaluate(() => {
  const root = document.getElementById("stagecraft-luck");
  if (!root) return null;
  const sizes = [...root.querySelectorAll(".sl-panel *, .sl-gm-button")].filter((e) => e.textContent.trim() && getComputedStyle(e).display !== "none" && e.children.length === 0).map((e) => parseFloat(getComputedStyle(e).fontSize));
  return {
    id: root.dataset.luck ?? null,
    classes: [...root.classList],
    cursor: getComputedStyle(root.querySelector(".sl-scene")).cursor,
    black: Number(root.querySelector(".sl-black").style.opacity || 0),
    wheel: Number(root.querySelector(".sl-scene").style.opacity || 0),
    gmbar: !!root.querySelector(".sl-gmbar"),
    text: root.querySelector(".sl-text")?.textContent ?? "",
    rating: root.querySelector(".sl-rating")?.textContent ?? "",
    smallest: sizes.length ? Math.min(...sizes) : null
  };
});
const shoot = (page, file) => page.screenshot({ path: path.join(SHOTS, file) });

let gm, p1, p2;
try {
  gm = await open("Gamemaster");
  // the macro is made on a full Gamemaster's screen: any there is taken away, the GM's screen loads afresh, and it is back
  const role = await gm.evaluate(async () => { for (const m of game.macros.filter((x) => x.getFlag("stagecraft", "luck"))) await m.delete(); return game.user.role; });
  await gm.reload({ waitUntil: "domcontentloaded" });
  await gm.waitForFunction(() => globalThis.game?.ready === true, { timeout: 120000 });
  await sleep(2500);
  p1 = await open("PT Player 1");
  p2 = await open("PT Player 2");
  const ids = await gm.evaluate(() => ({ p1: game.users.getName("PT Player 1")?.id, p2: game.users.getName("PT Player 2")?.id, macros: game.macros.filter((m) => m.getFlag("stagecraft", "luck")).length, full: CONST.USER_ROLES.GAMEMASTER }));
  // a key on each screen: the browser lets a page sound only after a gesture
  for (const p of [gm, p1, p2]) await p.keyboard.press("Shift");
  await sleep(500);
  check("a full Gamemaster's screen made the Luck Throw macro, once", role === ids.full && ids.macros === 1, `role ${role}, ${ids.macros} macro(s)`);

  // 1. the GM brings out the wheel for the first player
  const started = await gm.evaluate((p) => game.modules.get("stagecraft").api.luck.start(p, "Can I jump onto the moving tram?"), ids.p1);
  check("the GM brings out the wheel", started === true);
  await sleep(900);
  await shoot(p2, "01-p2-curtain.png");
  await sleep(2600);
  const [g, a, b] = await Promise.all([state(gm), state(p1), state(p2)]);
  check("every screen went to black and brought the wheel up", [g, a, b].every((s) => s && s.black > 0.99 && s.wheel > 0.99), JSON.stringify([g?.wheel, a?.wheel, b?.wheel]));
  check("the chosen player's screen holds the wheel; the others watch", a?.classes.includes("sl-thrower") && b?.classes.includes("sl-watcher") && g?.classes.includes("sl-watcher"));
  check("the GM keeps their pointer; the spinner's is the hand; the other player has none", b?.cursor === "none" && g?.cursor !== "none" && a?.cursor === "none", `p2 ${b?.cursor}, gm ${g?.cursor}, p1 ${a?.cursor}`);
  const layers = await p1.evaluate(() => { const z = (q) => Number(getComputedStyle(document.querySelector(q)).zIndex) || 0; const svg = document.querySelector("#stagecraft-luck .sl-flapper svg"); return { flapper: z("#stagecraft-luck .sl-flapper"), wheel: z("#stagecraft-luck .sl-stand"), last: svg?.lastElementChild?.tagName, shaftFirst: [...(svg?.children ?? [])].findIndex((e) => e.tagName === "path") < [...(svg?.children ?? [])].findIndex((e) => e.tagName === "circle") }; });
  check("the flapper lies over the wheel, its pivot knob over its shaft", layers.flapper > layers.wheel && layers.shaftFirst && layers.last === "circle", JSON.stringify(layers));
  check("only a GM has the GM's controls", g?.gmbar && !a?.gmbar && !b?.gmbar);
  check("no word under 14 px", [g, a, b].every((s) => s.smallest >= 14), `${g?.smallest}, ${a?.smallest}, ${b?.smallest}`);
  // her word, 2026-11-29: "fade down the music playing in the scene during the Fade to black and slowly fade in quietly"
  const under = await hearing(p2);
  check("under the wheel the scene's music and ambience are faded down, and the wheel's music plays", under.music !== null && under.music < 0.02 && (under.ambience === null || under.ambience < 0.02) && under.wheelMusic, JSON.stringify(under));
  await shoot(gm, "02-gm-wheel-up.png");
  await shoot(p1, "02-p1-wheel-up.png");
  await shoot(p2, "02-p2-wheel-up.png");

  // 2. the second player tries: by hand, and by a message of its own
  const wheelAt = await p2.evaluate(() => { const r = document.querySelector("#stagecraft-luck .sl-stand").getBoundingClientRect(); return { x: r.left + r.width * 0.2, y: r.top + r.height * 0.5 }; });
  await p2.mouse.move(wheelAt.x, wheelAt.y);
  await p2.mouse.down();
  for (let k = 1; k <= 6; k++) { await p2.mouse.move(wheelAt.x + k * 12, wheelAt.y - k * 40); await sleep(16); }
  await p2.mouse.up();
  await p2.evaluate((id) => game.socket.emit("module.stagecraft", { type: "wheel", op: "spin", id, spin: { from: 0, distance: 6.2, duration: 4, wedge: 3 }, at: game.time.serverTime / 1000 + 0.2 }), b.id);
  await sleep(1800);
  const after = await Promise.all([state(gm), state(p1), state(p2)]);
  check("the second player could not spin it, by hand or by message", after.every((s) => !s.classes.includes("sl-spinning") && !s.classes.includes("sl-settled")), JSON.stringify(after.map((s) => s.classes.filter((c) => c.startsWith("sl-s")))));

  // 3. the chosen player flings it
  const at = await p1.evaluate(() => { const r = document.querySelector("#stagecraft-luck .sl-stand").getBoundingClientRect(); return { x: r.left + r.width * 0.18, y: r.top + r.height * 0.62 }; });
  await p1.mouse.move(at.x - 40, at.y + 20);
  await sleep(700);
  const seen = await Promise.all([gm, p2].map((p) => p.evaluate(() => { const h = document.querySelector("#stagecraft-luck .sl-hand"); return !!h && !h.style.visibility && /translate3d/.test(h.style.transform); })));
  check("the spinner's hand shows on the GM's screen and the other player's", seen.every(Boolean), JSON.stringify(seen));
  await p1.mouse.move(at.x, at.y);
  await p1.mouse.down();
  for (let k = 1; k <= 7; k++) { await p1.mouse.move(at.x + k * 6, at.y - k * 34); await sleep(12); }
  // her word, 2026-11-29: "the moment it starts to spin it spends time frozen first". On the thrower's own screen: the
  // shared clock at the moment of letting go, the moment the spin was sent to start from (it was a quarter second later),
  // and whether the very next picture has already moved. A picture here takes a quarter second or more (three software
  // screens share one processor), so the time to the first picture says nothing; the spin's own start does.
  await p2.evaluate(() => { window.__spinAt = null; game.socket.on("module.stagecraft", (m) => { if (m?.type === "wheel" && m.op === "spin") window.__spinAt = m.at; }); });
  await p1.evaluate(() => {
    window.__release = null;
    window.addEventListener("pointerup", () => {
      const face = document.querySelector("#stagecraft-luck .sl-face");
      const before = face.style.transform;
      const at = game.time.serverTime / 1000;
      requestAnimationFrame(() => { window.__release = { at, before, after: face.style.transform }; });
    }, { capture: true, once: true });
  });
  await p1.mouse.up();
  await p1.waitForFunction(() => window.__release, { timeout: 15000 }).catch(() => {});
  await p2.waitForFunction(() => window.__spinAt !== null, { timeout: 15000 }).catch(() => {});
  const release = await p1.evaluate(() => window.__release);
  const spinAt = await p2.evaluate(() => window.__spinAt);
  const lead = release && Number.isFinite(spinAt) ? spinAt - release.at : null;
  check("the wheel spins on from the moment it is let go, never frozen first", lead !== null && lead < 0.1 && release.after !== release.before, lead === null ? "no spin heard" : `the spin starts ${(lead * 1000).toFixed(0)} ms after letting go; the next picture ${release.after !== release.before ? "has moved" : "had not moved"}`);
  // how smoothly it is drawn while it spins, on a bystander's screen: the gaps between pictures over two seconds
  const frames = await p2.evaluate(() => new Promise((resolve) => {
    const gaps = [];
    let last = performance.now();
    const end = last + 2000;
    const step = (t) => { gaps.push(t - last); last = t; if (t < end) requestAnimationFrame(step); else resolve(gaps); };
    requestAnimationFrame(step);
  }));
  const sorted = [...frames].sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  console.log(`FRAMES while spinning (bystander): ${frames.length} in 2 s, median ${pick(0.5).toFixed(1)} ms, 95th ${pick(0.95).toFixed(1)} ms, over 50 ms: ${frames.filter((g) => g > 50).length}`);
  await sleep(300);
  const spinning = await Promise.all([state(gm), state(p1), state(p2)]);
  check("the chosen player's fling spins it on every screen", spinning.every((s) => s.classes.includes("sl-spinning") || s.classes.includes("sl-settled")));
  await shoot(p2, "03-p2-spinning.png");
  await p1.waitForFunction(() => document.querySelector("#stagecraft-luck.sl-settled"), { timeout: 25000 }).catch(() => {});
  await Promise.all([gm, p2].map((p) => p.waitForFunction(() => document.querySelector("#stagecraft-luck.sl-settled"), { timeout: 10000 }).catch(() => {})));
  await sleep(1500);
  const done = await Promise.all([state(gm), state(p1), state(p2)]);
  check("every screen came to rest on the same outcome", done.every((s) => s.classes.includes("sl-settled")) && new Set(done.map((s) => s.text)).size === 1 && done[0].text, `${done[0]?.rating}: ${done[0]?.text}`);
  await shoot(gm, "04-gm-result.png");
  await shoot(p1, "04-p1-result.png");
  await shoot(p2, "04-p2-result.png");
  await sleep(1500);
  const chatLines = () => gm.evaluate((id) => game.messages.contents.filter((m) => m.getFlag("stagecraft", "luck")?.id === id).length, done[0].id);
  // her word, 2026-11-29: "an option for the GM to allow a respin or to move the wheel to modify the result after a spin and
  // a button to accept and record it into the log". Landed, it is not yet recorded.
  check("a landed wheel is not yet recorded: no chat line until the GM accepts", (await chatLines()) === 0, `${await chatLines()} chat line(s)`);
  const keys = await gm.evaluate(() => [...document.querySelectorAll("#stagecraft-luck .sl-gm-button")].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.textContent.trim()));
  check("the GM's keys once it has landed: Spin again, a wedge back, a wedge on, Accept and record, and Close saying it is not recorded", JSON.stringify(keys) === JSON.stringify(["Spin again", "◂ A wedge back", "A wedge on ▸", "Accept and record", "Close · not recorded"]), JSON.stringify(keys));
  const noKeys = await p1.evaluate(() => [...document.querySelectorAll("#stagecraft-luck .sl-gm-button")].length);
  check("the players have none of them", noKeys === 0, `${noKeys}`);

  // a wedge on: every screen turns to the neighbouring wedge and lands there
  const wedgeOf = (p) => p.evaluate(() => { const r = document.getElementById("stagecraft-luck"); return { settled: r.classList.contains("sl-settled"), text: r.querySelector(".sl-text")?.textContent ?? "" }; });
  await gm.evaluate(() => [...document.querySelectorAll("#stagecraft-luck .sl-gm-on")][0]?.click());
  await sleep(4000);
  const nudged = await Promise.all([gm, p1, p2].map(wedgeOf));
  check("a wedge on: every screen lands on the same new result", nudged.every((s) => s.settled) && new Set(nudged.map((s) => s.text)).size === 1 && nudged[0].text && nudged[0].text !== done[0].text, `${done[0].text} → ${nudged[0].text}`);
  await shoot(gm, "05-gm-nudged.png");

  // spin again: the chosen player throws once more
  await gm.evaluate(() => [...document.querySelectorAll("#stagecraft-luck .sl-gm-again")][0]?.click());
  await sleep(2000);
  const reset = await Promise.all([gm, p1, p2].map(wedgeOf));
  check("Spin again: on every screen the result goes and the wheel waits for the chosen player", reset.every((s) => !s.settled), JSON.stringify(reset.map((s) => s.settled)));
  const at2 = await p1.evaluate(() => { const r = document.querySelector("#stagecraft-luck .sl-stand").getBoundingClientRect(); return { x: r.left + r.width * 0.18, y: r.top + r.height * 0.62 }; });
  await p1.mouse.move(at2.x, at2.y);
  await p1.mouse.down();
  for (let k = 1; k <= 7; k++) { await p1.mouse.move(at2.x + k * 6, at2.y - k * 34); await sleep(12); }
  await p1.mouse.up();
  await p1.waitForFunction(() => document.querySelector("#stagecraft-luck.sl-settled"), { timeout: 25000 }).catch(() => {});
  await Promise.all([gm, p2].map((p) => p.waitForFunction(() => document.querySelector("#stagecraft-luck.sl-settled"), { timeout: 10000 }).catch(() => {})));
  await sleep(1500);
  const second = await Promise.all([gm, p1, p2].map(wedgeOf));
  check("the second throw lands on the same outcome on every screen", second.every((s) => s.settled) && new Set(second.map((s) => s.text)).size === 1, second[0].text);

  // Accept and record: once, on every screen
  await gm.evaluate(() => [...document.querySelectorAll("#stagecraft-luck .sl-gm-accept")][0]?.click());
  await sleep(2500);
  const kept = await chatLines();
  const acc = await Promise.all([gm, p1, p2].map((p) => p.evaluate(() => document.getElementById("stagecraft-luck")?.classList.contains("sl-accepted"))));
  const recorded = await gm.evaluate(() => document.querySelector("#stagecraft-luck .sl-gm-accept")?.textContent.trim());
  const closeSays = await gm.evaluate(() => document.querySelector("#stagecraft-luck .sl-gm-close")?.innerText.trim());
  check("Accept records it: the acting GM keeps it in the chat, once, every screen marks it accepted, and Close no longer warns", kept === 1 && acc.every(Boolean) && recorded === "✓ Recorded" && /^close$/i.test(closeSays ?? ""), `${kept} chat line(s), ${JSON.stringify(acc)}, ${recorded}, close: ${closeSays}`);
  await shoot(gm, "06-gm-accepted.png");

  // 4. the GM puts it away
  await gm.evaluate(() => game.modules.get("stagecraft").api.luck.close());
  await sleep(3200);
  const gone = await Promise.all([gm, p1, p2].map((p) => p.evaluate(() => !document.getElementById("stagecraft-luck"))));
  check("the GM puts it away on every screen", gone.every(Boolean), JSON.stringify(gone));
  await sleep(3000);
  const back = await hearing(p2);
  check("once it is put away the wheel's music has stopped and the scene's music is back at the player's own level", !back.wheelMusic && back.music !== null && Math.abs(back.music - back.playlistSetting) < 0.05, JSON.stringify(back));
} catch (err) {
  check("the check ran to the end", false, err.message);
} finally {
  if (logs.length) console.log(logs.slice(0, 12).join("\n"));
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed; pictures in ${SHOTS}`);
process.exit(failed ? 1 : 0);
