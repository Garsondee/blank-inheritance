// The GM Book's run state (design/gm-book.md §6): every change a new object, and choices carried forward with names.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const cast = { vetch: { id: "vetch", name: "Vetch", start: "indifferent" }, wren: { id: "wren", name: "Wren", start: "friendly" } };
const scene = {
  id: "s1",
  title: "Scene One",
  levers: [
    { id: "door", kind: "choice", title: "The door", ask: "Which door?", each: true, options: [{ id: "left", label: "Left", effects: [{ type: "set", flag: "went-left" }] }, { id: "right", label: "Right", effects: [{ type: "attitude", person: "vetch", steps: -1 }] }] },
    { id: "vote", kind: "choice", title: "The vote", each: false, options: [{ id: "a", label: "A", effects: [{ type: "set", flag: "chose-a" }] }, { id: "b", label: "B", effects: [{ type: "set", flag: "chose-b" }] }] },
    { id: "ask", kind: "talk", title: "Ask", check: { dc: 15 }, outcomes: { success: { text: "Yes", effects: [{ type: "set", flag: "knows" }] }, fail: { text: "No", effects: [] } } }
  ],
  landings: [{ id: "calm", title: "Calm", effects: [{ type: "set", flag: "landed-calm" }, { type: "attitude", person: "wren", steps: 1 }] }]
};

test("an empty state is safe, and a broken one is replaced rather than trusted", () => {
  const e = S.emptyBookState();
  assert.equal(e.version, 1);
  assert.deepEqual(S.normalizeBookState({ version: 99, flags: { x: 1 } }), e);
  assert.deepEqual(S.normalizeBookState(null), e);
  assert.deepEqual(S.normalizeBookState({ ...e, flags: "nonsense" }).flags, {});
});

test("reading never moves the table; going live does, once", () => {
  let s = S.setReading(S.emptyBookState(), "s1");
  assert.equal(s.reading, "s1");
  assert.equal(s.live, null);
  s = S.goLive(s, "s1", 1000);
  assert.equal(s.liveSince, 1000);
  assert.equal(S.goLive(s, "s1", 5000), s, "going live on the live scene changes nothing");
});

test("each player's answer applies its option's effects, naming who chose it", () => {
  const s = S.recordPicks(S.emptyBookState(), scene, scene.levers[0], { u1: "left", u2: "left", u3: "right" }, { names: { u1: "Aiko", u2: "Ren", u3: "Mei" }, cast, at: 1 });
  assert.deepEqual(S.whoSet(s, "went-left"), ["Aiko", "Ren"]);
  assert.equal(S.attitudeOf(s, "vetch", cast), "unfriendly");
  assert.deepEqual(S.picksFor(s, "s1", "door"), { u1: "left", u2: "left", u3: "right" });
  assert.match(s.events.at(-1).text, /Aiko and Ren: Left; Mei: Right/);
});

test("a group question applies only the most-picked option, ties to the earliest", () => {
  const s = S.recordPicks(S.emptyBookState(), scene, scene.levers[1], { u1: "b", u2: "a", u3: "b" }, { names: {}, cast });
  assert.ok(S.flagIsSet(s, "chose-b"));
  assert.ok(!S.flagIsSet(s, "chose-a"));
  const tie = S.recordPicks(S.emptyBookState(), scene, scene.levers[1], { u1: "b", u2: "a" }, { names: {}, cast });
  assert.ok(S.flagIsSet(tie, "chose-a"));
});

test("a roll's result applies that degree's effects, and an undo takes the result back", () => {
  let s = S.recordResult(S.emptyBookState(), scene, scene.levers[2], { who: "Aiko", degree: "success", cast, at: 2 });
  assert.ok(S.flagIsSet(s, "knows"));
  assert.deepEqual(S.resultsFor(s, "s1", "ask").map((r) => r.degree), ["success"]);
  s = S.undoResult(s, "s1", "ask");
  assert.deepEqual(S.resultsFor(s, "s1", "ask"), []);
  assert.equal(S.recordResult(s, scene, scene.levers[2], { degree: "nonsense" }), s);
});

test("attitudes move along the five steps and stop at the ends", () => {
  let s = S.shiftAttitude(S.emptyBookState(), "wren", 3, cast);
  assert.equal(S.attitudeOf(s, "wren", cast), "helpful");
  s = S.shiftAttitude(s, "wren", -9, cast);
  assert.equal(S.attitudeOf(s, "wren", cast), "hostile");
  assert.equal(S.attitudeOf(S.emptyBookState(), "nobody", cast), "indifferent");
});

test("a landing is provisional until the scene closes; closing applies it once", () => {
  let s = S.stampLanding(S.emptyBookState(), scene, scene.landings[0], { at: 1 });
  assert.ok(!S.flagIsSet(s, "landed-calm"), "a stamp alone changes nothing yet");
  s = S.clearLanding(s, "s1");
  assert.equal(s.landings.s1, undefined);
  s = S.stampLanding(s, scene, scene.landings[0], { at: 2 });
  s = S.closeScene(s, scene, { at: 3, cast });
  assert.ok(S.flagIsSet(s, "landed-calm"));
  assert.equal(S.attitudeOf(s, "wren", cast), "helpful");
  assert.ok(S.isClosed(s, "s1"));
  assert.equal(S.closeScene(s, scene, { cast }), s, "a closed scene does not close twice");
  assert.equal(S.stampLanding(s, scene, { custom: "x" }), s, "a closed scene's landing cannot be restamped");
});

test("something else is stamped in the GM's own words and sets nothing", () => {
  let s = S.stampLanding(S.emptyBookState(), scene, { custom: "  They burned it down  " });
  assert.deepEqual([s.landings.s1.id, s.landings.s1.title, s.landings.s1.custom], ["something-else", "They burned it down", true]);
  s = S.closeScene(s, scene, { cast });
  assert.deepEqual(s.flags, {});
});

test("conditions read flags and attitudes", () => {
  const s = S.applyEffects(S.emptyBookState(), [{ type: "set", flag: "a" }], { cast });
  assert.ok(S.conditionHolds(s, [{ flag: "a", is: true }, { flag: "b", is: false }], cast));
  assert.ok(S.conditionHolds(s, [{ person: "wren", op: ">=", attitude: "friendly" }], cast));
  assert.ok(!S.conditionHolds(s, [{ person: "vetch", op: ">=", attitude: "friendly" }], cast));
});

test("names are listed the way a person says them", () => {
  assert.equal(S.listNames([]), "");
  assert.equal(S.listNames(["Aiko"]), "Aiko");
  assert.equal(S.listNames(["Aiko", "Ren"]), "Aiko and Ren");
  assert.equal(S.listNames(["Aiko", "Ren", "Mei"]), "Aiko, Ren and Mei");
});

test("the Book's state is exported for the harvest, one file per evening (design/session-cycle.md §3)", () => {
  const state = S.emptyBookState();
  const { filename, data } = S.bookStateExport({ ...state, flags: { "went-left": { by: "s1/door", at: "x", who: [] } } }, "2027-02-08T21:14:00.000Z");
  assert.equal(filename, "book-state-2027-02-08.json");
  assert.equal(data.savedAt, "2027-02-08T21:14:00.000Z");
  assert.ok(data.state.flags["went-left"], "the flags come home");
  assert.throws(() => S.bookStateExport(state, "not a time"));
});
