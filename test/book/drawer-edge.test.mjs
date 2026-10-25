// Where the GM's left drawer ends (foundry/drawer-edge.mjs): the Book when it is open, else nothing, so the deck, the
// staged camera and the Stagecraft stage all clear the same edge. (The Scene Runner it replaced is retired, bd bi-jrj.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { leftDrawerEdge } from "../../module/blank-inheritance/scripts/foundry/drawer-edge.mjs";

const el = ({ classes = [], right = 0, children = {} } = {}) => ({
  classList: { contains: (c) => classes.includes(c) },
  getBoundingClientRect: () => ({ right }),
  querySelector: (sel) => children[sel] ?? null
});
const doc = (byId) => ({ getElementById: (id) => byId[id] ?? null });

test("an open Book is measured to the outside of its frame (page and spine)", () => {
  const book = el({ classes: ["bi-book--open"], children: { ".bi-book-frame": el({ right: 1019 }) } });
  assert.equal(leftDrawerEdge(doc({ "bi-book": book })), 1019);
});

test("a shut Book is 0, and so is a page with no Book", () => {
  const book = el({ classes: [] });
  assert.equal(leftDrawerEdge(doc({ "bi-book": book })), 0);
  // An old Runner element left on a page is nothing to clear any more.
  assert.equal(leftDrawerEdge(doc({ "bi-book": book, "bi-scene-runner": el({ right: 826, children: { ".bi-runner-shell--open": {} } }) })), 0);
  assert.equal(leftDrawerEdge(doc({})), 0);
  assert.equal(leftDrawerEdge(null), 0);
});
