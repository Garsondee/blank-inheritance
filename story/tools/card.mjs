// The mechanics card of a scene (SCENE-MECHANICS.md; D139, D143, D145).
//
// A scene of DEPTH.md keeps its story and its To run it card, and gains a second card after them:
//
//     **The mechanics.** A fight with a clock · level 1 · six players
//
//     - **Check · The old panel.** Crafting or Thievery, hard (18) · anyone · in the open
//       - **Critical success.** ...
//       - **Success.** ...
//       - **Failure and critical failure.** ...
//     - **Fight · The nest.** Six giant centipedes, level −1; the tide, a complex hazard of level 2
//       - **Ground.** ...
//
// People, foes, hazards, groups, machines, rules and handouts are written once, in the gallery (any section of
// DEPTH.md whose title begins "The gallery"), each as a paragraph that opens **Kind · Name.**, with a list of lines
// under it. A Person, a Foe and a Hazard each have a **Statblock.** line: where its statblock is, or "Wanted" (D145).
//
// This module reads that plain Markdown, works out its numbers from GM Core for the table's size, and says what the
// checklist can see is still missing. It is pure: it never touches the disk. The check (checks.mjs, plot.mjs card)
// and the reader (tools/reader/) call the same functions, so a card is read one way everywhere.
//
// The numbers are SF2E's GM Core, looked up on 22 November 2026 in the SRD mirror (reference/srd/gm-core/) and copied
// here, since reference/ is not part of the repository: DCs by level (pg. 52), the encounter budget and creature XP
// (pg. 76), hazard XP (pg. 104). card.test.mjs compares them with reference/tables/ whenever that folder is present.

import { parseRecords } from './lib.mjs';

// ---------------------------------------------------------------- GM Core's numbers

/** DCs by level, 0 to 25 (GM Core pg. 52). */
export const DC_BY_LEVEL = [14, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32, 34, 35, 36, 38, 39, 40, 42, 44,
  46, 48, 50];

/** GM Core's difficulty adjustments (pg. 52), and "standard" for none. */
export const DC_WORDS = { 'incredibly easy': -10, 'very easy': -5, easy: -2, standard: 0, hard: 2, 'very hard': 5,
  'incredibly hard': 10 };

/** XP for a creature by its level against the party's, −4 to +4 (GM Core pg. 76). */
export const CREATURE_XP = { '-4': 10, '-3': 15, '-2': 20, '-1': 30, 0: 40, 1: 60, 2: 80, 3: 120, 4: 160 };

/** XP for a simple hazard by its level against the party's; a complex one is worth a creature of its level (pg. 104). */
export const SIMPLE_HAZARD_XP = { '-4': 2, '-3': 3, '-2': 4, '-1': 6, 0: 8, 1: 12, 2: 16, 3: 24, 4: 32 };

/** The encounter budget for four characters, and what each character beyond the fourth adds (GM Core pg. 76). */
export const BUDGET = { trivial: [40, 10], low: [60, 20], moderate: [80, 20], severe: [120, 30], extreme: [160, 40] };
export const THREATS = Object.keys(BUDGET);

/** SF2E's skills: Player Core's, the nineteen skill articles of the SRD mirror. */
export const SF2E_SKILLS = ['Acrobatics', 'Arcana', 'Athletics', 'Computers', 'Crafting', 'Deception', 'Diplomacy',
  'Intimidation', 'Lore', 'Medicine', 'Nature', 'Occultism', 'Performance', 'Piloting', 'Religion', 'Society', 'Stealth',
  'Survival', 'Thievery'];
/**
 * PF2E's, for the flashbacks: SF2E's without Computers and Piloting, which SF2E added. Not looked up here (the
 * repository has no pf2e system): check it against PF2E's Player Core when the first flashback scene is given a card.
 */
export const PF2E_SKILLS = SF2E_SKILLS.filter((s) => s !== 'Computers' && s !== 'Piloting');
/** What a check may roll besides a skill. */
export const ALSO_ROLLED = ['Perception', 'Fortitude', 'Reflex', 'Will'];

/** The card's pieces, and the kinds of entry in the gallery (SCENE-MECHANICS.md, The card, piece by piece). */
export const PIECES = ['Check', 'Knows', 'Person', 'Fight', 'Machines', 'Chase', 'Influence', 'Research', 'Infiltration',
  'Victory points', 'Clue', 'Handout', 'Want', 'Place', 'Item', 'Pays'];
export const SUBSYSTEMS = ['Chase', 'Influence', 'Research', 'Infiltration', 'Victory points'];
export const GALLERY_KINDS = ['Person', 'Group', 'Foe', 'Hazard', 'Machine', 'Rule', 'Handout', 'Item'];
/** The gallery kinds that are a statblock in Foundry, made by the NPC Agent (D145). */
export const STATTED = ['Person', 'Foe', 'Hazard'];
export const DEGREES = ['critical success', 'success', 'failure', 'critical failure'];

const NUMBER = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12 };
const COUNT_WORD = Object.keys(NUMBER).join('|');
const numberOf = (w) => (w == null ? null : /^\d+$/.test(w) ? Number(w) : NUMBER[String(w).toLowerCase()] ?? null);
const levelOf = (s) => Number(String(s).replace('−', '-'));
const MARKS = /[◇◆★]/g;
const tidy = (s) => String(s ?? '').replace(MARKS, '').replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
const nameKey = (s) => tidy(s).toLowerCase().replace(/^(the|a|an) /, '').replace(/[.,;:]+$/, '');
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

// ---------------------------------------------------------------- numbers worked out

/** GM Core's DC for a difficulty word at a level, or null if it has no such word or level. */
export function dcFor(word, level) {
  const adj = DC_WORDS[String(word).toLowerCase()];
  const base = DC_BY_LEVEL[level];
  return adj === undefined || base === undefined ? null : base + adj;
}

/** The DCs GM Core uses at a level, from incredibly easy to incredibly hard; null for a level it has no DC for. */
export function dcRange(level) {
  const base = DC_BY_LEVEL[level];
  return base === undefined ? null : { min: base - 10, max: base + 10, standard: base };
}

/** The difficulty word that a DC is at a level, when it is exactly one of GM Core's; else null. */
export function dcWord(dc, level) {
  const base = DC_BY_LEVEL[level];
  if (base === undefined) return null;
  return Object.entries(DC_WORDS).find(([, adj]) => base + adj === dc)?.[0] ?? null;
}

/** The XP budget of each threat for a party of a size (GM Core pg. 76). */
export function budgets(players = 6) {
  return Object.fromEntries(Object.entries(BUDGET).map(([t, [b, adj]]) => [t, b + (players - 4) * adj]));
}

/**
 * The budgets Foundry's sf2e system uses. It builds them from moderate (20 XP a character), so for a party of other
 * than four its low threshold is not GM Core's: 90 for six, where GM Core gives 100 (sf2e.mjs,
 * generateEncounterBudgets). Both rate a fight by the lowest threat whose budget it does not exceed.
 */
export function foundryBudgets(players = 6) {
  const m = players * 20;
  return { trivial: Math.floor(m * 0.5), low: Math.floor(m * 0.75), moderate: m, severe: Math.floor(m * 1.5),
    extreme: Math.floor(m * 2) };
}

const rate = (xp, b) => THREATS.find((t) => xp <= b[t]) ?? 'extreme';

/** A fight worth some XP, for a party of a size: GM Core's threat, and Foundry's when it would say otherwise. */
export function threatFor(xp, players = 6) {
  const b = budgets(players);
  const name = rate(xp, b);
  const foundry = rate(xp, foundryBudgets(players));
  return { xp, players, name, budget: b[name], over: xp > b.extreme, foundry: foundry === name ? null : foundry };
}

/** What a foe is worth to a party of a level: a creature, or a simple or complex hazard. */
export function xpFor(level, partyLevel, kind = 'creature') {
  const diff = level - partyLevel;
  const d = Math.max(-4, Math.min(4, diff));
  return { xp: kind === 'simple' ? SIMPLE_HAZARD_XP[d] : CREATURE_XP[d], outside: diff !== d };
}

// ---------------------------------------------------------------- reading a card

const HEAD = /^\*\*The mechanics\.\*\*\s*(.*)$/;
const LEAD = /^\*\*(.+?)\.\*\*\s*(.*)$/;
const ITEM = /^( *)[-*] (.*)$/;
const ENTRY = new RegExp(`^\\*\\*(${GALLERY_KINDS.join('|')}) · (.+?)\\.\\*\\*\\s*(.*)$`);

/** A nested Markdown list as a tree: [{ text, line, items }]. Lines that carry an item on are joined to it. */
function listTree(lines, from) {
  const root = { items: [] };
  const stack = [{ indent: -1, node: root }];
  let last = null;
  let i = from;
  for (; i < lines.length; i += 1) {
    const l = lines[i];
    if (!l.trim()) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j += 1;
      if (last && j < lines.length && (ITEM.test(lines[j]) || /^ {2,}\S/.test(lines[j]))) { i = j - 1; continue; }
      break;
    }
    const m = ITEM.exec(l);
    if (m) {
      const indent = m[1].length;
      while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
      const node = { text: m[2].trim(), line: i, items: [] };
      stack[stack.length - 1].node.items.push(node);
      stack.push({ indent, node });
      last = node;
      continue;
    }
    if (last && /^\s+\S/.test(l)) {
      const indent = l.length - l.trimStart().length;
      let target = last;
      for (let k = stack.length - 1; k > 0; k -= 1) if (stack[k].indent + 2 <= indent) { target = stack[k].node; break; }
      target.text = `${target.text} ${l.trim()}`;
      continue;
    }
    break;
  }
  return { items: root.items, end: i };
}

/** "Critical success and success" -> ['critical success', 'success']; null when a lead-in is not results. */
export function degreesOf(lead) {
  const parts = String(lead).toLowerCase().split(/\s*,\s*(?:and\s+|or\s+)?|\s+and\s+|\s+or\s+/).map((s) => s.trim())
    .filter(Boolean);
  return parts.length && parts.every((p) => DEGREES.includes(p)) ? parts : null;
}

function readLine(node) {
  const m = LEAD.exec(node.text);
  return { lead: m ? m[1].trim() : '', text: tidy(m ? m[2] : node.text), degrees: m ? degreesOf(m[1]) : null,
    items: node.items.map(readLine) };
}

const skillsOf = (system) => [...(system === 'PF2E' ? PF2E_SKILLS : SF2E_SKILLS).filter((s) => s !== 'Lore'), ...ALSO_ROLLED];
const skillPattern = (system) => `(?:${skillsOf(system).join('|')}|(?:[A-Z][\\w'’-]*\\s)+Lore)`;

/**
 * Every DC written in a piece of text, where a skill and a comma lead to it: "Crafting, hard (18)", "Crafting or
 * Thievery, hard for level 2 (18)", "Stealth, DC 16". The word is worked out for the level (the card's, unless the
 * text names one), and a number written beside it is checked against GM Core.
 */
export function readDcs(text, { level = null, system = 'SF2E' } = {}) {
  const skill = skillPattern(system);
  const skills = `${skill}(?:(?:,\\s+or\\s+|,\\s+|\\s+or\\s+|\\s+and\\s+)${skill})*`;
  const word = Object.keys(DC_WORDS).sort((a, b) => b.length - a.length).join('|');
  const re = new RegExp(`(?<![\\w])(${skills})(?:,\\s+(${word})(?![\\w])(?:\\s+for\\s+level\\s+(−?-?\\d+))?(?:\\s+\\((\\d+)\\))?|,?\\s+DC\\s+(\\d+))`, 'g');
  const out = [];
  for (const m of tidy(text).matchAll(re)) {
    const at = m[3] != null ? levelOf(m[3]) : level;
    const w = m[2] ? m[2].toLowerCase() : null;
    const written = m[4] != null ? Number(m[4]) : m[5] != null ? Number(m[5]) : null;
    const expected = w && at != null ? dcFor(w, at) : null;
    const dc = written ?? expected;
    const range = at != null ? dcRange(at) : null;
    out.push({
      text: m[0], skills: m[1].split(/,\s+or\s+|,\s+|\s+or\s+|\s+and\s+/).map((s) => s.trim()).filter(Boolean),
      word: w ?? (dc != null && at != null ? dcWord(dc, at) : null), level: at, written, dc, expected,
      wrong: expected != null && written != null && written !== expected,
      outside: range != null && dc != null && (dc < range.min || dc > range.max),
    });
  }
  return out;
}

/** The foes of a fight's first line: "Six giant centipedes, level −1; the tide, a complex hazard of level 2". */
export function readFoes(first) {
  let text = tidy(first);
  const typedM = /Threat for (\w+):\s*(\d+)\s*XP,?\s*(\w+)/i.exec(text);
  const typed = typedM ? { players: numberOf(typedM[1]), xp: Number(typedM[2]), name: typedM[3].toLowerCase() } : null;
  if (typedM) text = text.slice(0, typedM.index);
  const foes = [];
  const unread = [];
  for (const raw of text.split(';')) {
    const seg = raw.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().replace(/[.,]$/, '').trim();
    if (!seg) continue;
    let m = /^(?:(?:the|a|an)\s+)?(.+?),\s+an?\s+(simple|complex)\s+hazard\s+of\s+level\s+(−?-?\d+)(?![\d])(.*)$/i.exec(seg);
    if (m) { foes.push({ name: m[1].trim(), count: 1, level: levelOf(m[3]), hazard: m[2].toLowerCase(), face: /\bthe face\b/i.test(m[4]) }); continue; }
    m = new RegExp(`^(?:(\\d+|${COUNT_WORD})\\s+)?(.+?),\\s+level\\s+(−?-?\\d+)(?![\\d])(.*)$`, 'i').exec(seg);
    if (m) {
      foes.push({ name: m[2].trim().replace(/^the\s+/i, ''), count: numberOf(m[1]) ?? 1, level: levelOf(m[3]), hazard: null,
        face: /\bthe face\b/i.test(m[4]) });
      continue;
    }
    unread.push(seg);
  }
  return { foes, typed, unread };
}

/** The XP of a fight's foes, and its threat, for a party of a level and a size. */
export function threatOf(foes, partyLevel, players = 6) {
  const lines = foes.map((f) => {
    const one = xpFor(f.level, partyLevel, f.hazard === 'simple' ? 'simple' : 'creature');
    return { ...f, each: one.xp, xp: one.xp * f.count, outside: one.outside };
  });
  const xp = lines.reduce((n, l) => n + l.xp, 0);
  return { ...threatFor(xp, players), lines };
}

/**
 * What an Item piece is worth, from its first line: "Two medpatches (commercial), level 1, 30 credits each" is 60;
 * "A purse, 120 credits, currency" is 120; "(counted at half)" halves it, as GM Core counts a lower-level permanent
 * item given as currency, and the Quartermaster counts archaic gear (GM Core pg. 59). A price with no "each" is the
 * whole line's.
 */
export function itemValue(first) {
  const text = tidy(first).replace(/(\d),(\d{3})/g, '$1$2');
  const count = numberOf(new RegExp(`^(\\d+|${COUNT_WORD})\\b`, 'i').exec(text)?.[1]) ?? 1;
  const lv = /\blevel\s+(−?-?\d+)/i.exec(text);
  const price = /(\d+)\s+credits\b(\s+each)?/i.exec(text);
  const half = /\bcounted at half\b/i.test(text);
  const value = price ? Number(price[1]) * (price[2] ? count : 1) * (half ? 0.5 : 1) : null;
  return { count, level: lv ? levelOf(lv[1]) : null, value, half, currency: /\bcurrency\b/i.test(text),
    consumable: /\bconsumables?\b/i.test(text) };
}

/** The people a Person piece names: "Whistle Sanza and Nib, of the Salt Dogs" -> ['Whistle Sanza', 'Nib']. */
export const personNames = (name) => tidy(name).split(/,\s+/)[0].split(/\s+and\s+/).map((s) => s.trim()).filter(Boolean);

const has = (piece, lead) => piece.lines.some((l) => l.lead.toLowerCase() === lead.toLowerCase());

function readPiece(node, card) {
  const m = LEAD.exec(node.text);
  if (!m) {
    return { kind: null, name: '', label: tidy(node.text).slice(0, 40), first: tidy(node.text), lines: [], dcs: [],
      problems: [{ code: 'lead', msg: `a piece with no lead-in in bold: "${tidy(node.text).slice(0, 60)}"` }] };
  }
  const [kind, ...rest] = m[1].split(' · ');
  const name = tidy(rest.join(' · '));
  const piece = { kind: kind.trim(), name, label: name ? `${kind.trim()} · ${name}` : kind.trim(), first: tidy(m[2]),
    lines: node.items.map(readLine), problems: [] };
  const all = [piece.first, ...piece.lines.flatMap(function flat(l) { return [l.text, ...l.items.flatMap(flat)]; })].join(' ');
  piece.dcs = readDcs(all, card);
  if (!PIECES.includes(piece.kind)) piece.problems.push({ code: 'piece', msg: `"${piece.kind}" is not one of the card's pieces (${PIECES.join(', ')})` });

  if (piece.kind === 'Check') {
    const [what = '', who = '', how = ''] = piece.first.split(' · ').map((s) => s.trim());
    piece.who = who;
    piece.roll = /secret/i.test(how) ? 'secret' : /open/i.test(how) ? 'open' : null;
    piece.check = readDcs(what, card)[0] ?? null;
    if (!piece.check) {
      const loose = new RegExp(`^(.+?),\\s+(?:${Object.keys(DC_WORDS).join('|')}|DC\\s+\\d+)`, 'i').exec(what);
      const named = loose ? loose[1].split(/,\s+or\s+|,\s+|\s+or\s+|\s+and\s+/).map((s) => s.trim()) : [];
      const known = new Set(skillsOf(card.system));
      const strange = named.filter((s) => !known.has(s) && !/\sLore$/.test(s));
      piece.problems.push({ code: 'check-dc', msg: strange.length
        ? `${piece.label}: ${andList(strange.map((s) => `"${s}"`))} ${strange.length > 1 ? 'are not skills' : 'is not a skill'} of ${card.system}`
        : `${piece.label}: no skill and DC could be read; write them as "Crafting or Thievery, hard (18)"` });
    }
    const got = new Set(piece.lines.flatMap((l) => l.degrees || []));
    piece.missingDegrees = DEGREES.filter((d) => !got.has(d));
  }

  if (piece.kind === 'Fight') {
    const { foes, typed, unread } = readFoes(piece.first);
    piece.foes = foes;
    for (const u of unread) piece.problems.push({ code: 'foes', msg: `${piece.label}: "${u}" cannot be read as a foe; write "six giant centipedes, level −1" or "the tide, a complex hazard of level 2"` });
    if (!foes.length) piece.problems.push({ code: 'foes', msg: `${piece.label} names no foes with their levels` });
    if (card.level != null && foes.length) {
      piece.threat = threatOf(foes, card.level, card.players);
      if (typed && (typed.xp !== piece.threat.xp || typed.name !== piece.threat.name)) {
        piece.problems.push({ code: 'threat-typed', msg: `${piece.label}: the card says ${typed.xp} XP, ${typed.name}; its foes come to ${piece.threat.xp} XP, ${piece.threat.name}, for ${card.players}. Leave the threat to the check (rule 4)` });
      }
    }
  }

  if (SUBSYSTEMS.includes(piece.kind)) {
    const pts = /(\d+)\s+(?:[\w-]+\s+){0,2}points?\b/i.exec(piece.first);
    piece.points = pts ? Number(pts[1]) : null;
  }

  if (piece.kind === 'Clue') {
    const roads = piece.lines.find((l) => /^roads?$/i.test(l.lead));
    if (roads) {
      const said = /^(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*:/i.exec(roads.text);
      piece.roads = roads.items.length || (said ? numberOf(said[1]) : roads.text.split(';').filter((s) => s.trim()).length);
    } else piece.roads = null;
  }

  if (piece.kind === 'Person') piece.names = personNames(name);

  if (piece.kind === 'Item') {
    piece.item = itemValue(piece.first);
    if (piece.item.value == null) piece.problems.push({ code: 'item-price', msg: `${piece.label}: no price could be read; write "Two medpatches (commercial), level 1, 30 credits each"` });
  }

  if (piece.kind === 'Place') {
    const rooms = new RegExp(`\\b(\\d+|${COUNT_WORD})\\s+rooms?\\b`, 'i').exec(piece.first);
    const floors = new RegExp(`\\b(\\d+|${COUNT_WORD})\\s+floors?\\b`, 'i').exec(piece.first);
    piece.rooms = { said: rooms ? numberOf(rooms[1]) : null, listed: piece.lines.length, floors: floors ? numberOf(floors[1]) : null };
    const round = /\ba round is\s+(.+?)(?:\.\s|\.$|;|$)/i.exec(piece.first);
    piece.round = round ? round[1].trim() : null;
    const danger = piece.round ? /^(?:the\s+|an?\s+)?(.+?)['’]s\b/i.exec(piece.round) : null;
    piece.danger = danger ? danger[1].trim() : null;
    piece.keyed = piece.lines.map((l) => ({
      label: l.lead, text: l.text,
      parts: l.items.map((p) => ({ lead: p.lead, text: p.text, hidden: /^hidden$/i.test(p.lead) ? readHidden(p.text) : null })),
    }));
  }
  return piece;
}

// ---------------------------------------------------------------- rooms: the story's table and the card's Place (R1)
//
// A scene keyed room by room is written twice, each fact once (design/stagecraft/rooms.md §8.2; the rules are
// design/stagecraft/rooms-rules.md §2): its story in a rooms table, by the Plot Agent, and its mechanics in the card's
// Place piece, by the Rules Agent. R1 holds the two together. It warns and never fails (her yes, C149), and it judges
// the form, never the story (C155).

/** The five parts a room's line may have under it in a Place piece. */
export const ROOM_PARTS = ['Hidden', 'Investigate', 'Magic', 'Environment', 'Notice'];
/** The floors a rooms table names (rooms.md §8.2); "Every floor" and "Outside" are not floors of their own. */
export const FLOORS = ['cellar', 'ground', 'first', 'second', 'third', 'top', 'roof'];
const COLUMNS = { room: /^room$/i, floor: /^floor$/i, leads: /^(leads to|connects to)$/i, find: /^(to find|what can be searched)$/i,
  starts: /^starts$/i };
const REF = /\b(Hazard|Person|Foe|Knows|Check|Clock) · (.+?)(?=[;,]|(?<!\b(?:Mr|Mrs|Ms|Dr|St))\.(?:\s|$)|\s+or\s|$)/g;
const unmark = (s) => tidy(String(s ?? '').replace(/\*+/g, ''));
const cellsOf = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

/** The pieces and gallery entries a piece of text names: "Knows · The coal door" -> [{ kind: 'Knows', name: 'The coal door' }]. */
export function refsIn(text) {
  return [...tidy(text).matchAll(REF)].map((m) => ({ kind: m[1], name: m[2].trim() }));
}

/**
 * A room's Hidden part: "The coal door: Perception, standard (18), found by searching; or Knows · The coal door"
 * -> [{ name: 'The coal door', finder: 'Perception, standard (18), found by searching; or Knows · The coal door' }].
 * Semicolons part the things; a part with no "name:" before it (an "or ...") carries on the thing before.
 */
export function readHidden(text) {
  const out = [];
  for (const seg of tidy(text).replace(/\.$/, '').split(/\s*;\s*/).filter(Boolean)) {
    const m = /^([^:]+):\s*(.*)$/.exec(seg);
    if (m && !/^or\b/i.test(seg)) out.push({ name: m[1].trim(), finder: m[2].trim() });
    else if (out.length) out[out.length - 1].finder += `; ${seg}`;
    else out.push({ name: '', finder: seg });
  }
  return out;
}

/** A way in a rooms table's Leads to: "the quay, by the coal door (hidden)" -> { to: 'the quay', by: 'the coal door', hidden: true }. */
function readWay(seg) {
  const text = unmark(seg);
  const by = /\bby\s+(.+?)\s*(?:\(|$)/i.exec(text);
  return { text, to: text.replace(/\(.*?\)/g, '').replace(/,?\s+by\s+.*$/i, '').trim(), by: by ? by[1].trim() : null,
    hidden: /\(hidden\)/i.test(text), locked: /\(locked\)/i.test(text) };
}

/**
 * Every rooms table in a piece of text: a Markdown table whose first column is Room. Each row keeps its label (the
 * bold in the Room cell), its floor, its ways out, what there is to find, how it starts, and every cell, for R1.
 * The older columns of C144 (Connects to, What can be searched) are read as Leads to and To find.
 */
export function readRoomsTables(text) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  const tables = [];
  for (let i = 0; i < lines.length - 1; i += 1) {
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) continue;
    const head = cellsOf(lines[i]).map(unmark);
    if (!COLUMNS.room.test(head[0] || '')) continue;
    const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, re]) => [k, head.findIndex((h) => re.test(h))]));
    const rows = [];
    let j = i + 2;
    for (; j < lines.length && /^\s*\|/.test(lines[j]); j += 1) {
      const cells = cellsOf(lines[j]);
      const at = (k) => (col[k] >= 0 ? cells[col[k]] ?? '' : null);
      const bold = /\*\*(.+?)\*\*/.exec(cells[0] || '');
      const starts = at('starts');
      rows.push({
        line: j, label: unmark(bold ? bold[1] : cells[0]), floor: at('floor') == null ? null : unmark(at('floor')),
        ways: at('leads') == null ? [] : unmark(at('leads')).split(/\s*;\s*/).filter(Boolean).map(readWay),
        find: at('find') == null ? '' : unmark(at('find')), starts: starts == null ? null : unmark(starts),
        hidden: starts != null && /^hidden\b/i.test(unmark(starts)),
        cells: cells.map((c, k) => ({ column: head[k] ?? '', text: unmark(c) })),
      });
    }
    tables.push({ line: i, columns: head, rows });
    i = j - 1;
  }
  return tables;
}

/** The floors a rooms table's rows stand on, each once: "Cellar", "Ground", ... ("Every floor" and "Outside" add none). */
export function floorsOf(rows) {
  const seen = new Set();
  for (const r of rows) {
    const f = String(r.floor ?? '').toLowerCase();
    if (!f || /\bevery floor\b/.test(f) || /^outside\b/.test(f)) continue;
    for (const w of FLOORS) if (new RegExp(`\\b${w}\\b`).test(f)) seen.add(w);
  }
  return [...seen];
}

const sameName = (a, b) => { const x = nameKey(a); const y = nameKey(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };

/** R1's seven tests (rooms-rules.md §2) for one card, as warnings. */
function judgeRooms(card, ctx, add) {
  const places = card.pieces.filter((p) => p.kind === 'Place');
  const tables = card.roomsTables || [];
  const r1 = (code, msg, piece) => add('warning', code, msg, { rule: 'R1', ...(piece ? { piece: piece.label } : {}) });
  const gallery = Array.isArray(ctx.gallery) ? ctx.gallery : null;
  const checks = card.pieces.filter((p) => p.kind === 'Check');
  const knows = card.pieces.filter((p) => p.kind === 'Knows');

  // 7. No numbers in the story: a skill with a DC in the rooms table belongs in the card.
  for (const t of tables) for (const r of t.rows) {
    const dcs = r.cells.slice(1).flatMap((c) => readDcs(c.text, card).map((d) => ({ ...d, column: c.column })));
    const bare = r.cells.slice(1).filter((c) => /\bDC\s*\d+/i.test(c.text) && !dcs.some((d) => d.column === c.column));
    for (const d of dcs) r1('rooms-story', `the rooms table's ${r.label} has "${d.text}" in ${d.column}: a skill and a DC belong in the card's Place piece`);
    for (const c of bare) r1('rooms-story', `the rooms table's ${r.label} has a DC in ${c.column}: it belongs in the card's Place piece`);
  }

  if (places.length && !tables.length) r1('rooms', `${places[0].label} keys rooms, and the scene's story has no rooms table`, places[0]);
  if (tables.length && !places.length) r1('rooms', 'the scene has a rooms table, and its card no Place piece: the mechanics of its rooms');
  if (places.length && tables.length && places.length !== tables.length) {
    r1('rooms', `the scene has ${tables.length} rooms table${tables.length > 1 ? 's' : ''} and ${places.length} Place piece${places.length > 1 ? 's' : ''}: one of each for each place, in the same order`);
  }

  places.forEach((place, n) => {
    const table = tables[n];
    const keyed = place.keyed || [];

    // 6. A round is said, and a danger's round names a Hazard or a subsystem the card has.
    if (!place.round) r1('rooms-round', `${place.label}'s first line does not say what a round is: "a round is ten minutes", or "a round is the fire's, about a minute"`, place);
    else if (place.danger) {
      const known = [
        ...card.pieces.filter((p) => p.kind === 'Fight').flatMap((p) => (p.foes || []).filter((f) => f.hazard).map((f) => f.name)),
        ...card.pieces.filter((p) => SUBSYSTEMS.includes(p.kind)).map((p) => p.name),
        ...(gallery ? gallery.filter((e) => e.kind === 'Hazard').map((e) => e.name)
          : refsIn([place.first, ...keyed.flatMap((k) => k.parts.map((p) => p.text))].join('; ')).filter((r) => r.kind === 'Hazard' || r.kind === 'Clock').map((r) => r.name)),
      ];
      if (!known.some((k) => sameName(k, place.danger))) {
        r1('rooms-round', `${place.label}: a round is "${place.round}", and the card has no Hazard, fight hazard or subsystem called "${place.danger}" to drive it`, place);
      }
    }

    // The form of each room's line.
    for (const k of keyed) {
      if (!k.label) r1('rooms', `${place.label}: a room's line has no label in bold`, place);
      if (!k.text && !k.parts.length) r1('rooms', `${place.label}: ${k.label} gives nothing; write "Nothing to find." for a room with nothing`, place);
      for (const p of k.parts) {
        if (!ROOM_PARTS.some((x) => x.toLowerCase() === p.lead.toLowerCase())) {
          r1('rooms', `${place.label}: ${k.label} has "${p.lead || p.text.slice(0, 30)}", which is not one of a room's parts (${ROOM_PARTS.join(', ')})`, place);
        }
      }
    }

    // 1. The same rooms, with the same labels, in the same order, and the counts the first line gives.
    if (table) {
      const tl = table.rows.map((r) => r.label);
      const pl = keyed.map((k) => k.label);
      const missing = tl.filter((l) => !pl.some((x) => nameKey(x) === nameKey(l)));
      const extra = pl.filter((l) => !tl.some((x) => nameKey(x) === nameKey(l)));
      if (missing.length) r1('rooms', `${place.label} does not key ${andList(missing.map((l) => `"${l}"`))}, which the rooms table has`, place);
      if (extra.length) r1('rooms', `${place.label} keys ${andList(extra.map((l) => `"${l}"`))}, which the rooms table does not have`, place);
      if (!missing.length && !extra.length && tl.some((l, i) => nameKey(l) !== nameKey(pl[i]))) {
        r1('rooms', `${place.label} keys its rooms in another order than the rooms table: ${tl.join(', ')}`, place);
      }
      if (place.rooms.said != null && place.rooms.said !== tl.length && place.rooms.said === place.rooms.listed) {
        r1('rooms', `${place.label} says ${place.rooms.said} rooms, and the rooms table has ${tl.length}`, place);
      }
      const floors = floorsOf(table.rows);
      if (place.rooms.floors != null && floors.length && place.rooms.floors !== floors.length) {
        r1('rooms', `${place.label} says ${place.rooms.floors} floors, and the rooms table stands on ${floors.length} (${floors.join(', ')})`, place);
      }
    }

    // 2. Every hidden thing has what finds it, and is named as the table names it.
    const lineOf = (label) => keyed.find((k) => nameKey(k.label) === nameKey(label));
    const hiddenIn = (k) => (k ? k.parts.filter((p) => p.hidden).flatMap((p) => p.hidden) : []);
    const allHidden = keyed.flatMap((k) => hiddenIn(k).map((h) => ({ ...h, room: k.label })));
    if (table) {
      for (const r of table.rows) {
        const own = hiddenIn(lineOf(r.label));
        if (r.hidden && !own.length && !allHidden.some((h) => sameName(h.name, r.label))) {
          r1('rooms-hidden', `${place.label}: ${r.label} starts hidden, and no Hidden entry says what finds it`, place);
        }
        for (const w of r.ways.filter((x) => x.hidden)) {
          if (!own.some((h) => sameName(h.name, w.by || '') || sameName(h.name, w.to))) {
            r1('rooms-hidden', `${place.label}: ${r.label}'s way to ${w.to}${w.by ? `, by ${w.by},` : ''} is hidden, and ${r.label}'s line has no Hidden entry for it`, place);
          }
        }
      }
    }
    for (const h of allHidden) {
      const what = h.name ? `${h.room}'s ${h.name}` : `${h.room}: a hidden thing`;
      if (!h.name) r1('rooms-hidden', `${place.label}: ${h.room} has a Hidden entry with no name; write "The coal door: ..."`, place);
      const refs = refsIn(h.finder);
      const dc = readDcs(h.finder, card).some((d) => d.dc != null);
      const stealth = /\bStealth DC\b/i.test(h.finder) && refs.some((x) => ['Hazard', 'Foe', 'Person'].includes(x.kind));
      const other = refs.some((x) => x.kind === 'Knows' || x.kind === 'Check');
      if (!dc && !stealth && !other) {
        r1('rooms-hidden', `${place.label}: ${what} does not say what finds it: a DC as "Perception, hard (20)", "Hazard · <name>, its Stealth DC", "Person · <name>, the hider's Stealth DC", or a Knows`, place);
      }
      for (const x of refs) {
        if (x.kind === 'Knows' && !knows.some((p) => nameKey(p.name) === nameKey(x.name))) r1('rooms-hidden', `${place.label}: ${what} is found by Knows · ${x.name}, which the card does not have`, place);
        if (x.kind === 'Check' && !checks.some((p) => nameKey(p.name) === nameKey(x.name))) r1('rooms-hidden', `${place.label}: ${what} is found by Check · ${x.name}, which the card does not have`, place);
        if (gallery && ['Hazard', 'Foe', 'Person'].includes(x.kind) && !findEntry(ctx, x.name, [x.kind])) r1('rooms-hidden', `${place.label}: ${what} names ${x.kind} · ${x.name}, which the gallery does not have`, place);
      }
      if (table && h.name) {
        const row = table.rows.find((r) => nameKey(r.label) === nameKey(h.room));
        const named = [row?.find, ...(row?.ways || []).flatMap((w) => [w.to, w.by]), ...table.rows.map((r) => r.label)].filter(Boolean);
        if (row && !named.some((t) => sameName(t, h.name))) {
          r1('rooms-hidden', `${place.label}: ${what} is not named in the rooms table's ${row.label} (its To find or Leads to)`, place);
        }
      }
    }

    // 3. Every DC in range: each DC in the Place piece is in its dcs, judged by judgeCard as every piece's is.

    // 4. Investigate is whole: a secret Check of this card (its four results are the Check's own test).
    for (const k of keyed) for (const p of k.parts.filter((x) => /^investigate$/i.test(x.lead))) {
      const named = refsIn(p.text).filter((x) => x.kind === 'Check');
      if (!named.length) r1('rooms-investigate', `${place.label}: ${k.label}'s Investigate names no Check; write "Check · <name>", a secret Check of this card`, place);
      for (const x of named) {
        const c = checks.find((q) => nameKey(q.name) === nameKey(x.name));
        if (!c) r1('rooms-investigate', `${place.label}: ${k.label}'s Investigate names Check · ${x.name}, which the card does not have`, place);
        else if (c.roll !== 'secret') r1('rooms-investigate', `${place.label}: ${k.label}'s Investigate is ${c.label}, which is not rolled in secret`, place);
      }
    }

    // 5. Notice names somebody real: a Person or Foe whose statblock holds the Perception DC.
    if (gallery) {
      for (const k of keyed) for (const p of k.parts.filter((x) => /^notice$/i.test(x.lead))) {
        const names = p.text.replace(/\([^)]*\)/g, '').replace(/\.$/, '').split(/\s*;\s*|,\s+|\s+and\s+/).map((s) => s.replace(/^(?:Person|Foe) · /, '').trim())
          .filter((s) => s && !/^an?\s+crowd$/i.test(s));
        for (const name of names) {
          const e = findEntry(ctx, name, ['Person', 'Foe', 'Group']);
          if (!e) r1('rooms-notice', `${place.label}: ${k.label}'s Notice names "${name}", and the gallery has no Person or Foe of that name`, place);
          else if (e.kind === 'Group') r1('rooms-notice', `${place.label}: ${k.label}'s Notice names ${e.name}, a Group: name the Person or Foe whose Perception DC it uses`, place);
          else if (e.statblock == null) r1('rooms-notice', `${place.label}: ${k.label}'s Notice names ${e.kind} · ${e.name}, who has no Statblock line to hold the Perception DC`, place);
        }
      }
    }
  });
}

/**
 * The mechanics card in a section's text, or null when it has none. Every piece keeps its words; the numbers the
 * rules give (each DC, each fight's threat for the table's size) are worked out here, and each piece's `problems`
 * say what could not be read.
 */
export function parseCard(text) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  const at = lines.findIndex((l) => HEAD.test(l));
  if (at < 0) return null;
  let head = HEAD.exec(lines[at])[1];
  let i = at + 1;
  while (i < lines.length && lines[i].trim() && !ITEM.test(lines[i])) { head = `${head} ${lines[i].trim()}`; i += 1; }
  while (i < lines.length && !lines[i].trim()) i += 1;
  const parts = tidy(head).split(' · ').map((s) => s.trim());
  const lv = parts.map((p) => /^level (−?-?\d+)$/i.exec(p)).find(Boolean);
  const pl = parts.map((p) => /^(\w+) players$/i.exec(p)).find(Boolean);
  const card = {
    line: at, head: tidy(head), kind: parts[0] || '', level: lv ? levelOf(lv[1]) : null,
    players: pl ? numberOf(pl[1]) ?? 6 : 6, system: parts.some((p) => /\bPF2E\b/.test(p)) ? 'PF2E' : 'SF2E',
    pieces: [], problems: [], roomsTables: readRoomsTables(lines.slice(0, at).join('\n')),
  };
  if (card.level === null) card.problems.push({ code: 'level', msg: 'the card does not say its level, as "· level 1 ·"' });
  else if (!dcRange(card.level)) card.problems.push({ code: 'level', msg: `level ${card.level} is not a level GM Core gives DCs for` });
  for (const node of listTree(lines, i).items) card.pieces.push(readPiece(node, card));
  return card;
}

// ---------------------------------------------------------------- the gallery, the places, the pictures

/** Every entry of the gallery: the paragraphs that open **Kind · Name.** in a section whose title begins "The gallery". */
export function parseGallery(sections) {
  const entries = [];
  for (const s of sections.filter((x) => /^The gallery\b/i.test(x.title || ''))) {
    const lines = String(s.text).replace(/\r\n/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const m = ENTRY.exec(lines[i]);
      if (!m) continue;
      let first = m[3];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() && !ITEM.test(lines[j]) && !ENTRY.test(lines[j])) { first = `${first} ${lines[j].trim()}`; j += 1; }
      let k = j;
      while (k < lines.length && !lines[k].trim()) k += 1;
      const tree = k < lines.length && ITEM.test(lines[k]) ? listTree(lines, k) : { items: [], end: j };
      const entryLines = tree.items.map(readLine);
      const line = (lead) => entryLines.find((l) => l.lead.toLowerCase() === lead);
      const inline = /\*\*Statblock\.\*\*\s*([^*]+)/.exec(first);
      const statblock = line('statblock')?.text ?? (inline ? tidy(inline[1]) : null);
      const cardLine = line('card')?.text ?? null;
      entries.push({
        kind: m[1], name: tidy(m[2]), first: tidy(first), lines: entryLines, statblock,
        wanted: statblock != null && /^(wanted|asked|to make|to be made|none|not yet)\b/i.test(statblock),
        card: cardLine ? (/`([^`]+)`/.exec(cardLine)?.[1] ?? tidy(cardLine)) : null, section: s.id, line: i,
      });
      i = Math.max(i, tree.end - 1);
    }
  }
  return entries;
}

/**
 * What each section is set in, from ledger/places.md: every record's `meant` ends with the sections that set
 * something there, in brackets (the Map Agent's convention). Only whole ids count, so B1.C2.E3.S1 never stands for
 * B1.C2.E3.S10.
 */
export function placesBySection(text) {
  const map = new Map();
  for (const r of parseRecords(text || '')) {
    const m = /\(([^()]*)\)\.?\s*$/.exec(r.fields.meant || '');
    if (!m) continue;
    for (const id of m[1].split(/[,;]\s*/).map((s) => s.trim()).filter((s) => /^(?:P\d|E0|B\d|F\d)[\w./-]*$/.test(s))) {
      map.set(id, [...(map.get(id) || []), { id: r.id, title: r.title, status: r.fields.status || '' }]);
    }
  }
  return map;
}

/**
 * Everything a card is judged against: the gallery (from DEPTH.md's sections), the pictures (ART.md, as the reader's
 * parseArt reads it), the places (ledger/places.md's text), and the people's cards (ledger/cards.md's records). The
 * caller reads the files; this only arranges them.
 */
export function cardContext({ sections = [], art = [], places = '', cards = [] } = {}) {
  const pictures = new Map();
  for (const a of art) for (const id of a.sections || []) pictures.set(id, [...(pictures.get(id) || []), a]);
  return { gallery: parseGallery(sections), pictures, places: placesBySection(places), cards };
}

/** The gallery entry a scene means by a name, of one of some kinds: by its own name, or through a card's names. */
export function findEntry(ctx, name, kinds) {
  const gallery = (ctx.gallery || []).filter((e) => kinds.includes(e.kind));
  const want = nameKey(name);
  const candidates = [want, want.replace(/es$/, ''), want.replace(/s$/, '')];
  const direct = gallery.find((e) => candidates.includes(nameKey(e.name)));
  if (direct) return direct;
  const card = (ctx.cards || []).find((c) => String(c.fields?.names || '').split(' | ').some((n) => candidates.includes(nameKey(n))));
  if (!card) return null;
  return gallery.find((e) => e.card === card.id || String(card.fields.names).split(' | ').some((n) => nameKey(n) === nameKey(e.name))) ?? null;
}

// ---------------------------------------------------------------- what is still missing

/**
 * What the checklist can see is still missing in a scene's card, as findings: { severity, code, msg, piece, agent }.
 * An error is work not finished (a number that GM Core does not give, a result left out, a name with no entry). A
 * warning is a thing to look at. An open task waits on another agent (D145): a place (the Map Agent), a picture
 * (the Midjourney Agent), a statblock (the NPC Agent). A scene with an error or an open task is not complete, and is
 * not stamped ready to play. The place and picture are judged only when the context has them.
 */
export function judgeCard(card, ctx = {}, sectionId = '') {
  const out = [];
  const add = (severity, code, msg, extra = {}) => out.push({ severity, code, msg, ...extra });
  for (const p of card.problems) add('error', p.code, p.msg);
  if (!card.pieces.length) add('error', 'empty', 'the card has no pieces');
  const statted = new Map();
  const attitudeSeen = new Set();
  const needEntry = (name, kinds, piece) => {
    const e = findEntry(ctx, name, kinds);
    if (!e) { add('error', 'gallery', `${piece.label}: the gallery has no ${kinds[0].toLowerCase()} called "${name}"`, { piece: piece.label }); return null; }
    if (STATTED.includes(e.kind)) statted.set(`${e.kind}:${e.name}`, e);
    return e;
  };

  for (const piece of card.pieces) {
    const at = { piece: piece.label };
    for (const p of piece.problems) add('error', p.code, p.msg, at);
    for (const d of piece.dcs || []) {
      if (d.wrong) add('error', 'dc', `${piece.label}: "${d.text}" is written as ${d.written}, and GM Core's ${d.word} DC at level ${d.level} is ${d.expected}`, at);
      else if (d.outside) { const r = dcRange(d.level); add('error', 'dc-range', `${piece.label}: DC ${d.dc} is outside GM Core's DCs at level ${d.level} (${r.min} to ${r.max})`, at); }
    }
    if (piece.kind === 'Check' && piece.missingDegrees?.length) {
      add('error', 'results', `${piece.label} gives nothing for ${andList(piece.missingDegrees)}: give each result, or say which change nothing (rule 5)`, at);
    }
    if (piece.kind === 'Fight') {
      const t = piece.threat;
      if (t) {
        if (t.over) add('warning', 'threat', `${piece.label} is ${t.xp} XP, over the extreme budget for ${t.players} (${budgets(t.players).extreme})`, at);
        if (t.foundry) add('warning', 'threat-foundry', `${piece.label}: ${t.xp} XP is ${t.name} by GM Core for ${t.players}, and Foundry's XP window will call it ${t.foundry}`, at);
        for (const l of t.lines) if (l.outside) add('warning', 'foe-level', `${piece.label}: ${l.name} (level ${l.level}) is more than four levels from the party's ${card.level}`, at);
      }
      if (!has(piece, 'Ground')) add('warning', 'ground', `${piece.label} has no Ground`, at);
      if (!has(piece, 'Wins')) add('warning', 'wins', `${piece.label} has no Wins: what ends it in the players' favour`, at);
      for (const f of piece.foes || []) needEntry(f.name, f.hazard ? ['Hazard'] : ['Foe', 'Person'], piece);
    }
    if (piece.kind === 'Person') {
      for (const n of piece.names || []) {
        const e = needEntry(n, ['Person', 'Group'], piece);
        if (!e || attitudeSeen.has(e)) continue;
        attitudeSeen.add(e);
        const miss = ['Wins', 'Loses', 'Each step'].filter((l) => !e.lines.some((x) => x.lead.toLowerCase() === l.toLowerCase()));
        if (miss.length) add('error', 'attitude', `${e.kind} · ${e.name} has no ${andList(miss)} in the gallery: what moves their attitude, and what each step gives (core 3)`, at);
      }
    }
    if (piece.kind === 'Handout' && piece.name) needEntry(piece.name, ['Handout'], piece);
    if (piece.kind === 'Want') {
      if (!has(piece, 'Done')) add('error', 'want', `${piece.label} has no Done: what done looks like`, at);
      if (!has(piece, 'Gives')) add('error', 'want', `${piece.label} has no Gives`, at);
    }
    if (piece.kind === 'Clue' && piece.roads === null) add('error', 'roads', `${piece.label} has no Roads`, at);
    if (SUBSYSTEMS.includes(piece.kind) && piece.points == null) add('error', 'points', `${piece.label} does not give its points for the table's size`, at);
    if (piece.kind === 'Machines') for (const l of ['Seats', 'Wins', 'Net']) if (!has(piece, l)) add('warning', 'machines', `${piece.label} has no ${l}`, at);
    if (piece.kind === 'Pays' && /\bXP\b/.test([piece.first, ...piece.lines.map((l) => l.text)].join(' '))) {
      add('error', 'xp', `${piece.label} names XP: the six level by milestone only, so a scene pays a level at its milestone, treasure, a boon, standing or a hero point (D147)`, at);
    }
    if (piece.kind === 'Place' && piece.rooms?.said != null && piece.rooms.said !== piece.rooms.listed) {
      add('warning', 'rooms', `${piece.label} says ${piece.rooms.said} rooms and keys ${piece.rooms.listed}`, at);
    }
  }

  judgeRooms(card, ctx, add);

  for (const e of statted.values()) {
    if (e.statblock == null) add('error', 'statblock', `${e.kind} · ${e.name} has no Statblock line in the gallery: where its statblock is, or "Wanted"`);
    else if (e.wanted) add('open', 'statblock', `${e.kind} · ${e.name} has no statblock yet (${e.statblock})`, { agent: 'NPC Agent' });
  }
  if (ctx.places && sectionId) {
    const ps = ctx.places.get(sectionId) || [];
    if (!ps.length) add('open', 'place', 'no place in ledger/places.md names this scene', { agent: 'Map Agent' });
    else if (!ps.some((p) => /^(valid|off the map)$/.test(p.status))) add('open', 'place', `its place is not checked yet (${ps.map((p) => p.id).join(', ')})`, { agent: 'Map Agent' });
  }
  if (ctx.pictures && sectionId) {
    const pics = (ctx.pictures.get(sectionId) || []).filter((a) => !a.dropped);
    if (!pics.length) add('open', 'picture', 'no background image for it in ART.md', { agent: 'Midjourney Agent' });
    else if (pics.every((a) => a.herCheck || a.toRedo)) add('open', 'picture', `its picture waits (${pics.map((a) => a.status).join('; ')})`, { agent: 'Midjourney Agent' });
  }
  return out;
}

/** One short line for under a card: what is still missing, and who it waits on. Empty when nothing is. */
export function stillMissing(findings) {
  const errors = findings.filter((f) => f.severity === 'error').length;
  const open = findings.filter((f) => f.severity === 'open');
  const bits = [];
  if (errors) bits.push(`${errors} thing${errors > 1 ? 's' : ''} to finish`);
  const by = new Map();
  for (const f of open) by.set(f.agent, [...(by.get(f.agent) || []), f.code]);
  for (const [agent, codes] of by) {
    const n = codes.length;
    const what = codes.every((c) => c === 'statblock') ? `${n} statblock${n > 1 ? 's' : ''}` : codes.every((c) => c === 'picture') ? 'its picture' : codes.every((c) => c === 'place') ? 'its place' : `${n} task${n > 1 ? 's' : ''}`;
    bits.push(`${what} (the ${agent})`);
  }
  return bits.length ? `Still missing: ${andList(bits)}.` : '';
}

// ---------------------------------------------------------------- the six's gear, level by level
//
// What each level gives the six, summed from the cards of its scenes against GM Core's treasure for six (bi-a67.68),
// for `plot.mjs level`. It warns and never stops anything. The treasure is GM Core's (pg. 58 to 61 and 137), looked up
// on 25 November 2026 in reference/tables/ and reference/srd/gm-core/, and the six's gear by its three roads is the
// Rules Agent's ruling on the Quartermaster's plan (references/GM-CORE.md, direction 13, as ruled on 25 November).
// Everything else a level holds (PAIZO-CONTENT-COMPLETE.md, Across a level) is read, not counted (C155, 28 November).

/** GM Core's party treasure for four, by level (pg. 58): [total value, currency, currency for each player beyond four]. */
export const TREASURE = { 1: [1750, 400, 100], 2: [3000, 700, 180], 3: [5000, 1200, 300], 4: [8500, 2000, 500],
  5: [13500, 3200, 800], 6: [20000, 5000, 1250], 7: [29000, 7200, 1800], 8: [40000, 10000, 2500],
  9: [57000, 14000, 3500], 10: [80000, 20000, 5000] };

/** The price range of an item by its level (GM Core pg. 137), permanent and consumable, levels 1 to 11. */
export const PERMANENT_PRICE = { 1: [100, 200], 2: [250, 350], 3: [450, 600], 4: [750, 1000], 5: [1250, 1600],
  6: [2000, 2500], 7: [3000, 3600], 8: [4150, 5000], 9: [5750, 7000], 10: [8200, 10000], 11: [11600, 14000] };
export const CONSUMABLE_PRICE = { 1: [30, 40], 2: [41, 70], 3: [71, 120], 4: [121, 200], 5: [201, 300], 6: [301, 500],
  7: [501, 700], 8: [701, 1000], 9: [1001, 1500], 10: [1501, 2000], 11: [2001, 3000] };

/** A new character's wealth by level, as one lump sum (GM Core pg. 61): the floor a recruit should stay a bit above. */
export const CHARACTER_WEALTH = { 1: 150, 2: 300, 3: 750, 4: 1400, 5: 2700, 6: 4500, 7: 7200, 8: 11000, 9: 16000,
  10: 23000 };

/**
 * Book One's three roads, each recruit's (references/GM-CORE.md, direction 13, as ruled): promotion at each level mark (level 1's
 * is Kit Issue), the allowance as [credits a day, days at the level] (the days are The shape's, in DEPTH.md), and
 * level 1's finds, which are cut to about 50 because Kit Issue already is level 1's whole share.
 */
export const ROADS = {
  promotion: { 1: 440, 2: 350, 3: 600, 4: 800, 5: 1600, 6: 1900 },
  allowance: { 1: [25, 1], 2: [25, 2], 3: [25, 14], 4: [60, 7], 5: [100, 7] },
  finds: { 1: 50 },
  start: 150,
};

const midOf = (r) => (r ? (r[0] + r[1]) / 2 : 0);

/**
 * GM Core's treasure for a level, for a party of a size, and each recruit's share of it, split by the three roads at
 * the middle of each price range: the permanent items of the party's level (promotion), the permanent items a level
 * above and every consumable (finds), and the currency (the allowance).
 */
export function treasureFor(level, players = 6) {
  const t = TREASURE[level];
  if (!t) return null;
  const extra = players - 4;
  const [total4, cur4, curEach] = t;
  const perm = (l) => midOf(PERMANENT_PRICE[l]);
  const cons = (l) => midOf(CONSUMABLE_PRICE[l]);
  // Four players: two permanent items of the level and two of the next; consumables two each of the level and the
  // next, and two of the level below (at level 1, one more of level 1 instead). Each player beyond four: one more
  // permanent item of the level or the next, and two consumables, one of each (pg. 58 and 60).
  const atLevel = 2 * perm(level) + extra * (perm(level) + perm(level + 1)) / 2;
  const above = 2 * perm(level + 1);
  const below = level === 1 ? cons(1) : 2 * cons(level - 1);
  const consumables = 2 * cons(level) + 2 * cons(level + 1) + below + extra * (cons(level) + cons(level + 1));
  const currency = cur4 + extra * curEach;
  const total = total4 * players / 4;
  const each = (x) => Math.round(x / players);
  return { level, players, total, currency, share: each(total),
    roads: { promotion: each(atLevel), finds: each(above + consumables), allowance: each(currency) } };
}

/** Each recruit's gear at a level by the three roads as ruled, against GM Core's share. Finds are what is placed. */
export function gearFor(level, placed, players = 6) {
  const gm = treasureFor(level, players);
  const promotion = ROADS.promotion[level] ?? 0;
  const [rate, days] = ROADS.allowance[level] ?? [0, 0];
  const findsTarget = ROADS.finds[level] ?? gm?.roads.finds ?? 0;
  const finds = Math.round(placed / players);
  return { level, promotion, allowance: rate * days, rate, days, finds, findsTarget,
    total: promotion + rate * days + finds, share: gm?.share ?? null, gm };
}

/**
 * Book One's scenes in order, each with the level the six are at, from the Induction (E0) through every section of
 * the book's chapters. A section that says "The six reach level N." ends the level; the next section begins it.
 */
export function scenesByLevel(sections, { book = 'B1', start = 1 } = {}) {
  const out = [];
  let level = start;
  for (const s of sections) {
    const inBook = (book === 'B1' && s.id === 'E0') || s.id.startsWith(`${book}.C`);
    if (!inBook) continue;
    out.push({ section: s, level, card: parseCard(s.text) });
    if (s.levelAfter) level = s.levelAfter;
  }
  return out;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * Each level's gear for the six, summed from the cards of its scenes: for each level, { level, scenes, carded,
 * uncarded, mismatched, gear }, where gear is { total, status, detail } and status is "ok", "thin" or "over". The
 * running totals carry on from level to level, from the credits the six bring. Pure: the caller reads the files.
 */
export function gearByLevel(sections, { players = 6, book = 'B1' } = {}) {
  const scenes = scenesByLevel(sections, { book });
  const levels = [...new Set(scenes.map((s) => s.level))];
  let running = ROADS.start;
  let gmRunning = ROADS.start;
  let floor = ROADS.start;
  const out = [];
  for (const level of levels) {
    const here = scenes.filter((s) => s.level === level);
    const carded = here.filter((s) => s.card);
    const items = carded.flatMap((s) => s.card.pieces.filter((p) => p.kind === 'Item'));
    const placed = items.reduce((n, p) => n + (p.item?.value ?? 0), 0);
    const g = gearFor(level, placed, players);
    running += g.total;
    gmRunning += g.share ?? 0;
    floor += g.promotion + g.allowance;
    const next = CHARACTER_WEALTH[level + 1];
    const detail = [
      `each recruit: promotion ${g.promotion}, allowance ${g.allowance} (${g.rate} a day for ${g.days}), finds ${g.finds} placed of ${g.findsTarget} (${plural(items.length, 'item')}, ${placed} for the six)`,
      `the level: ${g.total} against GM Core's share of ${g.share}; running, with the ${ROADS.start} they bring: ${running} against ${gmRunning}`,
    ];
    let status = 'ok';
    if (g.finds < g.findsTarget) { status = 'thin'; detail.push(`finds fall short of their share by ${g.findsTarget - g.finds} each`); }
    if (g.finds > g.findsTarget * 1.4) { status = 'over'; detail.push(`finds are over 1.4 times their share (placed as if for seven is about ${Math.round(g.findsTarget * 7 / 6)})`); }
    if (Math.abs(running - gmRunning) > gmRunning / 5) { status = running < gmRunning ? 'thin' : 'over'; detail.push('the running total is more than a fifth from GM Core\'s'); }
    if (next && floor < next) { status = 'thin'; detail.push(`promotion and allowance come to ${floor}, under a new character's wealth at level ${level + 1} (${next})`); }
    const mismatched = carded.filter((s) => s.card.level != null && s.card.level !== level && s.card.system !== 'PF2E')
      .map((s) => `${s.section.id}'s card says level ${s.card.level}, and the book puts it at ${level}`);
    out.push({ level, scenes: here.length, carded: carded.length,
      uncarded: here.filter((s) => !s.card && !/^B\d+\.C[\d-]+(\.E\d+)?$/.test(s.section.id)).map((s) => s.section.id),
      mismatched, gear: { total: g.total, status, detail } });
  }
  return out;
}
