/**
 * Dice on the bench (design/stagecraft/dice.md, step 2: the prototype). Loaded by host.mjs when the page is opened with
 * `?dice`: it puts the dice layer (module/stagecraft/scripts/render/three/dice.mjs) on the real stage, and gives the page
 * `bench.roll(message)`, which sends a chat message shaped as Foundry's (an id, its rolls as Roll JSON, who wrote it, who
 * it was whispered to, blind or not) to every tab of the bench, as Foundry's server sends a new message to every client.
 * Each tab then does what Stagecraft will do in Foundry: reads the dice out of the message, decides how they look on its
 * own screen, works the throw out from the message's id, and throws it at the moment the message names.
 *
 * Nothing here picks a number: the numbers are in the message, as Foundry's would be.
 */

import { diceOf, sightOf } from "/module/stagecraft/scripts/core/dice/read.mjs";
import { planThrow, hashString, DICE, floorOf } from "/module/stagecraft/scripts/core/dice/throw.mjs";
import { DiceLayer, DICE_FONT } from "/module/stagecraft/scripts/render/three/dice.mjs";

const params = new URLSearchParams(location.search);

/** The dice font, and Signika beside it for the comparison picture. */
async function loadFonts() {
  const faces = [
    new FontFace(DICE_FONT, "url(/module/stagecraft/fonts/dice-numerals.woff)", { weight: "700" }),
    new FontFace("Bench Signika", "url('/foundryvtt/Foundry Virtual Tabletop/resources/app/public/fonts/signika/signika-semibold.woff2')", { weight: "700" })
  ];
  for (const f of faces) { try { document.fonts.add(await f.load()); } catch (err) { console.warn("font", f.family, err); } }
}

export async function attachBenchDice({ host, me, users }) {
  await loadFonts();
  const backend = host.backend;
  const stage = host.stage;
  const font = params.get("font") === "signika" ? "Bench Signika" : DICE_FONT;
  const layer = new DiceLayer({
    scene: backend.scene, camera: backend.camera, font, finish: params.get("finish") ?? "house",
    onEvent: (e) => {
      if (e.type === "hit") stage.knock(e.card, { dir: Math.sign(e.dir[0]) || 0, speed: e.speed });
      if (e.type === "look") {
        const until = stage.clock() + 3.2;
        for (const c of stage.cards.values()) stage.lookAt(c.id, e.at, until);
      }
      if (e.type === "up") window.diceLog?.push({ up: e.roll, t: Date.now() });
    }
  });
  // drawn just before the stage, at the shared clock, and the stage kept awake while dice move
  const draw = backend.draw.bind(backend);
  let frozen = null;                       // a still: the dice held at one moment of a roll (the pictures)
  backend.draw = (snap) => {
    if (layer.update(frozen ?? Date.now() / 1000)) host.pace?.poke?.(performance.now());
    draw(snap);
  };

  const gmIds = users.filter((u) => u.isGM).map((u) => u.id);
  // what the dice bounce off must be the same on every screen (dice.md §5): a card where it stands or, walking, where it
  // is going (both part of the shared blocking, not of this screen's last frame), to the pixel; never a card in a hand or
  // in the party's rack, which differ from seat to seat
  const cardsNow = () => [...stage.cards.values()].filter((c) => c.holder === null && !c.racked).map((c) => ({
    id: c.id, X: Math.round(c.walk ? c.walk.to.X : c.puppet.restX), Z: Math.round(c.walk ? c.walk.to.Z : c.restZ),
    yaw: Math.round(c.yaw ?? 0), w: stage.opts.card.w, h: stage.opts.card.h, scale: Math.round((c.s ?? 1) * 100) / 100, down: c.downTo === 1
  }));

  // what the dice bounce off is the acting GM's screen's word (dice.md §5): people going about their routines are not in
  // lockstep between screens, so the GM's screen sends the places once per roll and every other screen throws from them
  // (waiting at most 0.4 s, inside the throw's own lead, then using its own)
  const wire = new BroadcastChannel("stagecraft-dice-bench");
  const placed = new Map();          // roll id -> the GM's card places
  const waiting = new Map();         // roll id -> resolve
  const obstaclesFor = (id) => {
    if (me.isGM) { const cards = cardsNow(); wire.postMessage({ kind: "obstacles", id, cards }); return Promise.resolve({ cards, by: "self" }); }
    if (placed.has(id)) return Promise.resolve({ cards: placed.get(id), by: "gm" });
    return new Promise((resolve) => {
      const timer = setTimeout(() => { waiting.delete(id); resolve({ cards: cardsNow(), by: "own (the GM's never came)" }); }, 400);
      waiting.set(id, (cards) => { clearTimeout(timer); resolve({ cards, by: "gm" }); });
    });
  };

  /** One message arriving on this screen (dice.md §1, §3, §5). */
  async function receive(message) {
    const { dice } = diceOf(message.rolls);
    if (!dice.length) return null;
    const author = users.find((u) => u.id === message.author);
    const readable = message.readableBy ? message.readableBy.includes(me.id) : true;  // Foundry's isContentVisible, as the bench knows it
    const sight = sightOf({ author: message.author, authorIsGM: !!author?.isGM, whisper: message.whisper ?? [], blind: !!message.blind, gmIds, viewer: me.id, viewerIsGM: !!me.isGM, readable });
    if (sight.look === "none") return { thrown: false, sight };
    const from = message.from ? stage.cards.get(message.from) : null;
    const { cards, by } = await obstaclesFor(message.id);
    receive.cards = cards;
    const plan = planThrow(dice.map((d) => ({ shape: d.shape, label: d.label })), { limits: floorOf(stage.rig, stage.opts.limits), cards, fromX: from?.puppet.restX }, hashString(message.id));
    const band = from?.person?.colour ?? null;
    layer.add({
      id: message.id, plan, t0: message.timestamp / 1000 + DICE.lead, front: floorOf(stage.rig, stage.opts.limits).z[1], spanX: (() => { const F = floorOf(stage.rig, stage.opts.limits); const w = F.x[1] - F.x[0]; return [F.x[0] + w * 0.18, F.x[1] - w * 0.18]; })(),
      dice: dice.map((d) => ({ style: d.face, look: sight.look, read: sight.read, kept: d.kept, band })),
      total: sight.read ? message.total ?? null : null
    });
    let sum = 0;
    for (const d of plan.dice) for (let i = 0; i < d.path.length; i += 13) sum = (sum + Math.round(d.path[i] * 1000)) % 1000000007;
    return { thrown: true, sight, plan: { settle: plan.settle, tries: plan.tries, why: plan.why, labels: plan.dice.map((d) => d.label), landed: plan.dice.map((d) => d.landed), checksum: sum, placesFrom: by, cards: receive.cards.map((c) => `${c.id}@${c.X},${c.Z},${c.yaw}`).sort(), t0: message.timestamp / 1000 + DICE.lead } };
  }

  const heard = [];
  wire.onmessage = async (e) => {
    if (e.data.kind === "obstacles") { placed.set(e.data.id, e.data.cards); waiting.get(e.data.id)?.(e.data.cards); waiting.delete(e.data.id); return; }
    heard.push(await receive(e.data));
  };
  return {
    layer,
    heard,
    /** Send a message to every tab, this one included, as Foundry would. */
    async roll(message) {
      const m = { timestamp: Date.now(), author: me.id, whisper: [], blind: false, ...message };
      wire.postMessage(m);
      const mine = await receive(m);
      heard.push(mine);
      return mine;
    },
    /** Hold the dice at `t` seconds into roll `id` (null lets them run again). */
    freeze(id, t) {
      const r = layer.rolls.find((x) => x.id === id);
      frozen = r && t !== null ? r.t0 + t : null;
      return r ? { rise: r.rise, upAt: r.upAt, awayAt: r.awayAt, settle: r.plan.settle } : null;
    },
    /** Where each die of the newest roll is drawn now, and which face is up, for the checks. */
    state() {
      return layer.rolls.map((r) => ({ id: r.id, n: r.plan.dice.length, settle: r.plan.settle, rise: r.rise, end: r.end }));
    }
  };
}
