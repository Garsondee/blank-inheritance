/**
 * The deck — the Foundry-touching half (design/visual-identity.md, "The deck").
 *
 * Three jobs, all thin:
 *   1. BUILD each module's face from live Foundry data, handing everything
 *      that is arithmetic or layout to core/ (deck-layout.mjs, vu-meter.mjs,
 *      orb-readout.mjs, day-ring.mjs).
 *   2. FIT the panel to the window: measure the sidebar (the one piece of
 *      Foundry furniture that runs the full height of the screen), run
 *      core/deck-layout.mjs#deckFit, and write the answer to CSS custom
 *      properties on <body> (bi-foundry-bridge.css reads them).
 *   3. KEEP THE CENTRAL INSTRUMENT ALIVE between renders: the hover preview,
 *      the last roll's readout, and the needle's sweep are all imperative, so
 *      a hand moving across thirty keys never costs thirty Handlebars renders.
 */

import {
  askTheTable,
  dialPoint,
  lampPositions,
  lampRow,
  loreDisplayName,
  deckFitBesideChat,
  selectorOptions,
  selectorState,
  splitChecks,
  variantShort
} from "../core/deck-layout.mjs";
import { valueToDeg, vuFace } from "../core/vu-meter.mjs";
import { ORB_ROLL_HOLD_MS, orbMode, rollFromMessage, rollSummary } from "../core/orb-readout.mjs";
import { checkContext, rollSlug } from "../core/roll-echo.mjs";
import { actionCostOf, spendPips, spendsNow } from "../core/action-spend.mjs";
import {
  ACTION_GLYPHS,
  DETENT_RADIUS,
  ORB_ANNUNCIATORS,
  ORB_BEZEL,
  ORB_FACE,
  ORB_FACE_TYPE,
  QUARTER_GLYPHS
} from "../core/orb-geometry.mjs";
import { dayLabelKey, quarterAt, quarterIndex, ringFlare, ringNotches, ringSlices, ringState } from "../core/day-ring.mjs";
import { actionListFor, actionRows } from "../core/deck-actions.mjs";
import { initiativeKeyState, turnCaptionName, turnKeyState } from "../core/deck-combat.mjs";
import { isPlayerOwned } from "../core/ownership.mjs";
import { buildCheckGroups, FALLBACK_SKILL_SLUGS, SAVE_SLUGS } from "../core/skills.mjs";
import { formatLogEntriesForDisplay } from "../core/phone.mjs";
import { sheetOverview, sheetSkillGroups, sheetStrikes } from "./sheet-data.mjs";
import { actionRegistryFor, initiativeMod, tableSeesResults } from "./rolls.mjs";
import { currentMoment, segmentContext } from "./campaign-state.mjs";
import { currentEntries, localClock } from "./session-log.mjs";
import { directorState } from "./audio-director.mjs";
import { leftDrawerEdge } from "./drawer-edge.mjs";
import { fixedNumber, segmentSvg } from "../core/segments.mjs";
import { SAVE_ROLL_HOLD_MS, saveRollReadout, saveWindow, saveWindowShapes } from "../core/save-windows.mjs";
import { placeDisplayHotbar } from "./display.mjs";
import { DOSSIER_TAGS } from "../core/display.mjs";
import { drumsFor } from "../core/teleprinter.mjs";

const MODULE_ID = "blank-inheritance";
/** The four save windows' places and outlines on the spine: fixed geometry, worked out once. */
const SAVE_WINDOW_SHAPES = saveWindowShapes();

// The deck's segment displays (core/segments.mjs, 2026-11-30): {{biSeg text}} draws seven segments, {{biSeg text
// "fourteen"}} fourteen. The markup is built from our own polygons, never from what a user typed, so it is safe as-is.
// Foundry's Handlebars is a global; a test that loads this file without Foundry has none, and needs no helper.
const { Handlebars: HB } = globalThis;
HB?.registerHelper("biSeg", (text, kind) => new HB.SafeString(segmentSvg(text ?? "", { kind: typeof kind === "string" ? kind : "seven" })));
// {{biNum modifier}}: a modifier on a display built for its sign and two digits (core/segments.mjs#fixedNumber).
HB?.registerHelper("biNum", (text) => new HB.SafeString(segmentSvg(fixedNumber(String(text ?? "")), { label: String(text ?? "") })));

/* ---------------------------------------------------------------------- */
/*  Module faces                                                           */
/* ---------------------------------------------------------------------- */

/**
 * Both key banks, the defences and the lores, cut once per render.
 *
 * `ask` is the Director's seat with nothing selected: the same keys in the
 * same places, asking the table instead of rolling (core/deck-layout.mjs#
 * askTheTable). A player's deck never asks — with no character it has
 * nothing to roll and says so.
 */
export function deckChecksFor(actor, { ask = false } = {}) {
  if (actor) return splitChecks(sheetSkillGroups(actor));
  if (!ask) return splitChecks([]);
  const groups = buildCheckGroups({
    skills: FALLBACK_SKILL_SLUGS.map((slug) => ({ slug })),
    saves: SAVE_SLUGS.map((slug) => ({ slug })),
    hasPerception: true
  });
  return { ...splitChecks(askTheTable(groups)), lores: [] };
}

/** Each attribute's name, for a key's hover line ("Trained · Wisdom"). Literal keys, so the language test sees them. */
const ATTRIBUTE_NAME_KEYS = Object.freeze({
  str: "BLANKINHERITANCE.Deck.AttrStr",
  dex: "BLANKINHERITANCE.Deck.AttrDex",
  con: "BLANKINHERITANCE.Deck.AttrCon",
  int: "BLANKINHERITANCE.Deck.AttrInt",
  wis: "BLANKINHERITANCE.Deck.AttrWis",
  cha: "BLANKINHERITANCE.Deck.AttrCha"
});

/** An attribute's name in the table's language, or null. */
export function attributeName(attribute) {
  const key = ATTRIBUTE_NAME_KEYS[attribute];
  return key ? game.i18n.localize(key) : null;
}

/**
 * One key bank as its template draws it: its columns of keys, grouped by attribute (core/deck-layout.mjs#splitChecks,
 * 2026-11-30), each key tinted by the attribute it adds and saying so on hover ("Trained · Wisdom", D063).
 */
export function deckBankFor(checks, side) {
  const shape = (key) => (!key || key.ask ? key : { ...key, previewSub: [key.rankLabel, attributeName(key.attribute)].filter(Boolean).join(" · ") });
  // "both" (round four, 1 Dec 2026: "Merge the two skills panels"): the left half's columns, then the right half's
  const halves = side === "both" ? ["left", "right"] : [side];
  const columns = halves.flatMap((half) => checks?.[half]?.columns ?? []).map((column) => ({ ...column, keys: column.keys.map(shape) }));
  const keys = columns.flatMap((column) => column.keys);
  // Nothing to read at all (a player with no character yet): the bank says so instead of drawing an empty plate.
  return { side, columns, keys, empty: keys.length === 0 };
}

/** Focus, and the dying/wounded track — read the same way sheet-data reads everything else. */
function vitalsFor(actor) {
  const sys = actor?.system ?? {};
  const dying = sys.attributes?.dying ?? null;
  const wounded = sys.attributes?.wounded ?? null;
  const focus = sys.resources?.focus ?? null;
  return {
    dying: { value: Number(dying?.value ?? 0), max: Number(dying?.max ?? 4) || 4 },
    wounded: Number(wounded?.value ?? 0),
    focus: focus && Number(focus.max) > 0 ? { value: Number(focus.value ?? 0), max: Number(focus.max) } : null
  };
}

export function deckIdentFor(actor) {
  if (!actor) return null;
  const overview = sheetOverview(actor);
  const { identity, defenses, resources, conditions } = overview;
  const hero = resources.find((r) => r.id === "hero-points");
  const vitals = vitalsFor(actor);
  const level = identity.level != null ? game.i18n.format("BLANKINHERITANCE.Deck.LevelN", { level: identity.level }) : null;
  const kind = [identity.ancestryName, identity.className].filter(Boolean).join(" ");
  const otherSpeeds = defenses.speed.otherSpeeds.map((s) => `${s.label} ${s.value}`).join(" · ");
  const perception = actor.system?.perception;
  return {
    name: identity.name,
    img: identity.img,
    line: [kind, level].filter(Boolean).join(" · "),
    ac: defenses.ac.value,
    acBreakdown: defenses.ac.breakdown,
    speed: defenses.speed.value,
    speedSub: otherSpeeds || game.i18n.localize("BLANKINHERITANCE.Deck.LandSpeed"),
    perceptionDc: Number.isFinite(perception?.dc) ? perception.dc : null,
    hero: hero ? lampRow(hero.value, hero.max) : [],
    heroLabel: hero ? `${hero.value}/${hero.max}` : "—",
    focus: vitals.focus ? lampRow(vitals.focus.value, vitals.focus.max) : [],
    focusLabel: vitals.focus ? `${vitals.focus.value}/${vitals.focus.max}` : null,
    wounded: vitals.wounded,
    // Two tags and a count (2026-11-30): at the deck's one type, 14px, a third tag left the count no room on the
    // dossier's one line, and the line hid it (and the fourth tag). The display's lamps show every condition.
    conditions: conditions.slice(0, DOSSIER_TAGS),
    moreConditions: Math.max(0, conditions.length - DOSSIER_TAGS),
    // Whether the Spells pill has anything to open to. Every PC carries an
    // empty Rituals entry (project_v2_console), so a bare entry count lies.
    hasSpells: (actor.spellcasting?.contents ?? []).some((entry) => (entry.spells?.size ?? entry.spells?.contents?.length ?? 0) > 0)
  };
}

/**
 * The live encounter as the flank keys and the board need it — read once.
 * `isMyTurn` means the current combatant is one this user owns, which is
 * exactly Foundry's own test for whether they may end the turn.
 */
function combatFacts(actor) {
  const combat = game.combat ?? null;
  const combatant = actor ? combat?.combatants?.find((c) => c.actor?.id === actor.id) ?? null : null;
  return {
    combat,
    hasCombat: !!combat,
    started: !!combat?.started,
    isMyTurn: !!combat?.started && !!combat?.combatant?.isOwner && !game.user?.isGM,
    rolled: Number.isFinite(combatant?.initiative),
    inCombat: !!combatant
  };
}

/**
 * The previous needle angle per subject, so a re-render starts the needle
 * where it last rested and sweeps to the new reading instead of teleporting.
 */
const needleMemory = new Map();

/** Client-side action pips, per combat and creature. Reset when that creature's turn starts. */
const actionPips = new Map();
const actionKey = (actor) => `${game.combat?.id ?? "none"}:${actor?.id ?? "none"}`;

export function actionPipsFor(actor) {
  return actionPips.get(actionKey(actor)) ?? [false, false, false, false];
}

export function toggleActionPip(actor, index) {
  if (!actor || !(index >= 0 && index < 4)) return;
  const next = [...actionPipsFor(actor)];
  next[index] = !next[index];
  actionPips.set(actionKey(actor), next);
}

/**
 * A chat card spends the pips it cost (core/action-spend.mjs; Ingram, 2026-11-26: link sf2e and the deck): a strike
 * one action, an action, feat or spell its own sf2e actionCost, on the creature's own turn; a reaction on any turn.
 * Every client reads the same message, so every bezel agrees. Returns whether anything changed.
 */
export function spendActionsFor(message) {
  const combat = game.combat;
  const actorId = message?.speaker?.actor;
  if (!combat?.started || !actorId) return false;
  const context = message.flags?.sf2e?.context ?? message.flags?.pf2e?.context ?? null;
  let itemCost = null;
  try {
    itemCost = message.item?.actionCost ?? null;
  } catch {
    itemCost = null;
  }
  const cost = actionCostOf({ contextType: context?.type ?? null, itemCost });
  if (!spendsNow(cost, { started: true, isTheirTurn: combat.combatant?.actor?.id === actorId })) return false;
  const actor = game.actors?.get(actorId) ?? { id: actorId };
  const before = actionPipsFor(actor);
  const after = spendPips(before, cost);
  if (after.every((v, i) => v === before[i])) return false;
  actionPips.set(actionKey(actor), after);
  return true;
}

/** Every pip back to available — called when a combatant's turn begins. */
export function resetActionPips(actor) {
  if (actor) actionPips.delete(actionKey(actor));
}

/** The current combatant's name if THIS viewer may know it, else null (core/deck-combat.mjs#turnCaptionName). */
function turnNameForViewer(combat) {
  const current = combat?.started ? combat.combatant : null;
  return turnCaptionName({
    isGM: !!game.user?.isGM,
    started: !!current,
    name: current?.name ?? null,
    hidden: !!current?.hidden,
    playersCanSeeName: typeof current?.playersCanSeeName === "boolean" ? current.playersCanSeeName : null,
    // A combatant's actor is a token's synthetic one when the token is unlinked, and asking
    // that actor about players can recurse forever (core/ownership.mjs), on every client.
    hasPlayerOwner: isPlayerOwned(current?.actor)
  });
}

function glyphPoint(midDeg) {
  // Bezel arcs are cut at size 98 and drawn offset by 1, so their centre is
  // the 100-unit viewBox centre; glyphs are placed about that same centre.
  const p = dialPoint(midDeg, ORB_BEZEL.glyphRadius, 100);
  return { labelX: p.x, labelY: p.y };
}

function bezelFor(actor, { mode, canAdvance }) {
  const geometry = { size: ORB_BEZEL.size, thickness: ORB_BEZEL.thickness, gapDeg: ORB_BEZEL.gapDeg };
  const common = { offset: ORB_BEZEL.offset, glyphSize: ORB_BEZEL.glyphSize, glyphBackingRadius: ORB_BEZEL.glyphBackingRadius };

  if (mode !== "theatre") {
    const spent = actionPipsFor(actor);
    const slices = ringSlices(geometry).map((slice, i) => ({
      d: slice.d,
      index: i,
      state: spent[i] ? "past" : "current",
      glyph: ACTION_GLYPHS[i],
      ...glyphPoint(slice.midDeg)
    }));
    // Whose turn it is, beside the round: the one fact every seat at the table wants at the top of the instrument in a
    // fight, in the dial's date window (engraved round the collar until round three, 2026-11-30: "an engraving area not
    // a display area"). Law 11: a player's never names a hidden combatant, or one whose name the table has not been
    // shown (sf2e's own playersCanSeeName).
    const roundLine = [
      game.i18n.format("BLANKINHERITANCE.Deck.RoundN", { round: game.combat?.round ?? 0 }),
      turnNameForViewer(game.combat)
    ].filter(Boolean).join(" · ");
    return {
      ...common,
      kind: "actions",
      slices,
      // Only a creature the deck is actually showing has actions to mark.
      hits: actor
        ? slices.map((slice) => {
            const label = slice.index === 3
              ? game.i18n.localize("BLANKINHERITANCE.Deck.Reaction")
              : game.i18n.format("BLANKINHERITANCE.Deck.ActionN", { n: slice.index + 1 });
            const status = game.i18n.localize(spent[slice.index] ? "BLANKINHERITANCE.Deck.Spent" : "BLANKINHERITANCE.Deck.Ready");
            return {
              index: slice.index,
              action: "toggleActionPip",
              pressable: true,
              pressed: spent[slice.index],
              ariaLabel: label,
              previewTitle: label,
              previewValue: status,
              previewSub: game.i18n.localize("BLANKINHERITANCE.Deck.TapToMark")
            };
          })
        : [],
      caption: roundLine,
      when: roundLine
    };
  }

  const ring = ringState(currentMoment(), geometry);
  // A live page outside the story's clock (the Induction, a cold open two hundred years ago) gives the ring its own words,
  // and the ring dims rather than claim a time of day (C159: "where is this text coming from and is it intelligently
  // used/adaptive to different scenes?"). The Book keeps them with the live page (core/book/view.mjs#ringAsideOf).
  const aside = ringAside();
  const nextIndex = (quarterIndex(ring.quarter) + 1) % 4;
  const next = quarterAt(nextIndex);
  const nextTitle = game.i18n.localize("BLANKINHERITANCE.Deck.NextQuarter");
  const day = game.i18n.format(dayLabelKey(ring.day, "BLANKINHERITANCE.Console.Ring.Day"), { day: ring.day });
  return {
    ...common,
    kind: "day",
    // Only the day gets hour notches: in a fight the same four arcs count actions.
    notches: ringNotches({ size: ORB_BEZEL.size, thickness: ORB_BEZEL.thickness, perQuarter: 6, overhang: 1.1 }),
    slices: ring.slices.map((slice) => ({
      d: slice.d,
      index: slice.index,
      state: slice.state,
      glyph: QUARTER_GLYPHS[slice.id] ?? "",
      ...glyphPoint(slice.midDeg)
    })),
    // The Director winds the day by pressing the next quarter's own arc.
    hits: canAdvance
      ? [{
          index: nextIndex,
          action: "advanceSegment",
          pressable: false,
          pressed: false,
          ariaLabel: nextTitle,
          previewTitle: nextTitle,
          previewValue: QUARTER_GLYPHS[next.id] ?? "",
          previewSub: game.i18n.localize(next.labelKey)
        }]
      : [],
    // The dial's date window says which day (or the live page's own words); the quarter is the ring's lit arc and its
    // kanji, so it is not said twice. `caption` keeps both, for the window's tooltip and a screen reader.
    caption: aside ?? `${day} · ${game.i18n.localize(ring.quarterLabelKey)}`,
    when: aside ?? day,
    aside: Boolean(aside)
  };
}

/** The live page's own words for when it is, while it stands outside the story's clock; null on the story's clock. */
function ringAside() {
  try {
    const words = game.settings.get(MODULE_ID, "bookState")?.liveAside;
    return typeof words === "string" && words.trim() ? words.trim() : null;
  } catch {
    return null;
  }
}

/**
 * The central instrument's whole face for one subject.
 *
 * The needle reads hit points on a scale printed from 0 to that creature's
 * own maximum, with the bottom quarter printed red — the numbers are the real
 * ones (ux-doctrine Law 1). The idle readout is the subject; hover and roll
 * readouts are painted client-side over it (see paintOrbWindow).
 */
export function deckOrbFor(actor, { mode, seat = "player", canAdvance = false, checks }) {
  const overview = actor ? sheetOverview(actor) : null;
  const hp = overview?.hp ?? { value: 0, max: 1, temp: 0, tier: "down" };
  const max = Math.max(1, hp.max);
  const face = vuFace({ ...ORB_FACE, min: 0, max, danger: { from: 0, to: max * 0.25 } });
  const rest = -ORB_FACE.sweep / 2;
  const to = overview ? valueToDeg(hp.value, { min: 0, max, sweep: ORB_FACE.sweep }) : rest;
  const key = actor?.id ?? "none";
  const from = needleMemory.has(key) ? needleMemory.get(key) : rest;
  needleMemory.set(key, to);

  // The idle sub-line says what is WRONG before it says what is ordinary:
  // conditions first, because a GM glancing at the dial mid-fight needs
  // "Frightened 2, Off-Guard" far more than the class name.
  const conditionText = (overview?.conditions ?? [])
    .slice(0, 3)
    .map((c) => (c.value ? `${c.label} ${c.value}` : c.label))
    .join(", ");
  const moreConditions = Math.max(0, (overview?.conditions?.length ?? 0) - 3);
  const asking = !overview && seat === "director";
  // The armour class, speed and level were engraved round the collar's foot until round three (Ingram, 2026-11-30:
  // "this is an engraving area not a display area. It makes no sense that text here would change"): they are the
  // readout's own line now. A player's conditions are the display's lamps, so on a player's deck the line is always
  // these three; the GM's, whose display does not show the creature in hand, still puts what is wrong first.
  const statsLine = overview
    ? [
        `${game.i18n.localize("BLANKINHERITANCE.Deck.AC")} ${overview.defenses.ac.value}`,
        `${overview.defenses.speed.value} ${game.i18n.localize("BLANKINHERITANCE.Deck.Feet")}`,
        overview.identity.level != null ? game.i18n.format("BLANKINHERITANCE.Deck.LevelN", { level: overview.identity.level }) : null
      ].filter(Boolean).join(" · ")
    : "";
  const idle = overview
    ? {
        title: overview.identity.name,
        value: `${hp.value}/${hp.max}${hp.temp ? ` +${hp.temp}` : ""}`,
        sub: seat === "director" && conditionText ? `${conditionText}${moreConditions ? ` +${moreConditions}` : ""}` : statsLine,
        tone: hp.tier === "critical" || hp.tier === "down" ? "bad" : "neutral"
      }
    : {
        title: game.i18n.localize(asking ? "BLANKINHERITANCE.Deck.AskTheTable" : "BLANKINHERITANCE.Deck.NoCharacterShort"),
        value: "—",
        sub: game.i18n.localize(asking ? "BLANKINHERITANCE.Deck.AskTheTableSub" : "BLANKINHERITANCE.Deck.NoCharacterSub"),
        tone: "neutral"
      };
  readout.idle = idle;

  // Annunciators printed on the face: hero points left, the dying track
  // right. A creature that has no hero points (an NPC) keeps the printed
  // legend with no lamps — the panel does not change shape per token.
  const vitals = vitalsFor(actor);
  const heroPoints = actor?.system?.resources?.heroPoints ?? null;
  const A = ORB_ANNUNCIATORS;
  const annunciators = {
    labelY: A.labelY,
    labelSize: A.labelSize,
    lampRadius: A.lampRadius,
    hero: {
      x: A.heroX,
      label: game.i18n.localize("BLANKINHERITANCE.Deck.Hero"),
      lamps: heroPoints ? lampPositions(heroPoints.value, heroPoints.max, { centreX: A.heroX, y: A.lampY, pitch: A.lampPitch }) : []
    },
    dying: {
      x: A.dyingX,
      label: vitals.wounded
        ? game.i18n.format("BLANKINHERITANCE.Deck.DyingWounded", { wounded: vitals.wounded })
        : game.i18n.localize("BLANKINHERITANCE.Deck.Dying"),
      active: vitals.dying.value > 0,
      lamps: actor ? lampPositions(vitals.dying.value, vitals.dying.max, { centreX: A.dyingX, y: A.lampY, pitch: A.lampPitch }) : []
    }
  };

  const facts = combatFacts(actor);
  const initiative = initiativeKeyState({ hasSubject: !!actor, hasCombat: facts.hasCombat, rolled: facts.rolled, mod: initiativeMod(actor) });
  const turn = turnKeyState({
    seat,
    hasCombat: facts.hasCombat,
    started: facts.started,
    isMyTurn: facts.isMyTurn,
    hasSelection: (canvas?.tokens?.controlled?.length ?? 0) > 0
  });
  const initiativeLabel = game.i18n.localize("BLANKINHERITANCE.Deck.Initiative");
  const initiativeShort = game.i18n.localize("BLANKINHERITANCE.Deck.InitShort");
  // Each window in its place, shaped to the orb (core/save-windows.mjs#saveWindowShapes); a missing defence keeps its
  // window, blank.
  const flank = (defences, shapes) => defences.map((entry, i) => ({ win: saveWindow(entry), shape: shapes[i] }));

  return {
    subject: overview ? { id: actor.id, name: overview.identity.name } : null,
    asking,
    hp,
    face,
    type: ORB_FACE_TYPE,
    gaugeLabel: game.i18n.localize("BLANKINHERITANCE.Deck.HP"),
    needle: { from, to },
    readout: idle,
    annunciators,
    flanks: { left: flank(checks.left.defences, SAVE_WINDOW_SHAPES.left), right: flank(checks.right.defences, SAVE_WINDOW_SHAPES.right) },
    keys: {
      initiative: {
        ...initiative,
        label: initiativeShort,
        previewTitle: initiativeLabel,
        previewValue: initiative.modLabel || "—",
        previewSub: game.i18n.localize(
          !facts.hasCombat ? "BLANKINHERITANCE.Deck.NoEncounter" : initiative.rolled ? "BLANKINHERITANCE.Deck.AlreadyRolled" : "BLANKINHERITANCE.Deck.RollIntoFight"
        )
      },
      turn: {
        ...turn,
        // its printed name is the seat's own and never changes (round three, the membrane keypad: a printed word cannot
        // change); what it would do now (Fight, Begin, Next; End Turn) is its label, for the orb's window and a reader
        name: game.i18n.localize(seat === "director" ? "BLANKINHERITANCE.Deck.Turn.Fight" : "BLANKINHERITANCE.Deck.Turn.End"),
        label: game.i18n.localize(turn.labelKey),
        previewTitle: game.i18n.localize(turn.labelKey),
        previewValue: facts.started ? game.i18n.format("BLANKINHERITANCE.Deck.RoundN", { round: game.combat?.round ?? 0 }) : "—",
        previewSub: game.i18n.localize(turn.hintKey)
      }
    },
    bezel: bezelFor(actor, { mode, canAdvance })
  };
}

function detentPoints(state, extra = () => ({})) {
  return state.positions.map((p) => ({ ...p, ...dialPoint(p.deg, DETENT_RADIUS, 100), ...extra(p) }));
}

/**
 * The player's selectors: lore always, then downtime offers in theatre of the
 * mind or strikes in a fight.
 *
 * `indices` is the bar's own memory of where each knob was left. It is
 * written back clamped, so a knob pushed past its end stop does not have to
 * be turned back through positions that do not exist.
 */
export async function deckSelectorsFor(actor, { mode, indices, checks }) {
  const loreState = selectorState(checks.lores, indices.lore ?? 0);
  indices.lore = loreState.index;
  const selectedLore = loreState.selected;
  const lore = {
    count: loreState.count,
    frame: loreState.frame,
    positions: detentPoints(loreState),
    name: selectedLore?.label ?? game.i18n.localize("BLANKINHERITANCE.Deck.NoLore"),
    display: selectedLore ? loreDisplayName(selectedLore.label) : game.i18n.localize("BLANKINHERITANCE.Deck.NoLore"),
    value: selectedLore?.modLabel ?? "",
    slug: selectedLore?.slug ?? null,
    title: selectedLore?.label ?? game.i18n.localize("BLANKINHERITANCE.Deck.Lore"),
    sub: selectedLore?.rankLabel ?? "",
    options: selectorOptions(checks.lores, loreState.index)
  };

  // The Action knob (2026-09-23): sf2e's own basic and skill actions, one
  // fixed list per mode (core/deck-actions.mjs), each key carrying the real
  // modifier sf2e's own preview computes for this creature.
  const listed = actionListFor(mode);
  const rows = actor ? actionRows(mode, actionRegistryFor(actor, listed.map((a) => a.slug))) : [];
  const actionKey = mode === "theatre" ? "actionTheatre" : "actionFight";
  const actionState = selectorState(rows, indices[actionKey] ?? 0);
  indices[actionKey] = actionState.index;
  const chosen = actionState.selected;
  const action = {
    count: actionState.count,
    frame: actionState.frame,
    positions: detentPoints(actionState),
    selector: actionKey,
    slug: chosen?.slug ?? null,
    variant: chosen?.variant ?? null,
    name: chosen?.short ?? game.i18n.localize("BLANKINHERITANCE.Deck.NoActions"),
    title: chosen?.label ?? game.i18n.localize("BLANKINHERITANCE.Deck.Action"),
    glyph: chosen?.glyph ?? "",
    value: chosen?.modLabel ?? "",
    sub: [chosen?.glyph, chosen?.stat].filter(Boolean).join(" "),
    rolls: !!chosen?.rolls,
    options: selectorOptions(rows, actionState.index)
  };

  if (mode !== "theatre") {
    const strikes = actor ? sheetStrikes(actor) : [];
    const strikeState = selectorState(strikes, indices.strike ?? 0);
    indices.strike = strikeState.index;
    const selected = strikeState.selected;
    const variants = (selected?.variants ?? []).slice(0, 3).map((v) => ({ ...v, short: variantShort(v.label) }));
    return {
      variant: "strikes",
      lore,
      action,
      strike: {
        count: strikeState.count,
        frame: strikeState.frame,
        positions: detentPoints(strikeState),
        name: selected?.label ?? game.i18n.localize("BLANKINHERITANCE.Deck.NoStrikes"),
        value: variants[0]?.short ?? "",
        sub: (selected?.traits ?? []).join(", "),
        actionIndex: selected?.actionIndex ?? 0,
        has: !!selected,
        variants,
        options: selectorOptions(strikes, strikeState.index)
      }
    };
  }

  const segment = await segmentContext();
  const offers = segment.offers ?? [];
  const offerState = selectorState(offers, indices.downtime ?? 0);
  indices.downtime = offerState.index;
  const offer = offerState.selected;
  return {
    variant: "downtime",
    lore,
    action,
    downtime: {
      count: offerState.count,
      frame: offerState.frame,
      positions: detentPoints(offerState, (p) => ({ taken: !!offers[p.n]?.takenByMe })),
      id: offer?.id ?? null,
      name: offer?.name ?? game.i18n.localize("BLANKINHERITANCE.Console.Segment.NoOffers"),
      effect: offer?.effect ?? "",
      cost: offer?.cost ?? "",
      takenByMe: !!offer?.takenByMe,
      options: selectorOptions(offers, offerState.index, (o) => o?.name),
      // One lamp per slice this quarter, lit while it is still unspent.
      budgetLamps: lampRow(segment.budget?.remaining ?? 0, segment.budget?.total ?? 0)
    }
  };
}

/** How many log lines the Director's right shoulder shows — the newest first. */
export const LOG_LINES_ON_DECK = 6;

/**
 * `audio`/`staged` are the Deck's own read of what Sound Desk and the Stage
 * are doing right now — Ingram, 2026-09-18: the Deck should be the one true
 * control surface, not blind to what its sibling panels are up to. Both are
 * plain reads of state those panels already own (directorState() off
 * audio-director.mjs, the current scene's own "stage" flag) — this never
 * decides anything new, only surfaces it, same as every other deck zone.
 *
 * 2026-09-23: the session clock that used to sit in this shoulder's header
 * moved up to the session rail across the top of the screen
 * (foundry/session-rail.mjs), which has the whole width to draw the evening
 * on. The room it freed went to the log itself — six lines, each with the
 * time it was written, instead of two.
 */
export function deckDirectorFor() {
  const audio = directorState();
  const all = currentEntries();
  // Local wall-clock time, not formatLogEntriesForDisplay's own `time`: that
  // slices the stored ISO string, which is UTC (session-log.mjs#localClock).
  return {
    entries: formatLogEntriesForDisplay(all).slice(0, LOG_LINES_ON_DECK).map((e) => ({ ...e, time: localClock(e.at) })),
    total: all.length,
    // the teleprinter's counter (round four): the whole log on four drums
    drums: drumsFor(all.length),
    audio: {
      nowPlaying: audio.music[0]?.name ?? audio.ambience[0]?.name ?? null,
      inCombat: audio.inCombat
    },
    staged: canvas?.scene?.getFlag(MODULE_ID, "stage")?.cast?.length ?? 0
  };
}

/* ---------------------------------------------------------------------- */
/*  The live readout                                                       */
/* ---------------------------------------------------------------------- */

const readout = { hover: null, lastRoll: null, idle: null, subjectId: null, isGM: false, timer: null };

function previewFrom(el) {
  return {
    title: el.dataset.previewTitle ?? "",
    value: el.dataset.previewValue ?? "",
    sub: el.dataset.previewSub ?? "",
    tone: "neutral"
  };
}

function rollLines(roll) {
  const summary = rollSummary(roll, { isGM: readout.isGM, showResults: tableSeesResults() });
  if (!summary) return null;
  const parts = [];
  if (summary.natural !== null) parts.push(game.i18n.format("BLANKINHERITANCE.Deck.Natural", { n: summary.natural }));
  if (summary.dc !== null) parts.push(`${game.i18n.localize("BLANKINHERITANCE.Deck.DC")} ${summary.dc} (${summary.marginLabel})`);
  if (summary.outcomeKey) parts.push(game.i18n.localize(summary.outcomeKey));
  return { title: summary.title, value: String(summary.total), sub: parts.join(" · "), tone: summary.tone };
}

/** Repaint the central instrument's window from whatever currently wins. */
export function paintOrbWindow(root = document.getElementById("bi-command-bar")) {
  const win = root?.querySelector("[data-orb-window]");
  if (!win) return;
  const mode = orbMode({ now: Date.now(), hover: readout.hover, lastRoll: readout.lastRoll });
  const lines = mode === "hover" ? readout.hover : mode === "roll" ? rollLines(readout.lastRoll) : readout.idle;
  if (!lines) return;
  win.dataset.mode = mode;
  win.dataset.tone = lines.tone ?? "neutral";
  const set = (selector, text) => {
    const el = win.querySelector(selector);
    if (el && el.textContent !== (text ?? "")) el.textContent = text ?? "";
  };
  set("[data-orb-title]", lines.title);
  set("[data-orb-value]", lines.value);
  set("[data-orb-sub]", lines.sub);
}

/**
 * Light the deck key a roll belongs to, however it was rolled (Ingram, 2026-11-26: link sf2e and the deck): a check
 * made on the sf2e sheet or a chat card fires its key here just as a press of the key does (core/roll-echo.mjs#rollSlug
 * reads sf2e's domains).
 */
function lightKeyForRoll(flags) {
  const root = document.getElementById("bi-command-bar");
  if (!root) return null;
  const keys = [...root.querySelectorAll('[data-action="rollCheck"][data-slug]')];
  const slug = rollSlug(checkContext(flags), keys.map((k) => k.dataset.slug));
  const key = keys.find((k) => k.dataset.slug === slug);
  if (!key) return null;
  if (!key.classList.contains("is-fired")) {
    for (const lit of root.querySelectorAll(".is-fired")) lit.classList.remove("is-fired");
    key.classList.add("is-fired");
    setTimeout(() => key.classList.remove("is-fired"), 1400);
  }
  return key;
}

/**
 * A save window shows the roll just made with it, its total and its degree in segments, for SAVE_ROLL_HOLD_MS, then
 * goes back to its modifier (round two of the LCD design, 2026-11-30). A critical success lights its crystal green,
 * flashing like a Casio's Illuminator (data-roll="crit"); a critical failure's segments flicker and fail
 * (data-roll="fumble"); both inside the crystal (Ingram, 2026-11-30: "Keep any crit effects 'INSIDE' of the LCD
 * display"). Decoration only: a re-render that replaces the window simply drops it early.
 */
const saveIdle = new WeakMap();
const saveTimers = new WeakMap();
function showSaveRoll(win, roll) {
  const shown = saveRollReadout(roll);
  const big = win.querySelector(".bi-deck-save__big");
  const low = win.querySelector(".bi-deck-save__dc");
  if (!shown || !big || !low) return;
  if (!saveIdle.has(win)) saveIdle.set(win, { big: big.innerHTML, low: low.innerHTML });
  big.innerHTML = segmentSvg(shown.big);
  low.innerHTML = segmentSvg(shown.low, { kind: "fourteen" });
  win.dataset.roll = shown.tone;
  clearTimeout(saveTimers.get(win));
  saveTimers.set(win, setTimeout(() => {
    const idle = saveIdle.get(win);
    if (idle) { big.innerHTML = idle.big; low.innerHTML = idle.low; }
    saveIdle.delete(win);
    delete win.dataset.roll;
  }, SAVE_ROLL_HOLD_MS));
}

/**
 * A chat message landed. If it is a check rolled for the deck's current
 * subject, it becomes the readout for a while — then the window gives way to
 * idle again on its own. Content the viewer cannot see is never read out.
 */
export function noteRoll(message) {
  if (!message?.rolls?.length || !readout.subjectId) return;
  if (message.isContentVisible === false) return;
  if (message.speaker?.actor !== readout.subjectId) return;
  const roll = rollFromMessage({
    flags: message.flags,
    rolls: message.rolls.map((r) => ({
      total: r.total,
      dice: (r.dice ?? []).map((die) => ({ faces: die.faces, results: die.results }))
    })),
    speakerActorId: message.speaker.actor,
    at: Date.now()
  });
  if (!roll) return;
  readout.lastRoll = roll;
  const key = lightKeyForRoll(message.flags);
  if (key?.classList.contains("bi-deck-save")) showSaveRoll(key, roll);
  paintOrbWindow();
  clearTimeout(readout.timer);
  readout.timer = setTimeout(() => paintOrbWindow(), ORB_ROLL_HOLD_MS + 50);
}

/** Which selector's dropdown had the focus when its choice re-rendered the deck (afterDeckRender gives it back). */
let refocusPick = null;

const STEP_KEYS = Object.freeze({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 });

/**
 * After every deck render: rewire the delegated listeners once, refresh any
 * hover the render invalidated, repaint the instrument's window, start the
 * needle's sweep, and refit the panel.
 */
/** The last time of day this client drew the ring at, so a change can be told from a first paint. */
let lastRingKey = null;

/**
 * The quarter that just became current flares up like an alarm (three hard
 * pulses and a shock ring off the bezel), then settles (bi-orb--flare).
 * Only while the bezel is showing the day: in a fight it counts rounds, and the
 * clock turning underneath must not light a round key. The key is recorded even
 * then, so coming out of a fight does not replay a flare for a change already seen.
 */
function flareDayRing(root) {
  const { key, flare } = ringFlare(lastRingKey, currentMoment());
  lastRingKey = key;
  if (!flare) return;
  const deck = root.querySelector('.bi-orb-deck[data-bezel="day"]');
  if (!deck) return;
  deck.classList.remove("bi-orb--flare");
  void deck.offsetWidth; // restart the animation if two changes land close together
  deck.classList.add("bi-orb--flare");
  setTimeout(() => deck.classList.remove("bi-orb--flare"), 4200);
}

export function afterDeckRender(app, { isGM, subjectId, onStep, onPick }) {
  const root = app.element;
  if (!root) return;
  if (refocusPick) {
    const list = root.querySelector(`[data-bi-pick="${CSS.escape(refocusPick)}"]`);
    if (list) {
      list.focus({ preventScroll: true });
      refocusPick = null;
    }
  }

  if (subjectId !== readout.subjectId) {
    readout.lastRoll = null;
    readout.subjectId = subjectId;
  }
  readout.isGM = isGM;

  if (!root.dataset.biDeckWired) {
    root.dataset.biDeckWired = "1";
    root.addEventListener("pointerover", (event) => {
      const el = event.target?.closest?.("[data-preview-title]");
      if (!el || !root.contains(el)) return;
      readout.hover = previewFrom(el);
      paintOrbWindow(root);
    });
    root.addEventListener("pointerout", (event) => {
      const el = event.target?.closest?.("[data-preview-title]");
      if (!el || el.contains(event.relatedTarget)) return;
      const next = event.relatedTarget?.closest?.("[data-preview-title]");
      readout.hover = next && root.contains(next) ? previewFrom(next) : null;
      paintOrbWindow(root);
    });
    root.addEventListener("focusin", (event) => {
      const el = event.target?.closest?.("[data-preview-title]");
      if (!el || !event.target.matches(":focus-visible")) return;
      readout.hover = previewFrom(el);
      paintOrbWindow(root);
    });
    root.addEventListener("focusout", (event) => {
      if (root.contains(event.relatedTarget)) return;
      if (!root.matches(":hover")) readout.hover = null;
      paintOrbWindow(root);
    });
    // Keys that visibly go down (2026-09-23, "clicky ... with hover and
    // toggle states for when they are pressed"). :active alone lasts only
    // as long as the button is held, which for a quick click is a frame or
    // two — too short to see. .is-pressed holds the down state a beat past
    // the release; .is-fired keeps a key that just rolled lit for a moment,
    // so the hand knows which key fired. Both are pure decoration: a
    // re-render that replaces the key simply drops them.
    const PRESSABLE = ".bi-deck-key, .bi-deck-save, .bi-deck-map, .bi-deck-pill__cap, .bi-membrane__key, .bi-deck-log__more";
    root.addEventListener("pointerdown", (event) => {
      const key = event.target?.closest?.(PRESSABLE);
      if (!key || key.disabled || !root.contains(key)) return;
      key.classList.add("is-pressed");
      const release = () => {
        setTimeout(() => key.classList.remove("is-pressed"), 110);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
      };
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
    });
    root.addEventListener("click", (event) => {
      const key = event.target?.closest?.(".bi-deck-key, .bi-deck-save, .bi-deck-map");
      if (!key || key.disabled || !root.contains(key)) return;
      for (const lit of root.querySelectorAll(".is-fired")) lit.classList.remove("is-fired");
      key.classList.add("is-fired");
      setTimeout(() => key.classList.remove("is-fired"), 1400);
    });
    // A knob steps on the wheel, like a real detented encoder. passive: false
    // because stepping a knob must not also zoom the canvas underneath it.
    root.addEventListener("wheel", (event) => {
      const knob = event.target?.closest?.("[data-bi-wheel]");
      if (!knob || knob.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      onStep?.(knob.dataset.biWheel, event.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    root.addEventListener("keydown", (event) => {
      const knob = event.target?.closest?.("[data-bi-wheel]");
      const delta = STEP_KEYS[event.key];
      if (!knob || knob.disabled || !delta) return;
      event.preventDefault();
      event.stopPropagation();
      onStep?.(knob.dataset.biWheel, delta);
    });
    // A selector's dropdown (2026-11-30): choosing an option turns its knob straight to it.
    root.addEventListener("change", (event) => {
      const list = event.target?.closest?.("[data-bi-pick]");
      if (!list || list.disabled) return;
      const index = Number(list.value);
      if (!Number.isInteger(index) || index < 0) return;
      // The change re-renders the deck and replaces the list: give it the focus back afterwards, so the arrow keys
      // can keep walking the options (the Boss, 2026-11-30: "keep the ▼ list usable by keyboard").
      if (document.activeElement === list) refocusPick = list.dataset.biPick;
      onPick?.(list.dataset.biPick, index);
    });
  }

  // A re-render replaced the element under the pointer, so no pointer event
  // fired for the new one. Re-read the preview from whatever is under the hand
  // now — a knob just stepped must read out its NEW position, not the old.
  if (readout.hover) {
    const under = [...root.querySelectorAll("[data-preview-title]:hover")].pop();
    const focused = root.querySelector("[data-preview-title]:focus-visible");
    const source = under ?? focused;
    readout.hover = source ? previewFrom(source) : null;
  }
  paintOrbWindow(root);
  flareDayRing(root);

  const needle = root.querySelector(".bi-orb__needle[data-needle-to]");
  if (needle) {
    const target = `${needle.dataset.needleTo}deg`;
    let done = false;
    const swing = () => {
      if (done) return;
      done = true;
      needle.style.setProperty("--needle", target);
    };
    // Two frames so the starting angle is painted first; the timeout because
    // requestAnimationFrame is suspended entirely on a hidden tab
    // (reference_raf_suspended_hidden_tab) and the needle must still land.
    requestAnimationFrame(() => requestAnimationFrame(swing));
    setTimeout(swing, 80);
  }

  fitDeck();
}

/* ---------------------------------------------------------------------- */
/*  Fitting the panel to the window                                        */
/* ---------------------------------------------------------------------- */

/**
 * The largest the deck is drawn. Past this, keys stop reading as hardware and
 * start reading as a poster — and a 1440p screen would otherwise hand the
 * panel a third of its height.
 */
const DECK_MAX_SCALE = 1.25;

/**
 * Measure what Foundry has claimed along the bottom edge and fit the deck
 * beside it. Only the sidebar is reserved: it is the one piece of Foundry's
 * furniture that runs the full height of the screen. Everything else at the
 * bottom corners (the roster, the chat input, the hotbar, the scene runner)
 * is lifted above the deck by bi-foundry-bridge.css instead, so the deck can
 * use the full width.
 *
 * With no deck mounted, the overrides are removed, so the stylesheet defaults
 * apply again rather than a stale deck's footprint.
 */
export function fitDeck() {
  const style = document.body.style;
  const root = document.getElementById("bi-command-bar");
  if (!root?.classList.contains("bi-deck")) {
    for (const prop of [
      "--bi-deck-scale", "--bi-deck-left", "--bi-bar-height", "--bi-orb-center",
      "--bi-hotbar-left-w", "--bi-hotbar-right-w"
    ]) style.removeProperty(prop);
    return null;
  }
  escapeHotbarFromUiMiddle();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  if (!(viewportWidth > 0 && viewportHeight > 0)) return null;
  // The sidebar's left edge, collapsed or expanded. #sidebar is the whole
  // right-hand panel (tabs plus content), and it slides rather than resizes,
  // so its rect is where it actually is right now.
  const sidebar = document.getElementById("sidebar")?.getBoundingClientRect();
  // Foundry's chat column (popups and, with the sidebar shut, the chat box) stands to the sidebar's left. The deck
  // stops short of it whenever Foundry would show popups there, asking Foundry's own rule rather than guessing it
  // (test/tier3-deck-contract.test.mjs checks the method still exists). bi-foundry-bridge.css then lets the column
  // reach the bottom of the screen instead of lifting it over the deck (body.bi-deck-claims-chat).
  const column = document.getElementById("ui-right-column-1")?.getBoundingClientRect();
  let chatPopups = false;
  try {
    chatPopups = Boolean(ui.chat?._shouldShowNotifications?.());
  } catch {
    chatPopups = false;
  }
  // The GM's left drawer, the Book or the Scene Runner, whichever is open
  // (foundry/drawer-edge.mjs reads whether it is actually OPEN before
  // trusting a rect, since a closed drawer's host keeps its full width).
  const leftReserve = leftDrawerEdge(document);
  // Beside the chat column only while that keeps the deck's size (core/deck-layout.mjs#deckFitBesideChat): free on
  // a wide window, where the deck just moves left; on a narrow one the column is lifted above the deck instead.
  const fit = deckFitBesideChat({
    viewportWidth,
    viewportHeight,
    leftReserve,
    sidebarLeft: sidebar && sidebar.width > 0 ? sidebar.left : null,
    chatColumnLeft: column && column.width > 0 ? column.left : null,
    chatPopups,
    maxScale: DECK_MAX_SCALE
  });
  document.body.classList.toggle("bi-deck-claims-chat", fit.claimsChat);
  style.setProperty("--bi-deck-scale", String(fit.scale));
  style.setProperty("--bi-deck-left", `${fit.left}px`);
  style.setProperty("--bi-bar-height", `${fit.crownHeight}px`);
  // The orb sits centred in the deck's own spine track, i.e. the panel's own
  // centreline — foundry/deck.mjs's one other consumer of the panel's real
  // on-screen geometry (the hotbar rampart, bi-foundry-bridge.css).
  style.setProperty("--bi-orb-center", `${fit.left + fit.width / 2}px`);
  // The rampart's own end clusters, Foundry's #hotbar-controls-left (mute,
  // menu) and #hotbar-controls-right (page nav, lock, clear) — measured
  // rather than assumed equal, because they are not (2 icons vs 4). The gap
  // that splits the ten macro slots only lands on --bi-orb-center if
  // bi-foundry-bridge.css's #hotbar transform corrects for this real
  // difference (found live 2026-09-17, against the real server).
  const leftControls = document.getElementById("hotbar-controls-left")?.getBoundingClientRect().width ?? 0;
  const rightControls = document.getElementById("hotbar-controls-right")?.getBoundingClientRect().width ?? 0;
  style.setProperty("--bi-hotbar-left-w", `${leftControls}px`);
  style.setProperty("--bi-hotbar-right-w", `${rightControls}px`);
  // The display's glass, measured now the deck has its scale: Foundry's #hotbar is laid into it (foundry/display.mjs).
  placeDisplayHotbar();
  // The admin key stands at the right-hand end of the macro bar's row, so it
  // is fitted last: the hotbar's own position was just written above.
  return fit;
}

/**
 * Move Foundry's own hotbar out from under #ui-middle and into #interface
 * directly — the same escape every one of this module's own chassis pieces
 * already needs (#bi-command-bar, #bi-stage, #bi-scene-runner; see
 * bi-foundry-bridge.css's own note on why). #ui-middle carries
 * `transform: scale(var(--ui-scale))`, and a `transform` on an ancestor
 * makes IT the containing block for a `position: fixed` descendant instead
 * of the viewport — found live 2026-09-17 wiring the hotbar rampart: the
 * maths for centring #hotbar on --bi-orb-center (a viewport pixel value)
 * were correct and the element still rendered ~390px off, because `left`
 * was being resolved against #ui-middle's own scaled box, not the screen.
 *
 * A plain DOM move, not a CSS trick — #hotbar keeps its id, its own
 * ApplicationV2 instance never needs to know it changed parents (nothing in
 * this module or Foundry's own Hotbar class looks up its ancestry), and the
 * move is idempotent (checked before running) so calling this every fit is
 * free after the first call.
 */
function escapeHotbarFromUiMiddle() {
  const hotbar = document.getElementById("hotbar");
  const iface = document.getElementById("interface");
  if (!hotbar || !iface || hotbar.parentElement === iface) return;
  iface.appendChild(hotbar);
}

let fittingInstalled = false;

/**
 * Keep the deck fitted as the window, the sidebar, the roster and the scene
 * runner come and go. Installed once per client; every observer only ever
 * calls fitDeck, which is cheap and idempotent.
 */
export function installDeckFitting() {
  if (fittingInstalled) return;
  fittingInstalled = true;
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      fitDeck();
    }, 30);
  };
  window.addEventListener("resize", schedule);
  const resize = new ResizeObserver(schedule);
  for (const id of ["sidebar", "players"]) {
    const el = document.getElementById(id);
    if (el) resize.observe(el);
  }
  const iface = document.getElementById("interface");
  if (iface) new MutationObserver(schedule).observe(iface, { childList: true });
  // The sidebar slides on a 250ms margin transition; catch where it lands.
  Hooks.on("collapseSidebar", () => setTimeout(fitDeck, 300));
  // Opening or leaving the Chat tab decides whether Foundry shows chat popups, and so whether the deck stands clear
  // of the chat column (core/deck-layout.mjs#rightClaim).
  Hooks.on("changeSidebarTab", () => setTimeout(fitDeck, 50));
  // A paused game holds the orb's breathing still (bi-components.css, body.bi-paused; 1 Dec 2026, her frame rate)
  const markPaused = (paused) => document.body?.classList.toggle("bi-paused", Boolean(paused));
  Hooks.on("pauseGame", markPaused);
  markPaused(game.paused);
  fitDeck();
}
