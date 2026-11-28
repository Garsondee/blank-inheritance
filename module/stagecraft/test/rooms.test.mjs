// core/rooms.mjs: a building's floor plan over the stage (design/stagecraft/rooms.md, R6). Ingram, 26 November 2026: a
// floor plan "ABOVE where the Stagecraft cards are normally", rooms "discovered or ... hidden"; "All floors, side by side,
// labelled but we only reveal floors once the players use the stair"; every player picks a room "at the same time".

import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN, PLAN_WITH_SECRET_FLOOR, deepFreeze } from "./rooms-fixture.mjs";
import {
  checkPlan, indexPlan, startState, targetsFor, publicTarget, resolveMoves, reveal, setWayState, setCondition,
  conditionsAt, placeToken, setTokenHidden, setFocus, viewFor, layoutSheets, tokenSpots, labelPoint, roomFound,
  landingVisible
} from "../scripts/core/rooms.mjs";
import { pointInPolygon } from "../scripts/core/zones.mjs";

const party = (...names) => Object.fromEntries(names.map((n) => [n, {}]));
const opening = (plan = PLAN, tokens = party("ann", "bo")) => startState(plan, { arrive: "kiosk@ground", tokens });
const ids = (targets) => targets.map((t) => t.id).sort();
const wayNo = (plan, id) => `way:${indexPlan(plan).waysById.get(id).n}`;
const pick = (plan, state, token, id, opts) => resolveMoves(plan, state, { [token]: id }, opts).state;

/** A player's screen holds nothing the table has not found: no unfound room, by label or by id; no authored way id; no
 * secret floor that is still folded; no token the GM has hidden. */
function assertNothingUnfound(plan, state, where = "") {
  const seen = JSON.stringify(viewFor(plan, state, "player"));
  for (const r of plan.rooms) {
    for (const floor of r.floors) {
      if (landingVisible(state, `${r.id}@${floor}`)) continue;
      assert.ok(!seen.includes(`"${r.id}@${floor}"`), `${where}: a player's view names ${r.id}@${floor}, which is not drawn`);
    }
    if (!roomFound(state, r.id)) assert.ok(!seen.includes(`"${r.label}"`), `${where}: a player's view names the unfound "${r.label}"`);
  }
  for (const w of plan.ways) assert.ok(!seen.includes(`"${w.id}"`), `${where}: a player's view holds the way id "${w.id}"`);
  for (const f of plan.floors) if (f.secret && !state.floors.includes(f.id)) assert.ok(!seen.includes(f.label), `${where}: the secret floor "${f.label}" shows`);
  for (const [id, t] of Object.entries(state.tokens)) if (t.hidden) assert.ok(!seen.includes(`"${id}"`), `${where}: the hidden token ${id} shows`);
}

test("the test house is a plan that can be drawn and walked", () => {
  assert.deepEqual(checkPlan(PLAN), []);
  assert.deepEqual(checkPlan(PLAN_WITH_SECRET_FLOOR), []);
});

test("a broken plan says what is wrong with it", () => {
  const broken = {
    ...PLAN,
    rooms: [...PLAN.rooms.filter((r) => r.id !== "attic"), { id: "attic", label: "Top room", floors: ["top"], shapes: {} },
      { id: "chute", label: "Chute", kind: "stair", floors: ["cellar", "first"], shapes: { cellar: [[0, 0], [1, 0], [1, 1]], first: [[0, 0], [1, 0], [1, 1]] } }],
    ways: [...PLAN.ways, { id: "w-nowhere", kind: "door", a: "front@ground", b: "ghost@ground" }, { id: "w-leap", kind: "door", a: "front@ground", b: "ledger@first" }, { id: "w-street", kind: "exit", a: "kiosk@ground", b: "front@ground" }]
  };
  const problems = checkPlan(broken).join("\n");
  assert.match(problems, /room "attic" has no shape on floor "top"/);
  assert.match(problems, /room "chute" runs through floors that are not next to each other/);
  assert.match(problems, /leads to room "ghost", which the plan does not have/);
  assert.match(problems, /way "w-leap" is a door between two floors/);
  assert.match(problems, /way "w-street" is named twice/);
});

test("rooms mode opens on the floor they arrive on, with every room in plain sight found", () => {
  const s = opening();
  assert.deepEqual(s.floors, ["ground"]);
  assert.deepEqual(s.rooms, ["attic", "front", "kiosk", "ledger", "quay", "stair", "store"]);
  assert.equal(s.wayStates["w-coal"], "barred", "a barred way starts barred");
  assert.equal(s.tokens.ann.at, "kiosk@ground");
  assert.equal(s.tokens.ann.kind, "pc");
});

test("a recruit already upstairs shows their floor from the start; a person's token does not", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, cy: { at: "attic@top" }, host: { at: "ledger@first", kind: "npc" } } });
  assert.deepEqual(s.floors, ["ground", "top"]);
});

test("a player sees every floor's label, and only the floor they stand on drawn", () => {
  const s = opening();
  const v = viewFor(PLAN, s, "player");
  assert.deepEqual(v.floors.map((f) => [f.id, f.unfolded]), [["cellar", false], ["ground", true], ["first", false], ["top", false]]);
  assert.deepEqual(v.floors.filter((f) => f.shell).map((f) => f.id), ["ground"], "an unfolded floor's outline is drawn; the rest are blank sheets");
  assert.deepEqual(v.rooms.map((r) => r.landing).sort(), ["front@ground", "kiosk@ground", "quay@ground", "stair@ground"]);
  // the street door, the way round to the quay, the stair's door, and its flights up and down: not the hatch, which
  // nobody has gone round to look at yet
  assert.equal(v.ways.length, 5);
  assertNothingUnfound(PLAN, s, "at the start");
});

test("an exploration round offers every found room in reach, and one step into the unknown", () => {
  const s = opening();
  const t = targetsFor(PLAN, s, "ann");
  assert.deepEqual(ids(t), ["go:front@ground", "go:quay@ground", "go:stair@ground", "stay", wayNo(PLAN, "stair:cellar-ground"), wayNo(PLAN, "stair:ground-first")].sort());
  const up = t.find((x) => x.id === wayNo(PLAN, "stair:ground-first"));
  assert.equal(up.kind, "stair");
  assert.equal(up.dir, "up");
  assert.equal(t.find((x) => x.id === wayNo(PLAN, "stair:cellar-ground")).dir, "down");
  // what a player's screen may hold of a target: never where a step into the unknown goes
  assert.equal(publicTarget(s, up).to, undefined);
  assert.equal(publicTarget(s, t.find((x) => x.id === "go:front@ground")).to, "front@ground");
});

test("Go moves everybody at once, and a stair to a floor nobody has reached unfolds it", () => {
  const s = opening();
  const r = resolveMoves(PLAN, s, { ann: wayNo(PLAN, "stair:ground-first"), bo: wayNo(PLAN, "stair:cellar-ground") });
  assert.deepEqual(r.refused, []);
  assert.equal(r.state.tokens.ann.at, "stair@first");
  assert.equal(r.state.tokens.bo.at, "stair@cellar");
  assert.deepEqual(r.found.floors, ["cellar", "first"]);
  assert.deepEqual(r.moves.find((m) => m.token === "ann").path, ["kiosk@ground", "front@ground", "stair@ground", "stair@first"]);
  const drawn = viewFor(PLAN, r.state, "player").rooms.map((x) => x.landing);
  assert.ok(drawn.includes("ledger@first") && drawn.includes("store@cellar"), "a floor's rooms in plain sight are drawn when it unfolds");
  assert.ok(!drawn.includes("attic@top"), "the top floor is still folded");
  assertNothingUnfound(PLAN, r.state, "after the first round");
});

test("picks are judged before anybody moves, so their order changes nothing", () => {
  const s = opening(PLAN, party("ann", "bo", "cy"));
  const a = resolveMoves(PLAN, s, { ann: wayNo(PLAN, "stair:ground-first"), bo: "go:front@ground", cy: "stay" });
  const b = resolveMoves(PLAN, s, { cy: "stay", bo: "go:front@ground", ann: wayNo(PLAN, "stair:ground-first") });
  assert.deepEqual(a.state, b.state);
});

test("a token may pass a folded floor on the way to a found room, and that floor is shown", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, cy: { at: "attic@top" } } });
  assert.ok(ids(targetsFor(PLAN, s, "ann")).includes("go:attic@top"), "a found room on an unfolded floor is in reach, however far");
  const r = resolveMoves(PLAN, s, { ann: "go:attic@top" });
  assert.deepEqual(r.found.floors, ["first"]);
});

test("never two steps into the unknown at once", () => {
  const s = opening();
  for (const t of targetsFor(PLAN, s, "ann")) assert.ok(t.kind !== "room" || landingVisible(s, t.to), `${t.id} goes somewhere not drawn`);
  assert.ok(!ids(targetsFor(PLAN, s, "ann")).includes(wayNo(PLAN, "stair:first-top")), "the stair's flight beyond a folded floor is not offered");
});

test("a danger round is one move, and a hustle two, with no task", () => {
  const s = opening();
  assert.deepEqual(ids(targetsFor(PLAN, s, "ann", { round: "danger" })), ["go:front@ground", "go:quay@ground", "stay"]);
  assert.deepEqual(ids(targetsFor(PLAN, s, "ann", { round: "danger", hustle: true })), ["go:front@ground", "go:quay@ground", "go:stair@ground", "stay"]);
  const onStair = pick(PLAN, s, "ann", "go:stair@ground");
  assert.deepEqual(ids(targetsFor(PLAN, onStair, "ann", { round: "danger" })),
    ["go:front@ground", "stay", wayNo(PLAN, "stair:cellar-ground"), wayNo(PLAN, "stair:ground-first")].sort(), "one floor by the stair is one move");
});

test("a blocked flight cuts a floor off, and a pick made before the block is refused at Go", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, cy: { at: "attic@top" } } });
  assert.ok(ids(targetsFor(PLAN, s, "ann")).includes("go:attic@top"));
  const blocked = setWayState(s, "stair:first-top", "blocked");
  assert.ok(!ids(targetsFor(PLAN, blocked, "ann")).includes("go:attic@top"));
  const r = resolveMoves(PLAN, blocked, { ann: "go:attic@top" });
  assert.deepEqual(r.refused, [{ token: "ann", pick: "go:attic@top", reason: "no-way-through" }]);
  assert.equal(r.state.tokens.ann.at, "kiosk@ground");
  assert.equal(setWayState(blocked, "stair:first-top", "open").wayStates["stair:first-top"], undefined);
  assert.throws(() => setWayState(s, "w-street", "ajar"), /open, locked, blocked or barred/);
});

// one move in a danger round is one way through, so it shows which ways a token can take from where it stands
const oneMove = (state, token) => ids(targetsFor(PLAN, state, token, { round: "danger" }));

test("a way hidden from inside is found by a Search, or by anybody who goes round to its plain side", () => {
  let s = opening();
  s = pick(PLAN, s, "ann", wayNo(PLAN, "stair:cellar-ground"));
  s = pick(PLAN, s, "ann", "go:store@cellar");
  assert.ok(!oneMove(s, "ann").includes("go:quay@ground"), "from the cellar room the hatch is hidden");
  assert.ok(!viewFor(PLAN, s, "player").ways.some((w) => w.kind === "hatch"));
  assertNothingUnfound(PLAN, s, "in the cellar room, before the find");
  // the GM reveals it after a Searcher's look: up through the hatch is one move from the cellar room
  assert.ok(oneMove(reveal(s, { ways: ["w-coal"] }), "ann").includes("go:quay@ground"));
  // or Bo goes round to the quay, where the hatch is plain to see: found with no roll
  const r = resolveMoves(PLAN, s, { bo: "go:quay@ground" });
  assert.deepEqual(r.found.ways, ["w-coal"]);
  assert.ok(viewFor(PLAN, r.state, "player").ways.some((w) => w.kind === "hatch"));
});

test("a barred hatch opens only from inside, or by force: a way out for two, one in the cellar and one on the quay", () => {
  let s = opening();
  s = resolveMoves(PLAN, s, { ann: wayNo(PLAN, "stair:cellar-ground"), bo: "go:quay@ground" }).state;
  s = resolveMoves(PLAN, s, { ann: "go:store@cellar" }).state;
  assert.equal(s.wayStates["w-coal"], "barred");
  assert.ok(!oneMove(s, "bo").includes("go:store@cellar"), "from the quay a barred hatch does not open");
  assert.ok(oneMove(s, "ann").includes("go:quay@ground"), "from inside, the bar side, it does");
  const r = resolveMoves(PLAN, s, { ann: "go:quay@ground" }, { round: "danger" });
  assert.deepEqual(r.moves[0].path, ["store@cellar", "quay@ground"], "straight up through the hatch");
  assert.deepEqual(r.opened, ["w-coal"], "whoever goes out draws the bar");
  assert.ok(oneMove(r.state, "bo").includes("go:store@cellar"), "and now the quay can come in");
  // the GM's two presses: a bar drawn from inside, or the hatch forced from the quay
  const forced = setWayState(s, "w-coal", "open");
  assert.ok(oneMove(forced, "bo").includes("go:store@cellar"));
  assert.equal(setWayState(forced, "w-coal", "barred").wayStates["w-coal"], "barred", "and barred again");
});

test("a player's screen never holds anything unfound, all the way through a search", () => {
  let s = opening(PLAN, party("ann", "bo"));
  const steps = [
    ["the first round", { ann: wayNo(PLAN, "stair:ground-first"), bo: wayNo(PLAN, "stair:cellar-ground") }],
    ["the second round", { ann: "go:ledger@first", bo: "go:store@cellar" }]
  ];
  for (const [name, picks] of steps) {
    s = resolveMoves(PLAN, s, picks).state;
    assertNothingUnfound(PLAN, s, name);
  }
  s = placeToken(s, "host", "attic@top", { kind: "npc" });
  assertNothingUnfound(PLAN, s, "a person placed on a folded floor");
  s = reveal(s, { ways: ["w-coal"] });
  assertNothingUnfound(PLAN, s, "the hatch revealed");
  s = resolveMoves(PLAN, s, { bo: wayNo(PLAN, "w-coal") }).state;
  assertNothingUnfound(PLAN, s, "up through the hatch");
  // a window onto the outside wall is a way into the unknown: drawn, and naming nothing
  const toWall = targetsFor(PLAN, s, "ann").find((t) => t.kind === "through");
  assert.equal(toWall.id, wayNo(PLAN, "w-window-first"));
  assert.ok(!JSON.stringify(publicTarget(s, toWall)).includes("wall"));
});

test("the GM sees everything, each thing marked found or not", () => {
  const v = viewFor(PLAN, opening(), "gm");
  assert.equal(v.rooms.length, PLAN.rooms.reduce((n, r) => n + r.floors.length, 0));
  assert.equal(v.rooms.find((r) => r.id === "wall").found, false);
  assert.equal(v.ways.find((w) => w.id === "w-coal").hidden, true);
  assert.equal(v.ways.find((w) => w.id === "w-coal").state, "barred");
  assert.equal(v.floors.find((f) => f.id === "top").shell.length, 4, "the GM sees every floor's outline");
});

test("a person's token shows once their room is drawn, unless the GM hides it", () => {
  let s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, cy: { at: "attic@top" } } });
  s = placeToken(s, "host", "attic@top", { kind: "npc" });
  assert.ok(viewFor(PLAN, s, "player").tokens.some((t) => t.id === "host"));
  s = setTokenHidden(s, "host", true);
  assert.ok(!viewFor(PLAN, s, "player").tokens.some((t) => t.id === "host"));
  assert.ok(viewFor(PLAN, s, "gm").tokens.find((t) => t.id === "host").hidden);
  assertNothingUnfound(PLAN, s, "a hidden person");
});

test("a party token the GM puts somewhere finds that room and shows its floor; a person's does not", () => {
  const s = opening();
  const npc = placeToken(s, "host", "wall@first", { kind: "npc" });
  assert.equal(roomFound(npc, "wall"), false);
  assert.deepEqual(npc.floors, ["ground"]);
  const pc = placeToken(s, "ann", "wall@first");
  assert.equal(roomFound(pc, "wall"), true);
  assert.deepEqual(pc.floors, ["first", "ground"]);
  // given the plan, a party token put on the quay finds the hatch there
  assert.ok(placeToken(s, "ann", "quay@ground", { plan: PLAN }).revealed.includes("w-coal"));
  assert.ok(!placeToken(s, "host", "quay@ground", { kind: "npc", plan: PLAN }).revealed.includes("w-coal"), "a person's token finds nothing for the six");
});

test("smoke on a floor is on every landing of it, beside a landing's own condition", () => {
  let s = setCondition(opening(), "floor:first", "smoke");
  s = setCondition(s, "stair@first", "fire");
  assert.deepEqual(conditionsAt(s, "ledger@first"), ["smoke"]);
  assert.deepEqual(conditionsAt(s, "stair@first"), ["fire", "smoke"]);
  assert.deepEqual(conditionsAt(s, "stair@ground"), []);
  s = setCondition(s, "floor:first", "smoke", false);
  assert.deepEqual(conditionsAt(s, "ledger@first"), []);
});

test("the room being played is shown to players only once it is drawn", () => {
  const s = setFocus(opening(), "attic@top");
  assert.equal(viewFor(PLAN, s, "player").focus, null);
  assert.equal(viewFor(PLAN, s, "gm").focus, "attic@top");
  assert.equal(viewFor(PLAN, setFocus(s, "front@ground"), "player").focus, "front@ground");
});

test("a secret floor has no label until it is found, and the GM sees it marked", () => {
  let s = opening(PLAN_WITH_SECRET_FLOOR);
  assert.ok(!viewFor(PLAN_WITH_SECRET_FLOOR, s, "player").floors.some((f) => f.id === "under"));
  assert.equal(viewFor(PLAN_WITH_SECRET_FLOOR, s, "gm").floors.find((f) => f.id === "under").secret, true);
  assertNothingUnfound(PLAN_WITH_SECRET_FLOOR, s, "a secret floor, folded");
  s = pick(PLAN_WITH_SECRET_FLOOR, s, "ann", wayNo(PLAN_WITH_SECRET_FLOOR, "stair:cellar-ground"));
  s = pick(PLAN_WITH_SECRET_FLOOR, s, "ann", "go:store@cellar");
  assert.ok(!ids(targetsFor(PLAN_WITH_SECRET_FLOOR, s, "ann")).includes(wayNo(PLAN_WITH_SECRET_FLOOR, "w-ladder")));
  s = reveal(s, { ways: ["w-ladder"] });
  const down = targetsFor(PLAN_WITH_SECRET_FLOOR, s, "ann").find((t) => t.id === wayNo(PLAN_WITH_SECRET_FLOOR, "w-ladder"));
  assert.equal(down.dir, "down");
  s = pick(PLAN_WITH_SECRET_FLOOR, s, "ann", down.id);
  assert.ok(viewFor(PLAN_WITH_SECRET_FLOOR, s, "player").floors.some((f) => f.id === "under" && f.unfolded));
});

test("the floors are sheets side by side at one scale, lowest at the left, inside the box", () => {
  const box = { x: 100, y: 60, w: 1600, h: 700 };
  const { k, sheets } = layoutSheets(PLAN, opening(), box);
  assert.deepEqual(sheets.map((s) => s.floor), ["cellar", "ground", "first", "top"]);
  assert.equal(new Set(sheets.map((s) => s.y)).size, 1, "four floors are one row");
  assert.ok(k > 0);
  for (let i = 1; i < sheets.length; i++) assert.ok(sheets[i].x > sheets[i - 1].x);
  for (const s of sheets) {
    assert.ok(s.x >= box.x && s.y >= box.y && s.x + s.w <= box.x + box.w + 1e-6 && s.y + s.h <= box.y + box.h + 1e-6, `${s.floor} is outside the box`);
    for (const corner of PLAN.floors.find((f) => f.id === s.floor).shell) {
      const [px, py] = s.toPx(corner);
      assert.ok(px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h, `${s.floor}'s outline leaves its sheet`);
    }
  }
  // one scale for the whole building: the same 12 metres are as wide on every sheet
  const widths = sheets.map((s) => s.toPx([12, 0])[0] - s.toPx([0, 0])[0]);
  assert.ok(widths.every((w) => Math.abs(w - widths[0]) < 1e-6));
});

test("five floors take two rows; a player is not shown a secret one", () => {
  const box = { x: 0, y: 0, w: 1600, h: 900 };
  const all = reveal(opening(PLAN_WITH_SECRET_FLOOR), { floors: ["under"] });
  assert.equal(new Set(layoutSheets(PLAN_WITH_SECRET_FLOOR, all, box, { seat: "gm" }).sheets.map((s) => s.y)).size, 2);
  assert.equal(layoutSheets(PLAN_WITH_SECRET_FLOOR, opening(PLAN_WITH_SECRET_FLOOR), box).sheets.length, 4);
});

test("tokens stand inside their room, clear of its label and of each other; a crowd keeps the rest as +n", () => {
  const shapes = { box: [[0, 0], [320, 0], [320, 220], [0, 220]], ell: [[0, 0], [200, 0], [200, 80], [320, 80], [320, 260], [0, 260]] };
  for (const [name, shape] of Object.entries(shapes)) {
    const label = { x: 60, y: 10, w: 120, h: 24 };
    const { spots, overflow } = tokenSpots(shape, 6, { size: 44, label });
    assert.equal(spots.length, 6, name);
    assert.equal(overflow, 0);
    for (const [x, y] of spots) {
      for (const [cx, cy] of [[x - 22, y - 22], [x + 22, y - 22], [x - 22, y + 22], [x + 22, y + 22]]) assert.ok(pointInPolygon(shape, cx, cy), `${name}: a token leaves its room`);
      assert.ok(y - 22 >= label.y + label.h, `${name}: a token stands on the label`);
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) assert.ok(Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]) >= 44, `${name}: two tokens overlap`);
  }
  assert.ok(tokenSpots(shapes.box, 80, { minSize: 44 }).overflow > 0, "with no room to shrink, a crowd keeps the rest as +n");
});

test("a small room shrinks its tokens before anybody is hidden as +n (regression: three at a kiosk all showed as +3)", () => {
  // a kiosk as the test house's plan draws it at a player's size: four metres by three, about 90 by 64 pixels
  const kiosk = [[0, 0], [90, 0], [90, 64], [0, 64]];
  const label = { x: 10, y: 2, w: 50, h: 16 };
  const fitted = tokenSpots(kiosk, 3, { size: 44, minSize: 22, label });
  assert.equal(fitted.overflow, 0, "everybody in a small room is seen");
  assert.ok(fitted.size < 44 && fitted.size >= 22);
  for (const [x, y] of fitted.spots) assert.ok(pointInPolygon(kiosk, x - fitted.size / 2, y - fitted.size / 2) && pointInPolygon(kiosk, x + fitted.size / 2, y + fitted.size / 2));
  assert.equal(tokenSpots([[0, 0], [300, 0], [300, 300], [0, 300]], 3).size, 44, "a room with space keeps full-size tokens");
  assert.ok(tokenSpots(kiosk, 30, { label }).overflow > 0, "a room too small even then keeps the rest as +n");
});

test("a stair or a climb says on a player's screen which way it goes, and nothing more", () => {
  const v = viewFor(PLAN, opening(), "player");
  const flights = v.ways.filter((w) => w.kind === "stair").map((w) => [w.from, w.dir]).sort();
  assert.deepEqual(flights, [["stair@ground", "down"], ["stair@ground", "up"]]);
  assert.ok(v.ways.filter((w) => w.kind === "stair").every((w) => w.a === null || w.b === null), "the far end of a flight to a folded floor is not named");
});

test("a label sits at its authored point, or at the most open point of its room", () => {
  const [x, y] = labelPoint([[0, 0], [10, 0], [10, 10], [0, 10]]);
  assert.ok(Math.abs(x - 5) < 0.2 && Math.abs(y - 5) < 0.2, "a square's most open point is its middle");
  assert.deepEqual(labelPoint([[0, 0], [10, 0], [10, 10], [0, 10]], [2, 3]), [2, 3]);
});

test("a room wrapped round a stair is labelled in its open part, not by the stair (regression)", () => {
  const cellarRoom = PLAN.rooms.find((r) => r.id === "store").shapes.cellar;
  const [x, y] = labelPoint(cellarRoom);
  assert.ok(pointInPolygon(cellarRoom, x, y));
  assert.ok(y > 6 + 2, `the label sits clear of the stair's corner, below it (at ${x.toFixed(1)}, ${y.toFixed(1)})`);
});

test("nothing changes the plan or the state it is given", () => {
  const plan = deepFreeze(structuredClone(PLAN));
  const s = deepFreeze(startState(plan, { arrive: "kiosk@ground", tokens: party("ann", "bo") }));
  assert.doesNotThrow(() => {
    checkPlan(plan);
    targetsFor(plan, s, "ann");
    resolveMoves(plan, s, { ann: wayNo(plan, "stair:ground-first"), bo: "go:front@ground" });
    reveal(s, { ways: ["w-coal"], rooms: ["quay"], floors: ["cellar"] });
    setWayState(s, "w-street", "locked");
    setCondition(s, "floor:ground", "smoke");
    placeToken(s, "ann", "quay@ground", { plan });
    setTokenHidden(s, "ann", true);
    setFocus(s, "front@ground");
    viewFor(plan, s, "player");
    viewFor(plan, s, "gm");
    layoutSheets(plan, s, { x: 0, y: 0, w: 1200, h: 600 });
  });
});
