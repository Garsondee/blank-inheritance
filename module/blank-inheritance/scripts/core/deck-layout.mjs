/**
 * The deck — the command bar rebuilt as ONE mounted instrument panel, after
 * the UI north star (design/visual-identity.md, "The deck"). This is the pure
 * half: how big the panel is allowed to be, and how bounded content is cut to
 * fit fixed hardware slots. foundry/deck.mjs measures the real window and
 * passes plain numbers in; nothing here touches a Foundry global or the DOM.
 *
 * The rule every function here serves: NOTHING ON THE DECK SCROLLS. A module
 * is a fixed physical face with a fixed number of keys, so anything unbounded
 * (lores, downtime offers, strikes, a scene's cast) is either paged with
 * hardware buttons or stepped through with a rotary selector — never a
 * scrollbar.
 */

import { SKILL_ATTRIBUTES } from "./skills.mjs";

/**
 * The panel's authored size, in unscaled CSS pixels. bi-tokens.css mirrors
 * every number here (--bi-deck-width, --bi-deck-height, --bi-deck-crown) and
 * test/tier3-theme-contract.test.mjs fails if the two ever disagree, because
 * a scale computed from one size and applied to a panel drawn at another is a
 * panel that either clips or floats.
 *
 * `crown` is how far the central instrument's collar rises above the
 * faceplate's top edge — the one part of the deck that breaks its own line.
 */
export const DECK_REFERENCE = Object.freeze({
  width: 1664,
  faceplate: 196,
  crown: 120
});

const round = (n, places = 2) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/**
 * How large the deck may be drawn, and where.
 *
 * The panel scales as ONE object (uniformly, like a photograph of hardware)
 * rather than reflowing, because reflow is exactly what broke symmetry and
 * forced scrollbars on the old bar. Two limits, whichever bites first:
 *   - width: it must fit between whatever Foundry has claimed on the left
 *     (the roster, the scene runner) and the right (an open sidebar);
 *   - height: the panel plus its rising instrument may take at most
 *     `heightBudget` of the window, so the scene stays the scene.
 *
 * `crownHeight` is the full vertical footprint including the rising
 * instrument, which is what everything positioned above the deck (Foundry's
 * hotbar, the stage, the scene runner) has to clear.
 */
export function deckFit({
  viewportWidth,
  viewportHeight,
  leftReserve = 0,
  rightReserve = 0,
  margin = 16,
  heightBudget = 0.3,
  minScale = 0.5,
  maxScale = 2,
  reference = DECK_REFERENCE
} = {}) {
  if (!(viewportWidth > 0) || !(viewportHeight > 0)) {
    throw new Error(`deckFit: viewport must be positive, got ${viewportWidth}x${viewportHeight}`);
  }
  const available = Math.max(0, viewportWidth - Math.max(0, leftReserve) - Math.max(0, rightReserve) - 2 * margin);
  const byWidth = available / reference.width;
  const byHeight = (viewportHeight * heightBudget) / (reference.faceplate + reference.crown);
  const scale = clamp(Math.min(byWidth, byHeight), minScale, maxScale);
  const width = reference.width * scale;
  const centre = Math.max(0, leftReserve) + margin + available / 2;
  return {
    scale: round(scale, 4),
    width: round(width),
    left: round(Math.max(0, centre - width / 2)),
    faceplateHeight: round(reference.faceplate * scale),
    crownHeight: round((reference.faceplate + reference.crown) * scale)
  };
}

/**
 * How much of the window's right edge the deck must leave alone (Ingram, 2026-11-26: the deck "might need to move
 * left so that it never overlaps with the chat toaster popups and things like that on the right").
 *
 * Two things claim it: the sidebar (always, open or shut, as before), and Foundry's chat column, whose popups and
 * chat box stand to the sidebar's left, but only while Foundry would show popups there at all
 * (`ChatLog#_shouldShowNotifications`: not with the Chat tab open in the sidebar, not in "pip" mode). The deck's
 * right edge stops at whichever claim reaches furthest left, so the popups drop to the bottom corner beside the deck
 * instead of being lifted over it. A missing or empty element (null, or a NaN edge) claims nothing.
 */
export function rightClaim({ viewportWidth, sidebarLeft = null, chatColumnLeft = null, chatPopups = false } = {}) {
  const edges = [sidebarLeft, chatPopups ? chatColumnLeft : null].filter((x) => Number.isFinite(x));
  if (!edges.length || !(viewportWidth > 0)) return 0;
  return round(Math.max(0, viewportWidth - Math.min(...edges)));
}

/**
 * Fit the deck beside the chat column when that costs little, else as before.
 *
 * Standing clear of the chat column is free on a wide window, where the deck is limited by height and simply moves
 * left (her 2560 x 1271: the same scale, 1.21). On a narrow one it would shrink the whole panel (1366 x 768: from about
 * 0.75 to 0.58, lettering a quarter smaller). So the deck stands clear only while it keeps `keep` of the scale it would
 * have without that claim; otherwise the column is lifted above the deck as before (bi-foundry-bridge.css), which
 * also keeps the two apart. Returns deckFit's result plus `claimsChat`.
 */
export function deckFitBesideChat({
  viewportWidth,
  viewportHeight,
  leftReserve = 0,
  sidebarLeft = null,
  chatColumnLeft = null,
  chatPopups = false,
  keep = 0.95,
  ...rest
} = {}) {
  const without = deckFit({ viewportWidth, viewportHeight, leftReserve, rightReserve: rightClaim({ viewportWidth, sidebarLeft }), ...rest });
  if (!chatPopups || !Number.isFinite(chatColumnLeft)) return { ...without, claimsChat: false };
  const beside = deckFit({
    viewportWidth, viewportHeight, leftReserve,
    rightReserve: rightClaim({ viewportWidth, sidebarLeft, chatColumnLeft, chatPopups }), ...rest
  });
  return beside.scale >= without.scale * keep ? { ...beside, claimsChat: true } : { ...without, claimsChat: false };
}

/**
 * A point on a dial face, for a viewBox of `size` units: degrees measured
 * from straight up, clockwise — the same convention core/day-ring.mjs's arc
 * slices and core/vu-meter.mjs's scale already use, so a glyph placed with
 * this lands on the arc it labels.
 */
export function dialPoint(deg, radius, size = 100) {
  const c = size / 2;
  const rad = (Number(deg) * Math.PI) / 180;
  return { x: round(c + radius * Math.sin(rad)), y: round(c - radius * Math.cos(rad)) };
}

/**
 * An open circular arc as SVG path data, for text engraved along a curve.
 * Clockwise from `fromDeg` to `toDeg` (same angle convention as dialPoint), so
 * text on an arc across the top reads left to right. A sweep of 180 degrees or
 * more sets the large-arc flag; a zero or negative sweep is refused, because
 * it would draw nothing and the text on it would silently vanish.
 */
export function arcPath(radius, fromDeg, toDeg, size = 100) {
  if (!(radius > 0)) throw new Error(`arcPath: radius must be positive, got ${radius}`);
  if (!(toDeg > fromDeg)) throw new Error(`arcPath: toDeg must be greater than fromDeg, got ${fromDeg}..${toDeg}`);
  const a = dialPoint(fromDeg, radius, size);
  const b = dialPoint(toDeg, radius, size);
  const large = toDeg - fromDeg >= 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 ${large} 1 ${b.x} ${b.y}`;
}

/**
 * An arc along the BOTTOM of a dial, drawn right-to-left through six o'clock
 * so that text set on it reads upright and left-to-right — the collar's lower
 * engraving. `centreDeg` is where the text is centred (180 is straight down)
 * and `spanDeg` how much of the rim it may use. Text on this path rises
 * TOWARD the centre, so its baseline radius is the outer edge of the band it
 * sits in, not the inner. Refused for a span of zero or more than a half
 * turn, both of which would lay the text on a path that is not the bottom.
 */
export function arcPathUnder(radius, spanDeg, centreDeg = 180, size = 100) {
  if (!(radius > 0)) throw new Error(`arcPathUnder: radius must be positive, got ${radius}`);
  if (!(spanDeg > 0 && spanDeg < 180)) throw new Error(`arcPathUnder: spanDeg must be between 0 and 180, got ${spanDeg}`);
  const a = dialPoint(centreDeg + spanDeg / 2, radius, size);
  const b = dialPoint(centreDeg - spanDeg / 2, radius, size);
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 0 0 ${b.x} ${b.y}`;
}

/**
 * The leading modifier of an sf2e strike variant label, for a key too small
 * to hold the whole thing: "+1 (MAP -4)" reads "+1". The full label still
 * goes to the central instrument's readout, so nothing is lost — it is only
 * moved to where there is room for it.
 */
export function variantShort(label) {
  const match = /^\s*([+\-−–]\s*\d+)/.exec(String(label ?? ""));
  return match ? match[1].replace(/[−–]/, "-").replace(/\s+/g, "") : String(label ?? "").trim().slice(0, 4);
}

/**
 * A lore's name as its selector's screen shows it: without the trailing
 * "Lore", which the cell's own legend already says. "Zon-Shelyn Lore" reads
 * "Zon-Shelyn". The full name still goes to the central instrument's readout.
 */
export function loreDisplayName(label) {
  const text = String(label ?? "").trim();
  const trimmed = text.replace(/\s+Lore$/i, "").trim();
  return trimmed || text;
}

/**
 * A row of indicator lamps: `total` of them, the first `lit` lit. Hero points,
 * slices left in a quarter — anything counted in whole units small enough to
 * see at a glance. Clamped both ways, so a bad count draws a sane row rather
 * than an exception or a thousand lamps.
 */
export const MAX_LAMPS = 10;

export function lampRow(lit, total) {
  const count = Math.max(0, Math.min(MAX_LAMPS, Math.floor(Number(total) || 0)));
  const on = Math.max(0, Math.min(count, Math.floor(Number(lit) || 0)));
  return Array.from({ length: count }, (_, i) => i < on);
}

/**
 * A row of printed lamps centred on `centreX`, for an annunciator on the
 * instrument's face: `total` lamps `pitch` apart, the first `lit` of them
 * lit. Built on lampRow, so the same clamping applies — and a row of zero
 * draws nothing rather than a lone phantom lamp.
 */
export function lampPositions(lit, total, { centreX, y, pitch }) {
  const row = lampRow(lit, total);
  const start = centreX - ((row.length - 1) * pitch) / 2;
  return row.map((on, i) => ({ cx: round(start + i * pitch), cy: y, lit: on }));
}

/**
 * Which attributes each key bank holds, and how they fall into its two columns (Ingram, 2026-11-30, with her October
 * words in front of her: "Organise by associated attribute and make them more like casino buttons", Casio watch keys
 * she confirmed). Strength and Dexterity, then Intelligence on the left bank; Wisdom, then Charisma on the right:
 * five and five, four and four for SF2E's eighteen skills. No skill adds Constitution.
 */
export const BANK_COLUMNS = Object.freeze({
  left: Object.freeze([Object.freeze(["str", "dex"]), Object.freeze(["int"])]),
  right: Object.freeze([Object.freeze(["wis"]), Object.freeze(["cha"])])
});

/**
 * Cut a character's checks onto the deck's two key banks, grouped by the attribute each skill adds.
 *
 * Input is foundry/sheet-data.mjs#sheetSkillGroups's output (checkGroupsFor's own grouping, enriched with the real
 * modifier). Each bank is two columns (BANK_COLUMNS), each column its attributes' skills in order and, within one
 * attribute, by name. Defences flank the central instrument, Perception and Fortitude on the left, Reflex and Will on
 * the right. Lores are unbounded, so they never get keys at all: they go to a rotary selector (see selectorState).
 *
 * Every key carries the attribute its skill adds (core/skills.mjs#SKILL_ATTRIBUTES), which tints it (D063). Her
 * October rules still hold (2026-10-05: "avoid gaps or empty spaces", "no point physically grouping buttons thus
 * causing some buttons to be blank", "no need to have a colour legend"): there are NO blank keys (a creature with fewer
 * skills has shorter columns, whose keys the deck spreads to fill them, test/tier3-deck-keys-contract.test.mjs), no
 * column headings, and a column with nothing in it is dropped rather than left empty. A skill whose attribute no
 * column names (a homebrew one) joins the right bank's last column, so nothing is ever lost. `skills` is the bank's
 * keys in reading order, for whatever only needs the list.
 */
export function splitChecks(groups = []) {
  const skills = groups.find((g) => g.id === "skills")?.entries ?? [];
  const defences = groups.find((g) => g.id === "defences")?.entries ?? [];
  const fixed = skills.filter((entry) => !entry.lore).map((entry) => ({ ...entry, attribute: SKILL_ATTRIBUTES[entry.slug] ?? null }));
  const lores = skills.filter((entry) => entry.lore);
  const byName = (a, b) => String(a.label ?? "").localeCompare(String(b.label ?? ""));
  const column = (attributes) => ({ attributes: [...attributes], keys: attributes.flatMap((attribute) => fixed.filter((e) => e.attribute === attribute).sort(byName)) });
  const placed = new Set(Object.values(BANK_COLUMNS).flat(2));
  const stray = fixed.filter((e) => !placed.has(e.attribute)).sort(byName);
  const bank = (side) => {
    const columns = BANK_COLUMNS[side].map(column);
    if (side === "right" && stray.length) columns[columns.length - 1].keys.push(...stray);
    const kept = columns.filter((c) => c.keys.length > 0);
    return { columns: kept, skills: kept.flatMap((c) => c.keys) };
  };
  const defence = (slug) => defences.find((d) => d.slug === slug) ?? null;
  return {
    left: { ...bank("left"), defences: [defence("perception"), defence("fortitude")] },
    right: { ...bank("right"), defences: [defence("reflex"), defence("will")] },
    lores
  };
}

/**
 * The Director's key banks with nothing selected (2026-09-23).
 *
 * Before this, a GM with no token selected looked at eighteen dead blank
 * caps and four dead defence buttons — the biggest surface on the deck,
 * doing nothing, at exactly the moment a GM most often wants a check: "all
 * of you, roll Perception." Now the same keys, in the same places, ASK THE
 * TABLE: pressing one puts that check to the table in the check console
 * (foundry/check-console.mjs#askForWay since 2026-10-05; it posted a rollable
 * link to chat before), the Director's existing shift-click. There is no number to print, since no one creature is
 * rolling it, so each entry carries `ask: true` and an empty modifier and
 * the key says ASK instead (ux-doctrine Law 1 is about never printing a
 * WRONG number; printing none, and saying why, keeps it).
 *
 * `groups` is core/skills.mjs#buildCheckGroups output for the full SF2E
 * list; the result is shaped exactly like sheet-data's enriched groups, so
 * splitChecks cuts it onto the same two banks and four flanks.
 */
export function askTheTable(groups = []) {
  return groups.map((group) => ({
    ...group,
    entries: group.entries.map((entry) => ({
      ...entry,
      ask: true,
      mod: null,
      modLabel: "",
      rank: null,
      rankLabel: "",
      dots: []
    }))
  }));
}

/**
 * One page of a bounded list, for modules that page with hardware keys
 * instead of scrolling. `slots` is always exactly `perPage` long (nulls
 * pad the last page) so a module keeps its physical rows whether the page
 * is full or not. An out-of-range page clamps rather than throwing — a
 * stale page index after the list shrinks is a nuisance, not an error.
 */
export function pageOf(items = [], page = 0, perPage = 5) {
  if (!Number.isInteger(perPage) || perPage < 1) {
    throw new Error(`pageOf: perPage must be a positive integer, got ${perPage}`);
  }
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const current = clamp(Number.isInteger(page) ? page : 0, 0, pages - 1);
  const slice = items.slice(current * perPage, (current + 1) * perPage);
  return {
    page: current,
    pages,
    items: slice,
    slots: [...slice, ...Array(perPage - slice.length).fill(null)],
    hasPrev: current > 0,
    hasNext: current < pages - 1,
    label: `${current + 1}/${pages}`
  };
}

/**
 * A rotary selector: a detented knob stepping through a bounded list.
 *
 * Detents are spread evenly across the knob art's own sweep (the Kit 1
 * filmstrips turn 270 degrees, frame 0 at seven-thirty to frame 127 at
 * four-thirty), and the pointer's filmstrip frame is computed from the SAME
 * detent so the printed position dots and the rendered pointer can never
 * disagree. End stops clamp, like a real selector — no wrap from the last
 * position back to the first.
 */
/**
 * What a selector's dropdown lists (Ingram, 2026-11-30: "under the roll, use +0 and Take buttons you can include a
 * downwards pointing arrow that opens a dropdown list with the options on it to make it easier to select things").
 * Every option by name, in the knob's own order, the one the knob is on marked; choosing one turns the knob to it.
 * `index` is the knob's settled index (selectorState's), so the list and the dial never disagree.
 */
export function selectorOptions(items = [], index = 0, labelOf = (item) => item?.label) {
  return (items ?? []).map((item, i) => ({ index: i, label: String(labelOf(item) ?? "").trim() || "—", active: i === index }));
}

export function selectorState(options = [], index = 0, { sweep = 270, frames = 128 } = {}) {
  const count = options.length;
  if (count === 0) {
    return { count: 0, index: 0, selected: null, frame: Math.round((frames - 1) / 2), deg: 0, positions: [], atStart: true, atEnd: true };
  }
  const i = clamp(Number.isInteger(index) ? index : 0, 0, count - 1);
  const start = -sweep / 2;
  const step = count > 1 ? sweep / (count - 1) : 0;
  const positions = options.map((_, n) => ({ n, deg: round(count > 1 ? start + n * step : 0), active: n === i }));
  const frame = count > 1 ? Math.round((i / (count - 1)) * (frames - 1)) : Math.round((frames - 1) / 2);
  return {
    count,
    index: i,
    selected: options[i],
    frame,
    deg: positions[i].deg,
    positions,
    atStart: i === 0,
    atEnd: i === count - 1
  };
}
