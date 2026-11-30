// Tier 1 — the deck's display, its pure half (core/display.mjs; Ingram, 2026-11-30, round two of the LCD design: the
// hotbar's place becomes a glass display whose default shows the character as the round centre does not, and "status
// effects ... retro versions"): the conditions as fourteen dashboard lamps, the gauges, the sheet keys and the mode.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BANK, CONDITIONS, DISPLAY_MODES, F_KEY_SLOTS, GM_F_KEYS, GM_LAMPS, LAMP_ICONS, PERSISTENT, SEAT_MODES, SET_PAGE_SIZE, SHEET_KEYS,
  TRACK_CELLS, barCells, bulkGauge, conditionLamps, displayModeFor, fKeyName, fKeys, focusGauge, gmLamps, lampIconSvg,
  legendModesFor, nextDisplayMode, partyRows, plainRule, rollsIn, segmentWord, setChoices, setPage, shieldGauge, trackRows
} from "../module/blank-inheritance/scripts/core/display.mjs";

const c = (slug, extra = {}) => ({ slug, name: slug, value: NaN, damageType: null, rule: "", ...extra });

test("the bank is fourteen lamps: the thirteen commonest, every one faintly there, then one for any other", () => {
  const lamps = conditionLamps([]);
  assert.equal(lamps.length, 14);
  assert.deepEqual(lamps.slice(0, 13).map((l) => l.slug), [...BANK]);
  assert.ok(lamps.every((l) => !l.lit), "nothing on the character: nothing lit");
  assert.equal(lamps[13].wild, true);
  assert.equal(lamps[13].short, "OTHER");
  assert.ok(BANK.includes("suppressed"), "Starfinder's own Suppressed has its lamp");
});

test("a condition on the character lights its lamp, with its value and sf2e's own name and rule", () => {
  const lamps = conditionLamps([c("frightened", { name: "Frightened", value: 2, rule: "You're gripped by fear" }), c("off-guard", { name: "Off-Guard" })]);
  const fear = lamps.find((l) => l.slug === "frightened");
  assert.deepEqual([fear.lit, fear.value, fear.short, fear.tone, fear.name, fear.rule], [true, 2, "FEAR", "harm", "Frightened", "You're gripped by fear"]);
  const off = lamps.find((l) => l.slug === "off-guard");
  assert.deepEqual([off.lit, off.value, off.short, off.tone], [true, null, "OFF-G", "hinder"]);
});

test("persistent damage shows its damage type when lit", () => {
  const fire = conditionLamps([c("persistent-damage", { damageType: "fire" })]).find((l) => l.slug === "persistent-damage");
  assert.deepEqual([fire.short, fire.icon], ["FIRE", "fire"]);
  const bleed = conditionLamps([c("persistent-damage", { damageType: "bleed" })]).find((l) => l.slug === "persistent-damage");
  assert.deepEqual([bleed.short, bleed.icon], ["BLEED", "bleed"]);
  const odd = conditionLamps([c("persistent-damage", { damageType: "sonic" })]).find((l) => l.slug === "persistent-damage");
  assert.deepEqual([odd.short, odd.icon], ["PERS", "fire"], "a type with no lamp of its own keeps the generic one");
});

test("the fourteenth lamp stands in for the first other condition and counts the rest; unknown slugs are left out", () => {
  const lamps = conditionLamps([c("clumsy", { value: 1 }), c("blinded"), c("friendly"), c("dying", { value: 1 }), c("frightened", { value: 1 })]);
  const wild = lamps[13];
  assert.deepEqual([wild.slug, wild.lit, wild.value, wild.more, wild.short], ["clumsy", true, 1, 1, "CLUMSY"]);
  assert.equal(lamps.filter((l) => l.lit).length, 2, "frightened and the wildcard; an attitude and dying are not the display's");
});

test("every lamp has its picture, drawn as an SVG", () => {
  for (const def of [...Object.values(CONDITIONS), ...Object.values(PERSISTENT)]) assert.ok(LAMP_ICONS[def.icon], `no picture for ${def.icon}`);
  for (const def of Object.values(CONDITIONS)) assert.ok(def.short.length <= 6, `${def.short} fits a lamp`);
  assert.match(lampIconSvg("slowed"), /^<svg class="bi-cond__ico" viewBox="0 0 24 24" aria-hidden="true">.+<\/svg>$/);
  assert.equal(lampIconSvg("no-such"), "");
});

test("the gauges: focus a cell a point, the shield in eight and raised or not, Bulk as a wedge with the encumbered point", () => {
  assert.deepEqual(barCells(2, 3), [true, true, false]);
  assert.equal(focusGauge({ value: 1, max: 0 }), null, "no focus pool, no gauge");
  assert.deepEqual(focusGauge({ value: 2, max: 3 }).cells, [true, true, false]);
  assert.equal(shieldGauge(null), null);
  const shield = shieldGauge({ hp: { value: 10, max: 20 }, raised: true });
  assert.equal(shield.cells.filter(Boolean).length, 4);
  assert.equal(shield.raised, true);
  const bulk = bulkGauge({ value: 4, encumberedAfter: 7, max: 12 });
  assert.equal(bulk.cells.length, 10);
  assert.equal(bulk.cells.filter((x) => x.on).length, 3, "4 of 12 lights three of ten");
  assert.equal(bulk.label, "4/7");
  assert.equal(bulk.over, false);
  assert.equal(bulk.viewBox, "0 0 56 36");
  assert.equal(bulkGauge({ value: 8, encumberedAfter: 7, max: 12 }).over, true);
  assert.equal(bulkGauge({ value: 1, encumberedAfter: 0, max: 0 }), null);
});

test("the faces: a player's CHAR then MACRO; the GM's TRACK, PARTY and MACRO (phase 5, as round two drew them); MODE goes round", () => {
  assert.deepEqual(SEAT_MODES.player, ["char", "macro"]);
  assert.deepEqual(SEAT_MODES.director, ["track", "party", "macro"]);
  assert.equal(displayModeFor({ seat: "player" }), "char");
  assert.equal(displayModeFor({ seat: "player", stored: "macro" }), "macro");
  assert.equal(displayModeFor({ seat: "player", stored: "track" }), "char", "a player's glass has no TRACK");
  assert.equal(displayModeFor({ seat: "director" }), "track", "the GM's default");
  assert.equal(displayModeFor({ seat: "director", stored: "char" }), "track", "the GM's old CHAR becomes TRACK");
  assert.equal(displayModeFor({ seat: "director", stored: "party" }), "party");
  assert.deepEqual(["track", "party", "macro"].map((m) => nextDisplayMode("director", m)), ["party", "macro", "track"]);
  assert.deepEqual(["char", "macro"].map((m) => nextDisplayMode("player", m)), ["macro", "char"]);
  assert.deepEqual(legendModesFor("director"), ["track", "party", "macro"]);
  assert.deepEqual(legendModesFor("player"), DISPLAY_MODES);
  assert.equal(GM_F_KEYS, 2, "two F keys beside the four lamp keys, as drawn");
});

test("TRACK's rows: a bar a point up to the last payoff (or the rival), a countdown from its start, and a payoff a step away lights", () => {
  const bells = { id: "bells", name: "Bells", kind: "progress", value: 11, start: 0, against: { name: "Section Eight", value: 12 }, thresholds: [{ at: 12, text: "a tie" }, { at: 13, text: "a win" }], next: { at: 12, text: "a tie" } };
  const daylight = { id: "daylight", name: "Daylight", kind: "countdown", value: 4, start: 6, thresholds: [{ at: 0, text: "time to go" }], next: { at: 0, text: "time to go" } };
  const [b, d] = trackRows([bells, daylight]);
  assert.deepEqual([b.short, b.label, b.cells.length, b.cells.filter(Boolean).length, b.near], ["BELLS", "11/13", 13, 11, true]);
  assert.deepEqual([d.short, d.label, d.cells.length, d.cells.filter(Boolean).length, d.near], ["DAYLIGHT", "4/6", 6, 4, false]);
  assert.equal(trackRows([{ ...daylight, value: 1 }])[0].near, true, "one step from its payoff");
  const long = trackRows([{ id: "regard", kind: "influence", value: 20, thresholds: [{ at: 26 }], next: { at: 26 } }])[0];
  assert.deepEqual([long.cells.length, long.cells.filter(Boolean).length, long.label], [TRACK_CELLS, 10, "20/26"], "a longer track drawn to scale");
  assert.deepEqual(trackRows([{ id: "x", kind: "progress", value: null, start: 0 }])[0].label, "0/1", "nothing moved yet");
  assert.equal(segmentWord("Section Four's regard"), "SECTION");
  assert.equal(segmentWord("section-four regard".replace(/-/g, " ")), "SECTION");
});

test("ROLLS IN: of the seats asked (everyone when nobody was named), how many have rolled; nothing open, nothing", () => {
  assert.equal(rollsIn([]), null);
  assert.deepEqual(rollsIn([{ asked: true, state: "success" }, { asked: true, state: "waiting" }, { asked: false, state: "waiting" }, { empty: true }]), { done: 1, of: 2, label: "1/2", all: false });
  assert.equal(rollsIn([{ asked: false, state: "rolled" }, { asked: false, state: "crit" }]).label, "2/2", "nobody named: the whole table");
});

test("PARTY: each character with only the lamps lit on them, CLEAR when none, the rest counted; six at most", () => {
  const rows = partyRows([
    { id: "a", name: "Console test player A (character)", conditions: [{ slug: "frightened", value: 2 }, { slug: "blinded" }, { slug: "deafened" }] },
    { id: "b", name: "Console test player B (character)", conditions: [] }
  ]);
  assert.deepEqual(rows.map((r) => [r.short, r.lamps.map((l) => l.short), r.more, r.clear]), [["CONSOLE", ["FEAR", "BLIND"], 1, false], ["CONSOLE", [], 0, true]]);
  assert.equal(rows[0].lamps[0].value, 2);
  assert.equal(partyRows(Array.from({ length: 8 }, (_, i) => ({ id: String(i), name: `P${i}` }))).length, 6);
});

test("the GM's lamp keys light by themselves: COMMS with the queue's count, WATCHER, ROLLS with how many are in, TRACKS", () => {
  assert.deepEqual(GM_LAMPS, ["comms", "watcher", "rolls", "tracks"]);
  assert.deepEqual(gmLamps().map((l) => l.lit), [false, false, false, false], "nothing waiting, nothing lit");
  const lit = gmLamps({ queue: 2, watcher: true, rolls: { label: "3/6", all: false }, tracksNear: true });
  assert.deepEqual(lit.map((l) => [l.id, l.lit, l.small]), [["comms", true, "02"], ["watcher", true, null], ["rolls", true, "3/6"], ["tracks", true, null]]);
  assert.equal(gmLamps({ queue: 250 })[0].small, "99");
});

test("the sheet keys open sf2e's own tabs, and a rule is read as plain text with its links' labels kept", () => {
  assert.deepEqual(SHEET_KEYS.map((k) => k.tab), ["actions", "inventory", "spellcasting", "feats", "effects"]);
  // regression, found writing this test: an undecoded "&ndash;" would show as itself, the tooltip escaping it again
  assert.equal(plainRule("<p>You're @UUID[Compendium.sf2e.conditionitems.Item.x]{Off-Guard} and take a &ndash;2 penalty.</p>"), "You're Off-Guard and take a –2 penalty.");
  assert.equal(plainRule("it&#39;s &#x2212;1"), "it's −1");
  assert.equal(plainRule("<p>a &amp; b @Check[fortitude|dc:20]</p>"), "a & b");
  assert.ok(plainRule("x".repeat(600)).length <= 420);
});

// Phase 2b (2026-11-30): F1 to F3 and SET, round two of the LCD design as she chose it ("the three F keys are your own
// shortcuts ... SET programs an F key: pick from the list, or drop anything from your sheet onto the key").

test("F1 to F3 are the hotbar's slots 41 to 43, each named by its macro without the kind before a colon", () => {
  assert.deepEqual([...F_KEY_SLOTS], [41, 42, 43], "the hotbar's page 5, so MACRO shows them there too");
  assert.equal(fKeyName("Strike: Pistol"), "Pistol", "sf2e names a strike's macro so");
  assert.equal(fKeyName("Area Fire: Seeker Rifle"), "Seeker Rifle");
  assert.equal(fKeyName("Seek"), "Seek");
  assert.equal(fKeyName("Administer First Aid: Stabilize"), "Stabilize", "the variant is the specific part; the tooltip has it all");
  assert.equal(fKeyName("  Lights  "), "Lights");
  assert.equal(fKeyName(null), "");
});

test("the F keys from the hotbar's page 5: empty, named, and the one being set", () => {
  const keys = fKeys([{ slot: 41, macro: { id: "m1", name: "Strike: Pistol" } }, { slot: 42, macro: null }, { slot: 50, macro: { id: "x", name: "Not an F key" } }], { setting: 43 });
  assert.deepEqual(keys.map((k) => k.tag), ["F1", "F2", "F3"]);
  assert.deepEqual(keys.map((k) => k.slot), [41, 42, 43]);
  assert.deepEqual([keys[0].name, keys[0].full, keys[0].macroId, keys[0].empty], ["Pistol", "Strike: Pistol", "m1", false]);
  assert.deepEqual(keys.map((k) => k.empty), [false, true, true]);
  assert.deepEqual(keys.map((k) => k.setting), [false, false, true]);
  assert.deepEqual(fKeys().map((k) => k.empty), [true, true, true]);
});

test("SET's choices: Clear first for a key that holds something, then strikes, the deck's actions, the person's macros, each once", () => {
  const list = setChoices({
    strikes: [{ index: 0, label: "Strike: Pistol" }, { index: 2, label: "Strike: Fist" }],
    actions: [{ id: "seek", slug: "seek", label: "Seek" }, { id: "seek", slug: "seek", label: "Seek" }, { id: "administer-first-aid:stabilize", slug: "administer-first-aid", variant: "stabilize", label: "Administer First Aid: Stabilize" }],
    macros: [{ id: "m9", name: "Lights" }],
    canClear: true,
    clearLabel: "Clear"
  });
  assert.deepEqual(list.map((c) => c.kind), ["clear", "strike", "strike", "action", "action", "macro"]);
  assert.deepEqual(list.map((c) => c.key), ["clear:clear", "strike:0", "strike:2", "action:seek", "action:administer-first-aid:stabilize", "macro:m9"]);
  assert.equal(list[2].index, 2, "a strike keeps its place in sf2e's list of actions, which its macro is made from");
  assert.deepEqual([list[4].slug, list[4].variant], ["administer-first-aid", "stabilize"]);
  assert.equal(setChoices({ macros: [{ id: "a", name: "A" }] })[0].kind, "macro", "nothing to clear on an empty key");
  // found live 2026-11-30: the module's own macros all begin "Blank Inheritance:", so the GM's list read as fragments
  const own = setChoices({ macros: [{ id: "b", name: "Blank Inheritance: Admin Panel" }] })[0];
  assert.deepEqual([own.label, own.full], ["Admin Panel", "Blank Inheritance: Admin Panel"], "named as its F key will be; the tooltip has it all");
  assert.equal(list[1].full, "Strike: Pistol", "a strike keeps its kind in the list");
  assert.deepEqual(setChoices(), []);
});

test("SET shows six choices at a time, its page held inside the list; SET is one of the glass's faces", () => {
  const many = Array.from({ length: 14 }, (_, i) => ({ kind: "macro", key: `macro:${i}`, label: `M${i}` }));
  assert.equal(SET_PAGE_SIZE, 6, "three across and two down in the gallery; two across and three down at 14px");
  assert.deepEqual(setPage(many, 0).items.map((c) => c.label), ["M0", "M1", "M2", "M3", "M4", "M5"]);
  assert.deepEqual(setPage(many, 2), { items: many.slice(12), page: 2, pages: 3, paged: true });
  assert.equal(setPage(many, 9).page, 2);
  assert.equal(setPage(many, -4).page, 0);
  assert.deepEqual(setPage([], 0), { items: [], page: 0, pages: 1, paged: false });
  assert.deepEqual([...DISPLAY_MODES], ["char", "macro", "set"]);
  assert.equal(displayModeFor({ seat: "player", hasSubject: true, stored: "set" }), "char", "SET is never stored: a reload ends it");
});
