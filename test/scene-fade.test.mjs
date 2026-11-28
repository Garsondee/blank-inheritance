// node --test test/scene-fade.test.mjs
// The fades between scenes (C158, bi-92s.4): Ingram's lengths, the curtain's message, and who may send it.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sceneFade, decideCurtain, curtainMessage, CURTAIN_MESSAGE, FIRST_FADE_IN_MS, BETWEEN_SCENES_MS
} from "../module/blank-inheritance/scripts/core/scene-fade.mjs";

test("her lengths: the first fade in is 10 seconds, really slow; a fade to black between other scenes is about 5 seconds", () => {
  assert.equal(FIRST_FADE_IN_MS, 10000);
  assert.equal(BETWEEN_SCENES_MS, 5000);
  const first = sceneFade({ fromKind: "landing" });
  assert.equal(first.first, true);
  assert.equal(first.upMs, 10000, "up from black into the session's first scene over ten seconds");
  assert.ok(first.downMs > 0 && first.downMs < first.upMs, "a short dip to black off the landing scene first");
  assert.deepEqual(sceneFade({ fromKind: null }), first, "no scene on screen yet: the first scene too");
  for (const kind of ["beat", "sub", "hub", "place"]) {
    const f = sceneFade({ fromKind: kind });
    assert.equal(f.first, false);
    assert.equal(f.downMs + f.upMs, 5000, `from a ${kind}: to black and back in five seconds`);
    assert.equal(f.downMs, f.upMs, "as long down as up");
  }
});

test("only a GM's curtain message is acted on, once, with its lengths held to a sensible fade", () => {
  const payload = curtainMessage({ id: "c1", sceneId: "s1", fade: sceneFade({ fromKind: "beat" }) });
  assert.equal(payload.type, CURTAIN_MESSAGE);
  assert.deepEqual(decideCurtain({ payload, senderIsGM: true }), { act: true, sceneId: "s1", downMs: 2500, upMs: 2500 });
  assert.equal(decideCurtain({ payload, senderIsGM: false }).reason, "not-gm", "a player cannot black out the table");
  assert.equal(decideCurtain({ payload, senderIsGM: true, handled: ["c1"] }).reason, "duplicate");
  assert.equal(decideCurtain({ payload: { type: "opening.play" }, senderIsGM: true }).reason, "not-mine", "another subsystem's message is left alone");
  assert.equal(decideCurtain({ payload: { ...payload, sceneId: "" }, senderIsGM: true }).reason, "no-scene");
  assert.equal(decideCurtain({ payload: { ...payload, downMs: "slow" }, senderIsGM: true }).reason, "bad-length");
  assert.equal(decideCurtain({ payload: { ...payload, upMs: 999999 }, senderIsGM: true }).upMs, 60000, "never longer than a minute");
});
