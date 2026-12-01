/**
 * The GM's LOG prints a new line one character at a time (Ingram, 1 Dec 2026: "printing a character at a time slow
 * and mechanically"). The Foundry half of core/teleprinter.mjs: the deck re-renders with the line already in place;
 * this empties the newest line and strikes it back in, time first, with the core's delays. Only a line that arrives
 * while the deck is up prints: the first render of the evening shows the paper as it is. With reduced motion asked for,
 * nothing prints, the line is simply there.
 */
import { printDelays, seedOf } from "../core/teleprinter.mjs";

let printedAt = null;
let timer = null;

/** Call after each render of the LOG: prints the newest line if it is new since the last render. */
export function printNewest(root) {
  const newest = root?.querySelector?.(".bi-deck-log__entry[data-at]");
  if (!newest) return;
  const at = newest.dataset.at;
  if (printedAt === null || at === printedAt) {
    printedAt = at;
    return;
  }
  printedAt = at;
  if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
  strike(newest, at);
}

function strike(line, at) {
  clearTimeout(timer);
  // each text node of the line, in order (the time, the tag, the words), emptied and filled back a character at a time
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push({ node: n, text: n.nodeValue });
  const all = nodes.map((n) => n.text).join("");
  const delays = printDelays(all, { seed: seedOf(at) });
  for (const n of nodes) n.node.nodeValue = "";
  line.classList.add("is-printing");
  let i = 0, k = 0, c = 0;
  const step = () => {
    if (!line.isConnected) return; // the deck re-rendered: the new paper already has the whole line
    while (k < nodes.length && c >= nodes[k].text.length) { k++; c = 0; }
    if (k >= nodes.length) { line.classList.remove("is-printing"); return; }
    nodes[k].node.nodeValue += nodes[k].text[c++];
    timer = setTimeout(step, delays[++i] ?? 0);
  };
  timer = setTimeout(step, delays[0] ?? 0);
}
