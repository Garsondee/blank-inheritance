/**
 * The public interface: `game.modules.get("stagecraft").api`. Anything not reachable from here is not part of the
 * module's contract and may change without notice. `api.schema.json` lists exactly what is here, and a test fails if
 * this file and that one disagree (module.md §3, rule 4).
 */

import { chooseLuck, startLuck, closeLuck } from "./foundry/luck.mjs";
import { describeScene, ZONE_KINDS, CHALK_MODES } from "./core/scene.mjs";
import { isStageScene, readStage } from "./foundry/scene-data.mjs";
import { FORMATIONS } from "./core/formations.mjs";
import { GAIT_NAMES } from "./core/walks.mjs";
import { ROUTINES } from "./core/life.mjs";
import { publishMoves, arrange, backToPlaces, keepPlaces, setChalkBox, editStage, tidyUp, setLife, setBoard, setSpeaker, setTurn, setBadges, setDown, setEmote, registerMoments, registerCover } from "./foundry/blocking.mjs";
import { EMOTE_ORDER } from "./core/emotes.mjs";
import { labelsOf } from "./core/titleblock.mjs";
import { TOOL_NAMES } from "./core/brush.mjs";
import { registerMargins, registerObstacles } from "./foundry/margins.mjs";
import { setControlsHome, refreshControls } from "./foundry/rail.mjs";
import { registerWings, registerFinder } from "./foundry/wings.mjs";
import { registerCardActions } from "./foundry/card-menu.mjs";
import { registerTokenActors } from "./foundry/tokens.mjs";
import { lightCueOf, authoredLooksOf, playLook, blackout, restore, recordLook } from "./foundry/lighting.mjs";
import { registerDeskStrip } from "./foundry/light-desk.mjs";
import { BUILT_IN_LOOK_IDS } from "./core/looks.mjs";
import { setDiceChooser, throwDice, DIE_KINDS } from "./foundry/dice.mjs";
import { MOODS } from "./core/dice/decide.mjs";
import { roomsOn, allowRooms } from "./foundry/rooms.mjs";
import {
  checkPlan, startState, targetsFor, publicTarget, resolveMoves, reveal as revealRooms, setWayState, setCondition, placeToken,
  setTokenHidden, setFocus, viewFor, landingOf, parseLanding, indexPlan, landingVisible
} from "./core/rooms.mjs";

export const API_VERSION = "0.29.0";

export function createApi({ skins, current }) {
  return {
    // Luck Throws: the prize wheel a GM brings out for a player who asks for something outside the rules (foundry/luck.mjs)
    luck: {
      choose: () => chooseLuck(),
      start: (player, ask = "") => startLuck(player, ask),
      close: () => closeLuck()
    },
    version: API_VERSION,

    skins: {
      register: (skin) => skins.register(skin),
      use: (id) => skins.use(id),
      list: () => skins.list()
    },

    /** Facts and switches about the scene as a whole. */
    scenes: {
      /** Is this a stage scene (does it carry a description)? */
      isStage: (scene) => isStageScene(scene),
      /** The description of a scene, understood: { ok, usable, scene, problems }. */
      describe: (scene) => readStage(scene),
      /** Understand a description that is not in a scene yet (a GM's draft). */
      validate: (raw) => describeScene(raw),
      /** Routines run (on, the default) or everyone stands exactly where they are. */
      setLife: (scene, on) => setLife(scene, on),
      /** The fight board: positions (zones of kind "area") drawn plainly, with who is in each and the range bands. */
      setBoard: (scene, on) => setBoard(scene, on)
    },

    /**
     * Where people stand and how they get there (stage.md §5): every call is a GM's write to the scene, which every screen
     * then walks out together. Positions are fractions of the painting.
     */
    blocking: {
      formations: [...FORMATIONS],
      gaits: [...GAIT_NAMES],
      routines: [...ROUTINES],
      /** Send cards somewhere: [{ id, at: [fx, fy] | mark, yaw?, lean?, pitch?, gait?, still?, packed? }]. */
      move: (scene, moves) => publishMoves(scene, moves),
      /** A formation: { ids?, focus?: [fx, fy] | cardId, target?, speakers?, party?, gait? }. */
      arrange: (scene, kind, opts = {}) => arrange(scene, kind, opts, current.host),
      /** Everyone moved goes back to where the scene put them (`home`), and back to their routines. */
      backToPlaces: (scene) => backToPlaces(scene),
      /** Where the cards stand now becomes where the scene puts them (what ackToPlaces returns them to); ids limits it. Resolves to how many changed. */
      keepPlaces: (scene, ids = null) => keepPlaces(scene, current.host, ids),
      /** Put the box of chalk at a point of the painting [fx, fy] (where the scene's author would have put it). Resolves to whether it was written. */
      setChalkBox: (scene, at) => setChalkBox(scene, at),
      /** Stage by hand: { mark: { id, at } }, { vertex: { id, index, at } }, { zone: { id, dx, dy } }, { addVertex: { id, after } } or { removeVertex: { id, index } }, written into the scene's description. Resolves to whether anything was written. */
      editStage: (scene, edit) => editStage(scene, edit),
      /** Every loose card walks to its nearest free mark. */
      tidy: (scene) => tidyUp(scene, current.host),
      /** Offer a scene's authored blocking as buttons on the GM's strip: provider(scene) -> [{ id, label, tip?, run(scene) }]. */
      registerMoments: (provider) => registerMoments(provider),
      /** Say what your own interface covers over the stage: provider() -> [{ rect: [x0, y0, x1, y1] } | { circle: [cx, cy, r] }], window pixels. */
      setCover: (provider) => registerCover(provider)
    },

    /** Things about one specific card. */
    cards: {
      /** Give someone the floor (a card's id; null takes it back): lit, and everyone turns to look at them. */
      setSpeaker: (scene, id) => setSpeaker(scene, id),
      /** Light a card as the one whose turn it is (a card's id; null puts the light out): nobody turns to look. */
      setTurn: (scene, id) => setTurn(scene, id),
      /** Put badges on a card (a few short labels shown on its face, e.g. conditions); an empty list takes them off. */
      setBadges: (scene, id, badges) => setBadges(scene, id, badges),
      /** Knock a card down (a defeated foe, a character at 0 HP) or stand it back up. */
      setDown: (scene, id, down) => setDown(scene, id, down),
      /** Put an emote on a card (an id from api.emotes), shown once, or with { keep: true } until cleared; null clears it. */
      setEmote: (scene, id, emote, opts = {}) => setEmote(scene, id, emote, opts),
      /** Add your own things to the GM's card menu: provider(scene, cardId, card) -> [{ id, label, run() }], answered at once. Returns a function that takes it away. */
      setCardActions: (provider) => registerCardActions(provider),
      /** Every word this screen draws on its cards now (names or the captions it was sent, lines of text, badges), as strings: the canvas draws them as pixels, so a page-text search cannot see them. */
      visibleText: () => labelsOf([...(current.host?.stage?.cards?.values?.() ?? [])].map((c) => c.person))
    },

    /**
     * Who waits in the wings (core/wings.mjs): the people a scene could still bring on, shown to the GM alone, as a tray along
     * the top of the stage and a faded card where each would stand. Bringing one on raises `stagecraft.bring`; nothing is
     * written or sent by the stage itself.
     */
    wings: {
      /** provider(scene) -> { people: [{ id, name, title?, portrait?, at?, size?, way?, note? }], ways?: [{ id, label }] } (or a promise). Returns a function that takes it away. */
      setProvider: (provider) => registerWings(provider),
      /** finder(scene, query) -> [{ id, name, portrait?, note? }] (or a promise): anyone else the GM can find and bring on. Returns a function that takes it away. */
      setFinder: (finder) => registerFinder(finder),
      /** Ask the providers again, now (your own story changed). Resolves when the tray has been drawn again. */
      refresh: () => current.host?.wings?.refresh() ?? Promise.resolve()
    },

    /**
     * Cards and Foundry's tokens (core/tokens.mjs): every card on a stage has a real token on its scene, never drawn, so what a
     * click controls (`canvas.tokens.controlled`) and what a T aims at (`game.user.targets`) are what Foundry's own canvas would
     * give. The acting GM's screen makes and keeps them; a card's actor is its own `actor`, else the provider's answer.
     */
    tokens: {
      /** provider(scene, card) -> an Actor, an actor id, { id, link: false } (each token its own copy of the actor) or null (or a promise of one): who a card's token stands for. Asked when a card needs a token and when its name changes. Returns a function that takes it away. */
      setActorProvider: (provider) => registerTokenActors(provider),
      /** Make the tokens of the stage on screen agree with its cards, now (your own actors changed). Resolves when done. */
      refresh: () => current.host?.tokens?.ensure({ force: true }) ?? Promise.resolve()
    },

    /**
     * Where this screen looks (core/look.mjs). Everyone pans and zooms their own view; home is the whole stage, fitted
     * clear of what your own interface takes along the window's edges.
     */
    view: {
      /** Say what your interface takes along each edge: provider() -> { left?, right?, top?, bottom? }, window pixels, as now. Returns a function that takes it away. */
      setMargins: (provider) => registerMargins(provider),
      /** Glide this screen's view home (call it when your interface opened, shut or changed size); { animate: false } jumps. Returns whether a stage was there. */
      home: (opts = {}) => current.host?.home(opts) === true
    },

    /**
     * Where the GM's controls stand (foundry/rail.mjs): by default a small Stage key on the stage opens them; another module
     * can give them a home of its own instead (the adventure's GM Book: a Stage key on its top row opens a drawer they stand in).
     */
    controls: {
      /** provider() -> an element (they stand in it), null (that home is shut: put away, no key on the stage) or undefined (the Stage key on the stage). Returns a function that takes it away. */
      setHome: (provider) => setControlsHome(provider),
      /** Ask the home again, now (it opened, shut or was drawn afresh). */
      refresh: () => refreshControls(),
      /** Show one section ("scene", "cast", "light", "chalk", "table", "more"); returns whether it showed. */
      open: (key) => current.host?.rail?.open(key) === true,
      /** What the keys show now: { attention, mode, open, keys }, or null with no stage on this GM's screen. */
      state: () => current.host?.rail?.state() ?? null
    },

    /**
     * The lighting desk (design/stagecraft/lighting.md): a look is a named lighting state, written relative to the
     * painting as painted. Playing one crossfades every screen from whatever is showing now, over the shared clock.
     */
    lights: {
      /** The looks every stage starts with, by id (core/looks.mjs). */
      builtIn: [...BUILT_IN_LOOK_IDS],
      /** A scene's own looks, over the built-in library: [{ id, label, look }]. */
      of: (scene) => authoredLooksOf(scene),
      /** The live cue now, or null (nothing has ever been played: the stage is simply "as painted"). */
      current: (scene) => lightCueOf(scene),
      /** Play a look: a crossfade from whatever is showing now. { fade } in seconds, 0 is a snap, 30-120s is a sneak. Resolves to whether it was written. (GM only.) */
      play: (scene, id, opts = {}) => playLook(scene, id, opts),
      /** Every light out, instantly unless told otherwise. (GM only.) */
      blackout: (scene, opts = {}) => blackout(scene, opts),
      /** Back to the painting as painted. (GM only.) */
      restore: (scene, opts = {}) => restore(scene, opts),
      /** Record the look showing right now under a name of its own, written into the scene's description (where a scene's author would have put it); recording the same name again replaces it. Resolves to whether it was written. (GM only.) */
      record: (scene, id, label, look) => recordLook(scene, id, label, look)
    },

    /**
     * Foundry's rolls thrown as dice on the stage (dice.md). Nothing is thrown until a chooser says so; the numbers are
     * always Foundry's (or the caller's), never the stage's own.
     */
    dice: {
      /** chooser(message) -> null (do not throw this roll) or { from?: cardId, mood?: one of moods }. The first that answers decides. Returns a function that takes it away. */
      setChooser: (fn) => setDiceChooser(fn),
      /** Show dice of your own on the stage on screen: { id, dice: [{ faces, result, kept? }], total?, from?, mood?, look?: "solid" | "ethereal" }. Resolves to whether they were thrown. */
      throw: (scene, spec) => throwDice(() => current.host, scene, spec),
      /** The kinds of die that can be thrown. */
      kinds: [...DIE_KINDS],
      /** The moods a card can show at a result. */
      moods: [...MOODS]
    },

    /** The lighting desk's own panel: other modules dock a strip of their own into it. */
    desk: {
      /** Add your own strip to the desk (the music desk's own, say): provider() -> an HTMLElement, or a promise of one, mounted every time the desk opens. Returns a function that takes it away. */
      addStrip: (provider) => registerDeskStrip(provider)
    },

    /**
     * Rooms mode (design/stagecraft/rooms.md): a building's floor plan over the darkened stage, the cards hidden, the people
     * as round tokens in the rooms they are in. Off until it may be shown (`on`). The caller keeps the plan's state, and
     * every screen is shown its own seat's view of it: nothing the table has not found is drawn for a player.
     */
    rooms: {
      /** Whether rooms mode may be shown. */
      on: () => roomsOn(),
      /**
       * Allow rooms mode on this screen (true), or withdraw it (false), as a calling module's own switch says. Withdrawn, a
       * plan that is up comes down. Returns whether rooms mode may be shown now.
       */
      allow: (on) => {
        allowRooms(on);
        if (!roomsOn()) current.host?.rooms?.hide();
        return roomsOn();
      },
      /** Show the plan on this screen: { plan, state, seat?, tokens?, picks?, words?, wash? } (wash: how dark the picture goes, 0 to 0.85). Returns whether it is shown. */
      show: (payload) => current.host?.roomsLayer?.show(payload) ?? false,
      /** The same plan with a new state, tokens or picks: what is new unfolds, a token that moved glides. */
      update: (payload) => current.host?.roomsLayer?.update(payload) ?? false,
      /** Take the plan away: the stage and its cards come back. */
      hide: () => current.host?.rooms?.hide() ?? false,
      /** The GM's key: the cards for a moment, under the plan (true), and hidden again (false). */
      peekCards: (on) => current.host?.rooms?.peek(on) ?? false,
      /**
       * What a calling module keeps over the open middle while a plan is up (its round prompt, the GM's desk): provider() ->
       * [{ x, y, w, h }] in window pixels. The plan is laid out clear of them, as of Foundry's chat box, and again when they
       * move. Returns a function that takes the provider away.
       */
      setObstacles: (provider) => registerObstacles(provider),
      /** Is a plan up on this screen? */
      showing: () => !!current.host?.rooms?.shown,
      /** The drawing as it stands on this screen (its report, tokens and picks), for checks; null when none is up. */
      drawn: () => (current.host?.rooms?.shown ? current.host.rooms.drawn() : null),
      /** The plan's rules, pure: where anybody can go, what a round's moves find, what each seat may see (core/rooms.mjs). */
      core: Object.freeze({ checkPlan, startState, targetsFor, publicTarget, resolveMoves, reveal: revealRooms, setWayState, setCondition, placeToken, setTokenHidden, setFocus, viewFor, landingOf, parseLanding, indexPlan, landingVisible })
    },

    /** The stage on screen now, or null: { stage, backend, dice } (dice: its dice, for checks and inspection). */
    stage: () => (current.host ? { stage: current.host.stage, backend: current.host.backend, dice: current.host.dice ?? null } : null),

    zoneKinds: [...ZONE_KINDS],
    chalkModes: [...CHALK_MODES],
    /** The emotes a card can show (its menu offers them all): what api.cards.setEmote takes. */
    emotes: [...EMOTE_ORDER],
    /** The tools in the chalk kit (chalk.md §5): what the `stagecraft.chalk` hook's `tool` can be. */
    chalkTools: [...TOOL_NAMES]
  };
}
