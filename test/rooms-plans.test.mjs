// node --test test/rooms-plans.test.mjs
// The adventure's floor plans (module/blank-inheritance/stagecraft/plans/<place id>.json), held to Stagecraft's own
// check and to the story's rooms tables in DEPTH.md (design/stagecraft/rooms.md §8.3, R3): every room of a table is a
// room of its plan, on its floor, starting as the table says; every way the Leads to column names is a way of the plan,
// with the id the rule gives it, between those two rooms; a room that starts hidden is behind hidden ways. The plan holds
// no words at all: its rooms' labels, its floors' sheet titles and the names of the places an "(out)" way leads to all
// come from the GM Book page (its ## Rooms, sheets: line and "(out)" leads), which a test below compiles.
// This judges the plan's form against the table; it never judges the story (C155).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkPlan, startState, targetsFor } from "../module/stagecraft/scripts/core/rooms.mjs";
import { roomId, wayIdBetween } from "../module/blank-inheritance/scripts/core/book/rooms.mjs";
import { readRoomsTables } from "../story/tools/card.mjs";
import { parseScene } from "../module/blank-inheritance/scripts/core/book/parse.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "module/blank-inheritance/stagecraft/plans");
const plans = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith(".json"))
  .map((f) => [f.replace(/\.json$/, ""), JSON.parse(readFileSync(path.join(dir, f), "utf8"))]));
const tables = readRoomsTables(readFileSync(path.join(root, "story/DEPTH.md"), "utf8"));

const FLOOR_IDS = ["cellar", "ground", "first", "second", "top", "roof", "outside"];
/** Each plan of bi-lh3, and the label of its table's first row, which is how its table is found in DEPTH.md. */
const KEYED = { "at-medical": "The intake hall", "at-flood-tunnel": "The ladder head", "at-sea-wall": "The wall" };

const floorOf = (word) => String(word).trim().toLowerCase();
const isOut = (w) => /\(out\)/i.test(w.text);
const wayBetween = (plan, a, b) => plan.ways.find((w) => {
  const ends = [w.a, w.b].map((l) => l.split("@")[0]);
  return ends.includes(a) && ends.includes(b);
});

test("every plan passes Stagecraft's own check, is named by its id, and uses only the agreed floor ids", () => {
  assert.ok(Object.keys(plans).length >= 3, "the three plans of bi-lh3 are there");
  for (const [file, plan] of Object.entries(plans)) {
    assert.equal(plan.id, file, `${file}.json's id`);
    assert.deepEqual(checkPlan(plan), [], `${file}: Stagecraft's checkPlan`);
    for (const f of plan.floors) assert.ok(FLOOR_IDS.includes(f.id), `${file}: the floor "${f.id}" is one of ${FLOOR_IDS.join(", ")}`);
  }
});

for (const [id, first] of Object.entries(KEYED)) {
  test(`${id} keeps to its rooms table in DEPTH.md (R3)`, () => {
    const plan = plans[id];
    assert.ok(plan, `${id}.json exists`);
    const table = tables.find((t) => t.rows[0]?.label === first);
    assert.ok(table, `DEPTH.md has a rooms table that starts with ${first}`);
    const rooms = new Map(plan.rooms.map((r) => [r.id, r]));
    const keyed = new Set(table.rows.map((r) => roomId(r.label)));

    for (const row of table.rows) {
      const rid = roomId(row.label);
      const room = rooms.get(rid);
      assert.ok(room, `${row.label} is the plan's room "${rid}"`);
      assert.deepEqual(room.floors, [floorOf(row.floor)], `${row.label} stands on ${row.floor}`);
      assert.equal(room.label, undefined, `${row.label} carries no label in the plan: the page gives it`);
      const starts = /^discovered$/i.test(row.starts) ? "discovered" : "unfound";
      assert.equal(room.starts ?? "discovered", starts, `${row.label} starts "${row.starts}"`);
      for (const w of row.ways) {
        const to = roomId(w.to);
        if (isOut(w)) {
          assert.ok(rooms.get(to)?.outside, `${row.label}'s way out leads to an outside place "${to}" in the plan`);
          assert.ok(!keyed.has(to), `"${to}" is not a room of the table`);
        } else assert.ok(keyed.has(to), `${row.label} leads to ${w.to}, a room of the table`);
        const way = wayBetween(plan, rid, to);
        assert.ok(way, `the plan has a way between ${rid} and ${to}`);
        assert.equal(way.id, w.by ? roomId(w.by) : wayIdBetween(rid, to), `the way between ${rid} and ${to} has the rule's id`);
        if (w.hidden) assert.equal(way.hidden, true, `${way.id} is hidden, as the table says`);
      }
    }
    // a room that starts hidden is behind hidden ways: no open way leads into it
    for (const row of table.rows.filter((r) => r.hidden)) {
      const rid = roomId(row.label);
      for (const w of plan.ways.filter((x) => [x.a, x.b].some((l) => l.startsWith(`${rid}@`)))) {
        assert.equal(w.hidden, true, `${w.id} leads into ${row.label}, which starts hidden`);
      }
    }
    // nothing in the plan beyond the table's rooms and the places its "(out)" ways lead to
    const outs = new Set(table.rows.flatMap((r) => r.ways.filter(isOut).map((w) => roomId(w.to))));
    for (const r of plan.rooms) assert.ok(keyed.has(r.id) || outs.has(r.id), `the plan's room "${r.id}" is in the table`);
    for (const r of plan.rooms) assert.equal(r.label, undefined, `the plan's room "${r.id}" carries no label: the page names it`);
    for (const f of plan.floors) assert.equal(f.label, undefined, `the plan's floor "${f.id}" carries no title: the page's sheets: line gives it`);
  });
}

test("each plan's GM Book page names every sheet and every place a way out leads to, so nothing on the plan goes unnamed", () => {
  const PAGES = { "at-medical": "gm-book/b1c1e1/15-intake-medicals.md", "at-flood-tunnel": "gm-book/b1c1e1/40-flood-tunnel-clearance.md", "at-sea-wall": "gm-book/b1c1e2/03-slack-water.md" };
  for (const [id, file] of Object.entries(PAGES)) {
    const rooms = parseScene(readFileSync(path.join(root, file), "utf8"), { file }).rooms;
    assert.equal(rooms?.place, id, `${file} keys the rooms of ${id}`);
    const plan = plans[id];
    for (const f of plan.floors) assert.ok(rooms.sheets?.[f.id], `${file} titles the ${f.id} sheet`);
    for (const r of plan.rooms) assert.ok(rooms.rooms?.[r.id]?.label || rooms.outside?.[r.id], `${file} names the plan's room "${r.id}"`);
  }
});

test("each scene starts with somewhere to go: from where the six arrive, a lit way or place on the first round", () => {
  const ARRIVE = { "at-medical": "intake-hall@ground", "at-flood-tunnel": "ladder-head@outside", "at-sea-wall": "wall@ground" };
  for (const [id, arrive] of Object.entries(ARRIVE)) {
    const plan = plans[id];
    const state = startState(plan, { arrive, tokens: { a: {} } });
    const moves = targetsFor(plan, state, "a").filter((t) => t.id !== "stay");
    assert.ok(moves.length > 0, `${id}: a player at ${arrive} has a move`);
  }
});

test("everywhere a player may go at the start of each scene is drawn to be pressed (regression: the sea wall's ways were not drawn, so nobody could reach the rocks)", async () => {
  const { drawPlan, clickables } = await import("../module/stagecraft/scripts/core/rooms-draw.mjs");
  const ARRIVE = { "at-medical": "intake-hall@ground", "at-flood-tunnel": "ladder-head@outside", "at-sea-wall": "wall@ground" };
  for (const [id, arrive] of Object.entries(ARRIVE)) {
    const plan = plans[id];
    const state = startState(plan, { arrive, tokens: { a: {} } });
    const targets = targetsFor(plan, state, "a");
    const can = clickables(drawPlan({ plan, state, seat: "player", box: { x: 0, y: 0, w: 1500, h: 900 }, targets }));
    for (const t of targets.filter((x) => x.id !== "stay")) {
      const pressable = t.id.startsWith("way:") ? can.ways.includes(t.id) : can.landings.includes(t.id.replace(/^go:/, ""));
      assert.ok(pressable, `${id}: ${t.id} is lit but nothing is drawn to press`);
    }
  }
});
