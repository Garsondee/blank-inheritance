/**
 * Where the GM's left-hand drawer ends.
 *
 * The GM Book (foundry/book.mjs, `#bi-book`) stands down the left of the GM's screen; it replaced the Scene Runner
 * (D097, bd bi-jrj). Everything that has to keep clear of it (the deck, the staged camera, the Stagecraft stage) asks
 * here, so another drawer would be one more line rather than three more places to find.
 */

/** The right edge, in CSS pixels, of the open drawer; 0 when none is open. */
export function leftDrawerEdge(doc = globalThis.document) {
  if (!doc) return 0;
  const book = doc.getElementById("bi-book");
  if (book?.classList.contains("bi-book--open")) return Math.max(0, book.querySelector(".bi-book-frame")?.getBoundingClientRect().right ?? 0);
  return 0;
}
