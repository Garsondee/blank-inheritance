// Luck Throws (core/luck.mjs): the outcomes, their order round the wheel, the spin, the curtain, and who may act. Ingram,
// 2026-11-29: "let's build one of those big wheels that you spin"; "make it really fun ... a gag for the players".
import { test } from "node:test";
import assert from "node:assert/strict";
import { OUTCOMES, RATINGS, RATING_WORDS, arrange, wedgeAt, spinOf, turnAt, pinsPassed, throwOf, throwSpeed, curtainAt, CURTAIN, SPIN, MUSIC, CUE_LEVEL, mayAct, makesMacro } from "../scripts/core/luck.mjs";

test("the wheel holds lots of outcomes, plain and very silly, hers among them word for word, every rating with a name", () => {
  assert.ok(OUTCOMES.length >= 20, `${OUTCOMES.length} outcomes`);
  const texts = OUTCOMES.map((o) => o.text);
  assert.ok(texts.includes("You can have it if you can sing it."), "her first, word for word");
  assert.ok(texts.includes("Yes but it has to backfire on the group in a different way."), "her second, word for word");
  for (const r of RATINGS) assert.ok(OUTCOMES.some((o) => o.rating === r), `some ${r}`), assert.ok(RATING_WORDS[r], `${r} has a name`);
  for (const o of OUTCOMES) {
    assert.ok(RATINGS.includes(o.rating), o.id);
    assert.ok(o.text && o.detail, `${o.id} says what it is and how it plays`);
    assert.ok(o.text.length <= 64, `${o.id} fits a wedge: ${o.text.length} letters`);
  }
  assert.equal(new Set(OUTCOMES.map((o) => o.id)).size, OUTCOMES.length, "ids are unique");
  // a wedge holds a word or two, readable on a player's screen: the sentence is the result's
  for (const o of OUTCOMES) assert.ok(o.label && o.label.length <= 19 && o.label === o.label.toUpperCase(), `${o.id}: "${o.label}"`);
});

test("round the wheel no two neighbours share a rating, the last beside the first too, and the order never changes", () => {
  const order = arrange();
  assert.equal(order.length, OUTCOMES.length);
  assert.deepEqual(new Set(order.map((o) => o.id)), new Set(OUTCOMES.map((o) => o.id)), "every outcome once");
  for (let i = 0; i < order.length; i++) {
    const a = order[i];
    const b = order[(i + 1) % order.length];
    assert.notEqual(a.rating, b.rating, `${a.id} beside ${b.id}`);
  }
  assert.deepEqual(arrange().map((o) => o.id), order.map((o) => o.id));
});

test("the flapper is at the wheel's left: unturned, it is over the wedge half way round; turning the wheel brings the earlier ones", () => {
  assert.equal(wedgeAt(0, 24), 12);
  assert.equal(wedgeAt(0.5, 24), 0);
  assert.equal(wedgeAt(0.5 + 1 / 24, 24), 23, "a wedge's turn more and the one before it");
  assert.equal(wedgeAt(3.5, 24), 0, "whole turns change nothing");
  assert.equal(wedgeAt(-0.5, 24), 0, "nor do turns the other way");
});

test("a throw spins by numbers alone: the same on every screen, ending well inside a wedge, longer for a harder throw", () => {
  const n = 24;
  for (const omega of [-5, -2.2, -0.3, 0, 0.4, 1.5, 3, 9]) {
    for (const nudge of [-0.5, 0, 0.37]) {
      for (const from of [0, 0.123, 7.9]) {
        const s = spinOf({ from, omega, n, nudge });
        assert.deepEqual(spinOf({ from, omega, n, nudge }), s, "the same throw, the same spin");
        assert.ok(s.duration >= SPIN.base + SPIN.perTurn * SPIN.least * 0.9 - 1e-9 && s.duration <= SPIN.base + SPIN.perTurn * SPIN.most * 1.1 + 1e-9);
        assert.equal(Math.sign(s.distance), omega < 0 ? -1 : 1, "it goes the way it was thrown");
        assert.ok(Math.abs(s.distance) >= 1.5, `it goes round more than once and a half (${s.distance.toFixed(2)})`);
        const end = from + s.distance;
        assert.equal(s.wedge, wedgeAt(end, n));
        const at = (((0.5 - end) % 1) + 1) % 1 * n;
        const u = at - Math.floor(at);
        assert.ok(u >= SPIN.margin - 1e-9 && u <= 1 - SPIN.margin + 1e-9, `never at a wedge's edge: ${u.toFixed(3)}`);
      }
    }
  }
  assert.notDeepEqual(spinOf({ omega: 2, n, nudge: -0.4 }), spinOf({ omega: 2, n, nudge: 0.4 }), "the thrower's own chance changes it");
  assert.ok(spinOf({ omega: 3.5, n }).duration > spinOf({ omega: 1.2, n }).duration, "a harder throw spins longer");
  assert.equal(throwSpeed(0), SPIN.least, "a tap still spins it");
  assert.equal(throwSpeed(-50), -SPIN.most);
});

test("the spin eases to rest: it leaves the hand at the throw's speed, never turns back, and stops where its numbers say", () => {
  const s = spinOf({ from: 0.2, omega: 2.4, n: 24 });
  assert.equal(turnAt(s, -1), s.from);
  assert.equal(turnAt(s, s.duration + 5), s.from + s.distance);
  const h = 1e-4;
  const start = (turnAt(s, h) - turnAt(s, 0)) / h;
  assert.ok(Math.abs(start - (3 * s.distance) / s.duration) < 1e-3, "its first speed");
  let last = turnAt(s, 0);
  for (let t = 0.05; t <= s.duration; t += 0.05) { const now = turnAt(s, t); assert.ok(now >= last - 1e-12, `at ${t.toFixed(2)} s`); last = now; }
  const end = (turnAt(s, s.duration) - turnAt(s, s.duration - h)) / h;
  assert.ok(Math.abs(end) < 1e-3, "and comes to rest gently");
});

test("a pin ticks the flapper at every wedge's edge it passes", () => {
  assert.equal(pinsPassed(0, 1, 24), 24, "a whole turn: every pin");
  assert.equal(pinsPassed(0.02, 0.03, 24), 0, "within one wedge: no pin");
  assert.equal(pinsPassed(0, 0.01, 24), 1, "unturned, the flapper sits right on an edge: the first nudge passes its pin");
  assert.equal(pinsPassed(0, -2, 24), 48, "either way round");
  assert.equal(pinsPassed(0.01, 0.01 + 1 / 24, 24), 1);
});

test("a throw is forgiving: round the wheel spins it that way; any other fast flick still spins it hard, clockwise if it went nowhere round", () => {
  const circle = (dir) => Array.from({ length: 8 }, (_, i) => { const a = dir * i * 0.08; return { x: 300 * Math.cos(a), y: 300 * Math.sin(a), t: i * 0.016 }; });
  assert.ok(throwOf(circle(1), { radius: 400 }) > 0.5, "clockwise (y down)");
  assert.ok(throwOf(circle(-1), { radius: 400 }) < -0.5, "anticlockwise");
  const straight = Array.from({ length: 8 }, (_, i) => ({ x: -350 + i * 40, y: 0.001, t: i * 0.016 }));
  const s = throwOf(straight, { radius: 400 });
  assert.ok(s > 0.8, `a flick straight at the middle still spins it: ${s.toFixed(2)}`);
  assert.equal(throwOf([{ x: 100, y: 0, t: 0 }, { x: 100, y: 0, t: 0.1 }]), 0, "a pointer held still throws nothing");
  assert.equal(throwOf([{ x: 1, y: 1, t: 0 }]), 0);
});

test("the curtain: down to black, a held beat, the wheel up; and at the close the same backwards, then gone", () => {
  const start = 100;
  assert.deepEqual(curtainAt(99, { start }), { black: 0, wheel: 0, gone: false });
  assert.equal(curtainAt(start + CURTAIN.down, { start }).black, 1, "black first");
  assert.equal(curtainAt(start + CURTAIN.down + CURTAIN.hold / 2, { start }).wheel, 0, "a beat of black before the wheel");
  const open = curtainAt(start + 10, { start });
  assert.deepEqual(open, { black: 1, wheel: 1, gone: false });
  const close = start + 20;
  assert.equal(curtainAt(close + CURTAIN.up, { start, close }).wheel, 0, "the wheel goes first");
  assert.equal(curtainAt(close + CURTAIN.up + CURTAIN.hold / 2, { start, close }).black, 1, "a beat of black");
  const end = curtainAt(close + CURTAIN.up + CURTAIN.hold + CURTAIN.down, { start, close });
  assert.equal(end.black, 0);
  assert.equal(end.gone, true, "then the game is back");
});

test("only a GM starts or closes the wheel; only the chosen player holds or throws it, or a GM throwing for them", () => {
  const player = "p1";
  assert.equal(mayAct("start", { sender: "gm", senderIsGM: true }), true);
  assert.equal(mayAct("start", { sender: "p1" }), false);
  assert.equal(mayAct("close", { sender: "p2" }), false);
  assert.equal(mayAct("spin", { sender: "p1", player }), true, "the chosen player");
  assert.equal(mayAct("hold", { sender: "p1", player }), true);
  assert.equal(mayAct("spin", { sender: "p2", player }), false, "another player cannot");
  assert.equal(mayAct("hold", { sender: "p2", player }), false);
  assert.equal(mayAct("hand", { sender: "p1", player }), true, "the chosen player's hand is shown everywhere");
  assert.equal(mayAct("hand", { sender: "p2", player }), false, "nobody else's");
  assert.equal(mayAct("spin", { sender: "gm", player, senderIsGM: true }), true, "a GM, for a player who cannot");
  assert.equal(mayAct("spin", { sender: null, player }), false);
  assert.equal(mayAct("anything", { sender: "gm", senderIsGM: true }), false);
});

test("the macro is made only on a full Gamemaster's screen, the designated one: never an Assistant's, so a helper's login never writes the world", () => {
  const GM = 4;
  const ASSISTANT = 3;
  // the GM alone, or with an Assistant's login in the world too: the GM's (Foundry's acting GM is the active GM of the highest role)
  assert.equal(makesMacro({ role: GM, designated: true, gamemaster: GM }), true);
  assert.equal(makesMacro({ role: ASSISTANT, designated: false, gamemaster: GM }), false, "an Assistant beside them");
  // an Assistant alone: it is the acting GM then, and still makes nothing
  assert.equal(makesMacro({ role: ASSISTANT, designated: true, gamemaster: GM }), false);
  // a second full GM who is not the designated one: only one screen makes it
  assert.equal(makesMacro({ role: GM, designated: false, gamemaster: GM }), false);
  assert.equal(makesMacro({ role: 1, designated: false, gamemaster: GM }), false, "a player");
  assert.equal(makesMacro(), false);
});

test("the music under the wheel is quiet, slow to come in, and the effects stay on top", () => {
  // her word, 2026-11-29: "slowly fade in quietly"
  // her word, 2026-11-29: "the music is too quiet currently": at the cues' own setting, the track itself mixed 6 to 8 dB
  // under them (CREDITS.md, the Audio Technician's -22 LUFS against the cues' -14 to -16), so the effects stay on top
  assert.ok(MUSIC.level > 0.5 && MUSIC.level <= 1, "near the effects' own setting");
  assert.ok(MUSIC.level * CUE_LEVEL <= CUE_LEVEL);
  assert.ok(MUSIC.fadeIn >= 3, "slowly");
  assert.ok(MUSIC.fadeOut > 0 && MUSIC.back > 0);
});

test("a spin starts the moment it is let go, never a lead that froze the thrower's wheel", async () => {
  // her word, 2026-11-29: "the moment it starts to spin it spends time frozen first"
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../scripts/foundry/luck.mjs", import.meta.url), "utf8");
  const send = src.slice(src.indexOf("function throwIt"), src.indexOf("function settled"));
  assert.ok(send.includes(`op: "spin", id: m.id, spin, at: now() }`), "sent for the moment of letting go");
  const wheel = readFileSync(new URL("../scripts/render/luck-wheel.mjs", import.meta.url), "utf8");
  assert.ok(wheel.includes("this.catchUp = { gap:"), "a screen that hears of it late eases onto it");
});

// Her word, 2026-11-29: "an option for the GM to allow a respin or to move the wheel to modify the result after a spin and a
// button to accept and record it into the log".
test("only a GM may spin it again, turn it a wedge, or accept it", () => {
  for (const op of ["again", "nudge", "accept"]) {
    assert.equal(mayAct(op, { sender: "gm", player: "p1", senderIsGM: true }), true, op);
    assert.equal(mayAct(op, { sender: "p1", player: "p1", senderIsGM: false }), false, `${op}: not even the chosen player`);
  }
});

test("a wedge on or back turns the wheel a short way to the middle of the neighbouring wedge", async () => {
  const { nudgeOf, NUDGE_SECONDS } = await import("../scripts/core/luck.mjs");
  const n = 24;
  for (const from of [0.02, 0.37, 0.5, 0.9, 3.41]) {
    for (const dir of [1, -1]) {
      const s = nudgeOf({ from, n, dir });
      const was = wedgeAt(from, n);
      assert.equal(s.wedge, (was + dir + n) % n, `from ${from}, ${dir}`);
      assert.equal(wedgeAt(turnAt(s, s.duration), n), s.wedge, "it lands where it says");
      assert.ok(Math.abs(s.distance) <= 1.5 / n, "a short way: never more than a wedge and a half");
      const inWedge = (((0.5 - (from + s.distance)) % 1) + 1) % 1 * n;
      assert.ok(Math.abs(inWedge - Math.floor(inWedge) - 0.5) < 1e-9, "in the middle of its wedge, never near a pin");
      assert.equal(s.duration, NUDGE_SECONDS);
    }
  }
});

test("nothing is recorded as the wheel comes to rest: Accept records it, once, on every screen", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../scripts/foundry/luck.mjs", import.meta.url), "utf8");
  assert.ok(!src.includes("onSettled:"), "coming to rest records nothing");
  assert.ok(src.includes("onAccept: () => acceptLuck(m, wheel)"));
  const accepted = src.slice(src.indexOf("function accepted("), src.indexOf("/** Is this check"));
  assert.ok(accepted.includes("const outcome = cur.wheel.accept();") && accepted.includes("if (outcome) recordLuck(cur.m, outcome);"));
  assert.ok(src.includes('else if (m.op === "accept" && Number.isInteger(m.wedge)) accepted(current, m.wedge);'));
  const wheel = readFileSync(new URL("../scripts/render/luck-wheel.mjs", import.meta.url), "utf8");
  assert.match(wheel, /accept\(\) \{\s*\n\s*if \(!this\.settled \|\| this\.accepted\) return null;/, "accepted once; no change after");
});

test("Close warns while a landed wheel is not yet recorded, and stops warning once it is accepted", async () => {
  const { readFileSync } = await import("node:fs");
  const wheel = readFileSync(new URL("../scripts/render/luck-wheel.mjs", import.meta.url), "utf8");
  assert.ok(wheel.includes('el("span", "sl-gm-unrecorded", this.words("STAGECRAFT.Luck.NotRecorded"))'));
  const css = readFileSync(new URL("../styles/stagecraft.css", import.meta.url), "utf8");
  assert.ok(css.includes("#stagecraft-luck .sl-gm-unrecorded { display: none; }"));
  assert.ok(css.includes("#stagecraft-luck.sl-settled:not(.sl-accepted) .sl-gm-unrecorded { display: inline; }"));
  const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8"));
  assert.match(JSON.stringify(lang), /"NotRecorded":" · not recorded"/);
});

test("a hush that comes while the screen's sound is still locked is applied when it unlocks", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../scripts/foundry/luck-music.mjs", import.meta.url), "utf8");
  assert.ok(src.includes("if (on && globalThis.game?.audio?.locked) {"));
  assert.ok(src.includes("Promise.resolve(game.audio.unlock).then(() => { if (hushed) fadeChannels(true, 0.05); })"));
});
