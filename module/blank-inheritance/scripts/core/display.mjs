/**
 * The display: the deck's 1980s glass panel where the hotbar was (Ingram, 2026-11-30, round two of the LCD design,
 * design/ui/lcd-gallery/round-2.html, chosen the same day: "take the Hotbar region and make the hotbar showing up be
 * just one option, with the default being to display a display of useful character information and give instant
 * access to parts of the character sheet ... It would have to be things we didn't already display in the central
 * circular area"; and "One thing a display COULD be very useful at showing would be status effects. But we turn them
 * into retro versions somehow.").
 *
 * CHAR, the default, shows the conditions on the character as a bank of dashboard lamps, faint until lit, each with a
 * short name in segments and its value, and three gauges (focus, shield, Bulk); MACRO shows Foundry's own hotbar in
 * the glass (bi-foundry-bridge.css). Keys under the glass open sf2e's sheet at a tab.
 *
 * Pure: which lamps light, the gauges' cells, the sheet keys and the mode. The numbers and the conditions' names and
 * rules are sf2e's own (foundry/display.mjs reads them off the actor), never worked out here.
 */

/**
 * sf2e's conditions (its conditions compendium: 46, of which the NPC attitudes, the detection defaults, the object-only
 * one and dying, which the deck's orb shows, are left out), each as a dashboard word of six segments at most, a lamp,
 * and a tone: harm red, hindrance amber, help cyan. The names on hover are sf2e's own.
 */
export const CONDITIONS = Object.freeze({
  frightened: { short: "FEAR", icon: "frightened", tone: "harm" },
  sickened: { short: "SICK", icon: "sickened", tone: "harm" },
  "persistent-damage": { short: "PERS", icon: "fire", tone: "harm" },
  drained: { short: "DRAIN", icon: "drained", tone: "harm" },
  suppressed: { short: "SUPPR", icon: "suppressed", tone: "hinder" },
  "off-guard": { short: "OFF-G", icon: "offguard", tone: "hinder" },
  prone: { short: "PRONE", icon: "prone", tone: "hinder" },
  grabbed: { short: "GRAB", icon: "grabbed", tone: "hinder" },
  slowed: { short: "SLOW", icon: "slowed", tone: "hinder" },
  stunned: { short: "STUN", icon: "stunned", tone: "hinder" },
  fatigued: { short: "TIRED", icon: "fatigued", tone: "hinder" },
  hidden: { short: "HIDE", icon: "hidden", tone: "help" },
  quickened: { short: "QUICK", icon: "quickened", tone: "help" },
  clumsy: { short: "CLUMSY", icon: "clumsy", tone: "hinder" },
  enfeebled: { short: "WEAK", icon: "enfeebled", tone: "hinder" },
  stupefied: { short: "DULL", icon: "stupefied", tone: "hinder" },
  blinded: { short: "BLIND", icon: "blinded", tone: "harm" },
  dazzled: { short: "DAZZLE", icon: "dazzled", tone: "hinder" },
  deafened: { short: "DEAF", icon: "deafened", tone: "hinder" },
  restrained: { short: "BOUND", icon: "restrained", tone: "hinder" },
  immobilized: { short: "STUCK", icon: "immobilized", tone: "hinder" },
  confused: { short: "CONF", icon: "confused", tone: "harm" },
  fascinated: { short: "FASCIN", icon: "fascinated", tone: "hinder" },
  fleeing: { short: "FLEE", icon: "fleeing", tone: "harm" },
  paralyzed: { short: "FROZEN", icon: "paralyzed", tone: "harm" },
  unconscious: { short: "KO", icon: "unconscious", tone: "harm" },
  wounded: { short: "WOUND", icon: "wounded", tone: "harm" },
  doomed: { short: "DOOM", icon: "doomed", tone: "harm" },
  invisible: { short: "INVIS", icon: "invisible", tone: "help" },
  concealed: { short: "HAZY", icon: "concealed", tone: "help" },
  untethered: { short: "FLOAT", icon: "untethered", tone: "hinder" },
  glitching: { short: "GLITCH", icon: "glitching", tone: "harm" },
  encumbered: { short: "HEAVY", icon: "encumbered", tone: "hinder" },
  controlled: { short: "CTRL", icon: "controlled", tone: "harm" }
});

/** The thirteen commonest in a Starfinder fight, always on the bank; any other condition lights the fourteenth lamp. */
export const BANK = Object.freeze(["frightened", "sickened", "persistent-damage", "drained", "suppressed", "off-guard",
  "prone", "grabbed", "slowed", "stunned", "fatigued", "hidden", "quickened"]);

/** Persistent damage shows its damage type when lit. */
export const PERSISTENT = Object.freeze({
  fire: { short: "FIRE", icon: "fire" }, bleed: { short: "BLEED", icon: "bleed" }, acid: { short: "ACID", icon: "acid" },
  electricity: { short: "ELEC", icon: "electricity" }
});

/** The keys under the glass, each opening sf2e's character sheet at its own tab (CharacterSheetPF2e#openTab). */
export const SHEET_KEYS = Object.freeze([
  Object.freeze({ id: "strikes", tab: "actions", labelKey: "BLANKINHERITANCE.Display.Strikes" }),
  Object.freeze({ id: "gear", tab: "inventory", labelKey: "BLANKINHERITANCE.Display.Gear" }),
  Object.freeze({ id: "spells", tab: "spellcasting", labelKey: "BLANKINHERITANCE.Display.Spells" }),
  Object.freeze({ id: "feats", tab: "feats", labelKey: "BLANKINHERITANCE.Display.Feats" }),
  Object.freeze({ id: "effects", tab: "effects", labelKey: "BLANKINHERITANCE.Display.Effects" })
]);

/** A player's glass's faces, as printed beside the window: CHAR and MACRO are each person's own choice (a client
 *  setting); SET shows only while an F key is being programmed (phase 2b). The GM's are SEAT_MODES.director. */
export const DISPLAY_MODES = Object.freeze(["char", "macro", "set"]);

/**
 * F1, F2 and F3: the hotbar's own slots 41 to 43 (its page 5), so whatever Foundry or sf2e put on a hotbar slot works
 * on an F key, and MACRO shows them on that page too (round two of the LCD design: "the three F keys are your own
 * shortcuts ... SET programs an F key: pick from the list, or drop anything from your sheet onto the key").
 */
export const F_KEY_SLOTS = Object.freeze([41, 42, 43]);

/** SET's choices, a page at a time: three across, two down, as the gallery drew them. */
export const SET_PAGE_SIZE = 6;

/**
 * An F key's name: its macro's, without the kind Foundry and sf2e put before a colon ("Strike: Pistol" is "Pistol",
 * "Area Fire: Rifle" is "Rifle"); the full name goes to its tooltip.
 */
export function fKeyName(name) {
  const text = String(name ?? "").trim();
  const m = text.match(/^[^:]{1,24}:\s+(\S.*)$/);
  return m ? m[1] : text;
}

/**
 * The three F keys as the display draws them, from the hotbar's slots ([{ slot, macro: { id, name } | null }], as
 * User#getHotbarMacros gives them). `setting` is the slot being programmed, if any.
 */
export function fKeys(slots = [], { setting = null } = {}) {
  return F_KEY_SLOTS.map((slot, i) => {
    const macro = slots.find((s) => Number(s?.slot) === slot)?.macro ?? null;
    return {
      slot,
      tag: `F${i + 1}`,
      empty: !macro,
      name: macro ? fKeyName(macro.name) : null,
      full: macro?.name ?? null,
      macroId: macro?.id ?? null,
      setting: setting === slot
    };
  });
}

/**
 * SET's list, in the order the gallery drew it: the key's own Clear first when it holds something, then the
 * character's strikes, the deck's actions (the ACTION selector's own list), and the person's macros. Each choice is
 * { kind, id, label }; an id seen twice is listed once.
 */
export function setChoices({ strikes = [], actions = [], macros = [], canClear = false, clearLabel = "Clear" } = {}) {
  const out = [];
  const seen = new Set();
  const add = (kind, id, label, extra = {}) => {
    const key = `${kind}:${id}`;
    if (id == null || !label || seen.has(key)) return;
    seen.add(key);
    out.push({ kind, id: String(id), key, label: String(label), full: String(label), ...extra });
  };
  if (canClear) add("clear", "clear", clearLabel);
  for (const s of strikes) add("strike", s.index, s.label, { index: s.index });
  for (const a of actions) add("action", a.id, a.label, { slug: a.slug, variant: a.variant ?? null });
  // a macro is named as its F key will name it, the module's own "Blank Inheritance: Admin Panel" as "Admin Panel"
  for (const m of macros) add("macro", m.id, fKeyName(m.name), { full: String(m.name) });
  return out;
}

/** One page of SET's choices: the page asked for, held inside the list ({ items, page, pages, paged }). */
export function setPage(choices = [], page = 0, size = SET_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(choices.length / size));
  const at = Math.min(Math.max(0, Math.trunc(Number(page) || 0)), pages - 1);
  return { items: choices.slice(at * size, at * size + size), page: at, pages, paged: pages > 1 };
}

/** How many condition tags the dossier names before "+N": its row is one line, and at the deck's one type (14px,
 *  2026-11-30) a third tag left the count no room, so the line hid it. The lamps above show every condition. */
export const DOSSIER_TAGS = 2;

/**
 * The bank's fourteen lamps for the conditions on a character. `conditions`: [{ slug, name, value, damageType, rule }]
 * (sf2e's active conditions, read off the actor). A lamp the character has is lit, with its value; the others stay
 * faintly there. The fourteenth stands in for the first condition the bank has no lamp for, counting any more.
 */
export function conditionLamps(conditions = []) {
  const first = new Map();
  for (const c of conditions) if (c?.slug && !first.has(c.slug)) first.set(c.slug, c);
  const lamp = (slug, c) => {
    const def = CONDITIONS[slug];
    const persist = slug === "persistent-damage" && c?.damageType ? PERSISTENT[c.damageType] : null;
    return {
      slug,
      short: persist?.short ?? def.short,
      icon: persist?.icon ?? def.icon,
      tone: def.tone,
      lit: Boolean(c),
      value: Number.isFinite(c?.value) && c.value > 0 ? c.value : null,
      name: c?.name ?? null,
      rule: c?.rule ?? ""
    };
  };
  const tiles = BANK.map((slug) => lamp(slug, first.get(slug)));
  const others = [...first.values()].filter((c) => !BANK.includes(c.slug) && CONDITIONS[c.slug]);
  const wild = others.length
    ? { ...lamp(others[0].slug, others[0]), wild: true, more: others.length - 1 }
    : { slug: null, short: "OTHER", icon: null, tone: "none", lit: false, value: null, name: null, rule: "", wild: true, more: 0 };
  return [...tiles, wild];
}

/**
 * A condition's name without its value: sf2e names a valued condition with it ("Frightened 2"), and every reader that
 * prints the label and the value side by side said "Frightened 2 2" (the deck's orb line and the dossier's tags, found
 * live 2026-11-30). A name that does not end in its value is left alone.
 */
export function bareConditionName(name, value) {
  const text = String(name ?? "").trim();
  if (!Number.isFinite(value)) return text;
  const tail = ` ${value}`;
  return text.endsWith(tail) ? text.slice(0, -tail.length).trimEnd() : text;
}

/** A bar graph's cells, lit from the bottom (index 0 is the bottom cell). */
export function barCells(on, of) {
  const count = Math.max(0, Math.floor(Number(of) || 0));
  const lit = Math.max(0, Math.min(count, Math.round(Number(on) || 0)));
  return Array.from({ length: count }, (_, i) => i < lit);
}

/** Focus points, a cell each; none when the character has no focus pool. */
export function focusGauge(focus) {
  const max = Math.floor(Number(focus?.max) || 0);
  if (max <= 0) return null;
  return { cells: barCells(focus.value, Math.min(max, 3)), label: `${Math.max(0, Number(focus.value) || 0)}/${max}` };
}

/** A shield's hit points in eight cells, and whether it is raised; none without a shield. */
export function shieldGauge(shield) {
  const max = Number(shield?.hp?.max) || 0;
  if (max <= 0) return null;
  const value = Math.max(0, Number(shield.hp.value) || 0);
  return { cells: barCells((value / max) * 8, 8), raised: Boolean(shield.raised), broken: Boolean(shield.broken) };
}

/**
 * Bulk as a wedge: ten slanted cells from nothing to sf2e's maximum, lit to what is carried, a tick at the point the
 * character becomes encumbered, and the carried/encumbered-at numbers. `w` x `h` is the wedge's own box.
 */
export function bulkGauge({ value, encumberedAfter, max } = {}, { w = 56, h = 32, of = 10 } = {}) {
  const top = Number(max) || 0;
  if (top <= 0) return null;
  const carried = Math.max(0, Number(value) || 0);
  const lit = Math.max(0, Math.min(of, Math.round((carried / top) * of)));
  const gap = 1.6;
  const y = (x) => (h - (x / w) * h).toFixed(1);
  const cells = Array.from({ length: of }, (_, i) => {
    const x0 = (i * w) / of + gap / 2, x1 = ((i + 1) * w) / of - gap / 2;
    return { points: `${x0.toFixed(1)},${h} ${x1.toFixed(1)},${h} ${x1.toFixed(1)},${y(x1)} ${x0.toFixed(1)},${y(x0)}`, on: i < lit };
  });
  const at = Math.max(0, Math.min(w, (Number(encumberedAfter) / top) * w));
  const tick = `${(at - 1).toFixed(1)},${h + 3} ${(at + 1).toFixed(1)},${h + 3} ${(at + 1).toFixed(1)},${(Number(y(at)) - 4).toFixed(1)} ${(at - 1).toFixed(1)},${(Number(y(at)) - 4).toFixed(1)}`;
  return { cells, tick, w, h, viewBox: `0 0 ${w} ${h + 4}`, label: `${carried}/${encumberedAfter}`, over: carried > Number(encumberedAfter) };
}

/**
 * The faces each seat's glass turns through with MODE (round two of the LCD design, as she chose it: round-2.js
 * instrument()): a player's CHAR, the default, and MACRO; the GM's TRACK, the default, PARTY and MACRO (phase 5,
 * 2026-11-30). SET shows only while an F key is being programmed; a player's legend names it, as drawn.
 */
export const SEAT_MODES = Object.freeze({
  player: Object.freeze(["char", "macro"]),
  director: Object.freeze(["track", "party", "macro"])
});
export const modesFor = (seat) => SEAT_MODES[seat === "director" ? "director" : "player"];
/** The faces printed beside the glass: the GM's three, a player's CHAR, MACRO and SET. */
export const legendModesFor = (seat) => (seat === "director" ? modesFor(seat) : DISPLAY_MODES);

/** Which face the display shows: the one this person chose, if their seat has it, else the seat's first. */
export function displayModeFor({ seat, stored } = {}) {
  const modes = modesFor(seat);
  return modes.includes(stored) ? stored : modes[0];
}

/** MODE pressed: the seat's next face, and round again after the last. */
export function nextDisplayMode(seat, current) {
  const modes = modesFor(seat);
  return modes[(modes.indexOf(current) + 1) % modes.length];
}

/** The GM's F keys: two, beside the four lamp keys (as drawn); a player has three beside the five sheet keys. */
export const GM_F_KEYS = 2;

/** A name as a segment display prints it: its first word, in capitals, at most `max` letters. */
export function segmentWord(name, max = 8) {
  return String(name ?? "").trim().split(/\s+/)[0].toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, max);
}

/** A track's bar has a cell a point, up to this many; a longer track is drawn to scale in as many. */
export const TRACK_CELLS = 13;

/**
 * TRACK's rows (the GM's glass): each track the episode declares, as core/book/tracks.mjs#trackView reads it (with
 * its declared `thresholds`), as a bar of its points (a countdown from its start, a count up to its last payoff or its
 * rival), its count over that top, and whether its next payoff is a step away or reached: what lights the TRACKS lamp
 * (Ingram, 2026-11-30: "a screen which keeps track of ongoing processes so that I'm aware of what to look out for").
 */
export function trackRows(views = []) {
  return views.filter((v) => v?.id).map((v) => {
    const value = Number.isFinite(Number(v.value)) ? Number(v.value) : 0;
    const ats = (v.thresholds ?? []).map((h) => Number(h?.at)).filter(Number.isFinite);
    const top = Math.max(1, value, v.kind === "countdown" ? Number(v.start) || 0 : Math.max(0, ...ats, Number(v.against?.value) || 0));
    const count = Math.min(TRACK_CELLS, top);
    const next = v.next && Number.isFinite(Number(v.next.at)) ? Number(v.next.at) : null;
    return {
      id: v.id,
      short: segmentWord(String(v.id).replace(/-/g, " ")),
      name: v.name ?? v.id,
      kind: v.kind ?? "progress",
      value,
      top,
      cells: barCells(top > count ? (value / top) * count : value, count),
      label: `${value}/${top}`,
      next,
      nextText: v.next?.text ?? null,
      near: next != null && Math.abs(next - value) <= 1,
      against: v.against ?? null
    };
  });
}

/**
 * ROLLS IN (TRACK's right side and the ROLLS lamp): of the seats asked (everyone at the table when nobody was named),
 * how many have rolled, from the check console's lights (foundry/check-console.mjs#cardLights). Null with no check open.
 */
export function rollsIn(lights = []) {
  const seats = lights.filter((l) => l && !l.empty);
  if (!seats.length) return null;
  const asked = seats.some((s) => s.asked) ? seats.filter((s) => s.asked) : seats;
  const done = asked.filter((s) => s.state && s.state !== "waiting").length;
  return { done, of: asked.length, label: `${done}/${asked.length}`, all: done >= asked.length };
}

/**
 * PARTY (the GM's glass): each character at the table with only the lamps lit on them, as CHAR lights them, or CLEAR;
 * `members`: [{ id, name, conditions }] (sf2e's conditions, read as CHAR reads them). Six at most, as drawn.
 */
export function partyRows(members = [], { max = 6, lamps = 5 } = {}) {
  return members.filter((m) => m?.name).slice(0, max).map((m) => {
    const lit = conditionLamps(m.conditions ?? []).filter((l) => l.lit);
    const shown = lit.slice(0, lamps);
    const more = lit.length - shown.length + lit.reduce((n, l) => n + (l.wild ? l.more ?? 0 : 0), 0);
    return { id: m.id ?? null, short: segmentWord(m.name), name: m.name, lamps: shown, more, clear: lit.length === 0 };
  });
}

/**
 * The GM's four lamp keys (as drawn: COMMS, WATCHER, ROLLS, TRACKS), each lit by itself, none of them a lever (her
 * rule of ten levers counts only what she must work by hand): COMMS while messages wait for an answer (the count),
 * WATCHER while the live-play agent is at work, ROLLS while a check is open (how many are in), TRACKS while a track's
 * next payoff is a step away or reached.
 */
export const GM_LAMPS = Object.freeze(["comms", "watcher", "rolls", "tracks"]);
export function gmLamps({ queue = 0, watcher = false, rolls = null, tracksNear = false } = {}) {
  const n = Math.max(0, Math.min(99, Math.trunc(Number(queue) || 0)));
  return [
    { id: "comms", lit: n > 0, small: n > 0 ? String(n).padStart(2, "0") : null },
    { id: "watcher", lit: Boolean(watcher), small: null },
    { id: "rolls", lit: Boolean(rolls), small: rolls?.label ?? null },
    { id: "tracks", lit: Boolean(tracksNear), small: null }
  ];
}

/**
 * The lamps' pictures: early dashboard warning lamps, drawn low-poly in a 24 x 24 box (round two of the LCD design).
 * A tortoise for slowed, a hare for quickened, the parking brake for immobilized, a flat battery for fatigued, a seat
 * belt for grabbed. A "cut" is drawn in the glass's own black, so it reads as a gap in the lit shape.
 */
export const LAMP_ICONS = Object.freeze({
  frightened: `<polygon fill="none" stroke-width="1.9" stroke-linejoin="round" points="12,3 22,20 2,20"/><polygon points="11,8.6 13,8.6 13,15 11,15"/><polygon points="11,16.4 13,16.4 13,18.4 11,18.4"/>`,
  sickened: `<circle cx="12" cy="12" r="8.4" fill="none" stroke-width="1.8"/><polygon points="8.4,8.6 10.2,8.6 10.2,10.6 8.4,10.6"/><polygon points="13.8,8.6 15.6,8.6 15.6,10.6 13.8,10.6"/><polyline fill="none" stroke-width="1.6" points="7.6,15.6 9.1,14 10.6,15.6 12.1,14 13.6,15.6 15.1,14 16.6,15.6"/>`,
  fire: `<polygon points="12,2.5 14.5,7 17.5,10.5 18,14.5 16,19 12,21 8,19 6,15 6.5,11.5 9,8.5 10,11 11.5,7"/><polygon class="cut" points="12,12.6 14.3,15.8 13.9,18.6 12,19.6 10.1,18.6 9.8,16"/>`,
  bleed: `<polygon points="12,3 16.5,10 18,14 17,17.5 14.5,20 12,20.6 9.5,20 7,17.5 6,14 7.5,10"/><polygon class="cut" points="9.2,14 10.4,13.4 10.8,16.6 12.4,18.2 11.6,19 9.6,17.4"/>`,
  acid: `<polygon points="10,3 14,9.6 15.4,13.6 14.4,17 12,19 10,19.4 7.6,19 5.4,17 4.6,13.6 6,9.6"/><circle cx="18.6" cy="8" r="2"/><circle cx="19" cy="14" r="1.4"/>`,
  electricity: `<polygon points="13.6,2 5,13.2 11,13.2 9,22 19,9.6 13,9.6 15.4,2"/>`,
  drained: `<polygon fill="none" stroke-width="1.8" stroke-linejoin="round" points="12,20 3.5,11.5 3.5,7.5 6.5,4.5 9.5,4.5 12,7 14.5,4.5 17.5,4.5 20.5,7.5 20.5,11.5"/><polygon points="12,20 5.4,13.4 18.6,13.4"/>`,
  suppressed: `<circle cx="6.5" cy="15.2" r="2.6"/><polygon points="2.4,22 3.4,18.8 9.6,18.4 11.2,22"/><polygon points="9,5.8 12,4.8 22,4.8 22,6.8 12,6.8"/><polygon points="12,9.6 15,8.6 22,8.6 22,10.6 15,10.6"/><polygon points="14.6,13.4 17.6,12.4 22,12.4 22,14.4 17.6,14.4"/>`,
  offguard: `<polygon fill="none" stroke-width="1.8" stroke-linejoin="round" points="12,2.6 20,5.6 19,13 12,21.4 5,13 4,5.6"/><polyline fill="none" stroke-width="1.7" points="12.4,3 10.4,8.2 13.6,11.2 10.8,15.2 12.2,20.6"/>`,
  prone: `<circle cx="4.6" cy="14.6" r="2.3"/><polygon points="7.6,13.2 21,13.2 21,16.4 7.6,16.4"/><polygon points="10.2,13.4 13.4,10 14.6,11 12.2,13.6"/><polygon points="2,19 22,19 22,20.4 2,20.4"/>`,
  grabbed: `<circle cx="12" cy="4.8" r="2.5"/><polygon points="8.4,8.6 15.6,8.6 17.2,13 16.2,20 7.8,20 6.8,13"/><polyline class="cut" points="8,8.8 17.4,19.6" fill="none" stroke-width="1.8"/>`,
  slowed: `<polygon points="3,16 5,11 8,8.5 13,8.5 16,11 17.5,16"/><polygon points="17,12.5 20.5,11 22.5,12.5 21,14.5 17.5,15"/><polygon points="4.5,15.5 7.5,15.5 7.5,19 4.5,19"/><polygon points="12.5,15.5 15.5,15.5 15.5,19 12.5,19"/><polygon points="3.4,14.6 1,16.6 3.6,16.6"/><polyline class="cut" points="6,15.6 8,11 13,11 15,15.6" fill="none" stroke-width="1.3"/>`,
  stunned: `<polygon points="6,3 7.2,6.8 11,8 7.2,9.2 6,13 4.8,9.2 1,8 4.8,6.8"/><polygon points="18,3 19.2,6.8 23,8 19.2,9.2 18,13 16.8,9.2 13,8 16.8,6.8"/><polygon points="12,11 13.2,14.8 17,16 13.2,17.2 12,21 10.8,17.2 7,16 10.8,14.8"/>`,
  fatigued: `<polygon fill="none" stroke-width="1.8" points="3,7.2 19,7.2 19,16.8 3,16.8"/><polygon points="19.6,10 21.6,10 21.6,14 19.6,14"/><polygon points="5,9.2 8,9.2 8,14.8 5,14.8"/>`,
  hidden: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><polygon points="2.4,12 7,7.6 12,6.6 17,7.6 21.6,12"/><circle cx="12" cy="13.6" r="2.4"/>`,
  quickened: `<polygon points="3,15 6,11.5 11,10.5 15,11.5 17,13.5 16,16 11,16.5 7,17"/><polygon points="16,10 19.5,9 21.5,10.5 20.5,12.5 17,13"/><polygon points="17,10 16.4,3.6 18,3.6 18.9,9.3"/><polygon points="19.1,9.4 20,4.2 21.5,4.7 20.5,9.9"/><polygon points="14,15.5 18.4,18 17.6,19.2 13,16.6"/><polygon points="4,15.5 1.8,19.6 3.5,19.9 6.6,16.6"/>`,
  clumsy: `<polyline fill="none" stroke-width="2" stroke-linejoin="round" points="2,18 6,11.5 9.5,16.5 13,10.5 16,14.5"/><polygon points="14.6,9.4 21.6,8.6 19.6,15.6"/>`,
  enfeebled: `<polyline fill="none" stroke-width="2" points="5,9.6 12,14.6 19,9.6"/><polygon points="1.6,6 5,6 6.6,13.4 3.2,13.4"/><polygon points="22.4,6 19,6 17.4,13.4 20.8,13.4"/><polygon points="10,18 14,18 12,21.4"/>`,
  stupefied: `<polygon points="7,8 9,4 15,4 18,7.4 17,11 13.2,13.4 13.2,16 10.8,16 10.8,12 15,9.4 15,7.6 13.6,6.2 10.4,6.2 9.2,8.6"/><polygon points="10.8,17.8 13.2,17.8 13.2,20.4 10.8,20.4"/>`,
  blinded: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><line x1="5" y1="4.6" x2="19" y2="19.4" stroke-width="2.2"/><line x1="19" y1="4.6" x2="5" y2="19.4" stroke-width="2.2"/>`,
  dazzled: `<circle cx="12" cy="12" r="4.3"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<polygon points="11,1.6 13,1.6 12.6,5.6 11.4,5.6" transform="rotate(${a} 12 12)"/>`).join("")}`,
  deafened: `<polygon points="3,9 7,9 12,4.6 12,19.4 7,15 3,15"/><line x1="15" y1="9" x2="21" y2="15" stroke-width="2"/><line x1="21" y1="9" x2="15" y2="15" stroke-width="2"/>`,
  restrained: `<circle cx="12" cy="4.8" r="2.5"/><polygon points="8.4,8.6 15.6,8.6 16.6,20 7.4,20"/><line class="cut" x1="5" y1="12.2" x2="19" y2="12.2" stroke-width="1.7"/><line class="cut" x1="5" y1="16.2" x2="19" y2="16.2" stroke-width="1.7"/>`,
  immobilized: `<circle cx="12" cy="12" r="6.6" fill="none" stroke-width="1.9"/><path fill-rule="evenodd" d="M10 8.4 H13.1 A2.5 2.5 0 0 1 13.1 13.4 H11.7 V15.8 H10 Z M11.7 9.9 V11.9 H13 A1 1 0 0 0 13 9.9 Z"/><path d="M4 6.2 A8.6 8.6 0 0 0 4 17.8" fill="none" stroke-width="1.7"/><path d="M20 6.2 A8.6 8.6 0 0 1 20 17.8" fill="none" stroke-width="1.7"/>`,
  confused: `<path fill="none" stroke-width="2" d="M18.4 8.4 A7.2 7.2 0 1 0 19.2 14"/><polygon points="15.4,8.8 21.2,5.2 21.6,11.6"/><polygon points="10.8,10.4 13.2,10.4 13.2,13.6 10.8,13.6"/>`,
  fascinated: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><polygon points="12,8 13,11 16,12 13,13 12,16 11,13 8,12 11,11"/>`,
  fleeing: `<circle cx="15.4" cy="4.4" r="2.2"/><polygon points="10.6,7.8 15.2,7.8 13.6,14 9,14"/><polygon points="9.2,13.4 11.6,14 8,19.6 5.4,20.6 5,19.2 7.2,18.2"/><polygon points="12.6,13.8 14.6,13.4 17.6,17 20.2,17.2 20,18.8 16.4,18.6"/><polygon points="12,9 16.6,10.4 19.2,8.2 20.2,9.2 16.8,12.4 11.6,11"/>`,
  paralyzed: `<path fill="none" stroke-width="2" d="M8 11 V8 A4 4 0 0 1 16 8 V11"/><polygon points="6,11 18,11 18,20.6 6,20.6"/><polygon class="cut" points="11,13.8 13,13.8 13,17.6 11,17.6"/>`,
  unconscious: `<polygon points="3,4 11.6,4 11.6,6 6.6,12.6 11.6,12.6 11.6,14.6 3,14.6 3,12.6 8,6 3,6"/><polygon points="13.6,10.6 20.6,10.6 20.6,12.2 16.6,17.6 20.6,17.6 20.6,19.2 13.6,19.2 13.6,17.6 17.6,12.2 13.6,12.2"/>`,
  wounded: `<polygon points="12,20.4 3.4,11.6 3.4,7.4 6.4,4.4 9.6,4.4 12,6.8 14.4,4.4 17.6,4.4 20.6,7.4 20.6,11.6"/><polyline class="cut" fill="none" stroke-width="1.6" points="12.6,5.4 10.6,9.4 13.6,12.4 11,16.4 12,20"/>`,
  doomed: `<polygon points="12,2.8 18,5 19.6,10.6 17.6,14.6 16.4,15 16.4,19.6 7.6,19.6 7.6,15 6.4,14.6 4.4,10.6 6,5"/><polygon class="cut" points="7.8,9.4 11,9.4 11,12.6 8.4,12.6"/><polygon class="cut" points="13,9.4 16.2,9.4 15.6,12.6 13,12.6"/><polygon class="cut" points="12,13.4 13,15.4 11,15.4"/><line class="cut" x1="10.2" y1="16.4" x2="10.2" y2="19.8" stroke-width="1.1"/><line class="cut" x1="13.8" y1="16.4" x2="13.8" y2="19.8" stroke-width="1.1"/>`,
  invisible: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><circle cx="12" cy="12" r="2.8"/><line class="cut" x1="4" y1="20.5" x2="20.5" y2="4" stroke-width="4"/><line x1="4" y1="20.5" x2="20.5" y2="4" stroke-width="1.9"/>`,
  concealed: `<polyline fill="none" stroke-width="1.9" points="2,7.6 6,5.6 10,7.6 14,5.6 18,7.6 22,5.6"/><polyline fill="none" stroke-width="1.9" points="2,13 6,11 10,13 14,11 18,13 22,11"/><polyline fill="none" stroke-width="1.9" points="2,18.4 6,16.4 10,18.4 14,16.4 18,18.4 22,16.4"/>`,
  untethered: `<ellipse cx="12" cy="13" rx="10" ry="3.6" fill="none" stroke-width="1.6" transform="rotate(-18 12 13)"/><circle cx="13.6" cy="6" r="2.2"/><polygon points="10.2,9 14.6,8.6 15.4,14 10.6,15.4"/>`,
  glitching: `<polygon points="3,4.6 12,4.6 12,7.6 3,7.6"/><polygon points="8,9.6 21,9.6 21,12.6 8,12.6"/><polygon points="3.6,14.4 10.6,14.4 10.6,17.4 3.6,17.4"/><polygon points="13,16.6 21,16.6 21,19.6 13,19.6"/>`,
  encumbered: `<polygon points="7.6,9 16.4,9 20.4,20.4 3.6,20.4"/><path fill="none" stroke-width="2" d="M9 9 A3 3.6 0 0 1 15 9"/>`,
  controlled: `<polygon points="3,2.6 21,2.6 21,4.6 3,4.6"/><line x1="6" y1="4.6" x2="8.6" y2="13" stroke-width="1.2"/><line x1="18" y1="4.6" x2="15.4" y2="13" stroke-width="1.2"/><line x1="12" y1="4.6" x2="12" y2="7.4" stroke-width="1.2"/><circle cx="12" cy="9.2" r="2"/><polygon points="9,12 15,12 16,21 8,21"/>`
});

/**
 * A condition's rule as plain text, from sf2e's description HTML: an enricher link keeps its label (@UUID[...]{Off-Guard}
 * reads "Off-Guard"), other enrichers and the tags go, entities are read, and a long rule is cut at `max` characters.
 */
export function plainRule(html, max = 420) {
  const text = String(html ?? "")
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
    .replace(/@\w+\[[^\]]*\]/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&minus;/g, "−")
    .replace(/&times;/g, "×")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** A lamp's picture as an SVG, or an empty string for a name with no picture. */
export function lampIconSvg(name) {
  const body = LAMP_ICONS[name];
  return body ? `<svg class="bi-cond__ico" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>` : "";
}
