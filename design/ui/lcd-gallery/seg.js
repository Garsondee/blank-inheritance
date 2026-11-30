// Segment digits as polygons (design gallery only; the module will get its own tested copy in scripts/core).
// Seven segments for numerals, fourteen for letters. Every segment is drawn: lit ones dark (LCD) or glowing (glass),
// unlit ones faint, as on a real liquid crystal or vacuum display. Low-poly on purpose: each segment is one hexagon.
(function () {
  // A cell is 10 x 18 units; segments are hexagons along these lines.
  const T = 1.6; // segment thickness
  const H = (x1, y1, x2, y2) => {
    // a horizontal or vertical bar with pointed ends
    const t = T / 2;
    if (y1 === y2) return `${x1},${y1} ${x1 + t},${y1 - t} ${x2 - t},${y1 - t} ${x2},${y1} ${x2 - t},${y1 + t} ${x1 + t},${y1 + t}`;
    return `${x1},${y1} ${x1 + t},${y1 + t} ${x1 + t},${y2 - t} ${x2},${y2} ${x1 - t},${y2 - t} ${x1 - t},${y1 + t}`;
  };
  const D = (x1, y1, x2, y2) => {
    // a diagonal bar
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = (-dy / len) * T * 0.45, ny = (dx / len) * T * 0.45;
    const ix = (dx / len) * 0.9, iy = (dy / len) * 0.9;
    return `${x1 + ix + nx},${y1 + iy + ny} ${x2 - ix + nx},${y2 - iy + ny} ${x2 - ix - nx},${y2 - iy - ny} ${x1 + ix - nx},${y1 + iy - ny}`;
  };
  const L = 1.2, R = 8.8, TOP = 1.2, MID = 9, BOT = 16.8, CX = 5;
  const SEG = {
    a: H(L + 0.4, TOP, R - 0.4, TOP), b: H(R, TOP + 0.4, R, MID - 0.4), c: H(R, MID + 0.4, R, BOT - 0.4),
    d: H(L + 0.4, BOT, R - 0.4, BOT), e: H(L, MID + 0.4, L, BOT - 0.4), f: H(L, TOP + 0.4, L, MID - 0.4),
    g1: H(L + 0.4, MID, CX - 0.2, MID), g2: H(CX + 0.2, MID, R - 0.4, MID),
    h: D(L, TOP, CX, MID), i: H(CX, TOP + 0.4, CX, MID - 0.4), j: D(R, TOP, CX, MID),
    k: D(L, BOT, CX, MID), l: H(CX, MID + 0.4, CX, BOT - 0.4), m: D(R, BOT, CX, MID)
  };
  const SEVEN = ["a", "b", "c", "d", "e", "f", "g1", "g2"];
  const FOURTEEN = Object.keys(SEG);
  const MAP = {
    "0": "abcdef", "1": "bc", "2": "abd e g1g2", "3": "abcd g1g2", "4": "bcf g1g2", "5": "acdf g1g2", "6": "acdef g1g2",
    "7": "abc", "8": "abcdef g1g2", "9": "abcdf g1g2", "-": "g1g2", "+": "g1g2 il", " ": "",
    A: "abcef g1g2", B: "abcd g2 il", C: "adef", D: "abcd il", E: "adef g1", F: "aef g1", G: "acdef g2", H: "bcef g1g2",
    I: "ad il", J: "bcde", K: "ef g1 jm", L: "def", M: "bcef hj", N: "bcef hm", O: "abcdef", P: "abef g1g2", Q: "abcdef m",
    R: "abef g1g2 m", S: "acdf g1g2", T: "a il", U: "bcdef", V: "ef kj", W: "bcef km", X: "hjkm", Y: "hj l", Z: "ad jk",
    "/": "jk", "?": "ab g2 l", ".": ""
  };
  const parse = (s) => {
    const on = new Set();
    for (const tok of (s ?? "").split(/\s+/)) {
      let rest = tok;
      for (const two of ["g1", "g2"]) if (rest.includes(two)) { on.add(two); rest = rest.replaceAll(two, ""); }
      for (const ch of rest) on.add(ch);
    }
    return on;
  };
  /** An SVG string of `text` in segments. kind: "seven" | "fourteen". */
  window.segText = function segText(text, { kind = "seven", cls = "" } = {}) {
    const chars = [...String(text).toUpperCase()];
    const cells = chars.filter((c) => c !== ".").length;
    const w = cells * 12, h = 18;
    let x = 0, out = "";
    chars.forEach((c, n) => {
      if (c === ".") return; // a dot rides on the previous cell
      const on = parse(MAP[c] ?? "");
      // a sign needs its vertical bar: a plus is drawn in a fourteen-segment cell whatever the kind
      const keys = kind === "fourteen" || c === "+" ? FOURTEEN : SEVEN;
      const dot = chars[n + 1] === ".";
      out += `<g transform="translate(${x} 0) skewX(-6)">`;
      for (const k of keys) out += `<polygon class="seg${on.has(k) ? " on" : ""}" points="${SEG[k]}"/>`;
      out += `<circle class="seg${dot ? " on" : ""}" cx="10.6" cy="16.8" r="0.9"/>`;
      out += `</g>`;
      x += 12;
    });
    return `<svg class="segs ${cls}" viewBox="-1 -0.5 ${w + 1} ${h + 1}" aria-label="${String(text).replace(/"/g, "")}">${out}</svg>`;
  };
  // Fill every [data-seg] element.
  window.segFill = function segFill(root = document) {
    for (const el of root.querySelectorAll("[data-seg]")) el.innerHTML = segText(el.dataset.seg, { kind: el.dataset.kind || "seven" });
  };
})();
