// Who wrote what, kept out of DEPTH.md (N054, 24 November 2026). Her words: "We need to get rid of the Claude
// attribution in this document... We can retain the reason for decisions but saying who wrote what isn't really
// helpful." Provenance lives in the ledger (decisions.md, origin: lines, the N and C records) and in the scenes'
// working files, where ◇ and "mine" stay. DEPTH.md keeps the reasons and the decision ids, and none of the labels.
//
// What is caught: the marks ◇ and ★; a label "Mine" or "Yours" (a bracket or a sentence that opens with it, "Mine
// ◇", "Yours since"); "yours" anywhere ("the catchphrase is yours", "yours to strike"); "for you to strike"; and
// "is mine", "are mine". Not caught, because the story is full of people speaking in the first person: my own "I"
// and "my" (each batch of the N054 edition reads those by hand). Left alone: her own words in blockquotes, anything
// inside double quotation marks, inline code, and the section that keeps her far-off ideas in her own words (D174).

/** A hit is an error since the N054 edition finished (batch 6, 24 November); it was a warning while it ran. */
export const ATTRIBUTION_IS_ERROR = true;

const RULES = [
  ['◇', /◇/g],
  ['★', /★/g],
  ['Mine', /(?:^|[(.:;]\s*|\*\*\s*)Mine\b/g],
  ['Yours', /\b[Yy]ours\b/g],
  ['to strike', /\bfor you to strike\b/g],
  ['is mine', /\b(?:is|are|was|were) mine\b/g],
];

/** Speech in the story, set in neither italics nor quotation marks, that says "yours" to somebody in the room. */
export const SPOKEN = [
  'they were diggers; now they are yours', // Hulda Brack, to the six, at Hangar Two
];

/** Blank out what may say anything: her quotations, quoted words and code. Keeps every offset and line. */
function maskQuoted(text) {
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  for (const said of SPOKEN) text = text.replace(new RegExp(said.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g'), blank);
  // A handout's own words, the list under its lead-in (the page for the players says "yours" to the player).
  let inHandout = false;
  let afterBlank = false;
  text = text.split('\n').map((line) => {
    if (/^\*\*Handout · /.test(line)) { inHandout = true; afterBlank = false; return line; }
    if (!line.trim()) { afterBlank = true; return line; }
    if (inHandout && afterBlank && !/^(?:- |\s|>)/.test(line)) inHandout = false;
    afterBlank = false;
    return inHandout && /^(?:- |\s|>)/.test(line) ? blank(line) : line;
  }).join('\n');
  return text
    .replace(/^>.*$/gm, blank)
    .replace(/`[^`\n]*`/g, blank)
    // People speaking, in italics (*That slip is mine.*); bold (**) is a lead-in, and is read.
    .replace(/(?<![*\w])\*(?!\*)[^*]{1,600}?\*(?![*\w])/g, blank)
    .replace(/"[^"\n]*(?:\n[^"\n]*){0,6}"/g, blank)
    .replace(/“[^”]*”/g, blank);
}

/** Every mark of who wrote what in a piece of DEPTH.md: [{ kind, line, at }], line counted from 1. */
export function findAttribution(text) {
  const masked = maskQuoted(text.replace(/\r\n/g, '\n'));
  const hits = [];
  for (const [kind, re] of RULES) {
    for (const m of masked.matchAll(re)) {
      const at = m.index + m[0].search(/[◇★MYyif]|is |are |was |were /);
      hits.push({ kind, line: masked.slice(0, m.index).split('\n').length, at });
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

/** A section that keeps her own words (D174), and is left alone. */
export const keepsHerWords = (section) => /^kept for later\b/i.test(section.title || '');

/** One finding for each section with marks: { id, line, count, kinds }. */
export function attributionBySection(sections) {
  const out = [];
  for (const s of sections) {
    if (keepsHerWords(s)) continue;
    const hits = findAttribution(s.text || '');
    if (!hits.length) continue;
    const kinds = {};
    for (const h of hits) kinds[h.kind] = (kinds[h.kind] || 0) + 1;
    out.push({ id: s.id, title: s.title, line: s.line + hits[0].line, count: hits.length, kinds });
  }
  return out;
}
