// Tier 1 — the deck's display, its pure half (core/display.mjs; Ingram, 2026-11-30, round two of the LCD design: the
// hotbar's place becomes a glass display whose default shows the character as the round centre does not, and "status
// effects ... retro versions"): the conditions as fourteen dashboard lamps, the gauges, the sheet keys and the mode.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BANK, CONDITIONS, DISPLAY_MODES, F_KEY_SLOTS, LAMP_ICONS, PERSISTENT, SET_PAGE_SIZE, SHEET_KEYS, barCells, bulkGauge,
  conditionLamps, displayModeFor, fKeyName, fKeys, focusGauge, lampIconSvg, plainRule, setChoices, setPage, shieldGauge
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

test("the mode: CHAR by default, MACRO when chosen, and the GM's deck with nothing selected shows her macros", () => {
  assert.equal(displayModeFor({ seat: "player", hasSubject: true }), "char");
  assert.equal(displayModeFor({ seat: "player", hasSubject: true, stored: "macro" }), "macro");
  assert.equal(displayModeFor({ seat: "director", hasSubject: false }), "macro");
  assert.equal(displayModeFor({ seat: "director", hasSubject: true }), "char");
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
