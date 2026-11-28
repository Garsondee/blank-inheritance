// A scene's rooms entry made from the GM Book page and the stage (core/rooms/page.mjs), and what the six found at a place
// kept between visits (core/rooms/places.mjs): design/stagecraft/rooms.md §8.1, §8.4 and §8.5. Small made-up data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeRoomsEntry, pageForBackdrop } from "../module/blank-inheritance/scripts/core/rooms/page.mjs";
import { emptyPlaces, normalizePlaces, rememberPlace, placeMemory, forgetPlace } from "../module/blank-inheritance/scripts/core/rooms/places.mjs";
import { roomsEntry } from "../module/blank-inheritance/scripts/core/rooms/live.mjs";
import { RESET_SETTINGS, KEPT_SETTINGS } from "../module/blank-inheritance/scripts/core/admin.mjs";

const PAGE = {
  place: "at-test-warehouse",
  arrive: "yard@outside",
  round: "danger",
  roundSays: "the fire, about a minute",
  finds: "auto",
  sheets: { outside: "the yard", ground: "the office" },
  outside: { island: "The island" },
  placeRule: { magic: "none", why: "the Rock drinks magic" },
  order: ["yard", "office"],
  people: [{ id: "porter", name: "Mr. Porter", at: "office@ground", hidden: true }],
  rooms: {
    yard: { id: "yard", label: "The yard", floors: ["outside"], starts: "discovered", leads: [], hidden: [], notice: [], crowd: false, here: "Puddles." },
    office: { id: "office", label: "The office", floors: ["ground"], starts: "entered", leads: [], hidden: [{ id: "ledger", name: "the ledger", dc: 18, knows: [], thorough: false }], investigate: null, magic: null, environment: { heat: "warm" }, notice: [{ who: "porter", name: "Mr. Porter", dc: 15 }], crowd: true }
  }
};
const STAGE = { plan: null, darken: 0.6, stages: { office: "test-office-stage" }, people: [{ id: "porter", at: "yard@outside", name: "Old words", img: "portrait-x" }], arrive: "office@ground", rooms: { yard: { hidden: [{ id: "old" }] } } };

test("the page gives every story field and the stage the drawing's; the table reads the result as it reads any entry", () => {
  const e = roomsEntry(mergeRoomsEntry(PAGE, STAGE));
  assert.equal(e.plan, "at-test-warehouse", "the plan is the place's when the stage names none");
  assert.equal(e.arrive, "yard@outside", "where the six arrive is the page's");
  assert.equal(e.round, "danger");
  assert.equal(e.finds, "auto");
  assert.deepEqual(e.place, { magic: "none", why: "the Rock drinks magic" });
  assert.deepEqual(e.people, [{ id: "porter", at: "office@ground", name: "Mr. Porter", img: "portrait-x", hidden: true }], "where and who from the page, the picture from the stage");
  assert.deepEqual(Object.keys(e.rooms), ["yard", "office"]);
  assert.deepEqual(e.rooms.office.hidden, PAGE.rooms.office.hidden, "the checks are the page's, never the stage's");
  assert.equal(e.rooms.office.crowd, true);
  assert.deepEqual(e.stages, { office: "test-office-stage" });
  assert.equal(roomsEntry(mergeRoomsEntry(PAGE, { ...STAGE, plan: "at-other" })).plan, "at-other", "a stage may still name its own plan");
  assert.deepEqual(mergeRoomsEntry(PAGE, STAGE).sheets, { outside: "the yard", ground: "the office" }, "the sheets' names are the page's");
  assert.deepEqual(mergeRoomsEntry(PAGE, STAGE).outside, { island: "The island" }, "and the names of the places a way out leads to");
});

test("with no page rooms the stage's entry is used as it is; with neither there is no building", () => {
  assert.deepEqual(mergeRoomsEntry(null, STAGE), STAGE);
  assert.equal(mergeRoomsEntry(null, null), null);
  assert.equal(roomsEntry(mergeRoomsEntry(PAGE, null)).plan, "at-test-warehouse", "a page alone is enough");
});

test("a Foundry scene finds its page by backdrop, the live page first when two pages share it", () => {
  const pages = [{ scene: { id: "a", backdrop: "bd-1", rooms: PAGE } }, { scene: { id: "b", backdrop: "bd-1", rooms: PAGE } }, { scene: { id: "c", backdrop: "bd-1", rooms: null } }];
  assert.equal(pageForBackdrop(pages, { sourceId: "bd-1" })?.id, "a");
  assert.equal(pageForBackdrop(pages, { sourceId: "bd-1", live: "b" })?.id, "b");
  assert.equal(pageForBackdrop(pages, { briefRef: "bd-1", sourceId: "zzz" })?.id, "a", "a briefRef wins over the sourceId, as the Book matches backdrops");
  assert.equal(pageForBackdrop(pages, { sourceId: "bd-2" }), null);
  assert.equal(pageForBackdrop(pages, { sourceId: "b", briefRef: "bd-1" })?.id, "b", "a page whose own id is the scene's sourceId wins");
});

test("between visits: what was found at a place is kept by its id, and comes back when the building is put up again", () => {
  const state = { rooms: ["yard", "office", "yard"], revealed: ["iron-door"], floors: ["outside", "ground"], wayStates: { "loading-door": "open" } };
  let rec = rememberPlace(emptyPlaces(), "at-test-warehouse", state, { at: 5 });
  assert.deepEqual(placeMemory(rec, "at-test-warehouse"), { found: ["office", "yard"], revealed: ["iron-door"], unfolded: ["ground", "outside"], wayStates: { "loading-door": "open" } });
  assert.deepEqual(placeMemory(rec, "at-elsewhere"), { found: [], revealed: [], unfolded: [], wayStates: {} }, "a new place knows nothing");
  rec = rememberPlace(rec, "at-elsewhere", { rooms: ["a"] });
  assert.deepEqual(Object.keys(forgetPlace(rec, "at-test-warehouse").places), ["at-elsewhere"]);
  assert.deepEqual(forgetPlace(rec), emptyPlaces());
  assert.deepEqual(normalizePlaces({ v: 0, places: { x: {} } }), emptyPlaces(), "an older record is replaced, not trusted");
  assert.deepEqual(normalizePlaces({ v: 1, places: { x: { found: ["b", "a", 3] } } }).places.x.found, ["a", "b"]);
});

test("a reset leaves the places alone (rooms.md §8.5): roomsPlaces is kept, with its reason", () => {
  assert.ok(!RESET_SETTINGS.includes("roomsPlaces"));
  assert.match(KEPT_SETTINGS.roomsPlaces ?? "", /between visits/);
});
