// Where the GM's left drawer ends (foundry/drawer-edge.mjs): the Book when it is open, else the Scene Runner when it is,
// else nothing, so the deck, the staged camera and the Stagecraft stage all clear the same edge.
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

test("a shut Book falls through to an open Runner, and nothing open is 0", () => {
  const book = el({ classes: [] });
  const runner = el({ right: 826, children: { ".bi-runner-shell--open": {} } });
  assert.equal(leftDrawerEdge(doc({ "bi-book": book, "bi-scene-runner": runner })), 826);
  assert.equal(leftDrawerEdge(doc({ "bi-book": book, "bi-scene-runner": el({ right: 826 }) })), 0);
  assert.equal(leftDrawerEdge(doc({})), 0);
  assert.equal(leftDrawerEdge(null), 0);
});
