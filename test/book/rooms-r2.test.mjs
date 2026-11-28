// R2 (tools/book/rooms-r2.mjs, design/stagecraft/rooms.md §8.6): a page's ## Rooms held to its scene's rooms table and
// Place piece in DEPTH.md. On a made-up scene and a made-up page, never the live ones (C155).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { r2, r2Book, roomsTable, placePiece, sectionIdOf } from "../../tools/book/rooms-r2.mjs";

const SECTION = `
The six search the warehouse.

| Room | Floor | What is there | Who is there | What happens | Leads to | To find | Starts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **The yard** | Outside | Puddles | | They arrive | the office | | discovered |
| **The office** | Ground | A stove | Mr. Porter | He dozes | the yard; the store | the ledger | found by going in |
| **The store** | Ground | Crates | | | the office; the strongroom, by the iron door (hidden) | the iron door | discovered |
| **The strongroom** | Ground | A safe | | | the store, by the iron door (hidden) | | hidden: behind the crates |

**The mechanics.** An exploration · level 1 · six players

- **Place · The Warehouse.** One floor and outside, four rooms; a round is ten minutes.
  - **The yard.** Nothing to find.
  - **The office.**
    - **Hidden.** The ledger: Perception, standard (15); or Knows · The ledger.
    - **Investigate.** Check · The desk.
    - **Environment.** Heat, warm.
    - **Notice.** Mr. Porter.
  - **The store.**
    - **Hidden.** The iron door: Perception, hard (17), only by a thorough search.
  - **The strongroom.** Nothing to find.
- **Check · The desk.** Society, standard (15) · the six · secret
  - **Critical success.** The whole fiddle.
  - **Success.** A name.
  - **Failure.** Nothing.
  - **Critical failure.** A false lead.
- **Person · Mr. Porter.** The watchman.
`;

const ROOMS = `place: at-test-warehouse
arrive: the yard
round: explore, ten minutes

### The yard {#yard}
floor: outside
starts: discovered
leads: the office

### The office {#office}
floor: ground
starts: found by going in
leads: the yard; the store
hidden: the ledger | perception 15 | knows: dockhand | reveals: strongroom
investigate: the desk | society | 15 | The whole fiddle. | A name. | Nothing. | A false lead.
environment: heat, warm
notice: porter 15

### The store {#store}
floor: ground
starts: discovered
leads: the office; the strongroom, by the iron door (hidden)
hidden: the iron door | perception 17 | thorough

### The strongroom {#strongroom}
floor: ground
starts: hidden, behind the crates
leads: the store, by the iron door (hidden)
`;

const page = (rooms) => parseScene(`---
id: b9c1e1s2-the-warehouse
title: The Warehouse
---

The point: A made-up warehouse.

## Levers
### Look · Around {#around}
gets: A look.

## People
### Mr. Porter {#porter}
here: By the stove.
room: the office

## Rooms
${rooms}`, { file: "b9c1e1/01-the-warehouse.md" });

const run = (rooms = ROOMS, section = SECTION) => r2(page(rooms).rooms, section).map((f) => f.message);

test("a page whose rooms are its scene's, part for part, has nothing to say", () => {
  assert.deepEqual(run(), []);
});

test("it reads the rooms table and the Place piece as DEPTH.md writes them", () => {
  assert.deepEqual(roomsTable(SECTION).map((r) => [r.room, r.floor, r.starts]), [["The yard", "Outside", "discovered"], ["The office", "Ground", "found by going in"], ["The store", "Ground", "discovered"], ["The strongroom", "Ground", "hidden: behind the crates"]]);
  const p = placePiece(SECTION);
  assert.equal(p.round, "explore");
  const office = p.rooms.find((r) => r.id === "office");
  assert.deepEqual(office.hidden, [{ id: "ledger", name: "The ledger", dc: 15, stealth: false, knows: true, thorough: false }], "a '; or Knows' stays with its entry");
  assert.deepEqual(office.investigate, { id: "desk", name: "The desk", dc: 15, skills: ["society"], dcs: [15], ways: [{ skills: ["Society"], dc: 15 }], found: true });
  const two = placePiece(SECTION.replace("**Check · The desk.** Society, standard (15)", "**Check · The desk.** Society, standard (15), or Accounting Lore, easy (13)"));
  assert.deepEqual(two.rooms.find((r) => r.id === "office").investigate.skills, ["society", "accounting-lore"], "every skill the Check names");
  assert.deepEqual(office.notice, ["Mr. Porter"]);
  assert.equal(p.rooms.find((r) => r.id === "store").hidden[0].thorough, true);
  assert.equal(sectionIdOf("b1c1e1s3-intake-medicals"), "B1.C1.E1.S3");
  assert.equal(sectionIdOf("e0-the-induction"), "E0");
});

test("the rooms: one the page invents, one it lacks, and the order", () => {
  assert.ok(run(ROOMS + "\n### The roof {#roof}\nfloor: roof\nstarts: discovered\nleads: the yard\n").some((m) => /the page has the room "The roof", which DEPTH.md does not key/.test(m)));
  const fewer = ROOMS.replace(/### The strongroom[\s\S]*$/, "").replace("; the strongroom, by the iron door (hidden)", "");
  assert.ok(run(fewer).some((m) => /DEPTH.md keys the room "The strongroom", which the page does not have/.test(m)));
});

test("a room's floor, start and ways, against the table", () => {
  assert.ok(run(ROOMS.replace("starts: found by going in", "starts: discovered")).some((m) => /"The office" starts discovered on the page and "found by going in"/.test(m)));
  assert.ok(run(ROOMS.replace("leads: the yard; the store", "leads: the yard")).some((m) => /"The office" leads to yard on the page and yard; store in DEPTH.md/.test(m)));
  assert.ok(run(ROOMS.replace("### The office {#office}\nfloor: ground", "### The office {#office}\nfloor: first")).some((m) => /"The office" is on first on the page and Ground/.test(m)));
});

test("the five parts, against the Place piece", () => {
  assert.ok(run(ROOMS.replace("perception 15", "perception 18")).some((m) => /"the ledger": the page's Perception DC is 18, the Place piece's 15/.test(m)));
  assert.ok(run(ROOMS.replace(" | knows: dockhand", "")).some((m) => /the Place piece has a Knows the page does not/.test(m)));
  assert.ok(run(ROOMS.replace("perception 17 | thorough", "perception 17")).some((m) => /only by a thorough search/.test(m)));
  assert.ok(run(ROOMS.replace("| society | 15 |", "| society | 18 |")).some((m) => /the page's DC is 18, the Check's 15/.test(m)));
  assert.ok(run(ROOMS.replace("| society | 15 |", "| crafting | 15 |")).some((m) => /the page's skills are crafting, the Check's society/.test(m)));
  assert.ok(run(ROOMS.replace("environment: heat, warm\n", "")).some((m) => /the Place piece reads an environment the page does not/.test(m)));
  assert.ok(run(ROOMS.replace("notice: porter 15\n", "")).some((m) => /the Place piece has Mr. Porter noticing in "The office"/.test(m)));
  assert.ok(run(ROOMS.replace("round: explore, ten minutes", "round: danger, the fire")).some((m) => /the page's round is danger/.test(m)));
});

test("the round's kind, a place where no magic works, and a name's own notes under Notice, as DEPTH.md writes them", () => {
  const queue = SECTION.replace("a round is ten minutes.", "a round is one turn of the queue, a few minutes. It stands on the Rock, which drinks magic, so no room has a Magic part.").replace("**Notice.** Mr. Porter.", "**Notice.** Mr. Porter (he sees whoever comes in, with no roll).");
  const p = placePiece(queue);
  assert.equal(p.round, "explore", "any round that is not a danger's is an exploration round");
  assert.equal(p.noMagic, true);
  assert.deepEqual(p.rooms.find((r) => r.id === "office").notice, ["Mr. Porter"], "the bracket is his note, not more names");
  assert.equal(placePiece(SECTION.replace("a round is ten minutes", "a round is the fire's, about a minute")).round, "danger");
  assert.ok(run(ROOMS, queue).some((m) => /needs "magic: none, <why>"/.test(m)));
  assert.ok(!run(ROOMS.replace("round: explore, ten minutes", "round: explore, a turn of the queue\nmagic: none, the Rock drinks magic"), queue).some((m) => /magic/.test(m)));
});

test("a Check with a DC for each skill is held to the page's DC for each skill", () => {
  const two = SECTION.replace("**Check · The desk.** Society, standard (15)", "**Check · The desk.** Society, standard (15), or Accounting Lore, easy (13)");
  const page2 = (dcs) => ROOMS.replace("| society | 15 |", `| society, accounting lore | ${dcs} |`);
  assert.deepEqual(run(page2("society 15, accounting lore 13"), two), []);
  assert.ok(run(page2("society 15, accounting lore 15"), two).some((m) => /the page's DC for accounting-lore is 15, the Check's 13/.test(m)));
});

test("a person's room is one whose Who is there names them", () => {
  assert.ok(run().every((m) => !/Who is there/.test(m)), "Mr. Porter is in the office, as the table has him");
  const moved = page(ROOMS);
  moved.rooms.people[0].at = "store@ground";
  assert.ok(r2(moved.rooms, SECTION).some((f) => /Mr. Porter starts in "The store" on the page, but DEPTH.md's Who is there/.test(f.message)));
});

test("a person is named in Who is there by any name their card gives them", async () => {
  const { cardNames } = await import("../../tools/book/rooms-r2.mjs");
  const names = cardNames("## porter · Mr. Porter\nkind: person\nnames: Mr. Porter | Porter | the watchman\n");
  assert.deepEqual(names, { porter: ["Mr. Porter", "Porter", "the watchman"] });
  const section = SECTION.replace("| A stove | Mr. Porter |", "| A stove | The watchman |");
  assert.ok(r2(page(ROOMS).rooms, section).some((f) => /Who is there/.test(f.message)), "his first name alone does not find him");
  assert.ok(!r2(page(ROOMS).rooms, section, { names }).some((f) => /Who is there/.test(f.message)), "his card's name does");
  const other = { watch: ["Mr. Porter", "the watchman"] };
  assert.ok(!r2(page(ROOMS).rooms, section, { names: other }).some((f) => /Who is there/.test(f.message)), "and a card under another id, found by his name");
});

test("a Place piece's \"Magic. None\" is no magic, as a room with no Magic part", () => {
  const none = SECTION.replace("    - **Environment.** Heat, warm.", "    - **Magic.** None: nothing shows to Detect Magic.\n    - **Environment.** Heat, warm.");
  assert.equal(placePiece(none).rooms.find((r) => r.id === "office").magic, null);
  assert.deepEqual(run(ROOMS, none), []);
});

test("warn-only, and a scene not yet keyed says so rather than failing the build", () => {
  const found = r2(page(ROOMS).rooms, "No table here.");
  assert.ok(found.every((f) => f.level === "warn"));
  assert.ok(found.some((f) => /has no rooms table yet/.test(f.message)));
  assert.ok(found.some((f) => /no Place piece yet/.test(f.message)));
  const book = [{ scenes: [page(ROOMS)], files: { scenes: { "b9c1e1s2-the-warehouse": "b9c1e1/01-the-warehouse.md" } } }];
  assert.ok(r2Book(book, "# Book One\n").some((f) => /no section B9.C1.E1.S2 in DEPTH.md/.test(f.message) && f.file === "b9c1e1/01-the-warehouse.md"));
});
