/**
 * The GM's LOG as a teleprinter: the pure half (Ingram, 1 Dec 2026, round four's gallery B: "Teleprint version is
 * awesome ... Bonus points for printing a character at a time slow and mechanically").
 *
 * foundry/teleprinter.mjs prints a new line onto the paper one character at a time with these delays; the template
 * draws the whole-log counter as these drums. Nothing here touches the DOM or a Foundry global.
 */

/** How many drums the counter has: 9999 entries is more than any evening. */
export const DRUMS = 4;

/** The whole log's count as the counter's drums, "0042"; past 9999 the drums stop at 9999, as a mechanical counter's last turn. */
export function drumsFor(total) {
  const n = Math.max(0, Math.min(10 ** DRUMS - 1, Math.floor(Number(total) || 0)));
  return String(n).padStart(DRUMS, "0").split("");
}

/** A small seeded generator, so a line prints with the same rhythm wherever it prints (and in tests). */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string's seed: the entry's own time, so the same entry always prints alike. */
export function seedOf(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

/**
 * The delay in ms before each character of `text` strikes the paper. A teleprinter strikes at about ten characters a
 * second, unevenly: a space is a quicker carriage step, punctuation a hair slower, and now and then the mechanism
 * catches. `base` is the ordinary stroke.
 */
export function printDelays(text, { seed = seedOf(text), base = 62 } = {}) {
  const rand = mulberry32(seed);
  return [...String(text)].map((c) => {
    let d = base * (0.8 + rand() * 0.45);
    if (c === " ") d *= 0.55;
    else if (/[.,:;!?·-]/.test(c)) d *= 1.25;
    if (rand() < 0.06) d += base * 2.2; // the mechanism catches
    return Math.round(d);
  });
}
