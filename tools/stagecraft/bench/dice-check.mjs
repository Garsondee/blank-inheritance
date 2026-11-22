/**
 * The dice check (design/stagecraft/dice.md, step 2): the dice prototype on the real stage, in two screens (the GM and a
 * player, two pages of tools/stagecraft/bench/host.html?dice=1 sharing messages as Foundry's clients do), fed chat messages
 * shaped as Foundry's with Foundry's numbers in them. It proves, without a licensed Foundry, that both screens work out
 * the same throw from the same message, that the face that comes up carries the number the message holds, that a blind
 * roll is ethereal and unread on the roller's screen and read on the GM's, that a GM's hidden roll throws nothing for a
 * player, and that forty dice at once are cheap to draw; and it takes the pictures.
 *
 * SwiftShader (never the graphics card); run at below-normal priority:
 *   cmd /c start "" /belownormal /wait /b node tools/stagecraft/bench/dice-check.mjs [--shots <dir>]
 */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeArgs } from "./kit.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..", "..", "..");
const require = createRequire(path.join(repo, "module", "stagecraft", "package.json"));
const puppeteer = require("puppeteer-core");
const PORT = 4194;
const W = 1600;
const H = 900;
const shotsAt = (() => { const i = process.argv.indexOf("--shots"); return i > 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : null; })();
if (shotsAt) mkdirSync(shotsAt, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail = "") => { results.push(!!pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); };

const server = spawn("py", [path.join(repo, "tools", "induction-terminal", "serve.py"), String(PORT)], { stdio: "ignore" });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/`)).ok; } catch { return false; } };
for (let i = 0; i < 50 && !(await up()); i++) await sleep(200);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: chromeArgs({ width: W, height: H }),
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 }
});

const STAGE = process.env.DICE_STAGE ?? "haunt-the-paper-lantern";
async function open(seat, extra = "") {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(`[${seat}] page error`, e.message));
  p.on("console", (m) => { if (m.type() === "error") console.log(`[${seat}]`, m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/stagecraft/bench/host.html?stage=${STAGE}&dice=1${seat === "player" ? "&seat=player" : ""}${extra}`);
  await p.waitForFunction(() => window.bench?.dice || window.bench?.ready === false, { timeout: 90000 });
  return p;
}

/** Hold every page on a roll at its start the moment it is thrown (pictures are slow on SwiftShader, and a page left running
 *  would finish the roll while another page is being photographed: found 2026-11-21). */
const hold = (pages, id) => Promise.all(pages.map((p) => p.evaluate((i) => window.bench.dice.freeze(i, 0), id)));

/** A still: the roll held at `t` seconds, given time to be drawn, then a picture. */
async function still(p, id, t, name) {
  await p.bringToFront();
  await p.evaluate((i, x) => window.bench.dice.freeze(i, x), id, t);
  await sleep(1400);
  if (shotsAt) await p.screenshot({ path: path.join(shotsAt, `${name}.png`) });
}

try {
  const gm = await open("gm");
  const player = await open("player");
  check("both screens start a stage with dice", await gm.evaluate(() => !!window.bench.dice) && await player.evaluate(() => !!window.bench.dice));
  const cards = await gm.evaluate(() => [...window.bench.host.stage.cards.values()].map((c) => ({ id: c.id, pc: !!c.person.pc, X: c.puppet.restX })));
  const roller = cards.find((c) => c.pc) ?? cards[0];

  // 1. a public roll from the player: one of each die, Foundry's numbers in the message
  const results1 = { 20: 17, 8: 3, 6: 5, 12: 11, 4: 2, 10: 10 };
  const terms = Object.entries(results1).map(([faces, result]) => ({ class: "Die", number: 1, faces: Number(faces), results: [{ result, active: true }] }));
  const msg1 = { id: "bench-roll-one-of-each", rolls: [{ class: "Roll", formula: "1d20+1d8+1d6+1d12+1d4+1d10", terms, total: 48, evaluated: true }], total: 48, from: roller.id };
  const sent = await player.evaluate((m) => window.bench.roll(m), msg1);
  await sleep(600);
  await hold([gm, player], msg1.id);
  const heard = await gm.evaluate(() => window.bench.dice.heard.at(-1));
  check("the player's screen throws its own roll, solid and read", sent?.thrown && sent.sight.look === "solid" && sent.sight.read);
  check("the GM's screen hears it and throws it too", heard?.thrown, JSON.stringify(heard?.sight));
  check(`both screens work out the same throw, to the bit (the player's screen took the places from: ${sent?.plan.placesFrom})`, heard?.plan.checksum === sent?.plan.checksum && JSON.stringify(heard?.plan.landed) === JSON.stringify(sent?.plan.landed), `${sent?.plan.checksum} / ${heard?.plan.checksum}`);
  const differ = (sent?.plan.cards ?? []).filter((c) => !(heard?.plan.cards ?? []).includes(c));
  if (differ.length) console.log("      cards that differ (player's view):", differ.join("  "), "| GM's:", (heard?.plan.cards ?? []).filter((c) => !sent.plan.cards.includes(c)).join("  "));
  check("the numbers thrown are the message's", JSON.stringify(sent?.plan.labels) === JSON.stringify(terms.map((x) => x.results[0].result)), JSON.stringify(sent?.plan.labels));
  check("it settled in good time, on the painted floor, within three tries", sent?.plan.settle < 3 && sent?.plan.tries <= 3, `${sent?.plan.settle.toFixed(2)} s, ${sent?.plan.tries} tries ${sent?.plan.why ?? ""}`);
  const times = await gm.evaluate((id) => window.bench.dice.freeze(id, 0), msg1.id);
  for (const [t, name] of [[0.32, "1a-flight"], [Math.max(0.6, times.settle - 0.5), "1b-tumbling"], [times.settle + 0.1, "1c-at-rest"], [times.upAt + 0.6, "1d-risen"]]) {
    await still(gm, msg1.id, t, `${name}-gm`);
    await still(player, msg1.id, t, `${name}-player`);
  }

  // 2. a blind roll from the player to the GM: ethereal on both, the number only on the GM's
  const msg2 = { id: "bench-roll-blind", rolls: [{ class: "CheckRoll", formula: "1d20+5", terms: [{ class: "Die", number: 1, faces: 20, results: [{ result: 8, active: true }] }, { class: "OperatorTerm", operator: "+" }, { class: "NumericTerm", number: 5 }], total: 13 }], total: 13, whisper: ["gm"], blind: true, readableBy: ["gm"], from: roller.id };
  await gm.evaluate(() => window.bench.dice.freeze("none", null));
  await player.evaluate(() => window.bench.dice.freeze("none", null));
  const blindMine = await player.evaluate((m) => window.bench.roll(m), msg2);
  console.log("      the player's layer just after its blind roll:", JSON.stringify(await player.evaluate(() => ({ rolls: window.bench.dice.layer.rolls.map((r) => [r.id, r.end]), mine: window.bench.dice.heard.at(-1)?.thrown }))));
  await sleep(600);
  await hold([gm, player], msg2.id);
  const blindGM = await gm.evaluate(() => window.bench.dice.heard.at(-1));
  check("a blind roll is ethereal and unread on the roller's screen", blindMine?.sight.look === "ethereal" && blindMine.sight.read === false, JSON.stringify(blindMine?.sight));
  check("and ethereal and read on the GM's", blindGM?.sight.look === "ethereal" && blindGM.sight.read === true, JSON.stringify(blindGM?.sight));
  const t2 = await gm.evaluate((id) => window.bench.dice.freeze(id, 0), msg2.id);
  await still(gm, msg2.id, t2.upAt + 0.6, "2-blind-gm");
  await still(player, msg2.id, t2.upAt + 0.6, "2-blind-player");
  const blindState = await player.evaluate((id) => {
    const L = window.bench.dice.layer;
    const r = L.rolls.find((x) => x.id === id);
    return { rolls: L.rolls.map((x) => x.id), meshes: [...L.meshes.entries()].map(([k, v]) => k + ":" + v.mesh.count), at: r ? { t0: r.t0, end: r.end } : null, now: Date.now() / 1000 };
  }, msg2.id);
  check("the blind roll is on the player's stage at its still", blindState.at && blindState.meshes.some((m) => /ethereal.*:[1-9]/.test(m)), JSON.stringify(blindState));
  await still(player, msg2.id, Math.max(0.5, t2.settle - 0.4), "2-blind-player-tumbling");

  // 3. the GM's hidden roll: nothing on the player's screen
  const msg3 = { id: "bench-roll-gm-hidden", rolls: [{ terms: [{ class: "Die", faces: 20, results: [{ result: 3, active: true }] }] }], whisper: ["gm"], readableBy: ["gm"] };
  const hiddenGM = await gm.evaluate((m) => window.bench.roll(m), msg3);
  await sleep(600);
  const hiddenPlayer = await player.evaluate(() => window.bench.dice.heard.at(-1));
  check("the GM's hidden roll is thrown, solid and read, for the GM", hiddenGM?.thrown && hiddenGM.sight.look === "solid" && hiddenGM.sight.read);
  check("and not at all for a player", hiddenPlayer?.thrown === false && hiddenPlayer.sight.look === "none", JSON.stringify(hiddenPlayer?.sight));

  // 4. forty dice at once: what drawing them costs this screen's processor
  await gm.evaluate(() => window.bench.dice.freeze("none", null));
  const forty = { id: "bench-roll-forty", rolls: [{ terms: [{ class: "Die", number: 40, faces: 6, results: Array.from({ length: 40 }, (_, i) => ({ result: 1 + ((i * 5) % 6), active: true })) }] }], total: 140 };
  const cost = await gm.evaluate(async (m) => {
    const t0 = performance.now();
    const r = await window.bench.roll(m);
    const plan = performance.now() - t0;
    const layer = window.bench.dice.layer;
    const samples = [];
    const start = r.plan.t0;
    for (const t of [0.2, 0.5, 0.9, 1.4, 2.0, 2.6, 3.2, 3.6]) { const a = performance.now(); layer.update(start + t); samples.push(performance.now() - a); }
    return { plan, update: samples, settle: r.plan.settle };
  }, forty);
  const worst = Math.max(...cost.update);
  check("forty dice: the throw is worked out once, quickly", cost.plan < 250, `${cost.plan.toFixed(1)} ms (on the bench's processor, cold)`);
  check("forty dice: each picture's work on the dice is small", worst < 4, `worst ${worst.toFixed(2)} ms a picture, ${cost.settle.toFixed(2)} s to settle`);
  await hold([gm], forty.id);
  const t4 = await gm.evaluate((id) => window.bench.dice.freeze(id, 0), forty.id);
  await still(gm, forty.id, t4.settle + 0.1, "4a-forty-at-rest");
  await still(gm, forty.id, t4.upAt + 0.6, "4b-forty-risen");

  // 5. the font: Shippori Mincho beside Signika, the same throw in both
  await gm.evaluate(() => window.bench.dice.freeze("none", null));
  const sig = await open("gm", "&font=signika");
  const msg5 = { id: "bench-roll-font", rolls: [{ terms: [6, 9, 10, 12, 20].map((f, i) => ({ class: "Die", faces: f === 9 ? 20 : f, results: [{ result: [6, 9, 10, 12, 20][i], active: true }] })) }], total: 57 };
  await gm.evaluate((m) => window.bench.roll(m), msg5);
  await sleep(800);
  await hold([gm, sig], msg5.id);
  const t5 = await gm.evaluate((id) => window.bench.dice.freeze(id, 0), msg5.id);
  await still(gm, msg5.id, t5.upAt + 0.6, "5a-font-shippori");
  await sig.evaluate((id) => window.bench.dice.freeze(id, 0), msg5.id);
  await still(sig, msg5.id, t5.upAt + 0.6, "5b-font-signika");
  if (shotsAt) {
    for (const [p, name] of [[gm, "5c-atlas-d20-shippori"], [sig, "5d-atlas-d20-signika"]]) {
      const url = await p.evaluate(() => window.bench.dice.layer.atlasOf("d20").toDataURL("image/png"));
      const { writeFileSync } = await import("node:fs");
      writeFileSync(path.join(shotsAt, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
    }
  }
} catch (err) {
  console.log("FAIL  the check ran to the end", err.stack ?? err);
  results.push(false);
} finally {
  await browser.close();
  server.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed${shotsAt ? `; pictures in ${shotsAt}` : ""}`);
process.exit(failed ? 1 : 0);
