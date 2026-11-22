// Where a mark is (C32): the words she marked, with a little of what comes before and after them, so that the
// mark is found again when the story around it changes. The pure half (describe, locate) runs in Node too, for
// the tests and for the command line; the DOM half runs in the page.

/** What to remember about the text between two offsets. */
export function describe(text, start, end, ctx = 32) {
  return { exact: text.slice(start, end), prefix: text.slice(Math.max(0, start - ctx), start), suffix: text.slice(end, end + ctx) };
}

const sameEnd = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n += 1; return n; };
const sameStart = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n += 1; return n; };

/**
 * Find a mark in a text. Every place the words appear is scored by how well its surroundings agree with what was
 * remembered; the best wins, and a tie goes to the place nearest `hint`. If the words do not appear exactly, it
 * tries again with every run of spaces taken as one (a rewrap, a table). Null when the words are gone.
 */
export function locate(text, sel, hint = 0) {
  if (!sel || !sel.exact) return null;
  const hits = [];
  for (let i = text.indexOf(sel.exact); i >= 0 && hits.length < 1000; i = text.indexOf(sel.exact, i + 1)) hits.push(i);
  if (hits.length) {
    let best = null;
    for (const h of hits) {
      const score = sameEnd(text.slice(Math.max(0, h - 80), h), sel.prefix || '')
        + sameStart(text.slice(h + sel.exact.length, h + sel.exact.length + 80), sel.suffix || '');
      const dist = Math.abs(h - hint);
      if (!best || score > best.score || (score === best.score && dist < best.dist)) best = { h, score, dist };
    }
    return { start: best.h, end: best.h + sel.exact.length, exact: true };
  }
  const map = [];
  let flat = '';
  let space = false;
  for (let j = 0; j < text.length; j += 1) {
    const isSpace = /\s/.test(text[j]);
    if (isSpace && space) continue;
    flat += isSpace ? ' ' : text[j];
    map.push(j);
    space = isSpace;
  }
  const want = sel.exact.replace(/\s+/g, ' ').trim();
  if (!want) return null;
  const k = flat.indexOf(want);
  if (k < 0) return null;
  return { start: map[k], end: map[k + want.length - 1] + 1, exact: false };
}

// ---------------------------------------------------------------- the page

const SHOW_TEXT = 4;
const ACCEPT = 1;
const REJECT = 2;

/** The story's words inside an element, as one string, with where each text node begins. Furniture is left out. */
export function textNodes(root) {
  const nodes = [];
  let text = '';
  const walker = root.ownerDocument.createTreeWalker(root, SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement;
      if (!p || p.closest('[data-ui], script, style, textarea, button')) return REJECT;
      return ACCEPT;
    },
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) { nodes.push({ node: n, start: text.length }); text += n.data; }
  return { text, nodes };
}

/** The offset in `textNodes(root).text` of a boundary point of a range. */
export function offsetOf(root, nodes, container, offset, total) {
  if (container.nodeType === 3) {
    const hit = nodes.find((n) => n.node === container);
    if (hit) return hit.start + offset;
  }
  const r = root.ownerDocument.createRange();
  r.setStart(container, offset);
  r.collapse(true);
  for (const n of nodes) if (r.comparePoint(n.node, 0) >= 0) return n.start;
  return total;
}

/** Wrap the story's text between two offsets in elements made by `make`. Returns the elements, in order. */
export function wrapText(root, start, end, make) {
  const { nodes } = textNodes(root);
  const made = [];
  for (const n of nodes) {
    const a = n.start;
    const b = n.start + n.node.data.length;
    if (b <= start || a >= end) continue;
    const from = Math.max(start, a) - a;
    const to = Math.min(end, b) - a;
    if (to <= from || !n.node.data.slice(from, to).trim()) continue;
    let node = n.node;
    if (to < node.data.length) node.splitText(to);
    if (from > 0) node = node.splitText(from);
    const el = make();
    node.parentNode.insertBefore(el, node);
    el.appendChild(node);
    made.push(el);
  }
  return made;
}

/** Take every element matching `selector` out of `root`, keeping what was inside it. */
export function unwrap(root, selector) {
  const parents = new Set();
  for (const el of [...root.querySelectorAll(selector)]) {
    const p = el.parentNode;
    while (el.firstChild) p.insertBefore(el.firstChild, el);
    p.removeChild(el);
    parents.add(p);
  }
  for (const p of parents) p.normalize();
}
