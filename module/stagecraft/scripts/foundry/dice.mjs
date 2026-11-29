/**
 * Foundry's own rolls, thrown on the stage (design/stagecraft/dice.md). Nothing here picks a number: the numbers are the
 * chat message's, and the throw is worked out from the message's id so every screen throws the same dice the same way.
 *
 * - `installDice` (at init) listens for new chat messages and for their cards being drawn in the chat log, on every
 *   screen. A message is thrown only when a chooser (`api.dice.setChooser`, the adventure's bridge) says so; with none
 *   registered nothing is thrown.
 * - `DiceDirector` lives with a stage on screen (host.mjs): it owns the dice layer of the 3D picture, the GM's word on
 *   where the cards stand (dice.md §5), the cards looking at the dice and reacting, and the `stagecraft.diceRest` hook.
 * - A roll's chat card waits, hidden, until its dice are up (or five seconds), when this player asked for that.
 */

import { NS } from "./scene-data.mjs";
import { diceOf, sightOf, naturalOf, storyOf } from "../core/dice/read.mjs";
import { reckoningOf, whoOf } from "../core/dice/reckoning.mjs";
import { planThrow, hashString, DICE, floorOf } from "../core/dice/throw.mjs";
import { whyNot, capDice, reactionsOf, MOODS, stageCanThrow, messageAge } from "../core/dice/decide.mjs";
import { SHAPES } from "../core/dice/solids.mjs";
import { DiceLayer, DICE_FONT } from "../render/three/dice.mjs";
import { DiceOverPlainStage } from "../render/three/dice-stage.mjs";
import { DiceResults } from "../render/dice-results.mjs";
import { hasWebGL } from "../render/choose.mjs";
import { DICE_FONT_DATA } from "../render/three/dice-font.mjs";
import { diceSettings } from "./dice-settings.mjs";
import { isCalm } from "./settings.mjs";

const choosers = [];
const decided = new Map();       // message id -> { throw: boolean, why, ... } on this screen, so the chat card and the throw agree
const holds = new Map();         // message id -> the timer that shows its chat card anyway
const HOLD_MOST = 5000;
let fontReady = null;
let toldOther = false;

/** A chooser: fn(message) -> null (do not throw) or { from?, mood? }. Returns a function that takes it away. */
export function setDiceChooser(fn) {
  if (typeof fn !== "function") throw new TypeError("a dice chooser is a function");
  choosers.push(fn);
  return () => { const i = choosers.indexOf(fn); if (i >= 0) choosers.splice(i, 1); };
}

function choose(message) {
  for (const fn of choosers) {
    try {
      const c = fn(message);
      if (c) return { from: typeof c.from === "string" ? c.from : null, mood: MOODS.includes(c.mood) ? c.mood : null };
    } catch (err) { console.warn(`${NS} | a dice chooser failed`, err); }
  }
  return null;
}

/**
 * The dice numerals, loaded once into the page's fonts before the first die is drawn (its faces are painted with it), and the
 * result card's lettering, Foundry's own Modesto Condensed, before the first card is measured.
 */
function loadFont() {
  fontReady ??= (async () => {
    try { document.fonts.add(await new FontFace(DICE_FONT, `url(${DICE_FONT_DATA})`, { weight: "700" }).load()); }
    catch (err) { console.warn(`${NS} | the dice numerals did not load; the dice use a plain font`, err); }
    try { await document.fonts.load('700 20px "Modesto Condensed"'); } catch { /* the card falls back to a narrow sans */ }
  })();
  return fontReady;
}

/**
 * Who made a roll, as its message says (core/dice/reckoning.mjs#whoOf names them): its author, and the name it speaks as,
 * which is the author themself when it speaks for no actor or token.
 */
function rollerOf(message) {
  const user = message?.author ?? null;
  const colour = user?.color?.css ?? (typeof user?.color === "string" ? user.color : null);
  return {
    author: user ? { isGM: !!user.isGM, name: user.name ?? "", character: user.character?.name ?? null, colour } : null,
    speaker: { name: message?.alias ?? message?.speaker?.alias ?? null, asSelf: !message?.speaker?.actor && !message?.speaker?.token }
  };
}

/** Is Dice So Nice (or another module that throws dice) showing this roll? Then the stage stays out of it. */
function otherDice() {
  return !!game.modules.get("dice-so-nice")?.active;
}

/**
 * What this screen does with a message, worked out once and kept, so the chat log (which may draw the card first) and the
 * throw agree. Returns { throw, why, dice, sight, choice, total, natural }.
 */
function decide(message, host) {
  if (decided.has(message.id)) return decided.get(message.id);
  const s = diceSettings();
  const rolls = (message.rolls ?? []).map((r) => (typeof r?.toJSON === "function" ? r.toJSON() : r));
  const { dice } = diceOf(rolls);
  const gmIds = game.users.filter((u) => u.isGM).map((u) => u.id);
  const author = message.author ?? null;
  const sight = sightOf({
    author: author?.id ?? null, authorIsGM: !!author?.isGM, whisper: [...(message.whisper ?? [])], blind: !!message.blind,
    gmIds, viewer: game.user.id, viewerIsGM: game.user.isGM, readable: !!message.isContentVisible
  });
  // by the server's clock, which Foundry keeps in step on every screen: a computer whose own clock runs fast (hers, 12.4 s
  // ahead of the live server) would otherwise read every roll as old and never throw it
  const age = messageAge(message.timestamp, game.time?.serverTime ?? Date.now());
  // the 3D stage throws into its own scene; the plain stage over a small 3D picture of its own, wherever the browser has
  // WebGL at all (Ingram, 2026-11-29: "no stagecraft scene should prevent dice being thrown")
  const stage = stageCanThrow({ running: !!host?.running, hasDice: !!host?.dice, backend: host?.backend?.name ?? null, webgl: host?.backend?.name === "flat" ? hasWebGL() : true });
  const other = otherDice();
  // a chooser is asked only for a message that could be thrown at all
  const pre = whyNot({ dice, sight, player: s.show, world: s.table, sceneOff: !!host?.scene?.flags?.[NS]?.diceOff, stage, other, age, choice: {} });
  const choice = pre ? null : choose(message);
  const why = pre ?? whyNot({ dice, sight, choice, age });
  if (other && !toldOther && game.user.isGM && dice.length) { toldOther = true; console.info(`${NS} | Dice So Nice is on: it throws the dice, and the stage stays out of them`); }
  const total = Number.isFinite(rolls[0]?.total) && rolls.length === 1 ? rolls[0].total : (rolls.every((r) => Number.isFinite(r?.total)) ? rolls.reduce((n, r) => n + r.total, 0) : null);
  const d = { throw: !why, why, dice: capDice(dice, s.most), sight, choice, total, natural: naturalOf(rolls), rolls };
  decided.set(message.id, d);
  if (decided.size > 200) decided.delete(decided.keys().next().value);
  return d;
}

/** Show a held chat card (its dice are up, or it waited long enough). */
function release(id) {
  const d = decided.get(id);
  if (d) d.released = true;
  clearTimeout(holds.get(id));
  holds.delete(id);
  const els = document.querySelectorAll(`.chat-message[data-message-id="${id}"].stagecraft-dice-wait`);
  for (const el of els) el.classList.remove("stagecraft-dice-wait");
  if (els.length) { try { ui.chat?.scrollBottom?.({ waitImages: false }); } catch { /* an older chat log */ } }
}

/** Listen for rolls on every screen. Called once, at init. `hostOf()` is the stage on screen now, or null. */
export function installDice(hostOf) {
  // the chat card of a roll this screen throws waits until the dice are up (her answer 3), if this player wants that
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!message?.rolls?.length || !diceSettings().hold) return;
    const d = decide(message, hostOf());
    if (!d.throw || d.released || calmNow()) return;
    html.classList?.add("stagecraft-dice-wait");
    if (!holds.has(message.id)) holds.set(message.id, setTimeout(() => release(message.id), HOLD_MOST));
  });
  Hooks.on("createChatMessage", (message) => {
    if (!message?.rolls?.length) return;
    const host = hostOf();
    const d = decide(message, host);
    if (!d.throw) return;
    if (diceSettings().hold && !calmNow() && !d.released) {
      document.querySelectorAll(`.chat-message[data-message-id="${message.id}"]`).forEach((el) => el.classList.add("stagecraft-dice-wait"));
      if (!holds.has(message.id)) holds.set(message.id, setTimeout(() => release(message.id), HOLD_MOST));
    }
    host.dice.throwMessage(message, d).catch((err) => { console.warn(`${NS} | the dice could not be thrown`, err); release(message.id); });
  });
}

const calmNow = () => { try { return isCalm(); } catch { return false; } };

/**
 * The dice of one stage on one screen. Made by the host once its picture is built; `frame(now)` is called just before the
 * stage is drawn; `receive` takes the GM's word on where the cards stand.
 */
export class DiceDirector {
  constructor(host) {
    this.host = host;
    this.layer = null;
    this.backend = null;
    this.placed = new Map();       // roll id -> the GM's card places
    this.waiting = new Map();      // roll id -> resolve
    this.rolls = new Map();        // roll id -> { from, mood, read, near, shown }: shown is what was handed to the layer, kept so
                                   // a roll still out when the picture is rebuilt (a lower tier, a lost context) carries on in the new one
    loadFont().then(() => this.host.pace?.poke?.(performance.now()));
  }

  /** The layer of the picture on screen now: made afresh when the picture is (a rebuild, a fallback). Null on the flat stage. */
  #layerNow() {
    const b = this.host.backend;
    if (b !== this.backend || (!this.layer && b?.name === "flat" && this.plainWanted)) {
      this.layer?.dispose();
      this.layer = null;
      this.over?.dispose();
      this.over = null;
      this.results?.dispose();
      this.results = null;
      this.backend = b;
      const s = diceSettings();
      // the result cards, laid over the picture in the stage's own element (render/dice-results.mjs)
      if (b?.element) this.results = new DiceResults(b.element);
      const make = (scene, camera) => new DiceLayer({
        scene, camera, size: DICE.size * s.size, finish: s.finish,
        font: s.numerals === "signika" ? "Signika" : DICE_FONT, results: this.results, onEvent: (e) => this.#event(e)
      });
      if (b?.name === "three" && b.scene && b.camera) {
        this.layer = make(b.scene, b.camera);
        // the dice's shaders compiled ahead, while the stage is idle, never in the frame the first dice appear (the flicker)
        const layer = this.layer;
        setTimeout(() => {
          if (this.layer !== layer || !b.renderer) return;
          try { Promise.resolve(b.renderer.compileAsync?.(layer.warm(), b.camera, b.scene)).catch(() => {}); } catch { /* built at the first throw instead */ }
        }, 1500);
      }
      // the plain stage: a 3D picture of its own for the dice, made when the first roll asks for it (render/three/dice-stage.mjs)
      else if (b?.name === "flat" && this.plainWanted && b.element && hasWebGL()) {
        try {
          this.over = new DiceOverPlainStage(b.element);
          this.layer = make(this.over.scene, this.over.camera);
        } catch (err) {
          console.warn(`${NS} | the dice could not be drawn over the plain stage`, err);
          this.over?.dispose();
          this.over = null;
        }
      }
      if (this.layer) for (const r of this.rolls.values()) if (r.shown) this.layer.add(r.shown);
    }
    return this.layer;
  }

  /** Seconds on the clock every screen shares (the server's). */
  now() { return (game.time?.serverTime ?? Date.now()) / 1000; }

  /** Draw the dice as they are now. Keeps the stage drawing at full speed while any are out. */
  frame() {
    const layer = this.layer;
    if (!layer || this.host.backend !== this.backend) { this.#layerNow(); return; }
    const moving = layer.update(this.frozen ?? this.now());
    if (moving) this.host.pace?.poke?.(performance.now());
    // over the plain stage the dice are a picture of their own, drawn here; the 3D stage draws its own with the stage
    if (this.over) this.over.draw({ rig: this.backend.rig, view: this.backend.view, width: this.backend.width, height: this.backend.height, ratio: this.backend.ratio }, layer.rolls.length > 0);
  }

  /**
   * Hold the dice of roll `id` at `t` seconds into its throw (null lets them run on): for checks and pictures on a slow
   * machine, where taking one picture can outlast a whole roll. Returns the roll's timings, or null.
   */
  freeze(id, t) {
    const r = this.layer?.rolls.find((x) => x.id === id);
    this.frozen = r && t !== null && t !== undefined ? r.t0 + t : null;
    this.host.pace?.poke?.(performance.now());
    return r ? { settle: r.plan.settle, rise: r.rise, upAt: r.upAt, awayAt: r.awayAt, end: r.end } : null;
  }

  /** The GM's screen's word on where the cards stand for a roll (dice.md §5). */
  receive(message, sender) {
    if (message?.kind !== "cards" || typeof message.id !== "string" || !Array.isArray(message.cards)) return;
    if (!game.users.get(sender)?.isGM) return;
    this.placed.set(message.id, message.cards);
    this.waiting.get(message.id)?.(message.cards);
    this.waiting.delete(message.id);
    if (this.placed.size > 50) this.placed.delete(this.placed.keys().next().value);
  }

  /**
   * Where the cards stand, the same on every screen: where each stands or, walking, where it is going (the shared blocking,
   * not this screen's last frame), never one in a hand or the party's rack, rounded to the pixel.
   */
  #cardsNow() {
    const stage = this.host.stage;
    return [...stage.cards.values()].filter((c) => c.holder === null && !c.racked).map((c) => ({
      id: c.id, X: Math.round(c.walk ? c.walk.to.X : c.puppet.restX), Z: Math.round(c.walk ? c.walk.to.Z : c.restZ),
      yaw: Math.round(c.yaw ?? 0), w: stage.opts.card.w, h: stage.opts.card.h, scale: Math.round((c.s ?? 1) * 100) / 100, down: c.downTo === 1
    }));
  }

  /** The acting GM's screen sends the places once per roll; another screen waits for them at most 0.4 s, then uses its own. */
  #obstacles(id) {
    const gm = game.users.activeGM;
    if (!gm || gm.isSelf) {
      const cards = this.#cardsNow();
      if (gm?.isSelf) this.host.channel?.send({ type: "dice", kind: "cards", scene: this.host.scene.id, id, cards });
      return Promise.resolve(cards);
    }
    if (this.placed.has(id)) return Promise.resolve(this.placed.get(id));
    return new Promise((resolve) => {
      const timer = setTimeout(() => { this.waiting.delete(id); resolve(this.#cardsNow()); }, 400);
      this.waiting.set(id, (cards) => { clearTimeout(timer); resolve(cards); });
    });
  }

  /** The card that threw a roll: the chooser's answer if it is on this stage, else nobody. */
  #fromCard(choice) {
    const id = choice?.from;
    return id && this.host.stage.cards.has(id) ? this.host.stage.cards.get(id) : null;
  }

  /** Throw a chat message's dice (foundry/dice.mjs#installDice has decided it should be). */
  async throwMessage(message, d) {
    await this.throw({
      id: message.id, dice: d.dice, total: d.total, from: d.choice?.from ?? null, mood: d.choice?.mood ?? null,
      look: d.sight.look, read: d.sight.read, natural: d.natural, roller: rollerOf(message),
      // how the total was reached, and against what, as SF2E's table settings let this screen see it
      story: storyOf({ roll: d.rolls?.[0], flags: message.flags ?? {}, viewerIsGM: !!game.user?.isGM, metagame: game.sf2e?.settings?.metagame ?? game.pf2e?.settings?.metagame ?? {} })
    });
  }

  /**
   * Throw dice whose numbers are known (from a message, or handed in through api.dice.throw):
   * { id, dice: [{ shape, face?, label, result, kept?, show? }], total?, from?, mood?, look?, read? }.
   */
  async throw({ id, dice, total = null, from = null, mood = null, look = "solid", read = true, story = null, roller = null, natural = undefined }) {
    await loadFont();
    this.plainWanted = true;                 // a roll has come: the plain stage, if that is what this screen shows, makes its dice picture now
    const layer = this.#layerNow();
    if (!layer || !this.host.running) { release(id); return false; }
    const stage = this.host.stage;
    const cards = await this.#obstacles(id);
    const into = this.host.running ? this.#layerNow() : null;      // the picture may have been rebuilt while the places came
    if (!into) { release(id); return false; }
    const floor = floorOf(stage.rig, stage.opts.limits);
    const fromCard = this.#fromCard({ from });
    const s = diceSettings();
    // where the dice of the rolls still out lie, so this one lands clear of them (its dice and its numbers never on theirs)
    const avoid = (this.layer?.rolls ?? []).filter((r) => r.id !== id && r.end !== -1).flatMap((r) => r.plan.dice.map((d) => ({ X: d.path[d.rest * 7], Z: d.path[d.rest * 7 + 2] })));
    const plan = planThrow(dice.map((x) => ({ shape: x.shape, label: x.label })), { limits: floor, cards, avoid, size: DICE.size * s.size }, hashString(id));
    const band = fromCard?.person?.colour ?? null;
    // the result card: how the total came together, what it was against, and whose roll it was (core/dice/reckoning.mjs)
    const who = whoOf({ card: fromCard ? { name: fromCard.person?.name, colour: fromCard.person?.colour } : null, ...(roller ?? {}), viewerIsGM: !!game.user?.isGM });
    // a natural 20 or 1 has a look of its own on the card, on top of its degree (2026-11-29)
    const card = reckoningOf({ story: story ?? {}, dice, total, who, read, natural });
    const now = this.now();
    // calm: no tumble and no knocks; the dice are simply there, at rest, and rise (dice.md §11)
    const t0 = calmNow() ? now - plan.settle : now + DICE.lead;
    const w = floor.x[1] - floor.x[0];
    const shown = {
      id, plan, t0, front: floor.z[1], spanX: [floor.x[0] + w * 0.18, floor.x[1] - w * 0.18],
      dice: dice.map((x) => ({ style: x.face ?? "plain", look, read, kept: x.kept !== false, band })),
      total: read && Number.isFinite(total) ? total : null,
      card
    };
    into.add(shown);
    const near = [...stage.cards.values()].filter((c) => c.person?.pc && c.id !== fromCard?.id && c.holder === null).map((c) => c.id);
    this.rolls.set(id, { from: fromCard?.id ?? null, mood, read, near, results: dice.map((x) => x.result), calm: calmNow(), shown });
    this.host.pace?.poke?.(performance.now());
    return true;
  }

  #event(e) {
    const stage = this.host.stage;
    const r = this.rolls.get(e.roll);
    const s = diceSettings();
    if (!stage) return;
    if (e.type === "hit") { if (!r?.calm) stage.knock(e.card, { dir: Math.sign(e.dir[0]) || 0, speed: e.speed }); return; }
    if (e.type === "look") {
      if (!s.look) return;
      const until = stage.clock() + 3.2;
      for (const c of stage.cards.values()) stage.lookAt(c.id, e.at, until);
      return;
    }
    if (e.type === "up") {
      release(e.roll);
      const t = stage.clock();
      if (r && s.react) for (const x of reactionsOf({ mood: r.mood, from: r.from, read: r.read, near: r.near })) stage.react(x.card, x.emote, t + x.at);
      Hooks.callAll("stagecraft.diceRest", { id: e.roll, results: r?.read ? r.results : null, t });
      return;
    }
    if (e.type === "gone") this.rolls.delete(e.roll);
  }

  dispose() {
    this.layer?.dispose();
    this.layer = null;
    this.over?.dispose();
    this.over = null;
    this.results?.dispose();
    this.results = null;
    for (const id of this.rolls.keys()) release(id);
    this.rolls.clear();
    this.waiting.clear();
  }
}

/** The kinds of die that can be thrown (api.dice.kinds). */
export const DIE_KINDS = Object.freeze([...SHAPES, "d100"]);

/**
 * api.dice.throw: show dice of another module's own on the stage. The numbers are the caller's (never invented here).
 * `spec.dice` is [{ faces | shape, result, kept? }]; a d100 is given as faces 100 and becomes a tens and a units die.
 */
export async function throwDice(hostOf, scene, spec = {}) {
  const host = hostOf();
  if (!host?.dice || (scene && host.scene?.id !== (scene.id ?? scene))) return false;
  const json = { class: "Roll", terms: (spec.dice ?? []).map((d) => ({ class: "Die", faces: Number(d.faces ?? String(d.shape ?? "").replace(/^d/, "")), number: 1, results: [{ result: Number(d.result), active: d.kept !== false }] })), total: spec.total ?? null };
  const { dice } = diceOf([json]);
  if (!dice.length) return false;
  const look = spec.look === "ethereal" ? "ethereal" : "solid";
  return host.dice.throw({ id: String(spec.id ?? foundry.utils.randomID()), dice: capDice(dice, diceSettings().most), total: Number.isFinite(spec.total) ? spec.total : null, from: spec.from ?? null, mood: MOODS.includes(spec.mood) ? spec.mood : null, look, read: look === "solid" || game.user.isGM });
}
