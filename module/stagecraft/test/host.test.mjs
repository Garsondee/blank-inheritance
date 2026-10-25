// The host's own small pure logic (foundry/host.mjs): telling "the box of chalk moved" apart from "anything else about
// the scene's description changed" (#sceneChanged's basis for skipping the full redraw on a box-only change — found
// live 2026-10-25: the box never visually moved because the comparison, and the redraw it triggered, covered its spot
// too, so moving it never looked different from "nothing changed"). The DOM side (the box really moving without a
// redraw, and the GM's top-row furniture) is proven live: tools/stagecraft/foundry-check.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { stripBox } from "../scripts/foundry/host.mjs";

test("stripBox zeroes only the box of chalk's own spot, keeping everything else untouched", () => {
  const flags = { skin: "a", chalk: { mode: "zones", box: [0.4, 0.95] }, zones: [{ id: "z1" }] };
  assert.deepEqual(stripBox(flags), { skin: "a", chalk: { mode: "zones", box: null }, zones: [{ id: "z1" }] });
});

test("two descriptions that differ only in the box's spot strip down to the same thing", () => {
  const a = { chalk: { mode: "zones", box: [0.15, 0.97] } };
  const b = { chalk: { mode: "zones", box: [0.75, 0.9] } };
  assert.deepEqual(stripBox(a), stripBox(b));
});

test("a real change elsewhere still shows up once the box is stripped out", () => {
  const a = { chalk: { mode: "zones", box: [0.4, 0.95] } };
  const b = { chalk: { mode: "anywhere", box: [0.4, 0.95] } };
  assert.notDeepEqual(stripBox(a), stripBox(b));
});

test("no chalk block at all, or null, passes through unchanged", () => {
  assert.equal(stripBox(null), null);
  const noChalk = { skin: "a" };
  assert.equal(stripBox(noChalk), noChalk);
});
