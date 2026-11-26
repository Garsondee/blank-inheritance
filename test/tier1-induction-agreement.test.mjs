// FORM 1-B, the Service Agreement on the induction terminal's page 2 (design/induction-agreement.md).
// Pure tests of what the module ships: the codec, the layout, and the page's template and viewer. The build
// and its source went to the attic with the retired page (attic/tools/induction-agreement/, D189).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { scramble, bytesToBase64, base64ToBytes, pack, unpack, encodeUtf8, decodeUtf8, FORMAT } from "../module/blank-inheritance/scripts/core/agreement-codec.mjs";
import { wrap, layout, visibleRange, readingTime, wordCount } from "../module/blank-inheritance/scripts/core/agreement-layout.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("codec: scramble is its own inverse, base64 and pack round-trip", () => {
  for (const n of [0, 1, 2, 3, 4, 5, 97, 1000]) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);
    assert.deepEqual(scramble(scramble(bytes)), bytes);
    assert.deepEqual(base64ToBytes(bytesToBase64(bytes)), bytes);
    assert.deepEqual(unpack(pack(bytes)), bytes);
  }
  assert.equal(decodeUtf8(encodeUtf8("Kurose — 黒瀬")), "Kurose — 黒瀬");
  assert.ok(pack(new Uint8Array([1, 2, 3])).startsWith(`${FORMAT}\n`));
  assert.throws(() => unpack("something else\nAAAA"), /Not a bi-agreement/);
});

test("layout: wraps to width, never justifies a last line, and finds the visible lines", () => {
  const measure = (s) => s.length; // one pixel per character
  assert.deepEqual(wrap("aa bb cc dd", 5, measure), ["aa bb", "cc dd"]);
  assert.deepEqual(wrap("", 5, measure), [""]);
  const { lines, height } = layout([{ t: "clause", num: "1.1", text: "one two three four five six seven" }, { t: "p", text: "tail" }], { width: 60, em: 10, measure });
  assert.ok(lines.length >= 2);
  assert.equal(lines[0].num.text, "1.1");
  assert.equal(lines.filter((l) => l.num).length, 1, "the number hangs on the first line only");
  const clauseLines = lines.filter((l) => l.style === "clause");
  assert.equal(clauseLines.at(-1).justify, false);
  assert.ok(height > lines.at(-1).y);
  const [a, b] = visibleRange(lines, lines[1].y, 1, 0);
  assert.ok(a <= 1 && b >= 2);
  assert.equal(readingTime(12000), "1 hour");
  assert.equal(readingTime(57000), "4 hours 45 minutes");
  assert.equal(wordCount([{ text: "a b c" }, { text: "d" }]), 4);
});

test("the page template carries no agreement text; the viewer blocks copying", () => {
  const hbs = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/templates/induction/page1b-agreement.hbs"), "utf8");
  assert.match(hbs, /data-agreement-canvas/);
  assert.match(hbs, /data-action="signAgreement"/);
  assert.doesNotMatch(hbs, /data-action="(decline|refuse)/, "no way on without signing");
  const view = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/scripts/foundry/induction-agreement-view.mjs"), "utf8");
  for (const ev of ["copy", "cut", "contextmenu", "selectstart", "dragstart"]) assert.ok(view.includes(`"${ev}"`), `viewer doesn't block ${ev}`);
  const css = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/styles/bi-agreement.css"), "utf8");
  assert.match(css, /user-select: none/);
});
