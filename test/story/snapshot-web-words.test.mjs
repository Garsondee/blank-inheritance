// The Timeline's inspector and Web view quote her words, clipped to a length (tools/story/snapshot.mjs#webOf, bookView).
// The clipping once replaced every run of the letter "s" with a space ("wa  a very early Mitflit and becau e of her"),
// shipped to claude.ai, and nothing noticed (2026-10-31). Her words must come through as she wrote them.
import { test } from "node:test";
import assert from "node:assert/strict";

import { loadModel } from "../../tools/story/lib.mjs";
import { webOf, bookView } from "../../tools/story/snapshot.mjs";

const model = loadModel();

test("REAL DATA: her words as the page quotes them keep their letters: no run of spaces, and the letter s is still there", () => {
  let checked = 0;
  let withS = 0;
  for (const e of model.world) {
    for (const w of webOf(model, e.id).words) for (const para of w.paras) {
      checked++;
      if (/s/.test(para)) withS++;
      assert.ok(!/ {2,}/.test(para), `${e.id} / ${w.id}: "${para.slice(0, 80)}" has a run of spaces, so letters were blanked`);
    }
  }
  assert.ok(checked > 50, `${checked} quoted paragraphs checked`);
  assert.ok(withS > checked * 0.9, "almost every English paragraph holds a letter s");
  for (const r of bookView(model).rants) assert.ok(!/ {2,}/.test(r.first), `${r.id}: the first line of her rant has a run of spaces`);
});
