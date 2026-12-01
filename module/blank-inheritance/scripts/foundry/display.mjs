/**
 * The display, the Foundry half (core/display.mjs decides what it shows; this reads sf2e and acts). The deck's 1980s
 * glass panel where the hotbar was (Ingram, 2026-11-30, round two of the LCD design): the conditions on the character
 * as dashboard lamps, the focus, shield and Bulk gauges, keys that open sf2e's own sheet at a tab, and MODE, which
 * turns the glass to Foundry's own hotbar.
 *
 * Every number and every condition's name and rule is sf2e's: a lit lamp's from the condition item on the actor, an
 * unlit one's from sf2e's own ConditionManager. The hotbar is Foundry's real #hotbar, laid into the glass by
 * bi-foundry-bridge.css from the measures placeDisplayHotbar takes here, so its drag-and-drop, its right-click menu and
 * its pages all keep working.
 *
 * F1, F2 and F3 (phase 2b) are the hotbar's slots 41 to 43: pressed, they run their macro; empty, they open SET; a
 * drop on one is Foundry's own hotbar drop (sf2e's hotbarDrop first, which makes strike, item and effect macros).
 * SET, the second pusher, lists what an F key can do: the character's strikes (through sf2e's own hotbarDrop, as if
 * dragged from the sheet), the deck's actions (a macro that runs the action as the deck's Use key does), and the
 * person's macros. SET is this screen's state only: a reload ends it.
 */
import {
  bulkGauge, CONDITIONS, conditionLamps, displayModeFor, F_KEY_SLOTS, fKeys, focusGauge, GM_F_KEYS, gmLamps, lampIconSvg,
  legendModesFor, nextDisplayMode, partyRows, plainRule, rollsIn, setChoices, setPage, SHEET_KEYS, shieldGauge, trackRows
} from "../core/display.mjs";
import { actionListFor, actionRows } from "../core/deck-actions.mjs";
import { segmentSvg } from "../core/segments.mjs";
import { normalizeBookState } from "../core/book/state.mjs";
import { trackView } from "../core/book/tracks.mjs";
import { checkIsStale } from "../core/check-console.mjs";
import { actionRegistryFor, sf2eCondition } from "./rolls.mjs";
import { cardLights, checkRoster, currentCheck } from "./check-console.mjs";
import { onCommsChange, queueCountsHere } from "./comms.mjs";
import { deckWatcherFor } from "./watcher-lamp.mjs";
import { characterOf } from "./player-character.mjs";

const MODULE_ID = "blank-inheritance";
export const DISPLAY_MODE_SETTING = "deckDisplayMode";
/** PHOSPHOR (phase 4): each person's own switch, on their own screen, that turns the deck's liquid crystal green. */
export const PHOSPHOR_SETTING = "deckPhosphor";

/** The switch's whole effect: one class on the body, which re-points the liquid crystal's tokens (bi-tokens.css). */
function applyPhosphor(on) {
  document.body?.classList.toggle("bi-phosphor", Boolean(on));
}

/** SET while an F key is being programmed on this screen: { slot, page }, or null. */
let setting = null;
/** The tracks of the episode the table is in (foundry/book.mjs#storyTrackDefs), read once and again when the Book's
 *  state changes; their counts are read from that state at every draw. GM screens only. */
let trackDefs = [];

async function loadTrackDefs() {
  if (!game.user?.isGM) return;
  try {
    // imported when wanted: the Book is the GM's, and large
    const { storyTrackDefs } = await import("./book.mjs");
    trackDefs = await storyTrackDefs();
  } catch (err) {
    console.warn("Blank Inheritance | The deck could not read the Book's tracks:", err);
    trackDefs = [];
  }
  redrawDisplay();
}
/** The F keys' macros as last drawn, so a hotbar render redraws the display only when they changed. */
let drawnKeys = "";

function redrawDisplay() {
  foundry.applications.instances.get("bi-command-bar")?.render({ parts: ["display"] });
}

/** This person's hotbar slots 41 to 43, as [{ slot, macro }] (User#getHotbarMacros, page 5). */
function fKeySlots() {
  return (game.user?.getHotbarMacros?.(5) ?? []).filter((s) => F_KEY_SLOTS.includes(s.slot));
}

const keysSignature = () => fKeySlots().map((s) => `${s.slot}:${s.macro?.id ?? ""}:${s.macro?.name ?? ""}`).join("|");

/** The display's face is each person's own choice on their own screen (client scope), CHAR or MACRO. */
export function registerDisplay() {
  game.settings.register(MODULE_ID, DISPLAY_MODE_SETTING, {
    scope: "client",
    config: false,
    type: String,
    default: "char",
    onChange: () => foundry.applications.instances.get("bi-command-bar")?.render()
  });
  game.settings.register(MODULE_ID, PHOSPHOR_SETTING, {
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: (on) => {
      applyPhosphor(on);
      redrawDisplay();
    }
  });
  applyPhosphor(game.settings.get(MODULE_ID, PHOSPHOR_SETTING));
  // {{biLamp name}}: a condition lamp's picture (core/display.mjs#LAMP_ICONS, our own polygons, never user text).
  const { Handlebars: HB } = globalThis;
  HB?.registerHelper("biLamp", (name) => new HB.SafeString(lampIconSvg(typeof name === "string" ? name : "")));
  // Every render of Foundry's hotbar: dressed for the glass (dressHotbar). And an F key changed: User#
  // assignHotbarMacro updates without hooks, but Foundry redraws its own hotbar on every change to it (User#_onUpdate),
  // so that redraw is the signal; a macro renamed or deleted under a key is the other.
  Hooks.on("renderHotbar", (app, element) => {
    dressHotbar(element ?? app?.element);
    if (keysSignature() !== drawnKeys) redrawDisplay();
  });
  const onMacro = (macro) => {
    if (fKeySlots().some((s) => s.macro?.id === macro?.id) || drawnKeys.includes(`:${macro?.id}:`)) redrawDisplay();
  };
  Hooks.on("updateMacro", onMacro);
  Hooks.on("deleteMacro", onMacro);
  // the GM's faces and lamps (phase 5) follow the Book's tracks, the open check and the comms queue
  const onSetting = (doc) => {
    if (!game.user?.isGM) return;
    if (doc?.key === `${MODULE_ID}.bookState`) loadTrackDefs();
    else if (doc?.key === `${MODULE_ID}.checkConsole`) redrawDisplay();
  };
  Hooks.on("updateSetting", onSetting);
  Hooks.on("createSetting", onSetting);
  Hooks.once("ready", () => {
    dressHotbar(ui.hotbar?.element);
    if (!game.user?.isGM) return;
    loadTrackDefs();
    onCommsChange(() => redrawDisplay());
  });
}

/** The open check, unless it was left standing past an evening (core/check-console.mjs#checkIsStale). */
function liveCheck() {
  const session = currentCheck();
  return session && !checkIsStale(session, Date.now()) ? session : null;
}

/** A track's tooltip: its full name and count, its rival, and its next payoff. Escaped: it is shown as HTML. */
function trackTooltip(row) {
  const esc = foundry.utils.escapeHTML;
  const against = row.against ? `<br>${esc(game.i18n.format("BLANKINHERITANCE.Display.TrackAgainst", { name: row.against.name ?? "", value: row.against.value }))}` : "";
  const next = row.next != null ? `<br>${esc(game.i18n.format("BLANKINHERITANCE.Display.TrackNext", { at: row.next }))}${row.nextText ? ` ${esc(row.nextText)}` : ""}` : "";
  return `<strong>${esc(row.name)} ${row.value}</strong>${against}${next}`;
}

/**
 * The GM's faces (phase 5, round two of the LCD design as she chose it): TRACK, the episode's tracks as bars and the
 * check in progress; PARTY, the lit lamps on each character at the table; and the four lamp keys that light by
 * themselves (COMMS, WATCHER, ROLLS, TRACKS).
 */
function gmFaces() {
  let state = null;
  try { state = normalizeBookState(game.settings.get(MODULE_ID, "bookState")); } catch { state = null; }
  const tracks = trackRows(state ? trackDefs.map((d) => ({ ...trackView(state, d), thresholds: d.thresholds ?? [] })) : [])
    .map((row) => ({ ...row, tooltip: trackTooltip(row) }));
  const session = liveCheck();
  const rolls = rollsIn(session ? cardLights(session) : []);
  const members = checkRoster().map((id) => characterOf(game.users.get(id))).filter(Boolean)
    .map((actor) => ({ id: actor.id, name: actor.name, conditions: conditionsOf(actor) }));
  const esc = foundry.utils.escapeHTML;
  const party = partyRows(members).map((row) => ({
    ...row,
    tooltip: `<strong>${esc(row.name)}</strong>${row.clear ? `<br>${esc(game.i18n.localize("BLANKINHERITANCE.Display.PartyClear"))}` : ""}`,
    lamps: row.lamps.map((lamp) => ({ ...lamp, tooltip: lampTooltip(lamp) })),
    moreLabel: row.more ? `+${row.more}` : null
  }));
  const queue = queueCountsHere();
  const lamps = gmLamps({ queue: queue.waiting + queue.replying, watcher: Boolean(deckWatcherFor()?.lit), rolls, tracksNear: tracks.some((t) => t.near) })
    .map((lamp) => ({ ...lamp, text: game.i18n.localize(LAMP_KEYS[lamp.id][0]), tip: game.i18n.localize(LAMP_KEYS[lamp.id][1]) }));
  return { tracks, rolls, rollsLabel: rolls?.label ?? "--", party, lamps };
}

/** The lamp keys' names and tips, each named in full (the architecture test reads literal keys). */
const LAMP_KEYS = Object.freeze({
  comms: ["BLANKINHERITANCE.Display.LampComms", "BLANKINHERITANCE.Display.LampCommsTip"],
  watcher: ["BLANKINHERITANCE.Display.LampWatcher", "BLANKINHERITANCE.Display.LampWatcherTip"],
  rolls: ["BLANKINHERITANCE.Display.LampRolls", "BLANKINHERITANCE.Display.LampRollsTip"],
  tracks: ["BLANKINHERITANCE.Display.LampTracks", "BLANKINHERITANCE.Display.LampTracksTip"]
});

/** The conditions on an actor, as core/display.mjs#conditionLamps reads them: sf2e's own names, values and rules. */
function conditionsOf(actor) {
  const conditions = (actor?.conditions?.active ?? []).map((c) => ({
    slug: c.slug,
    name: c.name,
    value: Number(c.system?.value?.value ?? c.value ?? NaN),
    damageType: c.system?.persistent?.damageType ?? null,
    rule: plainRule(c.description ?? c.system?.description?.value ?? "")
  }));
  // sf2e makes some of its own conditions effect items (found live 2026-11-30: Suppressed, from its conditions
  // compendium, is type "effect"), which actor.conditions never lists: read those whose slug is one of the lamps.
  const seen = new Set(conditions.map((c) => c.slug));
  const effects = (actor?.itemTypes?.effect ?? [])
    .filter((e) => CONDITIONS[e.slug] && !seen.has(e.slug))
    .map((e) => ({ slug: e.slug, name: e.name, value: Number(e.system?.badge?.value ?? NaN), damageType: null, rule: plainRule(e.description ?? e.system?.description?.value ?? "") }));
  return [...conditions, ...effects];
}

/** An unlit lamp's name and rule, from sf2e's own condition (foundry/rolls.mjs#sf2eCondition), or nothing. */
function unlitCondition(slug) {
  const c = sf2eCondition(slug);
  return c ? { name: c.name, rule: plainRule(c.description ?? c.system?.description?.value ?? "") } : null;
}

/** The tooltip a hand on a lamp shows: the full name (and value), then the rule. Escaped: it is shown as HTML. */
function lampTooltip(lamp) {
  const esc = foundry.utils.escapeHTML;
  const known = lamp.lit ? lamp : lamp.slug ? { ...lamp, ...unlitCondition(lamp.slug) } : null;
  if (!known?.name) return lamp.wild ? esc(game.i18n.localize("BLANKINHERITANCE.Display.OtherTip")) : null;
  // sf2e names a valued condition with its value ("Frightened 2"); add it only where the name does not already say it
  const name = String(known.name).trim();
  const value = lamp.value && !name.endsWith(String(lamp.value)) ? ` ${lamp.value}` : "";
  const head = `<strong>${esc(name)}${value}</strong>`;
  const more = lamp.more ? `<br><em>${esc(game.i18n.format("BLANKINHERITANCE.Display.MoreTip", { n: lamp.more }))}</em>` : "";
  return `${head}${known.rule ? `<br>${esc(known.rule)}` : ""}${more}`;
}

/**
 * SET's choices for this subject: its strikes, named as sf2e names their macros ("Strike: Pistol"), so that the key
 * shows the same name once it is set; the deck's actions for this scene (the ACTION selector's own list, theatre or
 * fight); and the person's own macros (a GM's: those they made).
 */
function choicesFor(actor, { deckMode, slot } = {}) {
  const strikes = (actor?.system?.actions ?? [])
    .map((a, index) => ({ a, index }))
    .filter(({ a }) => a?.label && a.visible !== false)
    .map(({ a, index }) => ({ index, label: `${game.i18n.localize(a.type === "strike" ? "PF2E.WeaponStrikeLabel" : a.attackRollType ?? "")}: ${a.label}` }));
  const listed = actionListFor(deckMode);
  const actions = actor ? actionRows(deckMode, actionRegistryFor(actor, listed.map((a) => a.slug))) : [];
  const macros = (game.macros?.contents ?? [])
    .filter((m) => m.isOwner && (!game.user.isGM || m.author?.id === game.user.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((m) => ({ id: m.id, name: m.name }));
  const held = fKeySlots().find((s) => s.slot === slot)?.macro;
  return setChoices({ strikes, actions, macros, canClear: Boolean(held), clearLabel: game.i18n.localize("BLANKINHERITANCE.Display.Clear") });
}

/** What the display shows for this seat and subject (the deck's actor: a player's character, or the GM's token). */
export function deckDisplayFor(actor, { seat, deckMode = "theatre" } = {}) {
  const gm = seat === "director";
  const stored = game.settings.get(MODULE_ID, DISPLAY_MODE_SETTING);
  const mode = setting ? "set" : displayModeFor({ seat, stored });
  const sys = actor?.system ?? {};
  const bulk = actor?.inventory?.bulk ?? null;
  const slots = fKeySlots();
  drawnKeys = keysSignature();
  const keys = fKeys(slots.map((s) => ({ slot: s.slot, macro: s.macro ? { id: s.macro.id, name: s.macro.name } : null })), { setting: setting?.slot ?? null })
    .map((key) => {
      const tip = key.empty
        ? game.i18n.format("BLANKINHERITANCE.Display.FKeyEmptyTip", { key: key.tag })
        : game.i18n.format("BLANKINHERITANCE.Display.FKeyTip", { key: key.tag, name: key.full });
      return { ...key, tip };
    });
  let set = null;
  if (setting) {
    const page = setPage(choicesFor(actor, { deckMode, slot: setting.slot }), setting.page);
    setting = { ...setting, page: page.page };
    const tag = keys.find((k) => k.slot === setting.slot)?.tag ?? "F1";
    set = { ...page, head: `SET ${tag}`, pageLabel: `${page.page + 1}/${page.pages}`, first: page.page === 0, last: page.page >= page.pages - 1 };
  }
  const faces = gm ? gmFaces() : null;
  return {
    mode,
    seat: gm ? "director" : "player",
    modeTip: game.i18n.localize(gm ? "BLANKINHERITANCE.Display.ModeTipGm" : "BLANKINHERITANCE.Display.ModeTip"),
    isChar: mode === "char",
    isSet: mode === "set",
    isTrack: mode === "track",
    isParty: mode === "party",
    hasSubject: Boolean(actor),
    lamps: gm ? [] : conditionLamps(conditionsOf(actor)).map((lamp) => ({ ...lamp, tooltip: lampTooltip(lamp), moreLabel: lamp.more ? `+${lamp.more}` : null })),
    focus: gm ? null : focusGauge(sys.resources?.focus),
    shield: gm ? null : shieldGauge(sys.attributes?.shield),
    bulk: !gm && bulk ? bulkGauge({ value: bulk.value?.normal ?? 0, encumberedAfter: bulk.encumberedAfter, max: bulk.max }) : null,
    // the GM's keys under the glass are the four lamps and two F keys, as drawn; a player's the five sheet keys and three
    sheetKeys: gm ? [] : SHEET_KEYS.map((key) => ({ ...key, label: game.i18n.localize(key.labelKey) })),
    lampKeys: faces?.lamps ?? [],
    fKeys: gm ? keys.slice(0, GM_F_KEYS) : keys,
    tracks: faces?.tracks ?? [],
    rolls: faces?.rolls ?? null,
    rollsLabel: faces?.rollsLabel ?? "--",
    party: faces?.party ?? [],
    set,
    phosphor: Boolean(game.settings.get(MODULE_ID, PHOSPHOR_SETTING)),
    modes: legendModesFor(gm ? "director" : "player").map((id) => ({ id, label: id.toUpperCase(), on: id === mode }))
  };
}

/** MODE: turn the glass to the seat's next face (the setting's onChange re-renders the deck); in SET, back out of it. */
export async function toggleDisplayMode() {
  if (setting) {
    setting = null;
    redrawDisplay();
    return;
  }
  const seat = game.user?.isGM ? "director" : "player";
  const now = displayModeFor({ seat, stored: game.settings.get(MODULE_ID, DISPLAY_MODE_SETTING) });
  await game.settings.set(MODULE_ID, DISPLAY_MODE_SETTING, nextDisplayMode(seat, now));
}

/** A face chosen straight away (the GM's TRACKS lamp key opens TRACK). */
export async function showDisplayFace(mode) {
  setting = null;
  await game.settings.set(MODULE_ID, DISPLAY_MODE_SETTING, mode);
  redrawDisplay();
}

/** ROLLS: the open check's window, if a check is open (the key says so otherwise, never a dead key). */
export function rollsOpen() {
  return Boolean(liveCheck());
}

/** PHOSPHOR: the liquid crystal green, or back (the setting's onChange does the rest). */
export async function togglePhosphor() {
  await game.settings.set(MODULE_ID, PHOSPHOR_SETTING, !game.settings.get(MODULE_ID, PHOSPHOR_SETTING));
}

/** SET, the second pusher: program the first free F key (or F1), or back out. */
export function toggleSet() {
  setting = setting ? null : { slot: fKeySlots().find((s) => !s.macro)?.slot ?? F_KEY_SLOTS[0], page: 0 };
  redrawDisplay();
}

/** SET's ▲ and ▼: another page of choices (held inside the list when drawn). */
export function pageSet(direction) {
  if (!setting) return;
  setting = { ...setting, page: setting.page + Math.sign(Number(direction) || 0) };
  redrawDisplay();
}

/** An F key: in SET, choose it as the one being programmed; otherwise run its macro, or open SET for it if empty. */
export async function pressFKey(slot) {
  const at = Number(slot);
  if (!F_KEY_SLOTS.includes(at)) return;
  const macro = fKeySlots().find((s) => s.slot === at)?.macro;
  if (setting || !macro) {
    setting = { slot: at, page: 0 };
    redrawDisplay();
    return;
  }
  await macro.execute();
}

/** The command an F key's deck action runs: the module's own API, as the deck's Use key runs it (rolls.mjs). */
export function deckActionCommand(slug, variant = null) {
  const args = [JSON.stringify(String(slug))];
  if (variant) args.push(JSON.stringify(String(variant)));
  return `await game.modules.get("${MODULE_ID}")?.api?.useDeckAction?.(${args.join(", ")});`;
}

/** A deck action on an F key: its macro (one already made the same way is used again, as sf2e does for strikes). */
async function assignDeckAction(choice, slot, actor) {
  const command = deckActionCommand(choice.slug, choice.variant);
  const img = actionRegistryFor(actor, [choice.slug])[choice.slug]?.img ?? "icons/svg/dice-target.svg";
  const Macro = getDocumentClass("Macro");
  const macro = game.macros.find((m) => m.name === choice.label && m.command === command && m.isOwner)
    ?? await Macro.create({ name: choice.label, type: "script", img, command, flags: { [MODULE_ID]: { deckAction: true } } }, { renderSheet: false });
  if (macro) await game.user.assignHotbarMacro(macro, slot);
}

/** SET: a choice made. The key takes it and the glass goes back to the face it showed before. */
export async function chooseForFKey(key, actor, { deckMode = "theatre" } = {}) {
  if (!setting) return;
  const slot = setting.slot;
  const choice = choicesFor(actor, { deckMode, slot }).find((c) => c.key === key);
  if (!choice) return;
  setting = null;
  try {
    if (choice.kind === "clear") await game.user.assignHotbarMacro(null, slot);
    else if (choice.kind === "macro") {
      const macro = game.macros.get(choice.id);
      if (macro) await game.user.assignHotbarMacro(macro, slot);
    } else if (choice.kind === "strike" && actor) {
      // sf2e's own hotbarDrop, as if the strike were dragged from the sheet's Actions tab onto the slot
      Hooks.call("hotbarDrop", ui.hotbar, { type: "Action", index: choice.index, actorUUID: actor.uuid }, slot);
    } else if (choice.kind === "action" && actor) await assignDeckAction(choice, slot, actor);
  } catch (err) {
    console.error("Blank Inheritance | Could not set the F key:", err);
    ui.notifications?.warn(err?.message ?? String(err));
  } finally {
    redrawDisplay();
  }
}

/**
 * Something dropped on an F key: exactly what Foundry's hotbar does with a drop on a slot (Hotbar#onDragDrop, v14):
 * the hotbarDrop hook first (sf2e makes its strike, item and effect macros there), then a Macro as it is, a RollTable
 * as a draw, any other document as a macro that toggles its sheet. Dragged from a hotbar slot, the two swap.
 */
export async function dropOnFKey(event, slot) {
  event.preventDefault();
  const at = Number(slot);
  if (!F_KEY_SLOTS.includes(at)) return;
  const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
  setting = null;
  if (Hooks.call("hotbarDrop", ui.hotbar, data, at) === false) return;
  if (ui.hotbar?.locked) return;
  const cls = getDocumentClass(data?.type);
  const doc = await cls?.fromDropData?.(data);
  if (!doc) return;
  let macro;
  if (data.type === "Macro") macro = game.macros.has(doc.id) ? doc : await cls.create(doc.toObject());
  else if (data.type === "RollTable") macro = await ui.hotbar._createRollTableRollMacro(doc);
  else macro = await ui.hotbar._createDocumentSheetToggle(doc);
  if (macro) await game.user.assignHotbarMacro(macro, at, { fromSlot: data.slot });
}

/** The F keys take drops (each render draws new keys, so each is wired once). */
export function wireFKeyDrops(root) {
  for (const key of root?.querySelectorAll?.(".bi-display__fkey") ?? []) {
    if (key.dataset.dropReady) continue;
    key.dataset.dropReady = "1";
    key.addEventListener("dragover", (event) => {
      event.preventDefault();
      key.classList.add("is-drop");
    });
    key.addEventListener("dragleave", () => key.classList.remove("is-drop"));
    key.addEventListener("drop", (event) => {
      key.classList.remove("is-drop");
      dropOnFKey(event, key.dataset.slot);
    });
  }
}

/**
 * A sheet key: open the actor's sf2e sheet at its tab (CharacterSheetPF2e#openTab, sf2e's own). With no character the
 * key says why, as the deck's SHEET key does (2026-11-30: never a dead key).
 */
export function openSheetAt(actor, tab) {
  const sheet = actor?.sheet;
  if (!sheet) {
    ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Deck.NoCharacterSheet"));
    return;
  }
  if (sheet.rendered) {
    sheet.bringToFront?.();
    sheet.openTab?.(tab);
    return;
  }
  const id = Hooks.on("renderActorSheet", (app) => {
    if (app !== sheet) return;
    Hooks.off("renderActorSheet", id);
    app.openTab?.(tab);
  });
  sheet.render(true);
}

const PLACE_VARS = ["--bi-display-x", "--bi-display-y", "--bi-display-w", "--bi-display-h", "--bi-display-scale"];

/**
 * Measure the display's glass on screen, and the deck's scale there, for bi-foundry-bridge.css to lay Foundry's
 * #hotbar into it (the deck scales; #hotbar lives outside it, a child of #interface, so the bridge sizes each of its
 * keys in the glass's own authored pixels times that scale). With no display mounted the measures go.
 */
export function placeDisplayHotbar() {
  const style = document.body.style;
  const win = document.querySelector("#bi-command-bar .bi-display__window");
  const box = win?.closest(".bi-display")?.getBoundingClientRect();
  if (!win || !box || !box.width) {
    for (const prop of PLACE_VARS) style.removeProperty(prop);
    return;
  }
  const r = win.getBoundingClientRect();
  style.setProperty("--bi-display-x", `${r.left}px`);
  style.setProperty("--bi-display-y", `${r.top}px`);
  style.setProperty("--bi-display-w", `${r.width}px`);
  style.setProperty("--bi-display-h", `${r.height}px`);
  // offsetWidth is the glass's authored width, untouched by the deck's transform
  style.setProperty("--bi-display-scale", String(win.offsetWidth ? r.width / win.offsetWidth : 1));
}

/**
 * Foundry's hotbar dressed for the glass (round three, her note of 30 Nov: "notice that each hotbar item has a number
 * at the top corner but you don't change the size and style of it"). Its numbers, and its page number, in the glass's
 * own segment digits; and its own keys' tooltips rising above them, as its slots' do, rather than out across the case
 * (Foundry points the left keys' left and the right keys' right). Foundry draws its whole bar again on each page turn
 * or macro change, so this runs after every render of it. The text stays, and the segments come in a span of our own
 * (.bi-hotkey), hidden by bi-components.css and shown by bi-foundry-bridge.css in the glass alone: with the theme off,
 * Foundry's own numbers stand as they were.
 * @param {HTMLElement} [element]   the hotbar's element
 */
export function dressHotbar(element) {
  if (!element?.querySelectorAll) return;
  for (const el of element.querySelectorAll("#action-bar .slot .key, .hotbar-page-number")) {
    const text = el.textContent.trim();
    if (!text || el.querySelector(".bi-hotkey")) continue;
    el.insertAdjacentHTML("beforeend", `<span class="bi-hotkey" aria-hidden="true">${segmentSvg(text)}</span>`);
  }
  for (const side of element.querySelectorAll(".hotbar-controls")) side.dataset.tooltipDirection = "UP";
}
