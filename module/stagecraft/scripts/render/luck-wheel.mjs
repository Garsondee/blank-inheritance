/**
 * The Luck Throw on screen (design/stagecraft/luck.md): the curtain to black over everything, the UI too, a beat, and a big
 * brass prize wheel filling the right of the screen, a flapper at the screen's middle pointing into it, bulbs chasing round
 * its rim, pins ticking the flapper as it spins, and the left of the screen telling who is at the wheel, what they asked,
 * and, when it stops, what they have won. Ingram, 2026-11-29: "make it really fun. This is meant to be a gag for the
 * players, it's meant to liven the mood up."
 *
 * Everything moves by the shared clock (`now()`, the server's seconds), drawn each time the browser paints, never by CSS
 * timers: the playtest rig's software drawing stalls CSS's own clock (memory note rig-animation-clock-stalls), and every screen
 * must show the same spin at the same moment. Only the thrower's screen takes the pointer: it grabs the wheel, turns it by
 * hand, and flings it; `onThrow` hands the spin to the Foundry side, which sends it to every screen (foundry/luck.mjs).
 */

import { RATINGS, RATING_WORDS, CURTAIN, curtainAt, turnAt, pinsPassed, spinOf, throwOf, wedgeAt } from "../core/luck.mjs";

/** Each rating's colour on the wheel and in the result, best to worst: gold, green, teal, violet, amber, rust, crimson. */
export const RATING_COLOURS = Object.freeze({
  jackpot: "#e0ae3c", yes: "#3d9160", "yes-but": "#2d8790", wild: "#7c52a6", "no-but": "#c97f2c", no: "#a64a2b", disaster: "#8d2023"
});
/** The colour of the words on each, so they read on it. */
const INK = Object.freeze({ jackpot: "#2a1804" });
const BULBS = 40;
const CATCH_UP = 0.35;   // seconds a screen takes to ease onto a spin it heard of late
// The cuff is a band with round ends, like the fingertips (Ingram, round four, 1 Dec: "The hand sleeve needs adjusting and
// reshaping to better conform with round edges like the fingers would look nice"); it was a square-cut trapezoid. The wrist
// ends inside the band (y 67), so no corner of the glove shows under its round ends.
const OPEN_HAND = "<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\"><path class=\"sl-glove\" d=\"M21 67 C14 60 8 48 6 38 C4 31 11 28 15 34 L20 43 L20 12 C20 5 28 5 28 12 L28 34 L29 7 C29 0 37 0 37 7 L37 34 L38 10 C38 3 46 3 46 10 L46 36 L48 18 C48 11 56 11 56 18 L54 48 C53 58 48 64 43 67 Z\"/><path class=\"sl-cuff\" d=\"M22 62.5 H42 A4 4 0 0 1 42 70.5 H22 A4 4 0 0 1 22 62.5 Z\"/></svg>";
const GRIP_HAND = "<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\"><path class=\"sl-glove\" d=\"M20 67 C12 62 9 52 10 42 C10 34 14 30 20 30 L22 24 C24 18 31 18 32 24 C34 18 41 18 42 24 C44 19 51 20 51 27 C55 26 58 30 57 36 L55 50 C54 59 49 64 44 67 Z\"/><path class=\"sl-knuckle\" d=\"M24 32 L24 40 M33 30 L33 39 M42 31 L42 40\"/><path class=\"sl-cuff\" d=\"M22 62.5 H42 A4 4 0 0 1 42 70.5 H22 A4 4 0 0 1 22 62.5 Z\"/></svg>";

const el = (tag, cls, text = null) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== null) e.textContent = text; return e; };
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const pop = (u) => { if (u <= 0) return 0; if (u >= 1) return 1; const s = 1.70158 * 1.4; const v = u - 1; return v * v * ((s + 1) * v + s) + 1; };

export class LuckWheel {
  /**
   * @param o.outcomes  the wedges, in their order round the wheel (core/luck.mjs#arrange)
   * @param o.player    { id, name, colour }: who is at the wheel
   * @param o.ask       what they asked for, or ""
   * @param o.thrower   whether this screen is theirs (only it takes the pointer)
   * @param o.isGM      whether this screen is a GM's (the small controls)
   * @param o.now       () => the shared clock's seconds
   * @param o.words     (key, data) => the words to show (Foundry's own localisation)
   * @param o.sound     (cue) => void: plays a sound cue, if it has one (silent until the sounds come)
   * @param o.onHold    (turn, x, y) => void: the thrower is turning the wheel by hand (x and y a share of the screen)
   * @param o.onThrow   (spin) => void: the thrower let go
   * @param o.onSpinFor () => void: a GM spins for a player who cannot
   * @param o.onClose   () => void: a GM closes the wheel
   * @param o.onSettled (outcome) => void: the spin came to rest, on this screen (nothing is recorded until Accept)
   * @param o.onAgain   () => void: a GM let the chosen player throw it again
   * @param o.onNudge   (dir) => void: a GM turns the landed wheel a wedge, +1 on or -1 back
   * @param o.onAccept  () => void: a GM accepts the result, which records it
   */
  constructor(o) {
    Object.assign(this, { outcomes: o.outcomes, player: o.player, ask: o.ask ?? "", thrower: !!o.thrower, isGM: !!o.isGM, now: o.now });
    this.words = o.words ?? ((k) => k);
    this.sound = o.sound ?? (() => {});
    this.cb = { hand: o.onHand ?? (() => {}), hold: o.onHold ?? (() => {}), thrown: o.onThrow ?? (() => {}), spinFor: o.onSpinFor ?? (() => {}), close: o.onClose ?? (() => {}), settled: o.onSettled ?? (() => {}), again: o.onAgain ?? (() => {}), nudge: o.onNudge ?? (() => {}), accept: o.onAccept ?? (() => {}) };
    this.n = this.outcomes.length;
    this.start = null;
    this.closeAt = null;
    this.spin = null;
    this.spinAt = null;
    this.turn = 0.5 / this.outcomes.length;   // the wheel's turn now, as drawn: the flapper starts in a wedge's middle, not on a pin
    this.heldTurn = null;          // turned by hand (the thrower's, or theirs as heard on another screen)
    this.heldTarget = null;        // on another screen: the turn last heard, which the wheel eases to between messages
    this.handAt = null;            // the spinner's hand: { x, y } in pixels, as drawn
    this.handTo = null;            // and where it is going (heard from the spinner, or this screen's own pointer)
    this.gripped = false;
    this.offset = null;            // the server clock against this page's own steady clock (performance.now)
    this.bulbOn = [];
    this.raysOpacity = -1;
    this.held = null;              // the thrower's own grip: { from, angle, samples }
    this.flap = { a: 0, v: 0 };    // the flapper's own swing, a spring
    this.lastTurn = this.turn;
    this.lastT = null;
    this.settled = false;
    this.accepted = false;         // the GM has accepted the result: it is recorded, and the wheel can no longer change
    this.told = new Set();
    this.#build();
    this.resize = () => this.#layout();
    window.addEventListener("resize", this.resize);
    this.#layout();
    this.raf = requestAnimationFrame((t) => this.#tick(t));
  }

  /* ---------------------------------------------------------------- what the Foundry side tells it */

  /** The curtain falls at `at` (the shared clock's seconds). */
  begin(at) { this.start = at; }

  /** The thrower is turning the wheel by hand: as heard on this screen. */
  hold(turn) {
    if (this.spin) return;
    this.heldTarget = turn;
    if (this.heldTurn === null) this.heldTurn = this.turn;
  }

  /**
   * The spinner's hand, as heard on this screen: `x` and `y` a share of the screen, `grip` whether it holds the wheel.
   * Her word, 2026-11-29: "not showing the player's mouse cursor / hand like I'd want it to ... show the hand with a little
   * shadow on it cast on the wheel".
   */
  handAtShare(x, y, grip) {
    if (this.thrower) return;
    this.handTo = { x: x * innerWidth, y: y * innerHeight };
    this.#grip(!!grip);
  }

  #grip(on) {
    if (on === this.gripped) return;
    this.gripped = on;
    this.hand.innerHTML = on ? GRIP_HAND : OPEN_HAND;
  }

  /** A spin, from `at`. Every screen plays the same numbers. */
  throw(spin, at) {
    if (this.spin) return;
    this.spin = spin;
    this.spinAt = at;
    // the spin starts the moment it was let go; a screen that hears of it late, or showed the held wheel a little behind,
    // eases from what it shows onto the spin's own path, never a jump (her word, 2026-11-29: "spends time frozen first")
    const now = this.#clock();
    this.catchUp = { gap: this.turn - turnAt(spin, Math.max(0, now - at)), from: now };
    this.held = null;
    this.heldTurn = null;
    this.heldTarget = null;
    this.#grip(false);
    this.root.classList.remove("sl-holding");
    this.root.classList.add("sl-spinning");
    this.sound("luck-throw");
  }

  /**
   * The GM's last word on a landed wheel (her word, 2026-11-29: "an option for the GM to allow a respin or to move the wheel to modify the result after a spin
 * and a button to accept and record it into the log"). `again`: the wheel rests where it stopped and the chosen player may
   * throw it once more. `nudge`: it turns to a neighbouring wedge (core/luck.mjs#nudgeOf) and lands there instead.
   * `accept`: the result stands, and is recorded (foundry/luck.mjs). Nothing is recorded until then.
   */
  again() {
    if (!this.settled || this.accepted) return;
    this.idleBase = this.turn;
    this.#unsettle();
    this.spin = null;
    this.spinAt = null;
    this.catchUp = null;
    this.root.classList.remove("sl-spinning");
  }

  nudge(spin, at) {
    if (!this.settled || this.accepted || !spin) return;
    this.#unsettle();
    this.spin = spin;
    this.spinAt = at;
    // from exactly where it rests: no catching up to do
    this.catchUp = null;
    this.root.classList.add("sl-spinning");
    this.sound("luck-grab");
  }

  accept() {
    if (!this.settled || this.accepted) return null;
    this.accepted = true;
    this.root.classList.add("sl-accepted");
    const key = this.gmbar?.querySelector(".sl-gm-accept");
    if (key) key.textContent = this.words("STAGECRAFT.Luck.Recorded");
    return this.outcomes[this.spin.wedge];
  }

  /** The wheel no longer stands on its result: the result's words and the winning wedge's light go. */
  #unsettle() {
    this.settled = false;
    this.settledAt = null;
    this.root.classList.remove("sl-settled", ...[...this.root.classList].filter((c) => c.startsWith("sl-won-")));
    this.hint.style.opacity = "1";
    this.result.style.opacity = "0";
    this.win.style.opacity = "0";
    if (this.scene.style.transform) this.scene.style.transform = "";
  }

  /** The curtain rises again from `at`. */
  close(at) { if (this.closeAt === null) { this.closeAt = at; this.sound("luck-close"); } }

  get gone() { return this.closeAt !== null && curtainAt(this.now(), { start: this.start ?? 0, close: this.closeAt }).gone; }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.#unbind?.();
    document.body.classList.remove("stagecraft-luck-covered");
    this.root.remove();
  }

  /* ---------------------------------------------------------------- the elements */

  #build() {
    const root = (this.root = el("div", `sl-root ${this.thrower ? "sl-thrower" : "sl-watcher"}${this.isGM ? " sl-gm" : ""}`));
    root.id = "stagecraft-luck";
    root.style.setProperty("--sl-who", this.player.colour ?? "#d2a752");
    this.black = el("div", "sl-black");
    this.scene = el("div", "sl-scene");
    this.backdrop = el("div", "sl-backdrop");
    this.rays = el("div", "sl-rays");

    // the left: what it is, who is at it, what they asked, and what they won
    const panel = (this.panel = el("div", "sl-panel"));
    const head = el("div", "sl-head");
    head.append(el("div", "sl-kicker", this.words("STAGECRAFT.Luck.Kicker")), el("div", "sl-title", this.words("STAGECRAFT.Luck.Title")));
    const who = el("div", "sl-who");
    who.append(el("span", "sl-who-name", this.player.name), el("span", "sl-who-at", this.words("STAGECRAFT.Luck.AtTheWheel")));
    panel.append(head, who);
    if (this.ask) panel.append(el("div", "sl-ask", `“${this.ask}”`));
    this.hint = el("div", "sl-hint", this.thrower ? this.words("STAGECRAFT.Luck.HintThrower") : this.words("STAGECRAFT.Luck.HintWatcher", { name: this.player.name }));
    panel.append(this.hint);
    this.result = el("div", "sl-result");
    this.rating = el("div", "sl-rating");
    this.text = el("div", "sl-text");
    this.detail = el("div", "sl-detail");
    this.result.append(this.rating, this.text, this.detail);
    panel.append(this.result);
    // the colours' key, worst at the bottom
    const key = el("div", "sl-key");
    for (const r of RATINGS) {
      if (!this.outcomes.some((o) => o.rating === r)) continue;
      const row = el("span", "sl-key-row");
      const chip = el("span", "sl-key-chip");
      chip.style.background = RATING_COLOURS[r];
      row.append(chip, el("span", "sl-key-word", RATING_WORDS[r]));
      key.append(row);
    }
    panel.append(key);

    // the wheel on its stand: the spinning face, the winning wedge's light, the brass rim and its bulbs, the hub
    const stand = (this.stand = el("div", "sl-stand"));
    this.glow = el("div", "sl-glow");
    this.face = el("canvas", "sl-face");
    this.win = el("canvas", "sl-win");
    // the brass rim and its bulbs: two canvases, the rim painted once for each size, the bulbs again only when one changes
    // (forty glowing elements, each a layer, cost the wheel half its pictures: found in the rig, 2026-11-29)
    this.rim = el("canvas", "sl-rim");
    this.bulbCanvas = el("canvas", "sl-bulbs");
    this.hub = el("div", "sl-hub");
    this.hub.append(el("span", "sl-hub-star"));
    stand.append(this.glow, this.face, this.win, this.rim, this.bulbCanvas, this.hub);

    this.flapper = el("div", "sl-flapper");
    this.flapper.innerHTML = `<svg viewBox="0 0 120 60" aria-hidden="true"><defs><linearGradient id="sl-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset="0.45" stop-color="#d8ad5a"/><stop offset="1" stop-color="#6f4c1d"/></linearGradient></defs><path d="M22 20 L112 30 L22 40 Z" fill="url(#sl-brass)" stroke="#4a3214" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="30" r="13" fill="url(#sl-brass)" stroke="#4a3214" stroke-width="2"/><circle cx="16" cy="30" r="5" fill="#2a1d10"/></svg>`;
    this.hand = el("div", "sl-hand");
    this.hand.innerHTML = OPEN_HAND;
    this.hand.style.visibility = "hidden";
    this.confetti = el("canvas", "sl-confetti");
    this.scene.append(this.backdrop, this.rays, panel, stand, this.flapper, this.confetti, this.hand);

    // a GM's own controls: throw for a player who cannot, and close it; once it has landed, the GM's last word on it:
    // spin it again, turn it a wedge either way, or accept it, which records it (her word, 2026-11-29: "an option for the
    // GM to allow a respin or to move the wheel to modify the result after a spin and a button to accept and record it")
    if (this.isGM) {
      const bar = el("div", "sl-gmbar");
      const key = (cls, word, on) => { const b = el("button", `sl-gm-button ${cls}`, this.words(word)); b.addEventListener("click", on); return b; };
      bar.append(
        key("sl-gm-spinfor", "STAGECRAFT.Luck.SpinFor", () => { if (!this.spin) this.cb.spinFor(); }),
        key("sl-gm-again", "STAGECRAFT.Luck.Again", () => { if (this.settled && !this.accepted) this.cb.again(); }),
        key("sl-gm-back", "STAGECRAFT.Luck.Back", () => { if (this.settled && !this.accepted) this.cb.nudge(-1); }),
        key("sl-gm-on", "STAGECRAFT.Luck.On", () => { if (this.settled && !this.accepted) this.cb.nudge(1); }),
        key("sl-gm-accept", "STAGECRAFT.Luck.Accept", () => { if (this.settled && !this.accepted) this.cb.accept(); }),
        key("sl-gm-close", "STAGECRAFT.Luck.Close", () => this.cb.close())
      );
      // landed and not accepted, Close says the result will not be recorded (the Boss Agent's point, 2026-11-29)
      const unrecorded = el("span", "sl-gm-unrecorded", this.words("STAGECRAFT.Luck.NotRecorded"));
      bar.querySelector(".sl-gm-close").append(unrecorded);
      this.scene.append(bar);
      this.gmbar = bar;
    }
    root.append(this.black, this.scene);
    document.body.append(root);
    if (this.thrower) this.#bindThrower();
    this.#bindKeys();
  }

  /** Where everything stands for this window: the wheel fills the right half, the flapper at the middle pointing into it. */
  #layout() {
    const W = innerWidth;
    const H = innerHeight;
    const R = Math.max(160, Math.min(W * 0.25, H * 0.5) * 0.9);
    const cx = W * 0.75;
    const cy = H * 0.52;
    Object.assign(this, { W, H, R, cx, cy });
    this.root.style.setProperty("--sl-r", `${R.toFixed(1)}px`);
    this.stand.style.left = `${(cx - R).toFixed(1)}px`;
    this.stand.style.top = `${(cy - R).toFixed(1)}px`;
    this.stand.style.width = this.stand.style.height = `${(2 * R).toFixed(1)}px`;
    // the flapper's tip just over the pins on the rim, its pivot out to the left, at the screen's middle
    const len = R * 0.62;
    this.flapper.style.width = `${len.toFixed(1)}px`;
    this.flapper.style.height = `${(len * 0.5).toFixed(1)}px`;
    this.flapper.style.left = `${(cx - R * 0.9 - len * 0.93).toFixed(1)}px`;
    this.flapper.style.top = `${(cy - len * 0.25).toFixed(1)}px`;
    this.panel.style.width = `${Math.max(280, cx - R * 1.32 - W * 0.06).toFixed(1)}px`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [this.face, this.win]) { c.width = c.height = Math.round(2 * R * dpr); }
    for (const c of [this.rim, this.bulbCanvas]) { c.width = c.height = Math.round(2 * R * 1.2 * dpr); }
    this.bulbOn = [];
    this.confetti.width = Math.round(W * dpr);
    this.confetti.height = Math.round(H * dpr);
    this.dpr = dpr;
    this.#drawFace();
    this.#drawWin();
    this.#drawRim();
    this.#drawBulbs();
  }

  /** The brass rim round the wheel, still while the wheel turns inside it: seamless, lit from the upper left. Once a size. */
  #drawRim() {
    const ctx = this.rim.getContext("2d");
    const R = this.R * this.dpr;
    const c = this.rim.width / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.rim.width, this.rim.height);
    ctx.translate(c, c);
    const inner = R * 0.965;
    const outer = R * 1.09;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = R * 0.06;
    ctx.beginPath(); ctx.arc(0, 0, outer, 0, Math.PI * 2); ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
    const g = ctx.createConicGradient(-Math.PI / 2, 0, 0);
    for (const [at, col] of [[0, "#c39443"], [38, "#8f6729"], [72, "#6f4c1d"], [108, "#a07432"], [140, "#e3c27a"], [172, "#a07432"], [212, "#6f4c1d"], [262, "#b0843a"], [298, "#f3d995"], [318, "#fff3cc"], [338, "#e6c272"], [360, "#c39443"]]) g.addColorStop(at / 360, col);
    ctx.fillStyle = g; ctx.fill("evenodd");
    ctx.restore();
    // rounded: darker at both its edges
    const shade = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
    shade.addColorStop(0, "rgba(0,0,0,0.45)"); shade.addColorStop(0.18, "rgba(0,0,0,0)"); shade.addColorStop(0.75, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.beginPath(); ctx.arc(0, 0, outer, 0, Math.PI * 2); ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
    ctx.fillStyle = shade; ctx.fill("evenodd");
  }

  /** The bulbs round the rim, lit or not (this.bulbOn), half a step round so none stands over the flapper. */
  #drawBulbs() {
    const ctx = this.bulbCanvas.getContext("2d");
    const R = this.R * this.dpr;
    const c = this.bulbCanvas.width / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.bulbCanvas.width, this.bulbCanvas.height);
    ctx.translate(c, c);
    const r = R * 0.025;
    for (let i = 0; i < BULBS; i++) {
      const a = ((i + 0.5) / BULBS) * Math.PI * 2;
      const x = Math.cos(a) * R * 1.035;
      const y = Math.sin(a) * R * 1.035;
      const on = !!this.bulbOn[i];
      if (on) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
        halo.addColorStop(0, "rgba(255,236,170,0.85)"); halo.addColorStop(0.35, "rgba(255,190,80,0.45)"); halo.addColorStop(1, "rgba(255,170,60,0)");
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
      const glass = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
      if (on) { glass.addColorStop(0, "#ffffff"); glass.addColorStop(0.4, "#fff1c4"); glass.addColorStop(0.75, "#ffbf4a"); glass.addColorStop(1, "#b66a10"); }
      else { glass.addColorStop(0, "rgba(255,233,184,0.7)"); glass.addColorStop(0.55, "rgba(138,90,34,0.7)"); glass.addColorStop(1, "rgba(58,36,12,0.8)"); }
      ctx.fillStyle = glass; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = r * 0.25; ctx.strokeStyle = "#5a3d16"; ctx.stroke();
    }
  }

  /* ---------------------------------------------------------------- the wheel's face, drawn once for each size */

  #drawFace() {
    const ctx = this.face.getContext("2d");
    const { n, dpr } = this;
    const R = this.R * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.face.width, this.face.height);
    ctx.translate(R, R);
    const inner = R * 0.965;
    const step = (Math.PI * 2) / n;
    this.outcomes.forEach((o, k) => {
      const a0 = k * step;
      const a1 = a0 + step;
      const colour = RATING_COLOURS[o.rating] ?? "#777";
      const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, inner);
      g.addColorStop(0, shade(colour, -0.45));
      g.addColorStop(0.55, shade(colour, k % 2 ? -0.08 : 0));
      g.addColorStop(1, shade(colour, k % 2 ? 0.12 : 0.2));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, inner, a0, a1); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
    });
    // a soft shine across the whole face, from the upper left, as the stage is lit
    const sheen = ctx.createLinearGradient(-R, -R, R, R);
    sheen.addColorStop(0, "rgba(255,240,200,0.18)"); sheen.addColorStop(0.45, "rgba(255,240,200,0)"); sheen.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.fillStyle = sheen; ctx.fill();
    // the brass between the wedges, with a dark line beside each
    for (let k = 0; k < n; k++) {
      const a = k * step;
      ctx.save(); ctx.rotate(a);
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(R * 0.12, -R * 0.009, inner - R * 0.12, R * 0.018);
      const b = ctx.createLinearGradient(0, -R * 0.006, 0, R * 0.006);
      b.addColorStop(0, "#fff0c0"); b.addColorStop(0.5, "#d2a752"); b.addColorStop(1, "#6f4c1d");
      ctx.fillStyle = b; ctx.fillRect(R * 0.12, -R * 0.0055, inner - R * 0.12, R * 0.011);
      ctx.restore();
    }
    // each wedge's word or two, along it, from near the rim towards the hub, upright at the flapper
    const fit = (text, max) => {
      const words = text.split(" ");
      for (let px = Math.round(R * 0.062); px >= Math.max(14 * dpr, R * 0.034); px--) {
        ctx.font = `700 ${px}px "Modesto Condensed", "Antonio", "Arial Narrow", sans-serif`;
        const lines = [];
        let line = "";
        for (const w of words) { const next = line ? `${line} ${w}` : w; if (!line || ctx.measureText(next).width <= max) line = next; else { lines.push(line); line = w; } }
        if (line) lines.push(line);
        const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        // two lines at most, and the block no taller than the wedge is wide where the words end
        const room = 2 * (R * 0.9 - widest) * Math.tan(step / 2) * 0.82;
        if (lines.length <= 2 && widest <= max && lines.length * px * 1.08 <= room) return { px, lines };
      }
      ctx.font = `700 ${Math.round(Math.max(14 * dpr, R * 0.034))}px "Modesto Condensed", "Arial Narrow", sans-serif`;
      return { px: Math.round(Math.max(14 * dpr, R * 0.034)), lines: [text] };
    };
    this.outcomes.forEach((o, k) => {
      const mid = (k + 0.5) * step;
      ctx.save();
      ctx.rotate(mid + Math.PI);
      const { px, lines } = fit(o.label ?? o.text, R * 0.56);
      ctx.font = `700 ${px}px "Modesto Condensed", "Antonio", "Arial Narrow", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const ink = INK[o.rating] ?? "#fbf3df";
      lines.forEach((line, i) => {
        const y = (i - (lines.length - 1) / 2) * px * 1.08;
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillText(line, -R * 0.885 + px * 0.04, y + px * 0.06);
        ctx.fillStyle = ink; ctx.fillText(line, -R * 0.885, y);
      });
      ctx.restore();
    });
    // the pins at each wedge's edge, on the rim, that tick the flapper
    for (let k = 0; k < n; k++) {
      const a = k * step;
      const x = Math.cos(a) * R * 0.935;
      const y = Math.sin(a) * R * 0.935;
      const g = ctx.createRadialGradient(x - R * 0.006, y - R * 0.006, 0, x, y, R * 0.018);
      g.addColorStop(0, "#fffbe8"); g.addColorStop(0.5, "#d8ad5a"); g.addColorStop(1, "#5a3d16");
      ctx.beginPath(); ctx.arc(x, y, R * 0.017, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = R * 0.003; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.stroke();
    }
  }

  /** The light over the winning wedge: drawn once its wedge is known, turning with the wheel. */
  #drawWin() {
    const ctx = this.win.getContext("2d");
    const R = this.R * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.win.width, this.win.height);
    if (!this.spin) return;
    const step = (Math.PI * 2) / this.n;
    const k = this.spin.wedge;
    ctx.translate(R, R);
    // the rest of the wheel dims a little, so the eye goes straight to what was won
    ctx.beginPath(); ctx.arc(0, 0, R * 0.965, 0, Math.PI * 2); ctx.fillStyle = "rgba(0,0,0,0.42)"; ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 0.97, k * step, (k + 1) * step); ctx.closePath(); ctx.fill();
    ctx.restore();
    const g = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R * 0.965);
    g.addColorStop(0, "rgba(255,240,190,0)"); g.addColorStop(0.5, "rgba(255,240,190,0.16)"); g.addColorStop(1, "rgba(255,250,225,0.38)");
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 0.965, k * step, (k + 1) * step); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = R * 0.012; ctx.strokeStyle = "rgba(255,246,214,0.95)"; ctx.stroke();
  }

  /* ---------------------------------------------------------------- the thrower's hands */

  #bindThrower() {
    const target = this.stand;
    const local = (e) => ({ x: e.clientX - this.cx, y: e.clientY - this.cy });
    const down = (e) => {
      if (this.spin || this.closeAt !== null || e.button !== 0) return;
      const p = local(e);
      if (Math.hypot(p.x, p.y) > this.R * 1.05) return;
      e.preventDefault();
      target.setPointerCapture?.(e.pointerId);
      this.held = { from: this.turn, angle: Math.atan2(p.y, p.x), samples: [{ ...p, t: performance.now() / 1000 }], sent: 0 };
      this.heldTurn = this.turn;
      this.root.classList.add("sl-holding");
      this.#grip(true);
      this.cb.hand(e.clientX / innerWidth, e.clientY / innerHeight, true);
      this.sound("luck-grab");
    };
    const move = (e) => {
      this.handTo = { x: e.clientX, y: e.clientY };
      const t0 = performance.now() / 1000;
      if (t0 - (this.handSent ?? 0) > 0.05) { this.handSent = t0; this.cb.hand(e.clientX / innerWidth, e.clientY / innerHeight, !!this.held); }
      if (!this.held) return;
      const p = local(e);
      const a = Math.atan2(p.y, p.x);
      let d = a - this.held.angle;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      this.held.angle = a;
      this.heldTurn += d / (2 * Math.PI);
      const t = performance.now() / 1000;
      this.held.samples.push({ ...p, t });
      if (this.held.samples.length > 40) this.held.samples.shift();
      if (t - this.held.sent > 0.06) { this.held.sent = t; this.cb.hold(this.heldTurn, e.clientX / innerWidth, e.clientY / innerHeight); }
    };
    const up = (e) => {
      if (!this.held) return;
      const samples = this.held.samples;
      samples.push({ ...local(e), t: performance.now() / 1000 });
      const omega = throwOf(samples, { radius: this.R });
      const spin = spinOf({ from: this.heldTurn ?? this.turn, omega, n: this.n, nudge: Math.random() - 0.5 });
      this.held = null;
      this.#grip(false);
      this.cb.hand(e.clientX / innerWidth, e.clientY / innerHeight, false);
      this.cb.thrown(spin);
    };
    target.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    this.#unbind = () => {
      target.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }

  #unbind = null;

  /** A GM's Escape closes it; nobody else's keys reach the game underneath while it is up. */
  #bindKeys() {
    const key = (e) => {
      if (e.key === "Escape" && this.isGM) { e.preventDefault(); e.stopPropagation(); this.cb.close(); }
    };
    document.addEventListener("keydown", key, true);
    const before = this.#unbind;
    this.#unbind = () => { before?.(); document.removeEventListener("keydown", key, true); };
  }

  /* ---------------------------------------------------------------- each picture */

  /**
   * The shared clock, smoothly: Foundry's serverTime counts whole milliseconds and is set again by each sync, a small jump;
   * drawn straight from it the spin stepped. This page's own clock carries it, corrected towards it a little each picture.
   */
  #clock() {
    const local = performance.now() / 1000;
    const target = this.now() - local;
    if (this.offset === null || Math.abs(target - this.offset) > 0.25) this.offset = target;
    else this.offset += (target - this.offset) * 0.02;
    return local + this.offset;
  }

  #tick() {
    this.raf = requestAnimationFrame((t) => this.#tick(t));
    const now = this.#clock();
    if (this.start === null) return;
    const c = curtainAt(now, { start: this.start, close: this.closeAt });
    this.black.style.opacity = c.black.toFixed(3);
    this.scene.style.opacity = c.wheel.toFixed(3);
    this.root.classList.toggle("sl-open", c.black > 0.02);
    // under full black, what lies beneath is not drawn at all: the browser stops putting Foundry's board and windows together
    // under the curtain at every picture (found in the rig, 2026-11-29)
    document.body.classList.toggle("stagecraft-luck-covered", c.black > 0.999);
    if (c.wheel > 0.01 && !this.told.has("reveal")) { this.told.add("reveal"); this.sound("luck-reveal"); }
    if (c.black > 0.01 && !this.told.has("curtain")) { this.told.add("curtain"); this.sound("luck-curtain"); }

    // the wheel's turn: spinning by its numbers, held by hand, or swaying a little, as if inviting a hand
    const dt = this.lastT === null ? 0 : Math.min(0.1, Math.max(0, now - this.lastT));
    this.lastT = now;
    let speed = 0;
    let turn;
    if (this.spin) {
      // a spin due a moment ahead (a smoothed clock a hair behind) holds its first place, never falls back to the sway
      const t = Math.max(0, now - this.spinAt);
      turn = turnAt(this.spin, t);
      speed = Math.abs((turnAt(this.spin, t + 0.02) - turn) / 0.02);
      if (this.catchUp) {
        const k = Math.min(1, (now - this.catchUp.from) / CATCH_UP);
        turn += this.catchUp.gap * (1 - k) * (1 - k) * (1 - k);
        if (k >= 1) this.catchUp = null;
      }
      // as it settles, the flapper catches the last pin and the wheel rocks back a hair
      const after = t - this.spin.duration;
      if (after > 0 && after < 0.5) turn -= Math.sign(this.spin.distance) * (0.12 / this.n) * Math.sin(Math.PI * Math.min(1, after / 0.5)) * (1 - after / 0.5);
      if (after >= 0.5 && !this.settled) this.#settle();
    } else if (this.heldTurn !== null) {
      if (this.heldTarget !== null) this.heldTurn += (this.heldTarget - this.heldTurn) * Math.min(1, dt * 16);
      turn = this.heldTurn;
    } else {
      turn = (this.idleBase ?? (this.idleBase = this.turn)) + 0.006 * Math.sin(now * 1.6);
    }
    // the pins tick the flapper as they pass it
    const passed = pinsPassed(this.lastTurn, turn, this.n);
    if (passed > 0 && Math.abs(turn - this.lastTurn) < 0.5) {
      const dir = Math.sign(turn - this.lastTurn) || 1;
      // a clockwise wheel's pins rise past the flapper's tip, at the wheel's left: they flick it up (a turn against the clock)
      this.flap.v -= dir * Math.min(3, passed) * (40 + 220 * Math.min(1, speed / 2));
      if (passed <= 3) this.sound(`luck-tick-${1 + ((Math.floor(turn * this.n) % 4 + 4) % 4)}`);
    }
    this.lastTurn = turn;
    this.turn = turn;
    this.face.style.transform = `rotate(${(turn * 360).toFixed(3)}deg)`;
    this.win.style.transform = this.face.style.transform;
    // the flapper: a spring the pins knock, swinging back to rest
    if (dt > 0) {
      // in short steps, however long the picture took: stepped once over a slow screen's long gap, the spring flew to its
      // stop and stuck there, the flapper cocked up for good (found in the rig, 2026-11-29)
      const k = 260;
      const damp = 14;
      for (let left = dt; left > 1e-6; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        this.flap.v += (-k * this.flap.a - damp * this.flap.v) * h;
        this.flap.a += this.flap.v * h;
        if (Math.abs(this.flap.a) > 28) { this.flap.a = Math.sign(this.flap.a) * 28; this.flap.v *= -0.3; }
      }
    }
    this.flapper.style.transform = `rotate(${this.flap.a.toFixed(2)}deg)`;
    this.rays.style.transform = `rotate(${((now * 6) % 360).toFixed(2)}deg)`;
    const rays = Math.round((0.55 + 0.45 * Math.min(1, speed / 2.5)) * 20) / 20;
    if (rays !== this.raysOpacity) { this.raysOpacity = rays; this.rays.style.opacity = String(rays); }
    // the hand, eased to where it is going: the spinner's pointer on their screen, what was heard on the others
    if (this.handTo) {
      if (!this.handAt || this.thrower) this.handAt = { ...this.handTo };
      else { const k = Math.min(1, dt * 18); this.handAt.x += (this.handTo.x - this.handAt.x) * k; this.handAt.y += (this.handTo.y - this.handAt.y) * k; }
      this.hand.style.transform = `translate3d(${this.handAt.x.toFixed(1)}px, ${this.handAt.y.toFixed(1)}px, 0)`;
      if (this.hand.style.visibility) this.hand.style.visibility = "";
    }
    this.#bulbsAt(now, speed);
    this.#resultAt(now);
    this.#confettiAt(now, dt);
  }

  /** The bulbs: a slow twinkle while waiting, a chase as fast as the wheel while it spins, flashing together when it stops. */
  #bulbsAt(now, speed) {
    const won = this.settled ? now - this.settledAt : null;
    let changed = false;
    for (let i = 0; i < BULBS; i++) {
      let on;
      if (won !== null && won < 1.6) on = Math.floor(won / 0.2) % 2 === 0;                  // three flashes, all together
      else if (won !== null) on = (i + Math.floor(now * 6)) % 4 !== 0;                       // then a gentle march
      else if (this.spin && now >= this.spinAt) on = (i + Math.floor(now * (6 + speed * 14))) % 3 === 0;
      else if (this.heldTurn !== null) on = i % 2 === Math.floor(now * 5) % 2;
      else on = (i + Math.floor(now * 2.5)) % 5 < 2;
      if (this.bulbOn[i] !== on) { this.bulbOn[i] = on; changed = true; }
    }
    if (changed) this.#drawBulbs();
  }

  /** It has come to rest: the winning wedge lights, and the left of the screen says what was won. */
  #settle() {
    this.settled = true;
    this.settledAt = this.now();
    const o = this.outcomes[this.spin.wedge];
    this.#drawWin();
    this.rating.textContent = RATING_WORDS[o.rating] ?? "";
    this.rating.style.color = RATING_COLOURS[o.rating];
    this.text.textContent = o.text;
    this.detail.textContent = o.detail ?? "";
    this.root.classList.add("sl-settled", `sl-won-${o.rating}`);
    this.root.classList.remove("sl-spinning");
    this.sound("luck-stop");
    this.sound(o.rating === "jackpot" ? "luck-jackpot" : o.rating === "yes" || o.rating === "yes-but" ? "luck-yes" : o.rating === "wild" ? "luck-wild" : o.rating === "disaster" ? "luck-disaster" : "luck-no");
    if (o.rating === "jackpot" || o.rating === "yes") this.#burst(o.rating === "jackpot" ? 220 : 90);
    this.cb.settled(o);
  }

  /** The result coming in: the hint gives way, the rating drops in, the words after it; a disaster shakes the screen. */
  #resultAt(now) {
    if (!this.settled) { this.result.style.opacity = "0"; return; }
    const t = now - this.settledAt;
    this.hint.style.opacity = (1 - ease(t / 0.3)).toFixed(3);
    const r = pop(t / 0.5);
    this.result.style.opacity = ease(t / 0.25).toFixed(3);
    this.rating.style.transform = `scale(${(0.6 + 0.4 * r).toFixed(3)})`;
    this.text.style.opacity = ease((t - 0.25) / 0.4).toFixed(3);
    this.detail.style.opacity = ease((t - 0.6) / 0.4).toFixed(3);
    this.win.style.opacity = Math.min(1, ease(t / 0.4) * (0.9 + 0.1 * Math.sin(now * 5))).toFixed(3);
    const o = this.outcomes[this.spin.wedge];
    if (o.rating === "disaster" && t < 0.5) {
      const s = (1 - t / 0.5) * 10;
      this.scene.style.transform = `translate(${(Math.sin(now * 90) * s).toFixed(1)}px, ${(Math.cos(now * 70) * s * 0.6).toFixed(1)}px)`;
    } else if (this.scene.style.transform) this.scene.style.transform = "";
  }

  /* ---------------------------------------------------------------- confetti, for a jackpot (and a little for a yes) */

  #burst(count) {
    const W = this.W;
    this.bits = Array.from({ length: count }, (_, i) => ({
      x: this.cx - this.R * 1.05 + (Math.random() - 0.5) * 40,
      y: this.cy + (Math.random() - 0.5) * 40,
      vx: -(180 + Math.random() * 520) * (W / 1920),
      vy: -(260 + Math.random() * 520),
      spin: Math.random() * 10,
      size: 6 + Math.random() * 8,
      colour: ["#ffd76a", "#fff3cc", "#e0ae3c", "#3d9160", "#2d8790", "#7c52a6", "#c97f2c"][i % 7],
      life: 2.6 + Math.random() * 1.4
    }));
  }

  #confettiAt(now, dt) {
    const ctx = this.confetti.getContext("2d");
    if (!this.bits?.length) { if (this.confettiDrawn) { ctx.clearRect(0, 0, this.confetti.width, this.confetti.height); this.confettiDrawn = false; } return; }
    const d = this.dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    for (const b of this.bits) {
      b.vy += 900 * dt;
      b.vx *= 1 - 0.6 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += dt * 9;
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life / 0.6);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin);
      ctx.fillStyle = b.colour;
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, (b.size / 2) * Math.abs(Math.cos(b.spin * 1.7)) + 1);
      ctx.restore();
    }
    this.confettiDrawn = true;
  }
}

/** A colour made lighter (amount > 0) or darker (< 0). */
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

/** The wedge a spin's numbers land on (for a screen that heard only the spin): the same as the thrower's. */
export function landing(spin, n) { return wedgeAt(spin.from + spin.distance, n); }

/** How long, all told, from the curtain falling to the wheel being up (seconds): for the Foundry side's timing. */
export const OPENING = CURTAIN.down + CURTAIN.hold + CURTAIN.up;
