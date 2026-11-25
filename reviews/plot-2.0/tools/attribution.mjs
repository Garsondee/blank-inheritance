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

// ---------------------------------------------------------------- the team's words, on a page (research, section 3)
// The team's working notes in the GM's text were 26 findings of step 3 (kind e). DEPTH.md is checked for them; the
// same scan reads the GM Book's pages (canon/book) and the sheets' notes (data/npcs: every notes or blurb field but
// designNotes, which is the NPC Agent's own record). What is caught: an agent of the team by name ("the NPC Agent",
// "Boss Agent", "the Book Agent's") and a Beads card id (bi-a67, bi-a67.58). Not "Claude": at her table Claude plays
// the Watcher, and DEPTH.md says so. Masked as for attribution.

const AGENTS = ['Boss', 'Plot', 'Book', 'NPC', 'QA', 'Map', 'Midjourney', 'Rules', 'Paizo Rules and Mechanics', 'Stagecraft and Scene',
  'Stagecraft', 'Scene and Stagecraft', 'Combat Map', 'SF2E Combat / Encounter Map', 'Encounter Map', 'Quartermaster', 'Audio Technician',
  'Video Director'];
const TEAM = [
  ['an agent', new RegExp(`\\b(?:${AGENTS.map((a) => a.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')}) Agent(?:'s)?\\b`, 'g')],
  ['a card id', /\bbi-[a-z0-9]{2,5}(?:\.\d+)+\b|\bbi-a67\b/g],
];

/** Every team word in a page's text: [{ kind, line, word }]. */
export function findTeamWords(text) {
  const masked = maskQuoted(String(text).replace(/\r\n/g, '\n'));
  const hits = [];
  for (const [kind, re] of TEAM) {
    for (const m of masked.matchAll(re)) hits.push({ kind, line: masked.slice(0, m.index).split('\n').length, word: m[0] });
  }
  return hits.sort((a, b) => a.line - b.line);
}

/** A sheet's notes, read for team words: every string under a key with "notes" or "blurb" in it, but designNotes. */
export function sheetNotes(json) {
  const out = [];
  const walk = (o, at) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const here = at ? `${at}.${k}` : k;
      if (typeof v === 'string' && /notes|blurb/i.test(k) && k !== 'designNotes') out.push({ field: here, text: v.replace(/<[^>]+>/g, ' ') });
      else if (v && typeof v === 'object') walk(v, here);
    }
  };
  walk(json, '');
  return out;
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
