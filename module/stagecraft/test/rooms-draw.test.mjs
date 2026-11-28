// core/rooms-draw.mjs: the floor plan, drawn (design/stagecraft/rooms.md §7, R5 and R6). The Boss, 28 November 2026, on
// stage one's storyboard: "FRONT OFFICE" clipped by the stair box, the stair's "UP" under the tokens, the kiosk's "+3":
// "Measure the real space at 1920x1080 and 1280x720 ... and make labels and tokens fit or give way." Words never under
// 14 px (Ingram, 2026-11-21).

import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN, deepFreeze } from "./rooms-fixture.mjs";
import { startState, resolveMoves, indexPlan, landingVisible, roomFound, setCondition, setWayState, reveal, targetsFor } from "../scripts/core/rooms.mjs";
import { drawPlan, fitLabel, estimateWidth, MIN_TEXT, DRAW, clickables } from "../scripts/core/rooms-draw.mjs";
import { pointInPolygon } from "../scripts/core/zones.mjs";

const wayNo = (id) => `way:${indexPlan(PLAN).waysById.get(id).n}`;
// the plan's box on the screens the table has: the window less Foundry's controls (left), its sidebar (right), the
// lower interface (bottom), and a breath of margin; the GM's has her Book open down the left
const SCREENS = {
  "a player at 1920 x 1080": { x: 80, y: 20, w: 1920 - 60 - 310 - 40, h: 1080 - 70 - 40 },
  "a laptop at 1280 x 720": { x: 80, y: 20, w: 1280 - 60 - 310 - 40, h: 720 - 70 - 40 },
  "the GM at 2560 x 1271, the Book open": { x: 800, y: 20, w: 2560 - 780 - 310 - 40, h: 1271 - 70 - 40 }
};
const TOKENS = { ann: { name: "Ann", colour: "#5aa0d8" }, bo: { name: "Bo", colour: "#d8a35a" }, cy: { name: "Cy", colour: "#8fd85a" }, dee: { name: "Dee", colour: "#c99be0" }, eli: { name: "Eli", colour: "#e06a5a" }, fay: { name: "Fay", colour: "#e3c45a" } };
const SIX = Object.fromEntries(Object.keys(TOKENS).map((k) => [k, {}]));

/** The test house in the middle of a search: four of six on three floors, smoke on the first, the hatch found. */
function midSearch() {
  let s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  s = resolveMoves(PLAN, s, { ann: wayNo("stair:cellar-ground"), bo: "go:front@ground", cy: wayNo("stair:ground-first"), dee: "go:quay@ground" }).state;
  s = resolveMoves(PLAN, s, { ann: "go:store@cellar", cy: "go:ledger@first" }).state;
  s = setCondition(s, "floor:first", "smoke");
  return s;
}
const inside = (shape, b, pad = 0) => [[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x - pad, b.y + b.h + pad], [b.x + b.w + pad, b.y + b.h + pad]].every(([x, y]) => pointInPolygon(shape, x, y));
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const circleBox = (t) => ({ x: t.x - t.size / 2, y: t.y - t.size / 2, w: t.size, h: t.size });

test("a label fits on one line, or two, or gives way to a key; never under 14 px", () => {
  const wide = [[0, 0], [300, 0], [300, 120], [0, 120]];
  assert.deepEqual(fitLabel(wide, "FRONT OFFICE").lines, ["FRONT OFFICE"]);
  const narrow = [[0, 0], [80, 0], [80, 200], [0, 200]];
  assert.deepEqual(fitLabel(narrow, "FRONT OFFICE").lines, ["FRONT", "OFFICE"], "a narrow room takes its label on two lines");
  assert.deepEqual(fitLabel([[0, 0], [30, 0], [30, 30], [0, 30]], "FRONT OFFICE"), { fit: "key" }, "a room too small for its name gives way to a key");
  assert.equal(fitLabel(wide, "KIOSK", { font: 9 }).font, MIN_TEXT, "never under 14 px, whatever is asked");
  const avoided = fitLabel(wide, "KIOSK", { avoid: [{ x: 100, y: 40, w: 100, h: 40 }] });
  assert.ok(avoided.fit === "inside" && !overlaps(avoided.box, { x: 100, y: 40, w: 100, h: 40 }), "and clear of what it must avoid");
});

for (const [screen, box] of Object.entries(SCREENS)) {
  test(`${screen}: every room is named inside itself or by a key, and nothing stands on anything else`, () => {
    const s = midSearch();
    const d = drawPlan({ plan: PLAN, state: s, box, tokens: TOKENS });
    const shapeOf = new Map(d.report.rooms.map((r) => [r.landing, r.px]));
    const named = new Set([...d.report.labels.map((l) => l.landing), ...d.report.keys.map((k) => k.landing)]);
    for (const r of d.report.rooms) if (!/^(stair|wall)@/.test(r.landing)) assert.ok(named.has(r.landing), `${r.landing} has neither a label nor a key`);
    for (const l of d.report.labels) assert.ok(inside(shapeOf.get(l.landing), l.box), `${screen}: the label of ${l.landing} leaves its room`);
    for (let i = 0; i < d.report.labels.length; i++) for (let j = i + 1; j < d.report.labels.length; j++) assert.ok(!overlaps(d.report.labels[i].box, d.report.labels[j].box), "two labels overlap");
    for (const l of d.report.labels) for (const c of d.report.chips) assert.ok(!overlaps(l.box, c.box), `the label of ${l.landing} is under a stair's ${c.dir}`);
    for (let i = 0; i < d.report.chips.length; i++) for (let j = i + 1; j < d.report.chips.length; j++) assert.ok(!overlaps(d.report.chips[i].box, d.report.chips[j].box), "two stair chips overlap");
    // every one of the six is seen: inside their room, or beside a place outside; never under a label, a chip or another
    const placed = d.tokens.filter((t) => t.kind === "pc");
    assert.equal(placed.length, 6);
    for (const t of placed) {
      assert.ok(!t.hiddenInCrowd, `${screen}: ${t.id} is hidden as +n`);
      const shape = shapeOf.get(t.landing);
      const outside = d.report.rooms.find((r) => r.landing === t.landing).outside;
      if (!outside) assert.ok(inside(shape, circleBox(t)), `${screen}: ${t.id}'s token leaves ${t.landing}`);
      for (const l of d.report.labels) assert.ok(!overlaps(circleBox(t), l.box), `${screen}: ${t.id} stands on the label of ${l.landing}`);
      for (const c of d.report.chips) assert.ok(!overlaps(circleBox(t), c.box), `${screen}: ${t.id} stands on a stair's ${c.dir}`);
      assert.ok(t.size >= DRAW.minToken);
    }
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) assert.ok(Math.hypot(placed[i].x - placed[j].x, placed[i].y - placed[j].y) >= Math.min(placed[i].size, placed[j].size) - 0.5, "two tokens overlap");
    // the legend, if any room gave way, lies in the plan's box
    assert.equal(d.report.legend > 0, d.report.keys.length > 0);
  });
}

test("the storyboard's narrow strip: FRONT OFFICE is inside its room or a key, never clipped by the stair (regression)", () => {
  const d = drawPlan({ plan: PLAN, state: midSearch(), box: { x: 40, y: 70, w: 1520, h: 360 }, tokens: TOKENS });
  const front = d.report.rooms.find((r) => r.landing === "front@ground");
  const label = d.report.labels.find((l) => l.landing === "front@ground");
  const key = d.report.keys.find((k) => k.landing === "front@ground");
  assert.ok(label ? inside(front.px, label.box) : key, "named inside, or by a key");
  if (key) assert.ok(d.svg.includes("FRONT OFFICE"), "a key is read in the legend");
});

test("a stair has its Up and its Down, clear of each other and of the tokens on it", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const onStair = resolveMoves(PLAN, s, { ann: "go:stair@ground", bo: "go:stair@ground", cy: "go:stair@ground" }).state;
  const d = drawPlan({ plan: PLAN, state: onStair, box: SCREENS["a laptop at 1280 x 720"], tokens: TOKENS });
  const chips = d.report.chips.filter((c) => c.landing === "stair@ground");
  assert.deepEqual(chips.map((c) => c.dir).sort(), ["down", "up"]);
  for (const t of d.tokens.filter((x) => x.landing === "stair@ground")) for (const c of chips) assert.ok(!overlaps(circleBox(t), c.box), `${t.id} is on the stair's ${c.dir}`);
});

test("a flight drawn at both ends shows Up at the lower landing and Down at the upper (regression: the ground stair lost its Down)", () => {
  const d = drawPlan({ plan: PLAN, state: midSearch(), box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS });
  const dirsAt = (landing) => d.report.chips.filter((c) => c.landing === landing).map((c) => c.dir).sort();
  assert.deepEqual(dirsAt("stair@cellar"), ["up"]);
  assert.deepEqual(dirsAt("stair@ground"), ["down", "up"]);
  assert.deepEqual(dirsAt("stair@first"), ["down", "up"], "down to the ground floor, and up to the top floor nobody has reached");
});

test("the sheets are as large as the building needs and sit centred, the picture round them (regression: paper to the box's edges)", () => {
  const box = SCREENS["a player at 1920 x 1080"];
  const d = drawPlan({ plan: PLAN, state: midSearch(), box, tokens: TOKENS });
  const sheets = [...d.svg.matchAll(/<rect class="rooms-paper" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(sheets.length, 4);
  const [x, y, w, h] = sheets[0];
  assert.ok(h < box.h - 100, `a sheet is as tall as the building needs (${h} px of ${box.h})`);
  const top = y - box.y;
  const bottom = box.y + box.h - (y + h);
  assert.ok(Math.abs(top - bottom) < 2, "and the row is centred in the box");
  assert.ok(w > 0 && x >= box.x);
});

test("on open ground outside, a crowd stands beside the place rather than hide (regression: the kiosk's +3)", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a laptop at 1280 x 720"], tokens: TOKENS });
  const kiosk = d.report.tokens.find((t) => t.landing === "kiosk@ground");
  assert.equal(kiosk.n, 6);
  assert.equal(kiosk.overflow, 0, "nobody at the kiosk is hidden as +n");
  assert.ok(d.tokens.every((t) => !t.hiddenInCrowd));
});

// The Boss's review of stage two's bench (28 November 2026): at 1280 x 720 a stair's Up and Down ran off the edge of their
// sheet, the people who stood beside the kiosk hung over the foot of the sheet and into the next one, a chip lay on the
// quay's key, and the legend sat far below the plan.
const within = (outer, b) => b.x >= outer.x - 0.5 && b.y >= outer.y - 0.5 && b.x + b.w <= outer.x + outer.w + 0.5 && b.y + b.h <= outer.y + outer.h + 0.5;
const STATES = {
  "the six arrive at the kiosk": () => startState(PLAN, { arrive: "kiosk@ground", tokens: SIX }),
  "a search under way": midSearch,
  "smoke and a blocked flight": () => setWayState(midSearch(), "stair:first-top", "blocked")
};
for (const [screen, box] of Object.entries(SCREENS)) {
  for (const seat of ["player", "gm"]) {
    test(`${screen}, the ${seat}'s screen: nothing leaves its own sheet, and no chip lies on another chip, a label or a key`, () => {
      for (const [when, make] of Object.entries(STATES)) {
        const d = drawPlan({ plan: PLAN, state: make(), seat, box, tokens: TOKENS });
        const sheet = new Map(d.report.sheetBoxes.map((s) => [s.floor, s]));
        for (const s of d.report.sheetBoxes) assert.ok(within(box, s), `${when}: the ${s.floor} sheet leaves the plan's box`);
        for (const c of d.report.chips) assert.ok(within(sheet.get(c.floor), c.box), `${when}: ${c.landing}'s ${c.dir} leaves its sheet`);
        for (const l of d.report.labels) assert.ok(within(sheet.get(l.floor), l.box), `${when}: the label of ${l.landing} leaves its sheet`);
        for (const t of d.tokens.filter((x) => x.x !== null)) assert.ok(within(sheet.get(t.floor), circleBox(t)), `${when}: ${t.id} stands off the ${t.floor} sheet`);
        for (const c of d.report.crowds) assert.ok(within(sheet.get(d.report.rooms.find((r) => r.landing === c.landing).floor), circleBox(c)), `${when}: the +${c.n} of ${c.landing} leaves its sheet`);
        for (let i = 0; i < d.report.chips.length; i++) for (let j = i + 1; j < d.report.chips.length; j++) assert.ok(!overlaps(d.report.chips[i].box, d.report.chips[j].box), `${when}: two chips overlap`);
        for (const c of d.report.chips) {
          for (const k of d.report.keys) assert.ok(!overlaps(c.box, { x: k.at[0] - DRAW.key / 2, y: k.at[1] - DRAW.key / 2, w: DRAW.key, h: DRAW.key }), `${when}: ${c.landing}'s ${c.dir} lies on key ${k.n}`);
          for (const l of d.report.labels) assert.ok(!overlaps(c.box, l.box), `${when}: ${c.landing}'s ${c.dir} lies on the label of ${l.landing}`);
        }
        // and nobody is lost: each of the six is seen, or counted in a +n
        const seen = d.tokens.filter((t) => t.kind === "pc" && t.x !== null).length;
        const counted = d.report.crowds.reduce((n, c) => n + c.n, 0);
        assert.ok(seen + counted >= 6, `${when}: ${seen} of the six seen and ${counted} counted`);
      }
    });
  }
}

test("people outside stand round their place: off every room and the building, clear of labels, chips, keys and each other (regression)", () => {
  for (const box of [SCREENS["a laptop at 1280 x 720"], SCREENS["a player at 1920 x 1080"]]) {
    for (const s of [STATES["the six arrive at the kiosk"](), midSearch()]) {
      const d = drawPlan({ plan: PLAN, state: s, box, tokens: TOKENS });
      const outsiders = d.tokens.filter((t) => t.x !== null && d.report.rooms.find((r) => r.landing === t.landing).outside);
      const ground = d.report.rooms.filter((r) => r.floor === "ground");
      for (const t of outsiders) {
        const own = ground.find((r) => r.landing === t.landing).px;
        const inOwn = [[t.x, t.y]].every(([x, y]) => pointInPolygon(own, x, y));
        for (const r of ground.filter((x) => x.landing !== t.landing)) {
          assert.ok(![[t.x, t.y], [t.x - t.size / 2 + 1, t.y], [t.x + t.size / 2 - 1, t.y], [t.x, t.y - t.size / 2 + 1], [t.x, t.y + t.size / 2 - 1]].some(([x, y]) => pointInPolygon(r.px, x, y)), `${t.id} at ${t.landing} stands on ${r.landing}`);
        }
        if (!inOwn) for (const l of d.report.labels) assert.ok(!overlaps(circleBox(t), l.box), `${t.id} stands on the label of ${l.landing}`);
        for (const c of d.report.chips) assert.ok(!overlaps(circleBox(t), c.box), `${t.id} stands on a chip`);
      }
      const all = d.tokens.filter((t) => t.x !== null);
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) assert.ok(Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) >= Math.min(all[i].size, all[j].size) - 0.5, `${all[i].id} and ${all[j].id} overlap`);
      assert.equal(d.report.crowds.length, 0, "nobody outside is counted rather than seen");
    }
  }
});

test("a crowd too big for its room is counted as +n on its last spot, never silently dropped", () => {
  let s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  for (const id of Object.keys(SIX)) s = resolveMoves(PLAN, s, { [id]: "go:stair@ground" }).state;
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a laptop at 1280 x 720"], tokens: TOKENS });
  const seen = d.tokens.filter((t) => t.landing === "stair@ground" && t.x !== null);
  const crowd = d.report.crowds.find((c) => c.landing === "stair@ground");
  assert.ok(crowd, "six on a laptop's stair do not all fit");
  assert.equal(seen.length + crowd.n, 6, "those seen and those counted make six");
  assert.match(d.svg, new RegExp(`class="rooms-crowd"[^>]*>.*?>\\+${crowd.n}<`));
  for (const t of seen) assert.ok(!overlaps(circleBox(t), circleBox(crowd)), "the +n stands on nobody");
});

test("a stair's Up and Down step outside a landing that has somebody on it, and a narrow one keeps its arrow inside", () => {
  const box = SCREENS["a laptop at 1280 x 720"];
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const climbing = resolveMoves(PLAN, s, { cy: wayNo("stair:ground-first") }).state;
  const d = drawPlan({ plan: PLAN, state: climbing, box, tokens: TOKENS });
  const cy = d.tokens.find((t) => t.id === "cy");
  assert.equal(cy.landing, "stair@first");
  assert.ok(cy.x !== null && cy.size >= 30, `Cy on the stair is seen at a fair size (${cy.size} px)`);
  for (const c of d.report.chips.filter((x) => x.landing === "stair@first")) assert.ok(!c.inside, `the first floor's ${c.dir} stands outside the landing Cy is on`);
  // nobody on it: the Down that does not fit as a word stays inside as its arrow, rather than lie on the ledger room
  const empty = drawPlan({ plan: PLAN, state: resolveMoves(PLAN, climbing, { cy: "go:ledger@first" }).state, box, tokens: TOKENS });
  const down = empty.report.chips.find((c) => c.landing === "stair@first" && c.dir === "down");
  assert.ok(down.inside && down.word === "▼", `the empty landing's Down: ${down.word}, ${down.inside ? "inside" : "outside"}`);
  // alone on the cellar stair, nobody is hidden either way, but the Up steps out so that Ann stands larger (regression:
  // the bench drew her at 22 px under an Up that could stand above the stair)
  const down1 = drawPlan({ plan: PLAN, state: resolveMoves(PLAN, s, { ann: wayNo("stair:cellar-ground") }).state, box, tokens: TOKENS });
  const ann = down1.tokens.find((t) => t.id === "ann");
  assert.equal(ann.landing, "stair@cellar");
  assert.ok(ann.size > DRAW.minToken, `Ann on the cellar stair at ${ann.size} px`);
});

test("two picks of one room stand on two spots; two picks of one way are a ring round a ring", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const up = wayNo("stair:ground-first");
  const picks = [{ token: "ann", target: "go:front@ground" }, { token: "bo", target: "go:front@ground" }, { token: "cy", target: up }, { token: "dee", target: up }];
  for (const box of [SCREENS["a laptop at 1280 x 720"], SCREENS["a player at 1920 x 1080"]]) {
    const d = drawPlan({ plan: PLAN, state: s, box, tokens: TOKENS, picks });
    const [ann, bo, cy, dee] = ["ann", "bo", "cy", "dee"].map((id) => d.picks.find((p) => p.token === id));
    assert.ok(Math.hypot(ann.x - bo.x, ann.y - bo.y) >= Math.min(ann.size, bo.size) - 0.5, "Ann's and Bo's picks of the front office stand apart");
    const front = d.report.rooms.find((r) => r.landing === "front@ground").px;
    for (const p of [ann, bo]) assert.ok(pointInPolygon(front, p.x, p.y), "each where its picker will stand, in the room");
    assert.ok(Math.abs(cy.x - dee.x) < 0.5 && Math.abs(cy.y - dee.y) < 0.5 && dee.ring > cy.ring, "the second pick of the stair is a wider ring round the first");
  }
});

test("where a player may go this round lights up, and nothing else does; a chip says its way and the landing it stands at", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const targets = targetsFor(PLAN, s, "ann", { round: "explore" });
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS, targets });
  const lit = new Set([...d.svg.matchAll(/class="rooms-room[^"]*is-target[^"]*" data-landing="([^"]+)"/g)].map((m) => m[1]));
  const want = new Set(targets.filter((t) => t.id === "stay" || t.id.startsWith("go:")).map((t) => t.to));
  assert.deepEqual([...lit].sort(), [...want].sort(), "the rooms lit are the rooms Ann may pick");
  const ways = new Set([...d.svg.matchAll(/class="rooms-chip[^"]*is-target[^"]*" data-way="([^"]+)"/g)].map((m) => m[1]));
  for (const t of targets.filter((x) => x.id.startsWith("way:") && (x.kind === "stair" || x.kind === "climb"))) assert.ok(ways.has(t.id), `the stair's ${t.dir} into the unknown lights up`);
  assert.match(d.svg, /class="rooms-chip[^"]*" data-way="way:\d+" data-landing="stair@ground"/);
  const plain = drawPlan({ plan: PLAN, state: s, box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS });
  assert.ok(!/is-target/.test(plain.svg), "with no round open, nothing is lit");
});

test("the GM sees every pick too, a stair's on its chip (regression: her chips carry the way's own id, a pick its number)", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const picks = [{ token: "ann", target: wayNo("stair:cellar-ground") }, { token: "bo", target: "go:front@ground" }, { token: "cy", target: wayNo("stair:ground-first") }, { token: "dee", target: "go:quay@ground" }];
  const d = drawPlan({ plan: PLAN, state: s, seat: "gm", box: SCREENS["the GM at 2560 x 1271, the Book open"], tokens: TOKENS, picks });
  assert.equal(d.picks.length, 4, "all four picks are marked on the GM's screen");
  const up = d.report.chips.find((c) => c.landing === "stair@ground" && c.dir === "up");
  const cy = d.picks.find((p) => p.token === "cy");
  assert.ok(Math.abs(cy.x - (up.box.x + up.box.w / 2)) < 1 && Math.abs(cy.y - (up.box.y + up.box.h / 2)) < 1, "Cy's pick is on the ground floor's Up");
});

test("the legend lies just below the sheets, and the plan's corner below the legend", () => {
  const d = drawPlan({ plan: PLAN, state: midSearch(), box: SCREENS["a laptop at 1280 x 720"], tokens: TOKENS });
  assert.ok(d.report.keys.length > 0, "the laptop's plan gives way to keys");
  const sheetsEnd = Math.max(...d.report.sheetBoxes.map((s) => s.y + s.h));
  assert.ok(d.report.legendBox.y - sheetsEnd >= 4 && d.report.legendBox.y - sheetsEnd <= 16, `the legend starts ${d.report.legendBox.y - sheetsEnd} px below the sheets`);
  assert.ok(Math.abs(d.report.corner.y - (d.report.legendBox.y + d.report.legendBox.h)) < 0.5);
  const box = SCREENS["a laptop at 1280 x 720"];
  assert.ok(within(box, d.report.legendBox), "and inside the plan's box");
});

test("a player's drawing holds nothing the table has not found, and knows a way only by its number", () => {
  const s = midSearch();
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS });
  const said = d.svg + JSON.stringify(d.tokens) + JSON.stringify(d.picks);
  for (const r of PLAN.rooms) {
    if (!roomFound(s, r.id)) assert.ok(!said.includes(r.label.toUpperCase()) && !said.includes(`"${r.id}@`), `the drawing names ${r.label}`);
    for (const f of r.floors) if (!landingVisible(s, `${r.id}@${f}`)) assert.ok(!said.includes(`data-landing="${r.id}@${f}"`), `${r.id}@${f} is drawn`);
  }
  for (const w of PLAN.ways) assert.ok(!said.includes(`"${w.id}"`), `the drawing holds the way id ${w.id}`);
  const { ways } = clickables(d);
  assert.ok(ways.every((id) => /^way:\d+$/.test(id)));
});

test("a barred hatch, a blocked flight and smoke are drawn as what they are", () => {
  let s = midSearch();
  s = setWayState(s, "stair:first-top", "blocked");
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS });
  assert.match(d.svg, /rooms-hatch is-barred/, "the hatch Dee found on the quay is drawn barred");
  assert.match(d.svg, /rooms-chip is-blocked/, "the blocked flight's Up is drawn blocked");
  assert.match(d.svg, /cond-smoke/);
  assert.match(d.svg, /SMOKE/);
});

test("a pick is marked where it was picked: at the room, or at the stair's Up", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: SIX });
  const picks = [{ token: "ann", target: "go:front@ground" }, { token: "bo", target: wayNo("stair:ground-first") }];
  const d = drawPlan({ plan: PLAN, state: s, box: SCREENS["a player at 1920 x 1080"], tokens: TOKENS, picks });
  assert.equal(d.picks.length, 2);
  const up = d.report.chips.find((c) => c.landing === "stair@ground" && c.dir === "up");
  const bo = d.picks.find((p) => p.token === "bo");
  assert.ok(Math.abs(bo.x - (up.box.x + up.box.w / 2)) < 1 && Math.abs(bo.y - (up.box.y + up.box.h / 2)) < 1);
});

test("the floors not yet reached are labelled, blank sheets", () => {
  const d = drawPlan({ plan: PLAN, state: startState(PLAN, { arrive: "kiosk@ground", tokens: SIX }), box: SCREENS["a player at 1920 x 1080"] });
  assert.equal((d.svg.match(/class="rooms-sheet"/g) ?? []).length, 4);
  assert.equal((d.svg.match(/data-unfolded="0"/g) ?? []).length, 3);
  assert.equal((d.svg.match(/class="rooms-waiting"/g) ?? []).length, 3);
});

test("drawing changes nothing it is given", () => {
  const plan = deepFreeze(structuredClone(PLAN));
  const s = deepFreeze(reveal(startState(plan, { arrive: "kiosk@ground", tokens: SIX }), { ways: ["w-coal"] }));
  assert.doesNotThrow(() => drawPlan({ plan, state: s, box: SCREENS["a laptop at 1280 x 720"], tokens: deepFreeze(structuredClone(TOKENS)), picks: deepFreeze([{ token: "ann", target: "stay" }]) }));
});

test("the estimate of a word's width grows with its letters and its spacing", () => {
  assert.ok(estimateWidth("FRONT OFFICE", 14) > estimateWidth("KIOSK", 14));
  assert.ok(estimateWidth("KIOSK", 14, 1.5) > estimateWidth("KIOSK", 14, 0));
});

test("a token with no picture shows its person's first letter past a title: Mr. Seki is S, Doctor Mordant M", async () => {
  const { tokenInitial } = await import("../scripts/core/rooms-draw.mjs");
  assert.deepEqual(["Mr. Seki", "Doctor Mordant", "Thunderclap Mitsu", "the porter", "Dr Ito", "Mrs. Hara", "ren", "", null, "Mr."].map(tokenInitial), ["S", "M", "T", "P", "I", "H", "R", "?", "?", "M"]);
});

test("the plan keeps clear of Foundry's chat box in the lower right, at the larger of the two scales that clear it (regression: it lay over the top floor)", async () => {
  const { boxesClearOf } = await import("../scripts/core/rooms-draw.mjs");
  const box = SCREENS["a player at 1920 x 1080"];
  const chat = { x: 1290, y: 880, w: 290, h: 60 };   // in the lower right of the box, as the rig showed it with the sidebar folded
  const boxes = boxesClearOf(box, [chat], 20);
  assert.equal(boxes.length, 2, "a box narrowed to its left, and a box raised above it");
  const drawn = boxes.map((b) => drawPlan({ plan: PLAN, state: midSearch(), box: b, tokens: TOKENS }));
  const best = drawn.reduce((a, d) => (d.report.k > a.report.k ? d : a));
  for (const d of drawn) for (const s of d.report.sheetBoxes) assert.ok(!overlaps(s, chat), `the ${s.floor} sheet lies under the chat box`);
  assert.ok(best.report.k >= Math.max(...drawn.map((d) => d.report.k)));
  assert.deepEqual(boxesClearOf(box, [], 20), [box], "nothing in the way: the box itself");
  assert.deepEqual(boxesClearOf(box, [{ x: 0, y: 0, w: 10, h: 10 }], 20), [box], "something outside the box changes nothing");
});

test("the plan keeps clear of the windows over its upper left as well as the chat box, on a laptop and on the GM's screen (regression: the round's prompt hid the cellar a player had to press)", async () => {
  const { boxesClearOf } = await import("../scripts/core/rooms-draw.mjs");
  const cases = [
    // a player's laptop: the round's prompt in the upper left, the chat box in the lower right (the rig, 2026-11-28)
    // (the chat input floats only beside a folded sidebar, so the box runs to its tabs)
    { box: { x: 80, y: 20, w: 1280 - 60 - 50 - 40, h: 720 - 70 - 40 }, things: [{ x: 72, y: 8, w: 320, h: 190 }, { x: 660, y: 570, w: 290, h: 60 }] },
    // the GM's screen: her rooms desk below the session rail, and the chat box
    { box: { x: 80, y: 20, w: 1920 - 60 - 50 - 40, h: 1080 - 70 - 40 }, things: [{ x: 80, y: 80, w: 380, h: 250 }, { x: 1300, y: 930, w: 290, h: 60 }] }
  ];
  for (const { box, things } of cases) {
    const boxes = boxesClearOf(box, things, 20);
    assert.ok(boxes.length >= 1);
    for (const b of boxes) {
      for (const o of things) assert.ok(!overlaps(b, o), `a box lies under ${JSON.stringify(o)}`);
      assert.ok(b.x >= box.x && b.y >= box.y && b.x + b.w <= box.x + box.w && b.y + b.h <= box.y + box.h, "every box is inside the plan's own");
    }
    const drawn = boxes.map((b) => drawPlan({ plan: PLAN, state: midSearch(), box: b, tokens: TOKENS }));
    const best = drawn.reduce((a, d) => (d.report.k > a.report.k ? d : a));
    for (const s of best.report.sheetBoxes) for (const o of things) assert.ok(!overlaps(s, o), `the ${s.floor} sheet lies under ${JSON.stringify(o)}`);
    const open = drawPlan({ plan: PLAN, state: midSearch(), box, tokens: TOKENS });
    assert.equal(best.report.sheetBoxes.length, open.report.sheetBoxes.length, "every sheet is still drawn");
    assert.ok(best.report.k >= open.report.k * 0.5, `the plan keeps at least half its scale (${best.report.k.toFixed(1)} of ${open.report.k.toFixed(1)})`);
  }
  // a window over the whole box clears nothing: the plan is drawn as before rather than lost
  const box = SCREENS["a player at 1920 x 1080"];
  assert.deepEqual(boxesClearOf(box, [{ ...box }], 20), [box]);
});
