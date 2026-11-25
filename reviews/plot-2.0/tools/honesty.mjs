// People are people (C103, 25 November 2026). Her words: "Can we not just assume that characters have internal
// motivations, things they don't want to speak about or things that they are covering up?" Four times in four days a
// "never lies" was read as if the person were a robot, once as a statblock with no Deception. So no person carries
// "never lies" or "does not lie" as a trait in DEPTH.md, voices.md or cards.md. A line about honesty says what the
// person tells truly, to whom, what they keep back, and why. HOUSE-STYLE.md rule 17.
//
// Caught: never lies (lie, lied), does not lie (do, did, doesn't), tells no lies, cannot lie (can't), says or signs
// anything false (but not "anything false about" one thing, which is scoped: Manako's), nothing he or she says is false or a lie, the Lie action, no Deception, and a voice's bare
// "never: Lie." (or its new name, "would-rather-not: Lie.", D183). Allowed: Mr. Ibuki's curse (C83), which is literal, wherever its paragraph or record names him or the
// foxfire; anything inside double quotation marks or a blockquote (her own words, and the people's).

export const RULES = [
  /\bnever\s+(?:lies|lie|lied)\b/gi,
  /\b(?:does|do|did)\s+not\s+lie\b/gi,
  /\bdoesn't\s+lie\b/gi,
  /\btells?\s+no\s+lies?\b/gi,
  /\b(?:cannot|can't)\s+lie\b/gi,
  /\b(?:says?|signs?|said|signed)\s+anything\s+false\b(?!\s+about\b)/gi,
  /\bnothing\s+(?:he|she|they)\s+says\s+(?:in\s+this\s+Book\s+)?is\s+(?:false|a\s+lie)\b/gi,
  /\bthe\s+Lie\s+action\b/gi,
  /\bno\s+Deception\b/gi,
  /^(?:never|would-rather-not):\s*Lie[.:]/gm,
];

const ALLOWED = /\bIbuki\b|foxfire/i;

// Her words and the people's are blanked out, keeping every line break, so that a line number still points home.
export const mask = (text) => text
  .replace(/^>.*$/gm, (s) => s.replace(/[^\n]/g, ' '))
  .replace(/"[^"\n]*(?:\n[^"\n]*){0,6}"/g, (s) => s.replace(/[^\n]/g, ' '))
  .replace(/“[^”]*”/g, (s) => s.replace(/[^\n]/g, ' '));

/** Each place in a file's text where a person is given "never lies" as a trait: [{ line, text }]. */
export function findHonesty(text) {
  const src = text.replace(/\r\n/g, '\n');
  const masked = mask(src);
  const hits = [];
  // A paragraph, or a ledger record, is the unit that the allowance reads.
  const blocks = [];
  let start = 0;
  for (const m of masked.matchAll(/\n\s*\n|\n(?=## )/g)) { blocks.push([start, m.index]); start = m.index + m[0].length; }
  blocks.push([start, masked.length]);
  for (const [a, b] of blocks) {
    const block = masked.slice(a, b);
    if (ALLOWED.test(src.slice(a, b))) continue;
    for (const re of RULES) {
      for (const m of block.matchAll(re)) {
        const at = a + m.index;
        hits.push({ line: src.slice(0, at).split('\n').length, text: m[0].trim() });
      }
    }
  }
  return hits.sort((x, y) => x.line - y.line);
}
