// A GM Book page's ## Rooms (core/book/rooms.mjs, design/stagecraft/rooms.md §8.3), on small made-up pages, never the
// live ones (C155): what the page reads into, that it is exactly what rooms mode's checks take (core/rooms/explore.mjs),
// that its ids are made by rule, and that every mistake names its line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseScene, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { roomId, wayIdBetween, roomsProblems, waysOf } from "../../module/blank-inheritance/scripts/core/book/rooms.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";
import { roundTriggers, pressedCheck, foundInTime, outcomes } from "../../module/blank-inheritance/scripts/core/rooms/explore.mjs";

const page = (rooms, { levers = "", people = "", stage = "" } = {}) => `---
id: t9s1-the-warehouse
title: The Warehouse
shape: explore
---

The point: The six search a made-up warehouse.

## Levers
### Look · The ledger {#the-ledger}
gets: What the ledger says.
${levers}

## People
### Mr. Porter {#porter}
here: By the stove.
${people}
${stage ? `\n## Stage\n${stage}\n` : ""}
## Rooms
${rooms}
`;

const HOUSE = `place: at-test-warehouse
arrive: the yard
round: explore, ten minutes
finds: on her press
sheets: ground, the warehouse floor; first, the loft; outside, the yard

### The yard {#yard}
floor: outside
starts: discovered
leads: the office; the store, by the loading door (locked)
here: Puddles, and a crane.

### The office {#office}
floor: ground
starts: found by going in
leads: the yard; the stair; the store
here: A stove and a desk.
hidden: the ledger | perception 18 | knows: dockhand | reveals: strongroom | tell: A ledger under the floor, and a key.
investigate: the desk | society, accounting lore | 16 | Critical success: the whole fiddle. | Success: a name. | Failure: nothing. | Critical failure: a false lead, the wrong name.
environment: heat, warm
notice: porter 15

### The store {#store}
floor: ground
starts: discovered
leads: the office; the yard, by the loading door (locked); the strongroom, by the iron door (hidden)
hidden: the iron door | perception 20 | thorough | tell: A door behind the crates.
hidden: a gas leak | stealth 17 | hazard, trained
magic: here, rank 2, arcane
notice: a crowd

### The stair {#stair}
floor: ground, first
starts: discovered
leads: every floor; the office

### The strongroom {#strongroom}
floor: ground
starts: hidden, behind the crates
leads: the store, by the iron door (hidden)
`;

const read = (rooms = HOUSE, opts) => parseScene(page(rooms, opts), { file: "t9/01-the-warehouse.md" });
const throwsAt = (rooms, re, opts) => assert.throws(() => read(rooms, opts), (err) => err instanceof BookParseError && re.test(err.message) && err.line > 0);

test("the head: the place (also its plan's id), where the six arrive as a landing, the round, the finds", () => {
  const r = read().rooms;
  assert.equal(r.place, "at-test-warehouse");
  assert.equal(r.arrive, "yard@outside");
  assert.equal(r.round, "explore");
  assert.equal(r.roundSays, "ten minutes");
  assert.equal(r.finds, "press");
  assert.equal(r.placeRule, null);
  assert.deepEqual(r.order, ["yard", "office", "store", "stair", "strongroom"], "the page's order, which is the rooms table's");
  assert.deepEqual(r.floors, ["ground", "first", "outside"], "the building's floors bottom up, then outside");
  assert.deepEqual(r.sheets, { ground: "the warehouse floor", first: "the loft", outside: "the yard" }, "what each floor's sheet is called on screen");
});

test("a room: its floors, how it starts, where it leads, and what the GM sees", () => {
  const { rooms } = read().rooms;
  assert.deepEqual(rooms.stair.floors, ["ground", "first"]);
  assert.equal(rooms.office.starts, "entered");
  assert.equal(rooms.strongroom.starts, "hidden");
  assert.equal(rooms.strongroom.startsHow, "behind the crates");
  assert.equal(rooms.office.here, "A stove and a desk.");
  assert.deepEqual(rooms.store.leads.map((l) => [l.to, l.by, l.hidden, l.locked]), [["office", null, false, false], ["yard", "loading-door", false, true], ["strongroom", "iron-door", true, false]]);
  assert.ok(rooms.stair.leads[0].every, "a stair leads to every floor");
});

test("the five parts are exactly what rooms mode's checks take for a room", () => {
  const { rooms } = read().rooms;
  assert.deepEqual(rooms.office.hidden, [{ id: "ledger", name: "the ledger", knows: ["dockhand"], thorough: false, dc: 18, reveals: "strongroom", tell: "A ledger under the floor, and a key." }]);
  assert.deepEqual(rooms.office.investigate, { id: "desk", name: "the desk", skills: ["society", "accounting-lore"], dc: 16, degrees: { criticalSuccess: "the whole fiddle.", success: "a name.", failure: "nothing.", criticalFailure: "a false lead, the wrong name." } });
  assert.deepEqual(rooms.store.hidden[1], { id: "a-gas-leak", name: "a gas leak", knows: [], thorough: false, stealthDc: 17, hazard: { minRank: 1 } });
  assert.equal(rooms.store.hidden[0].thorough, true);
  assert.deepEqual(rooms.store.magic, { here: true, rank: 2, source: "arcane" });
  assert.deepEqual(rooms.office.environment, { heat: "warm" });
  assert.deepEqual(rooms.office.notice, [{ who: "porter", dc: 15, name: "Mr. Porter" }], "a notice takes its person's name from the page");
  assert.equal(rooms.store.crowd, true);

  // and explore.mjs runs on them as they are: a Searcher's first round in the office looks for the ledger
  const r = read().rooms;
  const pcs = { a: { activities: ["search"], perceptionRank: 1 }, b: { activities: ["investigate"], skills: { society: 7 } } };
  const t = roundTriggers({ positions: { a: "office@ground", b: "office@ground" }, rooms: r.rooms, pcs });
  assert.deepEqual(t.checks.map((c) => [c.kind, c.dcs.map((d) => d.dc)]), [["search", [18]], ["investigate", [16]]]);
  assert.equal(outcomes(t.checks[1], { total: 6, die: 4 }).said, "a false lead, the wrong name.");
  assert.deepEqual(pressedCheck({ who: "a", landing: "store@ground", room: r.rooms.store, pc: pcs.a }).dcs.map((d) => d.id), ["iron-door", "a-gas-leak"]);
  assert.deepEqual(foundInTime(r.rooms.store).map((x) => x.id), ["iron-door", "a-gas-leak"]);
});

test("ids are made by rule: a room's from its label, a way's from its name, an unnamed way's from its two rooms", () => {
  assert.equal(roomId("The cellar"), "cellar");
  assert.equal(roomId("The ledgers' floor"), "ledgers-floor");
  assert.equal(roomId("the coal door"), "coal-door");
  assert.equal(wayIdBetween("yard", "office"), "office--yard");
  const ways = waysOf(read().rooms);
  assert.deepEqual(ways.map((w) => w.id), ["office--yard", "loading-door", "office--stair", "office--store", "iron-door"]);
  assert.deepEqual(ways.find((w) => w.id === "iron-door").hiddenFrom.sort(), ["store", "strongroom"]);
  const wrong = read(HOUSE.replace("### The yard {#yard}", "### The yard {#front}").replace("arrive: the yard", "arrive: front"));
  const found = roomsProblems(wrong.rooms, { people: wrong.people });
  assert.ok(found.some((p) => /has the id "front"; its label gives "yard"/.test(p.message)));
});

test("room: on a person is where they stand; on a lever or a landing it groups them; @room: on a cue fires when it is found", () => {
  const s = read(HOUSE, { people: "room: the office", levers: "room: office", stage: "- office-found @room:office: The stove ticks." });
  assert.deepEqual(s.rooms.people, [{ id: "porter", name: "Mr. Porter", at: "office@ground", hidden: false }]);
  assert.deepEqual(s.rooms.levers, { "the-ledger": "office" });
  assert.deepEqual(s.rooms.cues, { "office-found": "office" });
  assert.equal(s.stage[0].lever, null, "a room anchor is not a lever");
  const up = read(HOUSE, { people: "room: the stair, first (hidden)" });
  assert.deepEqual(up.rooms.people[0], { id: "porter", name: "Mr. Porter", at: "stair@first", hidden: true });
});

test("a way out of the building is marked (out), and a lead may say \"by\" without a comma", () => {
  const s = read(HOUSE.replace("leads: the office; the store, by the loading door (locked)", "leads: the office; the store, by the loading door (locked); the street by the gate (out)").replace("leads: the store, by the iron door (hidden)", "leads: the store by the iron door (hidden); the sea (out)"));
  const yard = s.rooms.rooms.yard.leads.find((l) => l.out);
  assert.deepEqual([yard.to, yard.by, yard.out], ["street", "gate", true]);
  assert.deepEqual(s.rooms.rooms.strongroom.leads.map((l) => [l.to, l.by, l.hidden, l.out]), [["store", "iron-door", true, false], ["sea", null, false, true]]);
  assert.deepEqual(roomsProblems(s.rooms, { people: s.people }), [], "the street and the sea are not the page's rooms, and need not be");
  assert.deepEqual(waysOf(s.rooms).filter((w) => w.out).map((w) => w.id), ["gate", "sea--strongroom"]);
});

test("every floor's sheet is named by the page; a sheet for a floor no room is on is a mistake", () => {
  const run = (rooms) => {
    const s = read(rooms);
    return roomsProblems(s.rooms, { people: s.people });
  };
  assert.deepEqual(run(HOUSE.replace("; first, the loft", "")).map((p) => [p.level, p.message]), [["warning", 'the first floor\'s sheet has no name: add it to "sheets:" at the head of ## Rooms']]);
  assert.ok(run(HOUSE.replace("; outside, the yard", "; outside, the yard; roof, the leads")).some((p) => p.level === "error" && /names the roof floor, which no room is on/.test(p.message)));
  throwsAt(HOUSE.replace("first, the loft", "attic, the loft"), /a sheet is "<floor>, <what it is called>"/);
});

test("investigate may give a DC for each skill; the first is the fallback", () => {
  const s = read(HOUSE.replace("| society, accounting lore | 16 |", "| society, accounting lore | society 16, accounting lore 14 |"));
  assert.deepEqual(s.rooms.rooms.office.investigate.dcBySkill, { society: 16, "accounting-lore": 14 });
  assert.equal(s.rooms.rooms.office.investigate.dc, 16);
  const r = roundTriggers({ positions: { b: "office@ground" }, rooms: s.rooms.rooms, pcs: { b: { activities: ["investigate"], investigateSkill: "accounting-lore", skills: {} } } });
  assert.equal(r.checks[0].statistic, "accounting-lore");
  throwsAt(HOUSE.replace("| society, accounting lore | 16 |", "| society, accounting lore | society 16 |"), /give each skill its DC, in the same order/);
  throwsAt(HOUSE.replace("| society, accounting lore | 16 |", "| society, accounting lore | sixteen |"), /investigate's DC is a number, or/);
});

test("the places a way out leads to are named by the page, for the plan", () => {
  const s = read(HOUSE.replace("leads: the office; the store, by the loading door (locked)", "leads: the office; the store, by the loading door (locked); the street, by the gate (out)"));
  assert.deepEqual(s.rooms.outside, { street: "The street" });
});

test("every mistake names its line", () => {
  throwsAt(HOUSE.replace("place: at-test-warehouse\n", ""), /needs its place:/);
  throwsAt(HOUSE.replace("round: explore, ten minutes", "round: brisk"), /a round is "explore/);
  throwsAt(HOUSE.replace("finds: on her press", "finds: whenever"), /finds are "on her press" or "by themselves"/);
  throwsAt(HOUSE.replace("floor: outside", "floor: attic"), /"attic" is not a floor/);
  throwsAt(HOUSE.replace("starts: found by going in", "starts: maybe"), /a room starts/);
  throwsAt(HOUSE.replace("hidden: the ledger | perception 18 | knows: dockhand |", "hidden: the ledger |"), /nothing finds "the ledger"/);
  throwsAt(HOUSE.replace("| 16 |", "| hard |"), /investigate's DC is a number/);
  throwsAt(HOUSE.replace(" | Critical failure: a false lead, the wrong name.", ""), /investigate is "name \| skills/);
  throwsAt(HOUSE.replace("notice: porter 15", "notice: porter"), /a notice is "<person id> <Perception DC>"/);
  throwsAt(HOUSE.replace("here: A stove and a desk.", "smell: soot"), /"smell:" is not a line of a room/);
  throwsAt(HOUSE.replace("arrive: the yard", "arrive: the stair"), /is on ground, first: say which/);
  throwsAt(HOUSE.replace("arrive: the yard", "arrive: the attic"), /"the attic" is not one of the page's rooms/);
  throwsAt(HOUSE, /"room:" belongs|not one of the page's rooms/, { stage: "- found @room:cellar: Boo." });
  assert.throws(() => parseScene(page("x").replace(/## Rooms[\s\S]*$/, "").replace("gets: What the ledger says.", "gets: x.\nroom: office"), { file: "t.md" }), /"room:" belongs on a page with ## Rooms/);
});

test("the page's own checks: leads go to rooms, a hidden way is found where it leaves, a hidden room is found by something", () => {
  const run = (rooms) => {
    const s = read(rooms);
    return roomsProblems(s.rooms, { people: s.people }).map((p) => p.message);
  };
  assert.deepEqual(run(HOUSE), [], "the made-up warehouse is whole");
  assert.ok(run(HOUSE.replace("leads: the yard; the stair; the store", "leads: the yard; the attic")).some((m) => /leads to "the attic", which is not one of the page's rooms/.test(m)));
  assert.ok(run(HOUSE.replace("hidden: the iron door | perception 20 | thorough | tell: A door behind the crates.\n", "")).some((m) => /a hidden way to "the strongroom" \(the iron door\), but no hidden: line in either room finds it/.test(m)));
  assert.ok(run(HOUSE.replace("reveals: strongroom", "reveals: vault")).some((m) => /reveals "vault", which is neither a room nor a way/.test(m)));
  assert.ok(run(HOUSE.replace("notice: porter 15", "notice: nobody 15")).some((m) => /"nobody" under notice/.test(m)));
  assert.ok(run(HOUSE.replace("perception 18", "perception 80")).some((m) => /DC 80, out of any scene's range/.test(m)));
});

test("the validator carries the page's own checks into the build, at the room's line", () => {
  const s = read(HOUSE.replace("notice: porter 15", "notice: ghost 15"));
  const found = validateBook([{ episode: { id: "t9", flags: [], threads: [] }, cast: [], scenes: [s], files: { scenes: { [s.id]: "t9/01-the-warehouse.md" } } }], {});
  const f = found.find((x) => /"ghost" under notice/.test(x.message));
  assert.ok(f, "found");
  assert.equal(f.level, "error");
  assert.equal(f.file, "t9/01-the-warehouse.md");
  assert.ok(f.line > 0);
});

test("a place where no magic works says so once, at the head", () => {
  const s = read(HOUSE.replace("finds: on her press", "finds: by themselves\nmagic: none, the Rock drinks magic"));
  assert.deepEqual(s.rooms.placeRule, { magic: "none", why: "the Rock drinks magic" });
  assert.equal(s.rooms.finds, "auto");
  throwsAt(HOUSE.replace("finds: on her press", "magic: here"), /the place's magic is "none, <why>"/);
});

test("the Play tab's rooms: each room in the page's order, its five parts in the GM's words, and the desk's live half", async () => {
  const { roomsPageView, howFound } = await import("../../module/blank-inheritance/scripts/core/book/rooms-view.mjs");
  const s = read(HOUSE, { people: "room: the office", levers: "room: office" });
  const quiet = roomsPageView(s, { up: false, mode: true });
  assert.equal(quiet.up, false);
  assert.equal(quiet.mode, true);
  assert.deepEqual(quiet.rooms.map((r) => r.id), ["yard", "office", "store", "stair", "strongroom"]);
  const office = quiet.rooms[1];
  assert.equal(office.starts, "found by going in");
  assert.deepEqual(office.hidden, [{ id: "ledger", name: "the ledger", how: "Perception 18 · or known to Dockhand", tell: "A ledger under the floor, and a key." }]);
  assert.equal(office.investigate, "the desk · Society, Accounting lore · DC 16");
  assert.equal(office.notice, "Mr. Porter (Perception 15)");
  assert.deepEqual(office.levers, [{ id: "the-ledger", title: "The ledger" }]);
  assert.deepEqual(office.people, [{ id: "porter", name: "Mr. Porter" }]);
  assert.equal(quiet.rooms[2].notice, "a crowd");
  assert.equal(howFound({ stealthDc: 17, hazard: { minRank: 1 } }), "its Stealth 17 · a hazard, trained to find");

  const desk = { up: true, mode: true, shown: true, playing: null, round: { n: 2, open: false }, picking: [], waiting: [], rooms: [{ landing: "stair@first", who: ["Aki"], people: [{ id: "a1", name: "Aki" }], focus: true, results: [] }] };
  const up = roomsPageView(s, desk);
  assert.equal(up.up, true);
  assert.equal(up.roundNo, 2);
  const stair = up.rooms.find((r) => r.id === "stair");
  assert.equal(stair.occupied, true);
  assert.deepEqual(stair.landings.map((l) => [l.floor, l.who, l.focus]), [["first", ["Aki"], true]]);
  const other = roomsPageView(s, desk, { placeUp: false });
  assert.equal(other.up, false, "another building on the screen is not this page's");
  assert.equal(other.otherUp, true);
});

test("the page's keys: every key the Rooms panel draws is handled by the Book, and calls a function the rooms desk exports", async () => {
  const fs = await import("node:fs");
  const hbs = fs.readFileSync("module/blank-inheritance/templates/book/book.hbs", "utf8");
  const book = fs.readFileSync("module/blank-inheritance/scripts/foundry/book.mjs", "utf8");
  const table = fs.readFileSync("module/blank-inheritance/scripts/foundry/rooms/table.mjs", "utf8");
  const panel = hbs.slice(hbs.indexOf('<section class="bi-rooms"'), hbs.indexOf("</section>", hbs.indexOf('<section class="bi-rooms"')));
  const keys = [...new Set([...panel.matchAll(/data-action="rooms" data-key="([a-z]+)"/g)].map((m) => m[1]))].sort();
  assert.deepEqual(keys, ["again", "back", "forget", "go", "here", "intime", "plan", "play", "reveal", "round", "show"], "the keys of rooms.md §8.3, and Forget this place");
  assert.match(book, /rooms: GMBook\.#onRooms,/, "the Book registers the action");
  const handler = book.slice(book.indexOf("static async #onRooms("), book.indexOf("static async #onStageCue("));
  for (const k of keys) assert.match(handler, new RegExp(`key === "${k}"`), `the Book handles "${k}"`);
  for (const fn of [...handler.matchAll(/table\.([a-zA-Z]+)\(/g)].map((m) => m[1])) assert.match(table, new RegExp(`export async function ${fn}[(]`), `table.mjs exports ${fn}`);
});
