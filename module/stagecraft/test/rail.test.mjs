// The GM's controls (core/rail.mjs, foundry/rail.mjs, foundry/arm.mjs). Ingram, 2026-11-21: "The Stagecraft UI needs to be
// smaller and when I said it should be attached to the scene runner I meant it should be a button inside that Scene Runner
// perhaps at the top to open it", and "It could go as small as 14 px". Where the Stage key and its panel stand when nothing
// gives them a home, what the keys say together, where the chosen cards' toolbar goes, and the two-press rule for what cannot
// be taken back. The panel itself, pressed for real in a browser, in a home and on the stage, is tools/stagecraft/bench/host-check.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RAIL, RAIL_KEYS, keyPlace, panelPlace, seltoolPlace, attentionOf } from "../scripts/core/rail.mjs";
import { armOrAct, isArmed, ARMED_MS } from "../scripts/foundry/arm.mjs";

test("with no home given, the Stage key stands past the interface down the left and below the scene navigation", () => {
  assert.deepEqual(keyPlace({}), { left: RAIL.minLeft, top: RAIL.minTop });
  assert.equal(keyPlace({ left: 130 }).left, 130 + RAIL.gap, "past Foundry's scene controls (and a drawer that pushes them)");
  assert.equal(keyPlace({ left: NaN, top: -4 }).left, RAIL.minLeft, "nonsense counts as nothing");
  assert.equal(keyPlace({ top: 140 }).top, 140 + RAIL.gap, "below a bar across the top that reaches further down");
});

test("the panel opens under the Stage key, stays on the screen, and is as tall as the window allows", () => {
  const key = keyPlace({ left: 130 });
  const p = panelPlace(key, 2560, 1271);
  assert.equal(p.left, key.left);
  assert.equal(p.top, key.top + RAIL.keyHeight + RAIL.panelGap);
  assert.equal(p.maxHeight, 1271 - p.top - RAIL.bottom);
  const tight = panelPlace(keyPlace({ left: 1100 }), 1280, 720);
  assert.ok(tight.left + RAIL.panelWidth <= 1280 - 8, "a narrow window: the panel is pulled back onto the screen");
});

test("the one key that opens them all shows the most urgent mark of any key, and a count alone is not a call for the eye", () => {
  const marks = (pairs) => new Map(pairs);
  assert.equal(attentionOf(marks([])), null);
  assert.equal(attentionOf(marks([["cast", { count: 3, level: null }]])), null, "people waiting are news on the Cast key alone");
  assert.equal(attentionOf(marks([["more", { level: "on" }]])), "on");
  assert.equal(attentionOf(marks([["more", { level: "on" }], ["table", { level: "warn" }]])), "warn");
  assert.equal(attentionOf(marks([["table", { level: "bad" }], ["more", { level: "on" }]])), "bad");
  assert.equal(attentionOf(marks([["table", { level: "ok" }]])), null);
});

test("the chosen cards' toolbar stands centred over them, or below them when there is no room above", () => {
  const boxes = [{ left: 1000, right: 1200, top: 400, bottom: 900 }, { left: 1300, right: 1500, top: 380, bottom: 880 }];
  assert.deepEqual(seltoolPlace(boxes, 400, 46, 2560, 1271), { x: 1050, y: 380 - 14 - 46 });
  const high = seltoolPlace([{ left: 100, right: 300, top: 20, bottom: 500 }], 400, 46, 2560, 1271);
  assert.equal(high.y, 500 + 14, "no room above: just under the cards");
  assert.equal(high.x, 8, "and kept on the screen");
  assert.equal(seltoolPlace([], 400, 46, 2560, 1271), null, "nobody chosen: no toolbar");
  assert.equal(seltoolPlace([{ left: NaN, right: 1, top: 1, bottom: 1 }], 400, 46, 2560, 1271), null);
});

test("six keys, in the order a GM reaches for them, each with a name and a tip, every word 14 px or more", () => {
  assert.deepEqual([...RAIL_KEYS], ["scene", "cast", "light", "chalk", "table", "more"]);
  const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8")).STAGECRAFT.Rail;
  for (const k of RAIL_KEYS) {
    assert.equal(typeof lang[`${k}Name`], "string");
    assert.equal(typeof lang[`${k}Tip`], "string");
  }
  // the rail's own styles: nothing it draws is smaller than she said it could go
  const css = readFileSync(new URL("../styles/stagecraft.css", import.meta.url), "utf8");
  const rail = css.slice(css.indexOf("the GM's controls (foundry/rail.mjs)"));
  const sizes = [...rail.matchAll(/font:\s*\d{3}\s+(\d+(?:\.\d+)?)px/g), ...rail.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length > 10);
  assert.ok(sizes.every((s) => s >= 14), `every size in the rail's styles is 14 px or more: ${sizes.join(", ")}`);
});

/** A thing shaped like a button, and a clock the test holds. */
const button = (text) => ({ textContent: text, dataset: {}, classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, contains(c) { return this.set.has(c); } } });
const clock = () => {
  const due = [];
  return { setTimeout: (fn, ms) => { due.push({ fn, ms }); return due.length; }, clearTimeout: (id) => { if (due[id - 1]) due[id - 1].fn = null; }, run() { for (const d of due) d.fn?.(); }, due };
};

test("a one-way press asks for a second press instead of a dialog, and acts only on the second", () => {
  const b = button("Wipe…");
  const timers = clock();
  let done = 0;
  assert.equal(armOrAct(b, "Press again to wipe the wall", () => ++done, { timers }), null, "the first press only asks");
  assert.equal(done, 0);
  assert.ok(isArmed(b));
  assert.equal(b.textContent, "Press again to wipe the wall");
  assert.ok(b.classList.contains("arming"));
  assert.equal(timers.due[0].ms, ARMED_MS);
  assert.equal(armOrAct(b, "Press again to wipe the wall", () => ++done, { timers }), 1, "the second press does it");
  assert.equal(done, 1);
  assert.equal(isArmed(b), false);
  assert.equal(b.textContent, "Wipe…", "and the button is itself again");
});

test("a second press that never comes lets the button go back as it was, and the next press asks again", () => {
  const b = button("Keep places");
  const timers = clock();
  let done = 0;
  armOrAct(b, "Press again to keep places", () => ++done, { timers });
  timers.run();
  assert.equal(isArmed(b), false);
  assert.equal(b.textContent, "Keep places");
  armOrAct(b, "Press again to keep places", () => ++done, { timers });
  assert.equal(done, 0, "a press after it lapsed asks again rather than acting");
});

test("every word the GM's controls ask for is in the language file, under Rail (found 2026-11-21: the Stage key read its key's name)", () => {
  const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8")).STAGECRAFT.Rail;
  const src = readFileSync(new URL("../scripts/foundry/rail.mjs", import.meta.url), "utf8");
  const asked = [...src.matchAll(/\bt\("([A-Za-z]+)"/g)].map((m) => m[1]);
  assert.ok(asked.includes("stageName") && asked.includes("Label"), "the Stage key's name and the panel's label are among them");
  for (const k of asked) assert.equal(typeof lang[k], "string", `STAGECRAFT.Rail.${k} is missing from lang/en.json`);
});
