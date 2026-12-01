/**
 * The host: one running stage for one scene on one client. It owns the engine (core/stage.mjs), the backend that draws
 * it, the loop that drives both, the pointer that moves the cards and the chalk, and (for a GM) the stage bar. The
 * scene manager makes one when a stage scene is drawn and stops it when the scene is torn down; nothing here is global.
 */

import { sendOffCard, sendOffEvent, typingIn } from "../core/wings.mjs";
import { Stage } from "../core/stage.mjs";
import { FrameGuard } from "../core/frame-guard.mjs";
import { StageSync, commitPlace } from "../core/sync.mjs";
import { ThreeBackend } from "../render/three/backend.mjs";
import { FlatBackend } from "../render/flat/backend.mjs";
import { ImageCache } from "../render/images.mjs";
import { chooseBackend, hasWebGL, hasSoftwareWebGL } from "../render/choose.mjs";
import { NS, readStage, readCast, canHold, handsOff, actingGM } from "./scene-data.mjs";
import { openChannel } from "./socket.mjs";
import { DiceDirector } from "./dice.mjs";
import { chosenTier, tierSetting, isCalm, zoneSetting, powerSave, foundryCap } from "./settings.mjs";
import { ChalkController } from "./chalk.mjs";
import { ChalkKit } from "./chalk-kit.mjs";
import { HealthMeter, HealthBoard } from "./health.mjs";
import { SpeedTest } from "./speed.mjs";
import { Pace, poseOf, moved, boostFor } from "../core/pace.mjs";
import { displayInterval } from "../core/speed.mjs";
import { titleKey } from "../core/titleblock.mjs";
import { HoverTip } from "./hover-tip.mjs";
import { CardMenu } from "./card-menu.mjs";
import { CardTokens } from "./tokens.mjs";
import { tKey } from "../core/tokens.mjs";
import { StageEditor, editorMemory } from "./stage-editor.mjs";
import { StageBar } from "./bar.mjs";
import { LightDesk } from "./light-desk.mjs";
import { BlockingBar } from "./blocking-bar.mjs";
import { Wings } from "./wings.mjs";
import { PartyDeck, partyDeckOn } from "./party-deck.mjs";
import { RoomsLayer, roomsOn } from "./rooms.mjs";
import { covered as wheelCovers } from "./cover.mjs";
import { StageControls } from "./rail.mjs";
import { sharedNow, serially, lifeOn, boardOn, speakerOf, setSpeaker, turnOf, setDown, coverShapes, coverOnPage } from "./blocking.mjs";
import { lightCueOf, authoredLooksOf } from "./lighting.mjs";
import { boxSpot, boxClear, DEFAULT_BOX } from "../core/chalk.mjs";
import { onStage, mayPull } from "../core/party-deck.mjs";
import { homeLook, viewOf, clampLook, zoomAt, panBy, wheelFactor, tweenLook, sameLook, marginsMoved } from "../core/look.mjs";
import { marginsNow, obstaclesNow } from "./margins.mjs";

/** flags.stage, but with the box of chalk's own spot zeroed out — #sceneChanged()'s own basis for "did anything
 * OTHER than the box's spot change", since the box moves on its own and never needs the full redraw that answer
 * triggers for everything else. Exported for its own test (host.test.mjs); the DOM side of the fix is proven live
 * (tools/stagecraft/foundry-check.mjs). */
export function stripBox(stageFlags) {
  if (!stageFlags?.chalk) return stageFlags;
  return { ...stageFlags, chalk: { ...stageFlags.chalk, box: null } };
}

export class StageHost {
  constructor({ scene, skins, anchor, services = {}, onFatal = null }) {
    this.scene = scene;
    this.onFatal = onFatal;                // called when the stage cannot draw at all, so Foundry's canvas can be given back
    this.guard = new FrameGuard({
      limit: 600,                          // frames in a row, about ten seconds
      report: (err, n) => console.error(`${NS} | a frame failed (${n} in a row)`, err),
      onFatal: (err) => this.#giveUp(err)
    });
    this.threeFailed = false;              // the 3D picture could not start or keeps failing here, so the plain one draws
    this.losses = 0;                       // graphics contexts lost; the second means a card that cannot be trusted
    this.rebuilding = false;
    this.saving = Promise.resolve();       // where cards were put down are written to the scene one after another
    this.skins = skins;
    this.anchor = anchor;                  // the element our root goes after (Foundry's board canvas)
    this.services = services;              // shared across stages: { chalkStore }
    this.userId = game.user.id;
    this.dragging = null;
    this.look = null;                      // where this screen looks (core/look.mjs), or null for home; never shared
    this.tween = null;                     // a glide home under way: { from, to, t0, ms }
    this.panning = null;                   // a drag that moves the view: { id, x, y, look, moved }
    this.selected = new Set();             // the GM's selection (shift-click): what a formation moves
    this.tokens = null;                    // the cards' tokens: what a click controls and a T aims at (tokens.mjs)
    this.targeting = false;                // aiming: a click on a card aims at it instead of taking hold of it
    this.hoverCard = null;                 // the card the pointer rests on, for T
    this.running = false;
    this.frames = 0;
    this.speed = null;                     // the start-up speed test (speed.mjs)
    this.health = null;                    // how this screen is coping, and tells the GM (health.mjs)
    this.healthBoard = null;               // the GM's board of everyone's
    this.tip = null;                       // a card's full words, on hover (hover-tip.mjs)
    this.pace = new Pace({ cap: foundryCap(), easing: powerSave() });   // how often to draw (core/pace.mjs)
    this.pose = null;                      // every card's pose at the last frame drawn, to see whether anything moved
    this.listeners = [];
    this.hooks = [];
  }

  /** Build and start. Returns false (and says why) when this scene cannot be drawn by us, so Foundry's canvas stays. */
  async start() {
    const { usable, scene: description, problems } = readStage(this.scene);
    if (!usable) {
      console.warn(`${NS} | "${this.scene.name}" has a stage description that cannot be drawn:`, problems);
      ui.notifications?.warn(game.i18n.format("STAGECRAFT.Notify.Unusable", { scene: this.scene.name }));
      return false;
    }
    if (problems.length) console.warn(`${NS} | "${this.scene.name}" has notes:`, problems);
    this.description = description;
    this.described = JSON.stringify(stripBox(this.scene.flags?.[NS]?.stage ?? null));
    this.people = readCast(this.scene);
    // walks, routines and entrances run on the time every screen shares, so they agree everywhere
    // what the screen's own furniture covers (another module's deck along the bottom), so formations keep faces clear of it
    // (at the home view, so a GM who has zoomed in still lays a formation out for the table's screens, not their own)
    const cover = () => (this.root && this.backend?.view ? coverOnPage(coverShapes(), this.root.getBoundingClientRect(), this.homeView()) : []);
    this.stage = new Stage(description, this.people, { card: this.skins.get(description.skin).size, clock: sharedNow, cover });
    this.stage.setLife(lifeOn(this.scene));
    this.stage.setBoard(boardOn(this.scene));
    this.stage.setSpeaker(speakerOf(this.scene));
    this.stage.setTurn(turnOf(this.scene));
    this.stage.setCalm(isCalm());
    this.stage.setLightCue(lightCueOf(this.scene), description.lighting?.looks ?? []);
    // a move already published was made before this screen was here: the card stands where it went, nothing to walk
    for (const p of this.people) { const c = this.stage.cards.get(p.id); if (c) c.appliedMove = p.move?.t0 ?? null; }
    for (const p of this.stage.problems) console.warn(`${NS} | ${p}`);

    this.sync = new StageSync({
      stage: this.stage, scene: this.scene.id, me: this.userId,
      now: () => game.time.serverTime, clock: () => performance.now(),      // the server's clock is the one every screen shares
      send: (message) => this.channel?.send(message),
      mayHold: (id, by) => this.#mayHold(id, by),
      onLost: (id) => this.#grabLost(id),
      onDrop: (result) => this.#dropped(result)
    });
    // one channel for all three: cards in hand (core/sync.mjs), strokes of chalk being painted (chalk.mjs) and how each
    // screen is coping (health.mjs)
    this.channel = openChannel((message, sender) => {
      if (message?.type === "chalk") this.chalk?.receive(message, sender);
      else if (message?.type === "health") { this.health?.receive(message); this.healthBoard?.receive(message, sender); }
      else if (message?.type === "emote") this.menu?.receive(message, sender);
      else if (message?.type === "dice") { if (message.scene === this.scene.id) this.dice?.receive(message, sender); }
      else if (message?.type === "wheel") return;               // Luck Throws have a listener of their own (luck.mjs)
      else this.sync.receive(message, sender);
    });

    this.root = document.createElement("div");
    this.root.id = "stagecraft-stage";
    this.root.dataset.scene = this.scene.id;
    this.anchor.after(this.root);

    // built before the picture, so it can see how fast the display refreshes while nothing of ours is drawing yet
    this.speed = new SpeedTest(this);
    await this.#buildBackend();
    this.dice = new DiceDirector(this);       // Foundry's rolls thrown on this stage (dice.mjs); its layer follows the picture
    if (this.services.chalkStore) {
      this.chalk = new ChalkController({ host: this, store: this.services.chalkStore, send: (message) => this.channel?.send(message) });
      this.kit = new ChalkKit(this, this.chalk);
      this.chalk.sync();
      this.chalk.refresh();
      this.#placeBox();
    }
    if (game.user.isGM) {
      // The GM's controls (rail.mjs): one compact panel, a row of small keys along its top. It stands in a home another module
      // gives it (the adventure's GM Book: Ingram, 2026-11-21, "a button inside that Scene Runner perhaps at the top to open
      // it"), or opens from a small Stage key on the stage when nothing does.
      this.rail = new StageControls(this);
      this.bar = new StageBar(this, { mount: this.rail.section("chalk") });
      this.blocking = new BlockingBar(this, { scene: this.rail.section("scene"), more: this.rail.section("more") });
      this.healthBoard = new HealthBoard(this, { mount: this.rail.section("table") });
      this.editor = new StageEditor(this);
      if (editorMemory.on) this.editor.toggle(true);
      this.lightKey = new LightDesk(this, { key: this.rail.button("light"), mount: this.rail.section("light") });
      // the people who could still come on: the controls' Cast section, and a faded card on the stage where each would stand
      this.wings = new Wings(this, { mount: this.rail.section("cast") });
      this.rail.refresh();
    }
    this.#boardKey();
    this.health = new HealthMeter(this);        // how this screen is coping, told to the GM's board
    this.tip = new HoverTip(this);              // a card's full words, when the pointer rests on one that has more than its plate shows
    this.menu = new CardMenu(this);             // a right-click on a card: its emotes, and for the GM a few things to change about it
    this.tokens = new CardTokens(this);         // every card has a token on the scene: a click controls it, a T aims at one (module.md section 39)
    this.tokens.ensure();
    // the party's waiting cards, off the picture (core/party-deck.mjs): every screen, the GM's included
    this.partyDeck = partyDeckOn() ? new PartyDeck(this) : null;

    this.#watchSize();
    this.#watchPointer();
    this.#watchSettings();
    this.#watchScene();
    this.running = true;
    this.last = performance.now();
    this.pace.poke(this.last);              // a stage is at full rate for its first moments: it is new
    this.raf = requestAnimationFrame(this.#frame);
    // the interface round the stage is watched on a clock of its own, four times a second: a still stage draws few frames (none
    // at all while nothing moves), and a drawer dragged wider must refit it whether or not anything on the stage is moving
    this.marginWatch = setInterval(() => { if (this.running) this.#watchMargins(); }, 250);
    this.speed.start();
    // whatever the scene was given while the picture was being built is taken up now; it would otherwise wait for the
    // scene's next change (found live 2026-10-03: a deploy's new layout, written as the GM's page loaded, landed while the
    // painting was loading, and the stage went on showing everyone where they had been). Once this draw has finished.
    setTimeout(() => { if (this.running) this.#sceneChanged(); }, 0);
    Hooks.callAll("stagecraft.stageReady", this);
    return true;
  }

  /**
   * Make the picture that draws this stage: three.js where the machine can run it, the plain 2D one where the player asked
   * for it, the browser has no WebGL, or three.js has failed here. A 3D picture that will not start falls through to the
   * plain one, so the table still sees the stage.
   */
  async #buildBackend() {
    const images = new ImageCache();
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    const skin = this.skins.get(this.description.skin);
    // left on Automatic, a browser whose WebGL is software (no graphics card) gets the flat stage: the lit one would crawl there
    const software = tierSetting() === "auto" && hasSoftwareWebGL();
    const kind = chooseBackend({ tier: chosenTier(), webgl: hasWebGL(), failed: this.threeFailed, software });
    if (kind === "flat" && software && !this.toldFlat) { this.toldFlat = true; ui.notifications?.info(game.i18n.localize("STAGECRAFT.Notify.FlatSoftware")); }
    if (kind === "three") {
      const three = new ThreeBackend({ images, onContextLost: () => this.#lost() });
      try {
        three.mount(this.root, { quality: chosenTier(), pixelRatio: window.devicePixelRatio, width: w, height: h });
        three.setCalm(isCalm());
        three.setZoneSetting(zoneSetting());
        await three.load(this.description, skin, this.people);
        this.backend = three;
        return;
      } catch (err) {
        console.warn(`${NS} | the 3D picture could not start here; drawing the plain one`, err);
        three.dispose();
        this.threeFailed = true;
      }
      if (!this.toldFlat) { this.toldFlat = true; ui.notifications?.info(game.i18n.localize("STAGECRAFT.Notify.Flat")); }
    }
    const flat = new FlatBackend({ images });
    flat.mount(this.root, { pixelRatio: window.devicePixelRatio, width: w, height: h });
    flat.setCalm(isCalm());
    flat.setZoneSetting(zoneSetting());
    await flat.load(this.description, skin, this.people);
    this.backend = flat;
  }

  /**
   * The stage cannot draw and has failed for ten seconds running. If it was the 3D picture, the plain one is tried before
   * Foundry's own canvas is given back; if it was the plain one (or the plain one is already what is showing), there is
   * nothing left to try.
   */
  #giveUp(err) {
    if (this.backend?.name !== "flat" && !this.threeFailed && this.running) {
      console.warn(`${NS} | the 3D picture keeps failing; trying the plain one`, err);
      this.threeFailed = true;
      this.guard.failures = 0;
      this.rebuild()
        .then(() => { if (this.running) { this.last = performance.now(); this.raf = requestAnimationFrame(this.#frame); } })
        .catch((error) => { this.running = false; this.onFatal?.(error); });
      return;
    }
    this.running = false;
    this.onFatal?.(err);
  }

  /** Stop and free everything. Safe to call twice. */
  async stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearInterval(this.marginWatch);
    for (const [target, type, fn, opts] of this.listeners) target.removeEventListener(type, fn, opts);
    this.listeners = [];
    for (const [name, id] of this.hooks) Hooks.off(name, id);
    this.hooks = [];
    this.resizeObserver?.disconnect();
    this.sync?.close();                    // anything this screen holds is put down, and the others told
    this.channel?.close();
    this.channel = null;
    this.chalk?.stop();
    this.kit?.dispose();
    this.chalk?.wall?.clear();
    this.speed?.stop();
    this.health?.stop();
    this.healthBoard?.dispose();
    this.editor?.dispose();
    this.wings?.dispose();
    this.partyDeck?.dispose();
    this.rooms?.dispose();
    this.tip?.dispose();
    this.menu?.dispose();
    this.tokens?.dispose();
    this.targetPill?.remove();
    this.bar?.dispose();
    this.blocking?.dispose();
    this.lightKey?.dispose();
    this.rail?.dispose();
    this.dice?.dispose();
    this.dice = null;
    this.backend?.dispose();
    this.root?.remove();
    this.chalk = this.kit = this.speed = this.health = this.healthBoard = this.tip = this.tokens = this.targetPill = this.bar = this.blocking = this.editor = this.lightKey = this.wings = this.partyDeck = this.rooms = this.rail = this.backend = this.root = null;
    this.targeting = false;
    this.hoverCard = null;
  }

  /* ---------------------------------------------------------------- the loop */

  /**
   * One frame. A frame that throws is reported and skipped; the next one is tried, because one bad frame (a half-built
   * card during a rebuild, say) must not end the show. A stage that has failed for ten seconds running is given up on
   * and Foundry's own canvas is handed back.
   */
  #frame = (now) => {
    if (!this.running) return;
    // the pace (core/pace.mjs): Foundry's own frame-rate cap, and half that while nothing moves; a frame the browser offers
    // before one is due is let go, and the engine simply takes a longer step at the next
    if (!this.pace.due(now)) { this.raf = requestAnimationFrame(this.#frame); return; }
    const alive = this.guard.run(() => {
      if (this.tween) this.#glide(now);
      const dt = (now - this.last) / 1000;
      this.last = now;
      this.sync.tick();
      this.stage.advance(dt);
      const chosen = this.tokens?.state();          // whose token is controlled, and who is aimed at, read from Foundry at every frame
      const snap = this.stage.snapshot({ viewer: this.userId, selected: this.selected, controlled: chosen?.controlled, targets: chosen?.targets });
      this.#notice(snap, now);
      // chalk in hand in a "zones only" scene: the zones it may go on are lit and named, the one under the stick brightest
      if (this.chalk?.inHand) for (const z of this.chalk.chalkZones()) snap.zones[z.id] = this.chalk.cursorZone === z.id ? "target" : "near";
      // paint made since the last frame is laid together once, now, so it is on the screen in this frame
      this.chalk?.wall?.flush?.();
      this.health?.frame(now, this.pace.scale(now));
      this.dice?.frame();                    // the dice, as they are at the shared clock, drawn with the stage
      // under a floor plan (foundry/rooms.mjs) the cards are hidden and the stage is drawn once, to settle, and then not at
      // all until the plan goes or the GM peeks at the cards: a WebGL canvas keeps its last picture
      // and under anything that covers the whole screen (the Luck Throw's wheel: foundry/cover.mjs), the same
      const covered = !!this.rooms?.covering || wheelCovers();
      if (!covered || !this.coveredDrawn) {
        const drawn = onStage(snap, partyDeckOn());   // a party card waiting in the party's deck is drawn there, not on the stage
        this.backend.draw(covered ? { ...drawn, cards: [] } : drawn);
        this.coveredDrawn = covered;
      }
      this.partyDeck?.frame();               // who waits in the party's deck
      this.wings?.frame();                   // the GM's faded cards stand where the picture now puts their places
      this.rail?.frame();                    // the chosen cards' toolbar stands over them
      this.chalk?.afterDraw?.();             // a stroke that has ended is on the wall now: its wet ink (render/paint/wet.mjs) goes
      this.speed?.feed(now);                 // the start-up speed test times the pictures that are delivered (only a running test listens)
      this.frames++;
      // what covers the stage can change without the window changing (the deck folded away, the GM's drawer dragged wider):
      // the box keeps clear of it (the view itself is refitted by the margins' own watch, #watchMargins)
      if (this.frames % 60 === 0) { this.#placeBox(); this.wings?.place(); this.rail?.place(); this.partyDeck?.place(); this.#placeRooms(); }
      for (const e of this.stage.drain()) {
        if (e.type === "visit") this.#visitCaption(e);
        Hooks.callAll(`stagecraft.${e.type}`, e, this);
      }
    });
    // something in this screen's hand is drawn as often as the display can show it (core/pace.mjs `boostFor`)
    const holding = !!(this.dragging || this.chalk?.drawing || this.panning?.moved);
    if (holding && !this.pace.holding) this.#boost();
    this.pace.hold(holding);
    this.pace.drew(now);
    if (alive) this.raf = requestAnimationFrame(this.#frame);
  };

  /**
   * How fast something held is drawn on this screen (core/pace.mjs `boostFor`): the display's own refresh, as the speed test saw it
   * while the stage was being built, on the lit stage of a computer it has not found slow. Worked out again each time something is
   * taken in hand, so a display measured late, or a verdict reached since, is used.
   */
  #boost() {
    const backend = this.backend;
    const tier = backend?.name === "three" ? backend.tier : "flat";
    const slow = ["slow", "very-slow"].includes(this.speed?.last?.verdict);
    this.pace.boost = boostFor({ cap: this.pace.cap, display: displayInterval(this.speed?.gaps ?? []), tier, slow });
  }

  /**
   * Is anything moving or being touched? Then the stage is at full rate for a moment (core/pace.mjs): a card walking, held,
   * leaning or arriving, a bang, someone painting (here or seen live), a formation waiting for its place, the speed test.
   */
  #notice(snap, now) {
    const pose = poseOf(snap.cards);
    if (moved(this.pose, pose)) this.pace.poke(now);
    this.pose = pose;
    if (snap.bonks?.length || this.dragging || this.targeting || this.chalk?.drawing || this.chalk?.wall?.strokes?.size || this.speed?.probe || this.blocking?.armed) this.pace.poke(now);
  }

  /**
   * A card put down at a door or at something to look at: for a few seconds a line over the place says who went where
   * and what it is for ("Etsuko · The grill / Look closer"), on every screen, so moving a card there is a way to act.
   */
  #visitCaption(e) {
    const zone = this.description.zones.find((z) => z.id === e.zone);
    const c = this.stage.cards.get(e.card);
    if (!zone || !c || !this.root || !this.backend?.project) return;
    const area = zone.floor ?? zone.shape;
    const fx = area.reduce((s, p) => s + p[0], 0) / area.length;
    const fy = Math.max(...area.map((p) => p[1]));
    const at = this.stage.rig.standing([fx, fy]) ?? { X: c.puppet.restX, Z: c.restZ };
    const p = this.backend.project({ X: at.X, Y: c.h * c.grow * 1.12, Z: at.Z });
    if (!p || !Number.isFinite(p.x)) return;
    const el = document.createElement("div");
    el.className = "stagecraft-visit";
    const who = document.createElement("b");
    who.textContent = game.i18n.format("STAGECRAFT.Visit.At", { name: c.person.name ?? c.id, zone: zone.name || zone.id });
    el.append(who);
    if (zone.hint) { const hint = document.createElement("span"); hint.textContent = zone.hint; el.append(hint); }
    el.style.left = `${Math.round(p.x)}px`;
    el.style.top = `${Math.round(p.y)}px`;
    this.root.append(el);
    setTimeout(() => el.remove(), 4200);
  }

  /* ---------------------------------------------------------------- pointer */

  #on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this.listeners.push([target, type, fn, opts]);
  }

  /** The stage's place on the page, kept: asking for it at every pointer move made the browser work out the page's layout each time. */
  #rect() {
    return (this.rect ??= this.root.getBoundingClientRect());
  }

  #local(e) {
    const r = this.#rect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /**
   * A pointer event as chalk wants it: where (stage px), how hard (a pen's pressure), what kind of pointer, when, the keys
   * held, and whether a pen is being used by its eraser end (`flip`).
   */
  #sample(e, r = this.#rect()) {
    const flip = e.pointerType === "pen" && (e.button === 5 || (e.buttons & 32) !== 0);
    return { x: e.clientX - r.left, y: e.clientY - r.top, pressure: e.pressure, pointerType: e.pointerType, t: e.timeStamp, shift: e.shiftKey, alt: e.altKey, flip };
  }

  #watchPointer() {
    const canvas = this.backend.canvas;
    // the browser's own menu never opens over the stage: a right-click on a card is the card's menu
    this.#on(canvas, "contextmenu", (e) => e.preventDefault());
    this.#on(canvas, "pointerdown", (e) => {
      this.rect = null;                       // looked at afresh at every press
      this.pace.poke(performance.now());
      this.tip?.hide();
      if (e.button === 2 && this.chalk?.inHand) { this.chalk.putAway(); return; }
      if (e.button === 2 && this.blocking?.disarm()) return;
      // a right-click on a card opens its menu (foundry/card-menu.mjs): its emotes, and for the GM a few things to change;
      // anywhere else, a right-drag moves the view, as it does on Foundry's own canvas
      if (e.button === 2) {
        const at = this.#local(e);
        const hit = this.backend.pick(at.x, at.y);
        if (hit?.kind === "card") { if (this.menu?.open(hit.id, e.clientX, e.clientY)) e.preventDefault(); return; }
        this.#startPan(e);
        return;
      }
      // the middle button moves the view wherever it is pressed
      if (e.button === 1) { this.#startPan(e); return; }
      // a pen's eraser end (button 5) rubs out while chalk is in hand
      if (e.button !== 0 && !(e.button === 5 && e.pointerType === "pen" && this.chalk?.inHand)) return;
      const p = this.#local(e);
      const hit = this.backend.pick(p.x, p.y);
      // aiming (T): a click on a card aims at it (Shift adds another), and takes hold of nothing
      if (this.targeting && !this.chalk?.inHand && !this.blocking?.armed && hit?.kind === "card") {
        this.tokens?.target(hit.id, { add: e.shiftKey });
        e.preventDefault();
        return;
      }
      // the GM's blocking: a formation waiting for where to go, or shift-click to choose who it moves
      if (this.blocking && !this.chalk?.inHand) {
        if (this.blocking.armed) {
          const at = hit?.kind === "card" ? null : this.#paintingPoint(p);
          if (hit?.kind === "card" || at) {
            this.blocking.placeArmed({ card: hit?.kind === "card" ? hit.id : null, at }).catch((err) => console.warn(`${NS} | the formation could not be made`, err));
            e.preventDefault();
            return;
          }
        }
        if (e.shiftKey && hit?.kind === "card") {
          if (this.selected.has(hit.id)) this.selected.delete(hit.id); else this.selected.add(hit.id);
          this.blocking.selectionChanged();
          e.preventDefault();
          return;
        }
        // Ctrl-click knocks someone down (or stands them back up): a defeated foe, a character at 0 HP
        if ((e.ctrlKey || e.metaKey) && hit?.kind === "card") {
          const c = this.stage.cards.get(hit.id);
          setDown(this.scene, hit.id, !c?.downTo).catch((err) => console.warn(`${NS} | could not knock down ${hit.id}`, err));
          e.preventDefault();
          return;
        }
        // Alt-click gives someone the floor (or takes it back): they are lit and everyone turns to look at them
        if (e.altKey && hit?.kind === "card") {
          setSpeaker(this.scene, this.stage.speaker === hit.id ? null : hit.id).catch((err) => console.warn(`${NS} | could not give the floor`, err));
          e.preventDefault();
          return;
        }
      }
      // the box of chalk: take a stick, the magic stick or the eraser, or put it back
      if (hit?.kind === "chalk" || hit?.kind === "magic" || hit?.kind === "eraser") {
        this.chalk?.take(hit.kind === "eraser" ? "rub" : hit.kind === "magic" ? "magic" : hit.colour);
        this.chalk?.hover(p);
        e.preventDefault();
        return;
      }
      // chalk in hand: paint, wherever the pointer is (or, with the kit's dropper or Alt, take a colour)
      if (this.chalk?.inHand) {
        e.preventDefault();
        const sample = this.#sample(e);
        if (this.kit?.takesPick()) { this.chalk.pickColour(sample); return; }
        if (this.chalk.begin(sample)) { canvas.setPointerCapture(e.pointerId); this.chalk.hover(p); }
        return;
      }
      // a press on the bare stage takes hold of the view: drag to look somewhere else (and a click that does not drag lets go of what was chosen)
      if (!hit) { this.#startPan(e, { bare: e.button === 0 }); return; }
      if (hit?.kind !== "card") return;
      // a click on a card controls its token, as on Foundry's own canvas (a Shift-click adds, for a player; a GM's Shift-click chooses for a formation, above)
      this.tokens?.select(hit.id, { add: e.shiftKey });
      if (!this.sync.grab(hit.id)) return;          // not yours to hold, or someone has it already
      // The card's foot stays under the hand on the screen, by however far from it the card was taken, so the card does not
      // jump and pushing the hand up the screen always carries it back into the room (core/hand.mjs: in a painting seen from
      // low down, a plane at the height it was taken by stood near the eye and sent it forward or sideways instead).
      const card = this.stage.cards.get(hit.id);
      const foot = this.backend.project({ X: card.puppet.x, Y: 0, Z: card.Z });
      this.dragging = { id: hit.id, offX: foot.x - p.x, offY: foot.y - p.y };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      e.preventDefault();
    });
    this.#on(canvas, "pointermove", (e) => {
      if (this.panning?.id === e.pointerId) { this.#pan(e); return; }
      const p = this.#local(e);
      if (this.dragging || this.chalk?.inHand || e.buttons) this.pace.poke(performance.now());        // hovering alone needs no more than the easy rate
      if (this.chalk?.drawing) {
        // every sample the browser gathered since the last event, for the smoothest line a hand can make
        const r = this.#rect();
        const all = e.getCoalescedEvents?.() ?? [];
        for (const ev of all.length ? all : [e]) this.chalk.extend(this.#sample(ev, r));
        this.chalk.finishMove();              // the wet ink's tail reaches to where the pointer is now
      }
      if (this.chalk?.inHand) { this.tip?.hide(); this.chalk.hover(p); canvas.style.cursor = "none"; return; }
      if (!this.dragging) {
        const h = this.backend.pick(p.x, p.y);
        this.hoverCard = h?.kind === "card" ? h.id : null;
        canvas.style.cursor = this.targeting && this.hoverCard ? "crosshair" : h ? "grab" : "default";
        if (h?.kind === "card" || !this.chalk) this.tip?.hover(h?.kind === "card" ? h.id : null, e.clientX, e.clientY);
        else this.tip?.hoverWall(p, e.clientX, e.clientY);          // the GM over chalk: who painted it
        return;
      }
      this.tip?.hide();
      const v = this.backend.view;
      const at = this.stage.floorUnderHand(this.dragging.id, (p.x + this.dragging.offX) / v.s + v.ox, (p.y + this.dragging.offY) / v.s + v.oy);
      this.sync.move(this.dragging.id, at.x, at.z);
    });
    const release = (e) => {
      this.pace.poke(performance.now());
      if (this.panning?.id === e.pointerId) {
        const click = this.panning.bare === true && !this.panning.moved && e.type === "pointerup";
        this.panning = null;
        canvas.style.cursor = "default";
        // a click on the bare stage lets go of what was controlled (or, while aiming, of who was aimed at), and puts the GM's
        // open panel away
        if (click) { if (this.targeting) this.tokens?.clearTargets(); else this.tokens?.release(); this.rail?.close(); }
        return;
      }
      if (this.chalk?.drawing) {
        if (e.type === "pointercancel") this.chalk.cancel();
        else this.chalk.end().catch((err) => console.warn(`${NS} | chalk stroke failed`, err));
        this.chalk.hover(this.#local(e));
        return;
      }
      if (!this.dragging) return;
      // with the party's deck: let go over it puts the card away; anywhere else leaves it on the stage
      const toRack = this.partyDeck ? this.partyDeck.over(e.clientX, e.clientY) : null;
      this.sync.release(this.dragging.id, { toRack });
      this.dragging = null;
      canvas.style.cursor = "default";
    };
    this.#on(canvas, "pointerup", release);
    this.#on(canvas, "pointercancel", release);
    // the wheel zooms about the pointer: the point of the stage under it stays under it
    this.#on(canvas, "wheel", (e) => {
      e.preventDefault();
      this.tip?.hide();
      const p = this.#local(e);
      const { w, h } = this.#extent();
      this.#setLook(zoomAt(this.lookNow(), w, h, p.x, p.y, wheelFactor(e.deltaY, e.deltaMode), this.#margins()));
    }, { passive: false });
    // a double-click on the bare stage goes home: the whole stage back in view
    this.#on(canvas, "dblclick", (e) => {
      if (this.chalk?.inHand || this.blocking?.armed) return;
      const p = this.#local(e);
      if (this.backend.pick(p.x, p.y)) return;
      e.preventDefault();
      this.home();
    });
    // the ring round the pointer goes when the pointer leaves the stage
    this.#on(canvas, "pointerleave", () => { this.hoverCard = null; this.tip?.hide(); if (this.chalk?.inHand && !this.chalk.drawing) this.chalk.hover(null); });
    // Escape throws away a stroke being painted, or puts the chalk back in the box. It is taken before Foundry sees it
    // (capture phase), or the same press would also open Foundry's game menu over the stage (Foundry's KeyboardManager
    // listens on the window as the key bubbles back up). It listens on the document, not the window: what opens over the
    // stage for a moment (a card's menu, the wings' ways, a face being carried) listens on the window, capturing, and so
    // hears Escape first and keeps it, so Escape closes the innermost thing and not, as well, the rail's panel under it.
    this.#on(document, "keydown", (e) => {
      if (e.code !== "Escape") return;
      if (this.chalk?.drawing) this.chalk.cancel();
      else if (this.chalk?.inHand) this.chalk.putAway();
      else if (this.blocking?.armed) this.blocking.disarm();
      else if (this.rail?.close()) { /* the rail's open panel is put away */ }
      else if (this.healthBoard?.close()) { /* the table's list is put away */ }
      else if (this.blocking?.disarm()) { /* the waiting formation is put away */ }
      else if (this.targeting) this.#setTargeting(false);
      else if (this.tokens?.hasTargets()) this.tokens.clearTargets();
      else if (this.selected.size) { this.selected.clear(); this.blocking?.selectionChanged(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  /** The point of the painting under a point of the window (client pixels): where someone dropped from the wings stands. */
  paintingPointAt(clientX, clientY) {
    if (!this.root || !this.backend) return null;
    const r = this.root.getBoundingClientRect();
    return this.#paintingPoint({ x: clientX - r.left, y: clientY - r.top });
  }

  /** The point of the painting under a viewport point, through the floor (fractions), or null above the horizon. */
  #paintingPoint(p) {
    const at = this.backend.floorAt(p.x, p.y, 0);
    if (!at) return null;
    const f = this.stage.rig.fractionOf(at.x, at.z);
    return Number.isFinite(f[0]) && Number.isFinite(f[1]) ? [Math.round(f[0] * 10000) / 10000, Math.round(f[1] * 10000) / 10000] : null;
  }

  /**
   * T (Foundry's own key for it): on a card that is not the one controlled, aim at that card (Shift adds another); anywhere
   * else, start or stop aiming, while which a click on a card aims at it (core/tokens.mjs `tKey`). Called from Foundry's
   * keybindings; returns whether the key was used. A card in the hand has the key already (it turns away).
   */
  targetKey({ shift = false } = {}) {
    if (!this.running || !this.tokens || this.dragging || this.chalk?.inHand) return false;
    this.pace.poke(performance.now());
    const act = tKey({ hover: this.hoverCard, controlled: this.tokens.state().controlled, targeting: this.targeting });
    if (act.do === "target") this.tokens.target(act.id, { add: shift });
    else this.#setTargeting(act.on);
    return true;
  }

  /**
   * Delete on a GM's screen: the card under the pointer (or the one chosen) is asked off the stage, through
   * `stagecraft.sendOff`, which the module that put it there answers. Passed on when there is no such card, so Foundry's
   * own Delete still works everywhere else.
   */
  sendOffKey() {
    if (!this.running || !game.user?.isGM || this.dragging || this.chalk?.inHand) return false;
    if (typingIn(document.activeElement)) return false;      // typing: the field keeps its Delete and Backspace
    const id = sendOffCard({ hover: this.hoverCard, controlled: this.tokens?.state?.().controlled ?? new Set() });
    if (!id || !this.stage?.cards?.has?.(id)) return false;
    Hooks.callAll("stagecraft.sendOff", sendOffEvent({ scene: this.scene, id }), this);
    return true;
  }

  /** Aiming on or off, with a small line at the top of the stage saying so (aiming is this screen's own mode, never shared). */
  #setTargeting(on) {
    if (this.targeting === on || !this.root) return;
    this.targeting = on;
    this.pace.poke(performance.now());
    if (this.backend?.canvas) this.backend.canvas.style.cursor = on && this.hoverCard ? "crosshair" : "default";
    if (!on) { this.targetPill?.remove(); this.targetPill = null; return; }
    const pill = document.createElement("div");
    pill.className = "stagecraft-targeting";
    pill.setAttribute("role", "status");
    pill.textContent = game.i18n.localize("STAGECRAFT.Target.Mode");
    this.root.append(pill);
    this.targetPill = pill;
  }

  /** A hop, a bow and so on, for the card in this hand. Called from Foundry's keybindings. */
  perform(verb) {
    this.pace.poke(performance.now());
    if (this.dragging) this.sync.verb(this.dragging.id, verb);
  }

  /* ---------------------------------------------------------------- the view (core/look.mjs) */

  /** The stage's size on the page, in window pixels. */
  #extent() {
    return { w: this.root?.clientWidth || window.innerWidth, h: this.root?.clientHeight || window.innerHeight };
  }

  /**
   * What this screen's view keeps clear of (margins.mjs): Foundry's own interface along the edges and whatever other modules
   * keep there. Only the framing differs between screens; where people stand is the same on every one.
   */
  #margins() { return marginsNow(); }

  /**
   * The interface round the stage moved by more than a few pixels (Ingram, 2026-11-21: "if I pull the Scene Runner from one
   * side and the Foundry UI from the other side in the camera needs to automatically frame itself to show as much of the
   * scene as possible"): the view glides home to fit what is left. A look chosen by hand gives way too: moving the
   * furniture is a choice about room, and a stage half under a drawer is the thing she asked never to see.
   */
  #watchMargins() {
    const m = marginsNow();
    if (!marginsMoved(m, this.homeMargins)) return;
    const first = this.homeMargins === undefined;
    this.homeMargins = m;
    // the Stage key keeps clear of the interface from the first measure on, glide or none (regression: margins already known
    // at the first watch left it where it was built, over Foundry's controls, and the GM read "tage")
    this.rail?.place();
    if (first) return;
    this.home();
    this.#placeBox();
    this.wings?.place();
    this.partyDeck?.place();
    this.#placeRooms();
  }

  /* ---------------------------------------------------------------- rooms mode (foundry/rooms.mjs) */

  /** The floor plan's layer, made the first time it is asked for, and only while rooms mode may be shown. */
  get roomsLayer() {
    if (!this.rooms && roomsOn() && this.root) this.rooms = new RoomsLayer(this);
    return this.rooms ?? null;
  }

  /** The plan went up or came down, or the GM peeked at the cards: the stage is drawn once more, as it now should be. */
  coverChanged() {
    this.coveredDrawn = false;
    this.pace.poke(performance.now());
  }

  /** The plan laid out again when what covers the window's edges, or stands over its middle, moved (and on a resize). */
  #placeRooms() {
    if (!this.rooms?.shown) return;
    const m = marginsNow();
    const over = obstaclesNow().map((o) => [o.x, o.y, o.w, o.h].map(Math.round).join(",")).join(";");
    const key = `${m.left}|${m.right}|${m.top}|${m.bottom}|${window.innerWidth}|${window.innerHeight}|${over}`;
    if (key === this.roomsMargins) return;
    this.roomsMargins = key;
    this.rooms.place();
  }

  /** The home look on this screen now: the whole stage, clear of whatever another module's interface takes (margins.mjs). */
  #home() {
    const { w, h } = this.#extent();
    return homeLook(w, h, this.#margins());
  }

  /** Where this screen is looking now: its own look, or home. */
  lookNow() {
    return this.look ?? this.#home();
  }

  /** The view at home: for what must not move as this screen pans (the box of chalk, the cover a formation keeps clear of). */
  homeView() {
    const { w, h } = this.#extent();
    return viewOf(w, h, this.#home());
  }

  /** Hand the backend the view of the look now. */
  #applyLook() {
    if (!this.backend) return;
    const { w, h } = this.#extent();
    this.backend.setView(viewOf(w, h, this.lookNow()));
    this.pace.poke(performance.now());
  }

  /** Look somewhere chosen by hand (a drag, the wheel): any glide home stops where it is. */
  #setLook(look) {
    this.tween = null;
    this.look = look;
    this.#applyLook();
  }

  #startPan(e, { bare = false } = {}) {
    this.tween = null;
    this.panning = { id: e.pointerId, x: e.clientX, y: e.clientY, look: this.lookNow(), moved: false, bare };
    this.backend.canvas.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }

  /** The view follows the hand; a press that has not yet moved four pixels is still only a click. */
  #pan(e) {
    const pan = this.panning;
    const dx = e.clientX - pan.x;
    const dy = e.clientY - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 4) return;
    if (!pan.moved) { pan.moved = true; this.tip?.hide(); this.backend.canvas.style.cursor = "grabbing"; }
    const { w, h } = this.#extent();
    this.#setLook(panBy(pan.look, dx, dy, w, h, this.#margins()));
  }

  /**
   * Go home: the whole stage in view, clear of what another module's interface covers. It glides there unless
   * `animate` is false. Called by `api.view.home()` (the GM's drawer opened, shut or was dragged wider), a double-click
   * on the bare stage and the Home key. Resolves nothing; returns whether there was a stage to move.
   */
  home({ animate = true } = {}) {
    if (!this.backend || !this.root) return false;
    this.rail?.place();                       // the interface moved: the Stage key keeps clear of it
    const from = this.lookNow();
    const to = this.#home();
    this.panning = null;
    if (!animate || sameLook(from, to)) { this.tween = null; this.look = null; this.#applyLook(); return true; }
    this.tween = { from, to, t0: performance.now(), ms: 420 };
    this.look = from;
    this.pace.poke(performance.now());
    return true;
  }

  /** One step of a glide home; at its end the screen is at home and follows it (a window resized, a margin changed). */
  #glide(now) {
    const { from, to, t0, ms } = this.tween;
    const u = (now - t0) / ms;
    if (u >= 1) { this.tween = null; this.look = null; } else this.look = tweenLook(from, to, Math.max(0, u));
    this.#applyLook();
  }

  /* ---------------------------------------------------------------- hands, shared */

  #mayHold(id, by) {
    const person = this.stage.cards.get(id)?.person;
    const user = game.users.get(by);
    return !!person && !!user && canHold(person, user, { handsOff: handsOff(this.scene) });
  }

  /**
   * A press on a tile in the party's deck (foundry/party-deck.mjs): its own player (or the GM) takes the card out. It is held
   * like any card picked up on the stage, its foot under the pointer, and from here the stage's own drag carries it: the
   * canvas takes the pointer, so moving and letting go are the same as for every card.
   */
  pullFromDeck(id, e) {
    const card = this.stage?.cards.get(id);
    const canvas = this.backend?.canvas;
    if (!card?.racked || !canvas || !mayPull(card.person, game.user, { handsOff: handsOff(this.scene) })) return false;
    if (!this.sync.grab(id)) return false;          // someone has it already
    this.dragging = { id, offX: 0, offY: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer already let go */ }
    canvas.style.cursor = "grabbing";
    const p = this.#local(e);
    const v = this.backend.view;
    const at = this.stage.floorUnderHand(id, p.x / v.s + v.ox, p.y / v.s + v.oy);
    this.sync.move(id, at.x, at.z);
    this.pace.poke(performance.now());
    e.preventDefault();
    return true;
  }

  /** A card is put back in the party's deck from its menu ("Back to the deck"): taken up and let go over the deck. */
  backToDeck(id) {
    const card = this.stage?.cards.get(id);
    if (!card || card.racked || !mayPull(card.person, game.user, { handsOff: handsOff(this.scene) })) return false;
    if (!this.sync.grab(id)) return false;
    return !!this.sync.release(id, { toRack: true });
  }

  /** The local user's grab lost to an earlier one: the card is no longer theirs to carry. */
  #grabLost(id) {
    if (this.dragging?.id !== id) return;
    this.dragging = null;
    if (this.backend?.canvas) this.backend.canvas.style.cursor = "default";
  }

  /** A card was put down, by anyone. A GM's screen writes where it landed into the scene, so a reload sees it there. */
  #dropped(result) {
    if (!actingGM()) return;
    const place = this.stage.placeOf(result.card);
    if (!place) return;
    // one after another, and after any formation being written, so neither overwrites the other
    this.saving = serially(() => this.#savePlace(place)).catch((err) => console.warn(`${NS} | could not save where a card was put down`, err));
  }

  async #savePlace(place) {
    const cards = this.scene.flags?.[NS]?.published?.cards;
    if (!Array.isArray(cards) || !cards.some((card) => card.id === place.id)) return;
    await this.scene.update({ [`flags.${NS}.published.cards`]: commitPlace(cards, place) });
  }

  /**
   * The cast changed (someone was revealed, someone left, the GM made a formation): add the new cards, take away the gone,
   * and walk anyone the GM has moved. A place written only to remember where a hand put a card down is never acted on
   * (every screen already put it there); only a move, stamped with when it starts, sends a card walking.
   */
  #syncCast() {
    const people = readCast(this.scene);
    const want = new Set(people.map((p) => p.id));
    this.stage.setLife(lifeOn(this.scene));
    this.stage.setBoard(boardOn(this.scene));
    this.#boardKey();
    for (const p of people) {
      const c = this.stage.cards.get(p.id);
      if (c) { this.#follow(c, p); continue; }
      const added = this.stage.addCard(p);
      if (added) added.appliedMove = p.move?.t0 ?? null;
      this.people.push(p);
      this.backend.addCard(p).catch((err) => console.warn(`${NS} | could not draw ${p.id}`, err));
    }
    for (const id of [...this.stage.cards.keys()]) {
      if (want.has(id)) continue;
      this.sync.forget(id);
      if (this.dragging?.id === id) this.#grabLost(id);
      this.stage.removeCard(id);
      this.backend.removeCard(id);
      this.people = this.people.filter((p) => p.id !== id);
    }
    // after the cards: someone who has just arrived may be the one given the floor
    this.stage.setSpeaker(speakerOf(this.scene));
    this.stage.setTurn(turnOf(this.scene));
    this.tokens?.ensure();                  // everyone on the stage has a token on the scene, and nobody else of ours does
  }

  /**
   * The fight board's key, for everyone at the table while the board is up (stage.md §8.6): what the lines between the
   * positions mean, in SF2E's own terms. Only shown on a scene that has positions to draw.
   */
  #boardKey() {
    if (!this.root) return;
    const show = this.stage.board && this.stage.zones.some((z) => z.kind === "area");
    if (!show) { this.keyEl?.remove(); this.keyEl = null; return; }
    if (this.keyEl) return;
    const t = (k) => game.i18n.localize(`STAGECRAFT.Board.${k}`);
    this.keyEl = document.createElement("div");
    this.keyEl.className = "stagecraft-board-key";
    this.keyEl.innerHTML = `<b>${t("Title")}</b><span><i class="engaged"></i>${t("Engaged")}</span><span><i class="near"></i>${t("Near")}</span><span><i class="far"></i>${t("Far")}</span>`;
    this.root.append(this.keyEl);
  }

  /** One card already on the stage, as the scene now says: a new move to walk, its routine set aside or taken up again. */
  #follow(c, p) {
    // a routine that changed (a deploy, or someone it talks to was revealed) is taken up afresh; a card given a new home
    // (the scene laid out again) goes about its business round the new one
    const rehomed = JSON.stringify(p.home ?? null) !== JSON.stringify(c.person.home ?? null);
    if (rehomed || JSON.stringify(p.life ?? null) !== JSON.stringify(c.person.life ?? null)) this.stage.setRoutine(p.id, p.life, rehomed && Array.isArray(p.home) ? p.home : null);
    this.stage.setDown(p.id, p.down === true);
    const reworded = titleKey(p) !== titleKey(c.person);
    c.person = { ...c.person, ...p, portrait: c.person.portrait };   // who may hold it, its name; the portrait stays as built
    // its words changed (a name was learned, a line of text edited): the face is drawn again, as it would be at the first
    if (reworded) this.backend?.refreshCard?.({ ...c.person })?.catch((err) => console.warn(`${NS} | could not redraw ${p.id}`, err));
    const move = p.move;
    if (move && Number.isFinite(move.t0) && move.t0 !== c.appliedMove) {
      c.appliedMove = move.t0;
      this.stage.walkTo(p.id, p.mark ? { mark: p.mark } : { at: p.at }, {
        t0: move.t0, gait: move.gait ?? "walk", yaw: Number.isFinite(p.yaw) ? p.yaw : null, lean: p.lean ?? 0, pitch: p.pitch ?? 0,
        still: p.still === true, packed: p.packed === true
      });
      return;
    }
    if (c.holder === null) { c.still = p.still === true; c.packed = p.packed === true; }
  }

  /* ---------------------------------------------------------------- the page and the scene */

  /**
   * Stand the box of chalk where the scene put it, or, if the screen's furniture covers it there (the adventure's deck,
   * Foundry's macro bar), at the nearest place on the floor where nothing does and, if it can, in front of nobody's card
   * (core/chalk.mjs `boxSpot`). It moves only when it must, so it never hops about as people walk, and goes home as soon as
   * its own place is clear again.
   */
  #placeBox() {
    const backend = this.backend;
    if (!this.chalk || !this.root || !backend?.setChalkBoxAt || !backend.view || !this.stage?.rig) return;
    const rig = this.stage.rig;
    const rect = this.root.getBoundingClientRect();
    // worked out at the home view, so the box stays put while this screen pans and zooms
    const view = this.homeView();
    const cover = coverOnPage([...coverShapes(), ...this.#foundryBars()], rect, view);
    const screen = { x0: view.ox, y0: view.oy, x1: view.ox + view.visW, y1: view.oy + view.visH };
    const home = this.description.chalk?.box ?? DEFAULT_BOX;
    let spot;
    if (boxClear(rig, home, cover, screen)) spot = [home[0], home[1]];
    else if (this.boxAt && boxClear(rig, this.boxAt, cover, screen)) spot = this.boxAt;
    else spot = boxSpot(rig, home, cover, screen, this.stage.cardShapes());
    if (this.boxAt && spot[0] === this.boxAt[0] && spot[1] === this.boxAt[1]) return;
    this.boxAt = spot;
    backend.setChalkBoxAt(spot);
  }

  /** Foundry's own bars that float over the bottom of the stage: the box of chalk keeps clear of them. */
  #foundryBars() {
    const out = [];
    for (const id of ["hotbar"]) {
      const el = document.getElementById(id);
      const r = el?.getBoundingClientRect?.();
      if (r && r.width > 0 && r.height > 0) out.push({ rect: [r.left, r.top, r.right, r.bottom] });
    }
    return out;
  }

  #watchSize() {
    const fit = () => {
      if (!this.backend || !this.root) return;
      this.rect = null;
      this.backend.resize(this.root.clientWidth, this.root.clientHeight, window.devicePixelRatio);
      // a look chosen by hand is kept where it can be; home is simply worked out again for the new size
      if (this.look && !this.tween) { const { w, h } = this.#extent(); this.look = clampLook(this.look, w, h, this.#margins()); }
      this.#applyLook();
      this.#placeBox();
      this.wings?.place();
      this.partyDeck?.place();
      this.rail?.place();
      // a resized canvas is cleared: draw it once more under the plan, and lay the plan out for the new window
      this.coveredDrawn = false;
      this.rooms?.place();
    };
    this.resizeObserver = new ResizeObserver(fit);
    this.resizeObserver.observe(this.root);
    fit();
  }

  #watchSettings() {
    this.hooks.push(["stagecraft.settingsChanged", Hooks.on("stagecraft.settingsChanged", (which) => {
      if (which === "calm") { this.backend?.setCalm(isCalm()); this.stage?.setCalm(isCalm()); }
      if (which === "power") this.pace.easing = powerSave();
      if (which === "zones") this.backend?.setZoneSetting(zoneSetting());
      if (which === "tier") ui.notifications?.info(game.i18n.localize("STAGECRAFT.Notify.TierNextScene"));
    })]);
  }

  /** The GM changes the chalk rules or the wall's visibility live, in the scene's own flags; every screen follows. */
  #watchScene() {
    // a user who leaves lets go of their cards on every other screen without waiting for the silence to run out
    this.hooks.push(["userConnected", Hooks.on("userConnected", (user, connected) => { if (!connected) this.sync?.userGone(user.id); })]);
    this.hooks.push(["updateScene", Hooks.on("updateScene", (scene) => {
      if (scene.id === this.scene.id) this.#sceneChanged();
    })]);
  }

  /** The scene as it is now: its description, its cast, its live switches. */
  #sceneChanged() {
    if (!this.running && !this.root) return;
    this.pace.poke(performance.now());                // the scene changed under the stage: something is about to move
    const stageFlags = this.scene.flags?.[NS]?.stage ?? null;

    // The box of chalk's own authored spot (api.blocking.setChalkBox, "Box here" on the strip) moves on its own,
    // cheaply — found live 2026-10-25 that nothing had ever actually done this: the flag wrote correctly, but the
    // rendered box just stayed where it was (Ingram: "Box here button doesn't successfully summon chalk"; this.description
    // is a one-time snapshot from start(), never otherwise refreshed except by the full rebuild below). Checked and
    // moved before the heavier "did anything else change" comparison, so placing the box never needs one.
    const newBox = stageFlags?.chalk?.box ?? null;
    if (this.description && JSON.stringify(newBox) !== JSON.stringify(this.description.chalk?.box ?? null)) {
      this.description = { ...this.description, chalk: { ...this.description.chalk, box: newBox } };
      this.boxAt = null;
      this.#placeBox();
    }

    // the scene's description itself changed (a deploy: bigger cards, a new zone): the stage is drawn again from it
    const described = JSON.stringify(stripBox(stageFlags));
    if (described !== this.described) {
      this.described = described;
      if (globalThis.canvas?.scene?.id === this.scene.id) globalThis.canvas.draw();
      return;
    }
    this.chalk?.refresh();
    this.bar?.refresh();
    this.blocking?.refresh();
    this.rail?.refresh();
    this.editor?.refresh();
    // flags.stage (and so the scene's own authored looks) is unchanged on this branch; only a live cue (GO,
    // blackout, restore) could have moved, so the authored list is kept and only the cue itself is re-read
    this.stage.setLightCue(lightCueOf(this.scene), this.stage.authoredLooks);
    this.lightKey?.refresh();
    this.#syncCast();
    this.wings?.refresh();                    // who still waits: the provider's story may have moved on with the scene
    // hands off: a player who is carrying a card puts it down now
    if (handsOff(this.scene) && !game.user.isGM && this.dragging) {
      this.sync.release(this.dragging.id);
      this.dragging = null;
    }
  }

  #lost() {
    console.warn(`${NS} | the graphics context was lost; the stage will be rebuilt`);
    if (++this.losses >= 2) this.threeFailed = true;           // twice is a graphics card that cannot be trusted: the plain stage draws from now on
    this.rebuild().catch((err) => { console.error(`${NS} | the stage could not be rebuilt`, err); this.onFatal?.(err); });
  }

  /** Throw the backend away and build it again from the data, which is all the state a picture has. */
  async rebuild() {
    if (!this.running || this.rebuilding) return;
    this.rebuilding = true;
    try { await this.#rebuild(); } finally { this.rebuilding = false; }
  }

  async #rebuild() {
    for (const [target, type, fn, opts] of this.listeners) target.removeEventListener(type, fn, opts);
    this.listeners = [];
    this.backend.dispose();
    await this.#buildBackend();
    if (!this.running || !this.backend) return;          // the scene was torn down while the new picture was loading
    this.#applyLook();                      // the new picture looks where this screen was looking
    this.chalk?.reset();                    // the new wall is empty; draw it all again from the store
    this.chalk?.sync();
    this.chalk?.refresh();
    this.boxAt = null;                      // the new picture's box stands where the scene put it until it is placed again
    this.#placeBox();
    this.#watchPointer();
    this.pace.poke(performance.now());
    this.health?.changed();                 // the new picture (a lighter one, a recovered one) is news for the GM's board
    this.speed?.start();                    // and, if this computer is still to be tested, the test begins again
  }
}
