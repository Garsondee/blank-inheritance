// bi-305: in a short window the GM Book's header and footer kept their natural height and left the page no room (a 527px-high
// window showed no body at all). styles/bi-book.css now has a rule for short windows. This holds its shape; the numbers it
// produced were measured in a real Foundry (the playtest rig) on 2026-10-31: body space before, then after, per window:
//   564x527   0px   -> 190px      1024x768  217px -> 343px      1280x720  169px -> 312px
//   1366x768  217px -> 343px      1280x1000 449px -> 449px (untouched: no rule applies above 860px)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const css = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/styles/bi-book.css"), "utf8").replace(/\r\n/g, "\n");

/** The text of the first @media block whose query mentions max-height, braces matched. */
function shortWindowBlock() {
  const at = css.indexOf("@media (max-height: 860px)");
  if (at < 0) return null;
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  return null;
}

test("the Book has a short-window rule: the header is capped and scrolls inside itself, the tabs stay pinned, the footer is capped", () => {
  const block = shortWindowBlock();
  assert.ok(block, "a @media (max-height: 860px) block");
  assert.match(block, /\.bi-book__head \{[^}]*max-height: 36vh;[^}]*overflow-y: auto;/);
  assert.match(block, /\.bi-book__tabs \{[^}]*position: sticky;[^}]*bottom: 0;[^}]*background: var\(--book-paper-2\);/);
  assert.match(block, /\.bi-book__foot \{[^}]*max-height: 28vh;[^}]*overflow-y: auto;/);
});

test("the short-window rule changes room, never type: the Book is read at arm's length, so no font size moves", () => {
  const block = shortWindowBlock();
  assert.ok(block);
  assert.ok(!/font-size|font:|line-height/.test(block), "no type change in the short-window block");
});

test("the header still has its natural height in a tall window: the cap lives only inside the media query", () => {
  const block = shortWindowBlock();
  const outside = css.replace(block || "", "");
  assert.ok(!/\.bi-book__head \{[^}]*max-height/.test(outside), "no unconditional max-height on the header");
  assert.match(outside, /\.bi-book__head \{[^}]*flex: 0 0 auto;/, "its natural-height rule is still there");
});
