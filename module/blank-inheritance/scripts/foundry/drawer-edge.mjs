/**
 * Where the GM's left-hand drawer ends, whichever drawer it is.
 *
 * Two things can stand down the left of the GM's screen: the GM Book (foundry/book.mjs, `#bi-book`) and the Scene
 * Runner it replaces for Episodes One and Two (`#bi-scene-runner`). Everything that has to keep clear of the drawer
 * (the deck, the staged camera, the Stagecraft stage) asks here, so a third drawer would be one more line rather than
 * three more places to find.
 */

/** The right edge, in CSS pixels, of the open drawer; 0 when none is open. */
export function leftDrawerEdge(doc = globalThis.document) {
  if (!doc) return 0;
  const book = doc.getElementById("bi-book");
  if (book?.classList.contains("bi-book--open")) return Math.max(0, book.querySelector(".bi-book-frame")?.getBoundingClientRect().right ?? 0);
  const runner = doc.getElementById("bi-scene-runner");
  if (runner?.querySelector(".bi-runner-shell--open")) return Math.max(0, runner.getBoundingClientRect().right);
  return 0;
}
