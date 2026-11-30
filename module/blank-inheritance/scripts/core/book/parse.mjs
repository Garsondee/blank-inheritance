/**
 * The GM Book's page grammar: a scene, an episode or the cast, written as Markdown, read into plain data.
 *
 * design/gm-book.md §5 is the grammar in prose; this is it in code. The format is small and strict on purpose: a page
 * reads like a printed module in any editor, and every mistake is reported with the line it is on, never guessed at.
 * Pure: no Foundry, no DOM, no file system. tools/book/build.mjs reads the files and calls these; the tests call them
 * on strings.
 */

import { parseCosts } from "./tracks.mjs";
import { QUARTER_IDS } from "../day-ring.mjs";
import { parseRooms, placeRooms, RoomsParseError } from "./rooms.mjs";

export const LEVER_KINDS = Object.freeze(["talk", "look", "do", "choice", "fight", "give"]);
export const ATTITUDES = Object.freeze(["hostile", "unfriendly", "indifferent", "friendly", "helpful"]);
export const DEGREES = Object.freeze(["crit", "success", "fail", "critfail"]);
/** `mark:` is an outcome with no roll: something that may happen, which the GM presses when it does. */
export const OUTCOME_KEYS = Object.freeze(["any", "mark", ...DEGREES]);

const SCENE_SECTIONS = new Set(["because", "open", "levers", "people", "secrets", "if they", "landings", "threads", "objectives", "stage", "rooms", "notes"]);
/** What a page can do to an objective (design/objectives.md): give it, tick, reveal or strike out one of its parts, close it. */
export const OBJECTIVE_ACTS = Object.freeze(["give", "tick", "reveal", "strike", "close"]);
const OBJECTIVE_LINE = /^(Give|Tick|Reveal|Strike|Close)\s+([a-z0-9][a-z0-9-]*)(?:\/([a-z0-9][a-z0-9-]*))?(?:\s+@([a-z0-9][a-z0-9-]*))?:\s+(.+)$/;
const EPISODE_SECTIONS = new Set(["threads", "flags", "not threads", "notes", "tracks"]);
// a track's fields (core/book/tracks.mjs; her word, 2026-11-30: "we can have more things that we track IF they are the sort of
// thing you can automate"); its thresholds are bullets, "- at 13: what it pays"
const TRACK_KEYS = new Set(["kind", "start", "scores", "against", "mark"]);
const TRACK_KINDS = ["progress", "influence", "countdown"];

const LEVER_KEYS = new Set(["who", "gets", "check", ...OUTCOME_KEYS, "only if", "ask", "each", "encounter", "clock", "handout", "departure", "tool", "stakes", "after", "note", "room", "costs"]);
const PERSON_KEYS = new Set(["is", "short", "here", "wants", "opens", "voice", "tells", "pushed", "never", "start", "dc", "called", "npc", "faction", "portrait", "knows", "next", "arrival", "true name", "known when", "comes on", "goes off", "room", "played by"]);
/** How someone comes on the stage the first time they are brought on (foundry/stage.mjs's stings); after that, quietly. */
export const ARRIVALS = Object.freeze(["quiet", "announced", "splash"]);
const LANDING_KEYS = new Set(["looks like", "becomes", "told", "next", "room"]);
const THREAD_KEYS = new Set(["ask", "answers", "not", "status"]);
const FRONT_LIST_KEYS = new Set(["shape", "cast", "reads"]);

export class BookParseError extends Error {
  constructor(file, line, message) {
    super(`${file}:${line}: ${message}`);
    this.file = file;
    this.line = line;
  }
}

export const slugify = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’"“”]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/* ------------------------------------------------------------------ effects and conditions */

/**
 * The square-bracket tokens at the end of an option, a result or a landing: what that outcome makes true.
 * `[+flag]` sets, `[-flag]` clears, `[vetch +1]` moves a person one step, `[thread rand]` touches a thread and
 * `[thread rand answered]` answers it. Returns the text with the tokens taken out, and the effects in order.
 */
export function splitEffects(raw, where = { file: "?", line: 0 }) {
  const effects = [];
  const text = String(raw ?? "")
    .replace(/\[([^\]]+)\]/g, (whole, inner) => {
      const token = inner.trim();
      let m;
      if ((m = token.match(/^\+([a-z0-9][a-z0-9-]*)$/))) effects.push({ type: "set", flag: m[1] });
      else if ((m = token.match(/^-([a-z0-9][a-z0-9-]*)$/))) effects.push({ type: "clear", flag: m[1] });
      else if ((m = token.match(/^([a-z0-9][a-z0-9-]*)\s+([+-]\d)$/))) effects.push({ type: "attitude", person: m[1], steps: Number(m[2]) });
      else if ((m = token.match(/^thread\s+([a-z0-9][a-z0-9-]*)(\s+answered)?$/))) effects.push({ type: "thread", thread: m[1], answered: Boolean(m[2]) });
      else throw new BookParseError(where.file, where.line, `I don't understand the effect [${token}]. Use [+flag], [-flag], [person +1] or [thread id].`);
      return "";
    })
    .replace(/\s{2,}/g, " ")
    .trim();
  return { text, effects };
}

/**
 * A condition: `flag`, `not flag`, `person >= friendly` (or <=, =), joined by `and`. Returned as a list of clauses
 * that must all hold.
 */
export function parseCondition(raw, where = { file: "?", line: 0 }) {
  const parts = String(raw ?? "").split(/\s+and\s+/i).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) throw new BookParseError(where.file, where.line, "an empty condition");
  return parts.map((part) => {
    let m;
    if ((m = part.match(/^not\s+([a-z0-9][a-z0-9-]*)$/))) return { flag: m[1], is: false };
    if ((m = part.match(/^([a-z0-9][a-z0-9-]*)\s*(>=|<=|=)\s*([a-z]+)$/))) {
      if (!ATTITUDES.includes(m[3])) throw new BookParseError(where.file, where.line, `"${m[3]}" is not an attitude (${ATTITUDES.join(", ")})`);
      return { person: m[1], op: m[2], attitude: m[3] };
    }
    if ((m = part.match(/^([a-z0-9][a-z0-9-]*)$/))) return { flag: m[1], is: true };
    throw new BookParseError(where.file, where.line, `I don't understand the condition "${part}"`);
  });
}

/**
 * A Lore's slug, as sf2e makes it (sf2e.mjs#sluggifyLoreName, and its GM check prompt's #formatLoreType): the name
 * slugged, with "-lore" added if the word is not in it. "Old Kurose Lore" and "Old Kurose" are both `old-kurose-lore`, the
 * slug of that Lore item on any character who has it, and the `@Check[old-kurose-lore|dc:13]` sf2e itself would post.
 */
export const loreSlug = (name) => {
  const s = slugify(name);
  return /(^|-)lore($|-)/.test(s) ? s : `${s}-lore`;
};

/** Is this way a Lore? sf2e's own test of a slug (`/\blore\b/`). */
export const isLoreWay = (slug) => /(^|-)lore($|-)/.test(String(slug ?? ""));

const CHECK_WORDS = ["blind", "texture", "matters", "secret"];

/**
 * `Society, Survival or Perception DC 15, blind, texture`: the ways (sf2e slugs) before the DC, separated by commas or
 * "or", and the words after it. A check may hold several groups of ways, each at its own DC, separated by semicolons:
 * `Crafting or Survival DC 15; Old Kurose Lore DC 13, blind`. The first group's DC is the check's; a way in a later
 * group at another DC carries its own (`wayDcs`, which the check console already takes). Every player picks one way and
 * rolls it, so a list of skills with their DCs is how the whole group is asked (her word, 2026-11-29: "SF2E has no group
 * throws but I will often ask the whole group to choose from a list of skill options"). A Lore is named as on the sheet,
 * "Old Kurose Lore", and becomes sf2e's own slug for it.
 */
export function parseCheck(raw, where = { file: "?", line: 0 }) {
  const text = String(raw).trim();
  const tail = text.match(/^(.*\bDC\s+\d+)\s*(?:,(.*))?$/i);
  if (!tail) throw new BookParseError(where.file, where.line, `a check needs ways and a DC, like "Society or Diplomacy DC 15" (got "${raw}")`);
  const groups = tail[1].split(/\s*;\s*/).map((part) => {
    const m = part.match(/^(.*?)\s+DC\s+(\d+)$/i);
    if (!m) throw new BookParseError(where.file, where.line, `each part of a check needs ways and a DC, like "Society DC 15; Old Kurose Lore DC 13" (got "${part}")`);
    const ways = m[1].split(/\s*,\s*|\s+or\s+|\s*\/\s*/i).map((s) => (/\blore\b/i.test(s) ? loreSlug(s) : slugify(s))).filter(Boolean);
    if (!ways.length) throw new BookParseError(where.file, where.line, "a check names no way to make it");
    return { label: m[1].trim(), ways, dc: Number(m[2]) };
  });
  const words = new Set((tail[2] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
  // a track it feeds as it closes (core/book/tracks.mjs): "feeds bells", each roller's degree; "feeds daylight once", the best
  const feeds = [];
  for (const w of [...words]) {
    const f = w.match(/^feeds\s+([a-z0-9][a-z0-9-]*)(\s+once)?$/);
    if (!f) continue;
    feeds.push({ track: f[1], once: Boolean(f[2]) });
    words.delete(w);
  }
  for (const w of words) {
    if (w === "each" || w === "group") throw new BookParseError(where.file, where.line, `"${w}" is not needed: every player already picks one way and rolls it; for several ways at their own DCs, write "Society DC 15; Old Kurose Lore DC 13"`);
    if (!CHECK_WORDS.includes(w)) throw new BookParseError(where.file, where.line, `"${w}" is not a check word (blind, texture, matters, feeds <track>, feeds <track> once)`);
  }
  const dc = groups[0].dc;
  const ways = [...new Set(groups.flatMap((g) => g.ways))];
  const wayDcs = {};
  for (const g of groups.slice(1)) for (const w of g.ways) if (g.dc !== dc && !groups[0].ways.includes(w)) wayDcs[w] = g.dc;
  return {
    ways,
    label: groups.map((g) => g.label).join("; "),
    dc,
    ...(groups.length > 1 ? { groups, wayDcs } : {}),
    ...(feeds.length ? { feeds } : {}),
    blind: words.has("blind") || words.has("secret"),
    weight: words.has("matters") ? "matters" : words.has("texture") ? "texture" : null
  };
}

/** `- Label | blurb | consequence [effects]`: one option of a choice. */
export function parseOption(raw, where) {
  const parts = String(raw).split("|").map((s) => s.trim());
  if (parts.length < 2 || parts.length > 3) throw new BookParseError(where.file, where.line, `an option is "Label | what the player sees | what it means [effects]" (got "${raw}")`);
  const [label, blurb, rest = ""] = parts;
  const { text: consequence, effects } = splitEffects(rest, where);
  if (!label) throw new BookParseError(where.file, where.line, "an option with no label");
  return { id: slugify(label), label, blurb, consequence, effects };
}

/* ------------------------------------------------------------------ page structure */

function frontMatter(lines, file) {
  if (lines[0]?.trim() !== "---") return { front: {}, start: 0 };
  const front = {};
  let i = 1;
  for (; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "---") return { front, start: i + 1 };
    if (!line.trim()) continue;
    const m = line.match(/^([a-z][a-z -]*):\s*(.*)$/);
    if (!m) throw new BookParseError(file, i + 1, `front matter lines are "key: value" (got "${line}")`);
    const key = m[1].trim();
    const value = m[2].trim();
    front[key] = FRONT_LIST_KEYS.has(key) ? value.split(",").map((s) => s.trim()).filter(Boolean) : value;
  }
  throw new BookParseError(file, 1, "the front matter is never closed with ---");
}

/** Lines into H2 sections, each into H3 blocks; every line keeps its number. */
function sections(lines, start, file) {
  const preamble = [];
  const out = [];
  let section = null;
  let block = null;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    const n = i + 1;
    let m;
    if ((m = line.match(/^## (.+)$/))) {
      section = { name: m[1].trim(), line: n, lines: [], blocks: [] };
      block = null;
      out.push(section);
      continue;
    }
    if ((m = line.match(/^### (.+)$/))) {
      if (!section) throw new BookParseError(file, n, "a ### heading before any ## section");
      block = { heading: m[1].trim(), line: n, lines: [] };
      section.blocks.push(block);
      continue;
    }
    if (/^#\s/.test(line)) throw new BookParseError(file, n, "a page has no # heading: its title is in the front matter");
    const entry = { text: line, line: n };
    if (block) block.lines.push(entry);
    else if (section) section.lines.push(entry);
    else preamble.push(entry);
  }
  return { preamble, sections: out };
}

/** A heading's text and its `{#id}`, or an id made from the text. */
function headingId(heading) {
  const m = heading.match(/^(.*?)\s*\{#([a-z0-9][a-z0-9-]*)\}\s*$/);
  return m ? { text: m[1].trim(), id: m[2] } : { text: heading.trim(), id: slugify(heading) };
}

/** Paragraphs of plain lines (blank lines split them). */
function paragraphs(entries) {
  const out = [];
  let cur = null;
  for (const e of entries) {
    if (!e.text.trim()) {
      cur = null;
      continue;
    }
    if (!cur) {
      cur = { text: e.text.trim(), line: e.line };
      out.push(cur);
    } else cur.text += " " + e.text.trim();
  }
  return out;
}

/** `- item` bullets, a continuation line (indented) joining the item above it. */
function bullets(entries, file) {
  const out = [];
  let cur = null;
  for (const e of entries) {
    if (!e.text.trim()) {
      cur = null;
      continue;
    }
    const m = e.text.match(/^\s*[-*]\s+(.*)$/);
    if (m) {
      cur = { text: m[1].trim(), line: e.line };
      out.push(cur);
    } else if (cur && /^\s{2,}\S/.test(e.text)) cur.text += " " + e.text.trim();
    else throw new BookParseError(file, e.line, `expected a "- " list item here (got "${e.text.trim()}")`);
  }
  return out;
}

/**
 * A block's body: `key: value` fields (a value may run on over the following lines until a blank line or the next
 * key), `- ` bullets, and free paragraphs. Keys outside `allowed` are an error, so a typo never silently vanishes.
 */
function fields(entries, allowed, file, what) {
  const values = {};
  const lines = {};
  const items = [];
  const free = [];
  let cur = null;
  for (const e of entries) {
    const raw = e.text;
    if (!raw.trim()) {
      cur = null;
      free.push({ text: "", line: e.line });
      continue;
    }
    const bullet = raw.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      cur = { kind: "item", target: { text: bullet[1].trim(), line: e.line } };
      items.push(cur.target);
      continue;
    }
    // A field name is one to three words; a longer run before a colon is a sentence ("Shucks sees each of them: ...").
    const kv = raw.match(/^([a-z][a-z ]*?):\s+(.*)$/i);
    if (kv && !/^\s/.test(raw) && kv[1].trim().split(/\s+/).length <= 3 && /^[A-Za-z]/.test(kv[1]) && kv[1] === kv[1].toLowerCase()) {
      const key = kv[1].toLowerCase();
      if (!allowed.has(key)) throw new BookParseError(file, e.line, `"${key}:" is not a field of ${what} (${[...allowed].join(", ")})`);
      if (key in values) throw new BookParseError(file, e.line, `"${key}:" is given twice`);
      values[key] = kv[2].trim();
      lines[key] = e.line;
      cur = { kind: "field", key };
      continue;
    }
    // A field's value, or a list item, runs on only over INDENTED lines; an unindented line starts the free text.
    if (cur?.kind === "field" && /^\s{2,}\S/.test(raw)) values[cur.key] += " " + raw.trim();
    else if (cur?.kind === "item" && /^\s{2,}\S/.test(raw)) cur.target.text += " " + raw.trim();
    else {
      free.push({ text: raw.trim(), line: e.line });
      cur = { kind: "free" };
    }
  }
  return { values, lines, items, free: paragraphs(free) };
}

/* ------------------------------------------------------------------ the parts of a scene */

function parseLever(block, file) {
  const m = block.heading.match(/^(\w+)\s*·\s*(.+)$/);
  if (!m) throw new BookParseError(file, block.line, `a lever heading is "Kind · Title" (Talk, Look, Do, Choice, Fight, Give), got "${block.heading}"`);
  const kind = m[1].toLowerCase();
  if (!LEVER_KINDS.includes(kind)) throw new BookParseError(file, block.line, `"${m[1]}" is not a lever kind (${LEVER_KINDS.join(", ")})`);
  const { text: title, id } = headingId(m[2]);
  // A blockquote inside a lever is read-aloud for that moment (a line said mid-scene, not in the Open).
  const quoted = block.lines.filter((e) => /^>/.test(e.text));
  const f = fields(block.lines.filter((e) => !/^>/.test(e.text)), LEVER_KEYS, file, `a ${kind} lever`);
  const at = (key) => ({ file, line: f.lines[key] ?? block.line });
  const lever = { id, kind, title, line: block.line, text: f.free.map((p) => p.text).join("\n\n") || null };
  if (quoted.length) {
    const read = [];
    let fresh = true;
    for (const e of quoted) {
      const t = e.text.replace(/^>\s?/, "").trim();
      if (!t) fresh = true;
      else if (fresh) {
        read.push(t);
        fresh = false;
      } else read[read.length - 1] += " " + t;
    }
    lever.read = read;
  }
  if (f.values.who) lever.who = f.values.who.split(",").map((s) => s.trim()).filter(Boolean);
  if (f.values.gets) lever.gets = f.values.gets;
  if (f.values.note) lever.note = f.values.note;
  if (f.values.after) lever.after = f.values.after;
  if (f.values["only if"]) lever.onlyIf = parseCondition(f.values["only if"], at("only if"));
  if (f.values.check) lever.check = parseCheck(f.values.check, at("check"));
  const outcomes = {};
  for (const key of OUTCOME_KEYS) {
    if (f.values[key] == null) continue;
    outcomes[key] = splitEffects(f.values[key], at(key));
  }
  if (Object.keys(outcomes).length) lever.outcomes = outcomes;
  if (f.values.ask) lever.ask = f.values.ask;
  if (f.values.each) lever.each = /^(yes|true|each)$/i.test(f.values.each);
  if (f.values.encounter) lever.encounter = f.values.encounter;
  // A fight's clock (a subsystem with one pool): shown on the card, nudged by hand, and rising by itself as each round
  // of the fight set up from this card ends.
  if (f.values.clock) lever.clock = f.values.clock;
  if (f.values.stakes) lever.stakes = f.values.stakes;
  // the old plot's departure cards read a scene brief that left with it (D154); the UI/UX audit of 2026-11-29, §2.9
  if (f.values.departure) throw new BookParseError(file, f.lines.departure, `"departure:" read an old scene brief, which went with the old plot: put the scenes on offer to The City with the Book's Let them choose`);
  if (f.values.tool) lever.tool = f.values.tool;
  // what it costs a track when the GM ticks it (core/book/tracks.mjs): "costs: daylight 2"
  if (f.values.costs) lever.costs = costsOf(f.values.costs, file, f.lines.costs);
  // the room it belongs to, on a page with ## Rooms (design/stagecraft/rooms.md §8.3)
  if (f.values.room) lever.room = f.values.room;
  if (f.values.handout) {
    // `<handout id>`: one of the Book's own (gm-book/<episode>/handouts/, bi-a67.19). An old brief's (`<brief>/<handout id>`)
    // went with the old plot (D154; the UI/UX audit of 2026-11-29, §2.9).
    const parts = f.values.handout.split("/").map((s) => s.trim());
    if (parts.length !== 1 || !parts[0]) throw new BookParseError(file, f.lines.handout, `a handout is "<handout id>", one of the Book's own in gm-book/<episode>/handouts/ (got "${f.values.handout}"); an old brief's handout went with the old plot`);
    lever.handout = { briefRef: null, handoutId: parts[0] };
  }
  // A choice's (or a fight's ending's) list is its options; anywhere else a list is just points for the GM, such as the
  // questions a person asks.
  if (f.items.length) {
    if (kind === "choice" || kind === "fight") lever.options = f.items.map((item) => parseOption(item.text, { file, line: item.line }));
    else lever.points = f.items.map((item) => item.text);
  }
  return lever;
}

function parsePerson(block, file, keys = PERSON_KEYS) {
  const { text: name, id } = headingId(block.heading);
  const f = fields(block.lines, keys, file, `a person (${name})`);
  if (f.items.length) throw new BookParseError(file, f.items[0].line, "a person's fields are \"key: value\" lines, not a list");
  const person = { id, name, line: block.line };
  for (const [key, value] of Object.entries(f.values)) {
    if (key === "start") {
      if (!ATTITUDES.includes(value)) throw new BookParseError(file, f.lines.start, `"${value}" is not an attitude (${ATTITUDES.join(", ")})`);
      person.start = value;
    } else if (key === "dc") person.dc = parseDcs(value, { file, line: f.lines.dc });
    else if (key === "arrival") {
      if (!ARRIVALS.includes(value)) throw new BookParseError(file, f.lines.arrival, `"${value}" is not an arrival (${ARRIVALS.join(", ")})`);
      person.arrival = value;
    }
    else person[key] = value;
  }
  if (f.free.length) person.notes = f.free.map((p) => p.text).join("\n\n");
  return person;
}

/** `Perception 19, Will 19, Deception 21`. */
function parseDcs(raw, where) {
  const out = {};
  for (const part of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^([A-Za-z ]+?)\s+(\d+)$/);
    if (!m) throw new BookParseError(where.file, where.line, `a DC is "Perception 19" (got "${part}")`);
    out[slugify(m[1])] = Number(m[2]);
  }
  return out;
}

function parseLanding(block, file) {
  const { text: title, id } = headingId(block.heading);
  const f = fields(block.lines, LANDING_KEYS, file, `a landing (${title})`);
  // Nothing written under a landing may vanish: it is one of its fields, or it is a mistake.
  const stray = f.items[0] ?? f.free[0];
  if (stray) throw new BookParseError(file, stray.line, `a landing is "looks like:", "becomes:", "told:", "next:" and "room:" lines; this belongs in one of them`);
  const becomes = f.values.becomes != null ? splitEffects(f.values.becomes, { file, line: f.lines.becomes }) : { text: "", effects: [] };
  return {
    id,
    title,
    line: block.line,
    looksLike: f.values["looks like"] ?? null,
    becomes: becomes.text || null,
    effects: becomes.effects,
    told: f.values.told ?? null,
    next: f.values.next ?? null,
    ...(f.values.room ? { room: f.values.room } : {})
  };
}

function parseOpen(section, file) {
  const read = [];
  const notes = [];
  // The Open in the order it was written: a GM direction between two read-aloud blocks stays between them.
  const flow = [];
  let pending = [];
  const flushNotes = () => {
    for (const p of paragraphs(pending)) flow.push({ kind: "note", text: p.text });
    pending = [];
  };
  let say = [];
  let quote = null;
  for (const e of section.lines) {
    const q = e.text.match(/^>\s?(.*)$/);
    if (q) {
      if (!quote) {
        flushNotes();
        quote = { paragraphs: [], line: e.line, fresh: true };
        read.push(quote);
        flow.push({ kind: "read", index: read.length - 1 });
      }
      const text = q[1].trim();
      if (!text) quote.fresh = true;
      else if (quote.fresh) {
        quote.paragraphs.push(text);
        quote.fresh = false;
      } else quote.paragraphs[quote.paragraphs.length - 1] += " " + text;
      continue;
    }
    quote = null;
    notes.push(e);
    pending.push(e);
  }
  flushNotes();
  for (const block of section.blocks) {
    const name = block.heading.toLowerCase();
    if (name !== "then say") throw new BookParseError(file, block.line, `the Open has one ### part, "Then say" (got "${block.heading}")`);
    say = bullets(block.lines, file).map((b) => b.text);
  }
  return {
    read: read.map((r, i) => ({ id: `read-${i + 1}`, line: r.line, paragraphs: r.paragraphs })),
    notes: paragraphs(notes).map((p) => p.text),
    flow: flow.map((f) => (f.kind === "read" ? { kind: "read", id: `read-${f.index + 1}` } : f)),
    say
  };
}

/* ------------------------------------------------------------------ pages */

/**
 * A page's `clock:` is the story's time of day when the scene is played: "day 2, morning". The day ring at the centre
 * of the console moves to it when the table goes live on the page (forward only). A page outside the story's clock (the
 * Induction, a cold open in the past, a haunt) has none, and leaves the ring alone. Day 1 is the first day, the morning the
 * six report; day 0 is the day before (core/day-ring.mjs START_MOMENT).
 */
export function parseClock(text, file = "scene.md") {
  const m = String(text).trim().match(/^day\s+(\d+)\s*,\s*([a-z]+)$/i);
  const quarter = m?.[2].toLowerCase();
  if (!m || !QUARTER_IDS.includes(quarter)) {
    throw new BookParseError(file, 1, `a clock is "day <n>, <${QUARTER_IDS.join("|")}>", n from 0, the day before (got "${text}")`);
  }
  return { day: Number(m[1]), quarter };
}

/** A scene page. `file` is for error messages; `order` comes from the file name's number. */
export function parseScene(source, { file = "scene.md", order = null } = {}) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const { front, start } = frontMatter(lines, file);
  if (!front.id) throw new BookParseError(file, 1, "a scene needs an id in its front matter");
  if (!front.title) throw new BookParseError(file, 1, "a scene needs a title in its front matter");
  const { preamble, sections: parts } = sections(lines, start, file);
  const scene = {
    id: front.id,
    title: front.title,
    order,
    shape: front.shape ?? [],
    minutes: front.minutes ? Number(String(front.minutes).replace(/[^\d]/g, "")) || null : null,
    where: front.where ?? null,
    when: front.when ?? null,
    clock: front.clock ? parseClock(front.clock, file) : null,
    backdrop: front.backdrop ?? null,
    sound: front.sound ?? null,
    cast: front.cast ?? [],
    next: front.next ?? null,
    status: front.status ?? "drafted",
    // the tracks this page shows (core/book/tracks.mjs#trackView), and what going live here costs them
    ...(front.reads?.length ? { reads: front.reads } : {}),
    ...(front.costs ? { costs: costsOf(front.costs, file, 1) } : {}),
    point: null,
    because: [],
    open: { read: [], notes: [], flow: [], say: [] },
    levers: [],
    people: [],
    secrets: [],
    ifThey: [],
    landings: [],
    threads: [],
    objectives: [],
    stage: [],
    rooms: null,
    notes: null
  };
  for (const key of Object.keys(front)) {
    // "rig only": a page still on the line, which the build keeps out of the live Book (tools/book/build.mjs).
    if (!["id", "title", "shape", "minutes", "where", "when", "clock", "backdrop", "sound", "cast", "next", "status", "rig only", "reads", "costs"].includes(key)) {
      throw new BookParseError(file, 1, `"${key}" is not a front matter field of a scene`);
    }
  }
  for (const p of paragraphs(preamble)) {
    const m = p.text.match(/^The point:\s*(.+)$/i);
    if (m) scene.point = m[1].trim();
    else throw new BookParseError(file, p.line, 'before the first ## section a scene has only its "The point: ..." line');
  }
  const seen = new Set();
  let roomsSection = null;
  for (const section of parts) {
    const name = section.name.toLowerCase();
    if (!SCENE_SECTIONS.has(name)) throw new BookParseError(file, section.line, `"## ${section.name}" is not a part of a scene (${[...SCENE_SECTIONS].join(", ")})`);
    if (seen.has(name)) throw new BookParseError(file, section.line, `"## ${section.name}" appears twice`);
    seen.add(name);
    if (name === "because") {
      scene.because = bullets(section.lines, file).map((b) => {
        // "- if <condition>: text", or "- if <condition> @lever-id: text" to show it on the card it changes.
        const m = b.text.match(/^if\s+(.+?)(?:\s+@([a-z0-9][a-z0-9-]*))?:\s+(.+)$/i);
        if (!m) throw new BookParseError(file, b.line, `a Because line is "- if <condition>: <what changes>" (got "${b.text}")`);
        return { when: parseCondition(m[1], { file, line: b.line }), condition: m[1].trim(), lever: m[2] ?? null, text: m[3].trim(), line: b.line };
      });
    } else if (name === "open") scene.open = parseOpen(section, file);
    else if (name === "levers") {
      if (section.lines.some((e) => e.text.trim())) throw new BookParseError(file, section.lines.find((e) => e.text.trim()).line, "everything under ## Levers belongs to a ### lever");
      scene.levers = section.blocks.map((b) => parseLever(b, file));
    } else if (name === "people") scene.people = section.blocks.map((b) => parsePerson(b, file));
    else if (name === "secrets") scene.secrets = bullets(section.lines, file).map((b) => b.text);
    else if (name === "if they") {
      scene.ifThey = bullets(section.lines, file).map((b) => {
        const m = b.text.match(/^([^:]{2,40}):\s+(.+)$/);
        if (!m) throw new BookParseError(file, b.line, `an "If they" line is "- <what they do>: <what happens>" (got "${b.text}")`);
        return { when: m[1].trim(), then: m[2].trim() };
      });
    } else if (name === "landings") scene.landings = section.blocks.map((b) => parseLanding(b, file));
    else if (name === "threads") {
      scene.threads = bullets(section.lines, file).map((b) => {
        const m = b.text.match(/^([a-z0-9][a-z0-9-]*):\s+(.+)$/);
        if (!m) throw new BookParseError(file, b.line, `a Threads line is "- <thread id>: <what this scene does to it>" (got "${b.text}")`);
        return { id: m[1], note: m[2].trim() };
      });
    } else if (name === "objectives") {
      // "- Tick c1e1-storm-drains/power @power-the-line: when the line has power." The chip the GM presses when it
      // happens, on the card it names (or in the Play tab's strip when it names none).
      scene.objectives = bullets(section.lines, file).map((b) => {
        const m = b.text.match(OBJECTIVE_LINE);
        if (!m) throw new BookParseError(file, b.line, `an objective line is "- Give|Tick|Reveal|Strike|Close <objective id>[/<part>] [@lever]: when it happens" (got "${b.text}")`);
        const act = m[1].toLowerCase();
        if ((act === "give" || act === "close") && m[3]) throw new BookParseError(file, b.line, `"${m[1]}" acts on the whole objective, not a part`);
        if (act !== "give" && act !== "close" && !m[3]) throw new BookParseError(file, b.line, `"${m[1]}" needs the part: <objective id>/<part>`);
        return { act, objective: m[2], part: m[3] ?? null, lever: m[4] ?? null, when: m[5].trim(), line: b.line };
      });
    } else if (name === "stage") {
      // "- nest-wakes @the-nest: The nest wakes." A cue for the Stagecraft stage (module/blank-inheritance/stagecraft/
      // stages.json, onTrigger): who it calls on and what blocking it plays. A cue on a fight card fires with the fight.
      // "- cellar-found @room:cellar: ..." fires when that room is first found, on a page with ## Rooms.
      scene.stage = bullets(section.lines, file).map((b) => {
        const m = b.text.match(/^([a-z0-9][a-z0-9-]*)(?:\s+@(room:)?([a-z0-9][a-z0-9-]*))?:\s+(.+)$/);
        if (!m) throw new BookParseError(file, b.line, `a stage cue is "- <cue id> [@lever | @room:<room id>]: what happens" (got "${b.text}")`);
        return { id: m[1], lever: m[2] ? null : m[3] ?? null, ...(m[2] ? { room: m[3] } : {}), label: m[4].trim(), line: b.line };
      });
    } else if (name === "rooms") roomsSection = section;
    else if (name === "notes") scene.notes = paragraphs(section.lines).map((p) => p.text).join("\n\n") || null;
  }
  // ## Rooms last, once the people, levers, landings and cues it joins are read
  if (roomsSection) {
    try {
      scene.rooms = placeRooms(parseRooms(roomsSection, file), scene, { file });
    } catch (err) {
      if (err instanceof RoomsParseError) throw new BookParseError(err.file, err.line, err.message.replace(/^.*?:\d+: /, ""));
      throw err;
    }
  } else {
    const stray = [...scene.levers, ...scene.people, ...scene.landings, ...scene.stage].find((x) => x.room);
    if (stray) throw new BookParseError(file, stray.line ?? 1, `"room:" belongs on a page with ## Rooms (got it on "${stray.id}")`);
  }
  const ids = new Set();
  for (const lever of scene.levers) {
    if (ids.has(lever.id)) throw new BookParseError(file, lever.line, `two levers share the id "${lever.id}"`);
    ids.add(lever.id);
  }
  return scene;
}

/** An episode page (`_episode.md`). */
export function parseEpisode(source, { file = "_episode.md" } = {}) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const { front, start } = frontMatter(lines, file);
  if (!front.id || !front.title) throw new BookParseError(file, 1, "an episode needs an id and a title");
  const { preamble, sections: parts } = sections(lines, start, file);
  const episode = {
    id: front.id,
    title: front.title,
    number: front.number ? Number(front.number) : null,
    days: front.days ?? null,
    level: front.level ?? null,
    next: front.next ?? null,
    // The episode file the rest of the campaign knows it by (data/episodes/<ref>.json): its scenes' day and quarter.
    ref: front.ref ?? null,
    // "haunts" for gm-book/haunts/_episode.md: the places the group comes back to, not a chunk of the story.
    kind: front.kind === "haunts" ? "haunts" : "episode",
    point: null,
    threads: [],
    flags: [],
    notThreads: [],
    notes: null,
    tracks: []
  };
  for (const p of paragraphs(preamble)) {
    const m = p.text.match(/^The point:\s*(.+)$/i);
    if (m) episode.point = m[1].trim();
    else throw new BookParseError(file, p.line, 'before the first ## section an episode has only its "The point: ..." line');
  }
  for (const section of parts) {
    const name = section.name.toLowerCase();
    if (!EPISODE_SECTIONS.has(name)) throw new BookParseError(file, section.line, `"## ${section.name}" is not a part of an episode (${[...EPISODE_SECTIONS].join(", ")})`);
    if (name === "threads") {
      episode.threads = section.blocks.map((block) => {
        const { text: title, id } = headingId(block.heading);
        const f = fields(block.lines, THREAD_KEYS, file, `a thread (${title})`);
        return { id, title, line: block.line, ask: f.values.ask ?? title, answers: f.items.map((i) => i.text), not: f.values.not ?? null, status: f.values.status ?? "open" };
      });
    } else if (name === "flags") {
      episode.flags = bullets(section.lines, file).map((b) => {
        const m = b.text.match(/^([a-z0-9][a-z0-9-]*)(\s+\(log\))?:\s+(.+)$/);
        if (!m) throw new BookParseError(file, b.line, `a flag is "- id: what it means", or "- id (log): ..." for one only remembered (got "${b.text}")`);
        const means = m[3].trim();
        // The chip's words: what comes before " — ", else the first sentence.
        const dash = means.split(/\s+—\s+/);
        const short = (dash.length > 1 ? dash[0] : means.split(/(?<=[.!?])\s/)[0]).replace(/[.]$/, "");
        return { id: m[1], log: Boolean(m[2]), means: dash.length > 1 ? dash.slice(1).join(" — ") : means, short, line: b.line };
      });
    } else if (name === "not threads") episode.notThreads = bullets(section.lines, file).map((b) => b.text);
    else if (name === "notes") episode.notes = paragraphs(section.lines).map((p) => p.text).join("\n\n") || null;
    else if (name === "tracks") episode.tracks = section.blocks.map((block) => parseTrack(block, file));
  }
  return episode;
}

/**
 * One track of an episode's `## Tracks` (core/book/tracks.mjs):
 *   ### Bells {#bells}
 *   kind: progress            progress (Victory Points), influence, or countdown (a time limit counted down)
 *   start: 0
 *   scores: crit 1, success 1, fail 0, critfail -1     (GM Core's crit 2, success 1, fail 0, critfail -1 if not given)
 *   against: Section Eight 12                           (a rival's fixed total, shown beside the count)
 *   mark: knows the count cold                          (who rolls a critical success into it is marked so)
 *   - at 13: what reaching 13 pays, put on the live page
 */
function parseTrack(block, file) {
  const { text: name, id } = headingId(block.heading);
  if (!id) throw new BookParseError(file, block.line, `a track needs an id: "### ${name} {#id}"`);
  const f = fields(block.lines, TRACK_KEYS, file, `a track (${name})`);
  const kind = f.values.kind ?? "progress";
  if (!TRACK_KINDS.includes(kind)) throw new BookParseError(file, f.lines.kind, `"${kind}" is not a kind of track (${TRACK_KINDS.join(", ")})`);
  const start = f.values.start === undefined ? 0 : Number(f.values.start);
  if (!Number.isInteger(start) || start < 0) throw new BookParseError(file, f.lines.start, `a track starts at a whole number (got "${f.values.start}")`);
  let scores = null;
  if (f.values.scores) {
    scores = {};
    for (const part of f.values.scores.split(",")) {
      const m = part.trim().match(/^(crit|success|fail|critfail)\s+([+-]?\d+)$/);
      if (!m) throw new BookParseError(file, f.lines.scores, `scores are "crit 2, success 1, fail 0, critfail -1" (got "${part.trim()}")`);
      scores[m[1]] = Number(m[2]);
    }
  }
  let against = null;
  if (f.values.against) {
    const m = f.values.against.match(/^(.+?)\s+(\d+)$/);
    if (!m) throw new BookParseError(file, f.lines.against, `"against:" is a rival and their total, like "Section Eight 12" (got "${f.values.against}")`);
    against = { name: m[1].trim(), value: Number(m[2]) };
  }
  const thresholds = f.items.map((item) => {
    const m = item.text.match(/^at\s+(\d+):\s+(.+)$/);
    if (!m) throw new BookParseError(file, item.line, `a threshold is "- at 4: what it pays" (got "${item.text}")`);
    return { at: Number(m[1]), text: m[2].trim() };
  }).sort((a, b) => a.at - b.at);
  return { id, name, kind, start, ...(scores ? { scores } : {}), ...(against ? { against } : {}), ...(f.values.mark ? { mark: f.values.mark } : {}), thresholds, line: block.line };
}

function costsOf(raw, file, line) {
  try { return parseCosts(raw); } catch (err) { throw new BookParseError(file, line, err.message); }
}

/** The cast page (`cast.md`): every recurring person once, as `## Name {#id}` blocks. */
export function parseCast(source, { file = "cast.md" } = {}) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const { start } = frontMatter(lines, file);
  const people = [];
  let block = null;
  for (let i = start; i < lines.length; i++) {
    const m = lines[i].match(/^## (.+)$/);
    if (m) {
      block = { heading: m[1].trim(), line: i + 1, lines: [] };
      people.push(block);
    } else if (block) block.lines.push({ text: lines[i], line: i + 1 });
    else if (lines[i].trim() && !/^#\s/.test(lines[i])) {
      // the page's own introduction, before the first person, is for a human reader
    }
  }
  const out = people.map((b) => parsePerson(b, file));
  const ids = new Set();
  for (const p of out) {
    if (ids.has(p.id)) throw new BookParseError(file, p.line, `two people share the id "${p.id}"`);
    ids.add(p.id);
  }
  return out;
}

/* ------------------------------------------------------------------ haunts */

/*
 * A haunt page (`kind: haunt`, gm-book/haunts/): a place the group keeps coming back to, run as a menu rather than a
 * script (design/haunts.md). Its regulars remember the group per place, its deck of events is drawn at random and never
 * repeats what the table saw, and a night there restores a fraction of maximum HP. design/gm-book.md §13 is the grammar
 * in prose. core/book/haunt.mjs turns a parsed page into the shape the haunt engine has always read.
 */

export const EVENT_KINDS = Object.freeze(["roll", "buff", "roleplay", "dilemma", "informant", "plot", "danger"]);
export const REST_GRADES = Object.freeze(["quarter", "half", "three-quarters", "full"]);

const HAUNT_SECTIONS = new Set(["open", "the place", "regulars", "levers", "deck", "rumours", "rest", "upgrades", "setbacks", "closing", "notes"]);
const HAUNT_FRONT = new Set(["id", "kind", "title", "place", "where", "minutes", "backdrop", "sound", "discovery", "one time", "deck", "status", "rig only"]);
const PLACE_KEYS = new Set(["every visit", "changes", "first thing", "landmark", "hold in reserve"]);
const REGULAR_KEYS = new Set(["is", "npc", "start", "faction", "walk on", "arrival", "wants", "opens", "voice", "statblock", ...ATTITUDES]);
const EVENT_KEYS = new Set(["ask", "roll", "moves", "note", "foe", "press", "retreat", "surrender", "episodes", ...DEGREES]);
const REST_KEYS = new Set(["hp", "buff"]);
const UPGRADE_KEYS = new Set(["how", "rest", "buff"]);
const SETBACK_KEYS = new Set(["lasting", "rest", "buff"]);
const RUMOUR_SET_KEYS = new Set(["episode"]);
const CLOSING_KEYS = new Set(["ends when", "onwards"]);

const yes = (value) => /^(yes|true)$/i.test(String(value ?? "").trim());

/** "10-20" or "15" minutes: the upper number, which is what the GM plans for. */
const upperMinutes = (raw) => {
  const numbers = String(raw ?? "").match(/\d+/g);
  return numbers ? Number(numbers.at(-1)) : null;
};

/** `First part | second part`: split on the first pipe, so the second part may hold one of its own. */
function splitPipe(text) {
  const at = text.indexOf(" | ");
  return at < 0 ? [text.trim(), null] : [text.slice(0, at).trim(), text.slice(at + 3).trim()];
}

function freeText(f) {
  return f.free.map((p) => p.text).join("\n\n") || null;
}

function restGrade(value, where) {
  if (value == null) return null;
  if (!REST_GRADES.includes(value)) throw new BookParseError(where.file, where.line, `"${value}" is not a rest (${REST_GRADES.join(", ")})`);
  return value;
}

/** A regular: someone who is always here, with how they behave at each attitude and what each one opens or shuts. */
function parseRegular(block, file) {
  const { text: name, id } = headingId(block.heading);
  const f = fields(block.lines, REGULAR_KEYS, file, `a regular (${name})`);
  const start = f.values.start ?? "indifferent";
  if (!ATTITUDES.includes(start)) throw new BookParseError(file, f.lines.start, `"${start}" is not an attitude (${ATTITUDES.join(", ")})`);
  const regular = {
    id,
    name,
    line: block.line,
    npc: f.values.npc ?? id,
    role: f.values.is ?? null,
    start,
    faction: f.values.faction ?? null,
    walkOn: f.values["walk on"] != null ? yes(f.values["walk on"]) : false,
    arrival: f.values.arrival ?? null,
    wants: f.values.wants ?? null,
    opens: f.values.opens ?? null,
    voice: f.values.voice ?? null,
    statblock: f.values.statblock ?? null,
    byAttitude: Object.fromEntries(ATTITUDES.filter((a) => f.values[a] != null).map((a) => [a, f.values[a]])),
    doors: [],
    tics: [],
    samples: [],
    tells: [],
    never: [],
    pushed: [],
    asked: []
  };
  for (const item of f.items) {
    let m;
    if ((m = item.text.match(/^(Opens|Closes) at ([a-z]+):\s+(.+)$/))) {
      if (!ATTITUDES.includes(m[2])) throw new BookParseError(file, item.line, `"${m[2]}" is not an attitude (${ATTITUDES.join(", ")})`);
      regular.doors.push({ kind: m[1].toLowerCase(), at: m[2], text: m[3].trim() });
    } else if ((m = item.text.match(/^(Tic|Sample):\s+(.+)$/))) regular[m[1] === "Tic" ? "tics" : "samples"].push(m[2].trim());
    else if ((m = item.text.match(/^(Tells|Never|Pushed|Asked):\s+(.+)$/))) {
      const [first, second] = splitPipe(m[2]);
      const list = { Tells: "tells", Never: "never", Pushed: "pushed", Asked: "asked" }[m[1]];
      regular[list].push({ first, second });
    } else {
      throw new BookParseError(file, item.line, `a regular's list items are "Opens at <attitude>: ...", "Closes at <attitude>: ...", "Tells: topic | note", "Never: topic | why", "Pushed: topic | how", "Asked: question | answer", "Tic: ..." or "Sample: ..." (got "${item.text}")`);
    }
  }
  if (f.free.length) throw new BookParseError(file, f.free[0].line, `everything about a regular is a "key: value" line or a "- " list item; this line is neither`);
  return regular;
}

/** An event of the deck: `### Roll · Stand a round {#id}`. */
function parseEvent(block, file) {
  const m = block.heading.match(/^(\w+)\s*·\s*(.+)$/);
  if (!m) throw new BookParseError(file, block.line, `an event heading is "Kind · Title" (${EVENT_KINDS.map((k) => k[0].toUpperCase() + k.slice(1)).join(", ")}), got "${block.heading}"`);
  const kind = m[1].toLowerCase();
  if (!EVENT_KINDS.includes(kind)) throw new BookParseError(file, block.line, `"${m[1]}" is not an event kind (${EVENT_KINDS.join(", ")})`);
  const { text: title, id } = headingId(m[2]);
  const f = fields(block.lines, EVENT_KEYS, file, `an event (${title})`);
  if (f.items.length) throw new BookParseError(file, f.items[0].line, "an event has no list: its parts are \"key: value\" lines");
  const at = (key) => ({ file, line: f.lines[key] ?? block.line });
  const event = { id, kind, title, line: block.line, text: freeText(f) ?? "", ask: f.values.ask ?? null, roll: f.values.roll ?? null, note: f.values.note ?? null, outcomes: {}, moves: null, fight: null, episodes: [] };
  for (const d of DEGREES) if (f.values[d] != null) event.outcomes[d] = splitEffects(f.values[d], at(d));
  if (f.values.moves != null) event.moves = splitEffects(f.values.moves, at("moves"));
  for (const outcome of [...Object.values(event.outcomes), event.moves].filter(Boolean)) {
    const wrong = outcome.effects.find((e) => e.type !== "attitude");
    if (wrong) throw new BookParseError(file, block.line, "an event's results can only move a regular, like [kiku +1]: flags and threads belong to a scene's levers");
  }
  if (["foe", "press", "retreat", "surrender"].some((k) => f.values[k] != null)) {
    event.fight = { foe: f.values.foe ?? null, press: f.values.press ?? null, retreat: f.values.retreat ?? null, surrender: f.values.surrender ?? null };
  }
  if (f.values.episodes) event.episodes = f.values.episodes.split(",").map((s) => s.trim()).filter(Boolean);
  return event;
}

function parseRumourSet(block, file) {
  const { text: title, id } = headingId(block.heading);
  const n = Number(title.match(/\d+/)?.[0]);
  if (!Number.isInteger(n)) throw new BookParseError(file, block.line, `a rumour set's heading is "Set <number>" (got "${block.heading}")`);
  const f = fields(block.lines, RUMOUR_SET_KEYS, file, `a rumour set (${title})`);
  const set = { id, set: n, line: block.line, episode: f.values.episode ?? null, truths: [], lies: [] };
  for (const item of f.items) {
    const m = item.text.match(/^(True|False):\s+(.+)$/);
    if (!m) throw new BookParseError(file, item.line, `a rumour is "- True: what is said" or "- False: what is said", with "| hint: ...", "| fact: <id>" or "| plot" after it (got "${item.text}")`);
    const parts = m[2].split(" | ").map((s) => s.trim());
    const statement = { text: parts[0] };
    for (const part of parts.slice(1)) {
      let p;
      if (part === "plot") statement.plot = true;
      else if ((p = part.match(/^(hint|fact):\s+(.+)$/))) statement[p[1]] = p[2].trim();
      else throw new BookParseError(file, item.line, `"${part}" is not part of a rumour (hint: ..., fact: <id>, plot)`);
    }
    set[m[1] === "True" ? "truths" : "lies"].push(statement);
  }
  if (f.free.length) throw new BookParseError(file, f.free[0].line, "a rumour set holds only its episode and its rumours");
  return set;
}

function parseUpgrade(block, file, keys, what) {
  const { text: title, id } = headingId(block.heading);
  const f = fields(block.lines, keys, file, `${what} (${title})`);
  if (f.items.length) throw new BookParseError(file, f.items[0].line, `${what} has no list`);
  const out = { id, title, line: block.line, text: freeText(f) ?? "" };
  if (keys.has("how") && f.values.how != null) out.how = f.values.how;
  if (keys.has("lasting")) {
    const lasting = f.values.lasting ?? "permanent";
    if (!["temporary", "permanent"].includes(lasting)) throw new BookParseError(file, f.lines.lasting, `"lasting:" is temporary or permanent (got "${lasting}")`);
    out.lasting = lasting;
  }
  if (f.values.rest != null || f.values.buff != null) out.rest = { hp: restGrade(f.values.rest ?? null, { file, line: f.lines.rest ?? block.line }), buff: f.values.buff ?? null };
  return out;
}

function parseClosing(section, file) {
  const quoted = section.lines.filter((e) => /^>/.test(e.text));
  const read = [];
  let fresh = true;
  for (const e of quoted) {
    const t = e.text.replace(/^>\s?/, "").trim();
    if (!t) fresh = true;
    else if (fresh) {
      read.push(t);
      fresh = false;
    } else read[read.length - 1] += " " + t;
  }
  const f = fields(section.lines.filter((e) => !/^>/.test(e.text)), CLOSING_KEYS, file, "the Closing");
  return {
    text: f.free.map((p) => p.text),
    read,
    endsWhen: f.values["ends when"] ?? null,
    onwards: f.values.onwards ?? null,
    writeDown: f.items.map((i) => i.text)
  };
}

/** A haunt page. `file` is for error messages; `order` comes from the file name's number. */
export function parseHaunt(source, { file = "haunt.md", order = null } = {}) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const { front, start } = frontMatter(lines, file);
  for (const key of Object.keys(front)) if (!HAUNT_FRONT.has(key)) throw new BookParseError(file, 1, `"${key}" is not a front matter field of a haunt`);
  if (front.kind !== "haunt") throw new BookParseError(file, 1, 'a haunt page says "kind: haunt" in its front matter');
  if (!front.id || !front.title) throw new BookParseError(file, 1, "a haunt needs an id and a title in its front matter");
  if (!front.place) throw new BookParseError(file, 1, "a haunt needs a place (the location its regulars are remembered at)");
  const { preamble, sections: parts } = sections(lines, start, file);
  const haunt = {
    id: front.id,
    kind: "haunt",
    title: front.title,
    order,
    place: front.place,
    where: front.where ?? null,
    minutes: upperMinutes(front.minutes),
    minutesLabel: front.minutes ?? null,
    backdrop: front.backdrop ?? null,
    sound: front.sound ?? null,
    discovery: yes(front.discovery),
    oneTime: yes(front["one time"]),
    deck: front.deck ?? null,
    status: front.status ?? "drafted",
    shape: ["breather"],
    cast: [],
    point: null,
    open: { read: [], notes: [], flow: [], say: [] },
    placeNotes: { everyVisit: null, changes: null, firstThing: null, landmark: null, holdInReserve: null, carriesIn: [] },
    regulars: [],
    levers: [],
    deckLead: null,
    events: [],
    rumoursLead: null,
    rumours: [],
    rest: null,
    upgrades: [],
    setbacks: [],
    closing: { text: [], read: [], endsWhen: null, onwards: null, writeDown: [] },
    notes: null,
    // What every page has, so the Book's running order, edits and seals treat a haunt like any other page.
    because: [],
    people: [],
    secrets: [],
    ifThey: [],
    landings: [],
    threads: []
  };
  for (const p of paragraphs(preamble)) {
    const m = p.text.match(/^The point:\s*(.+)$/i);
    if (m) haunt.point = m[1].trim();
    else throw new BookParseError(file, p.line, 'before the first ## section a haunt has only its "The point: ..." line');
  }
  const seen = new Set();
  const leadOf = (section) => paragraphs(section.lines).map((p) => p.text).join("\n\n") || null;
  for (const section of parts) {
    const name = section.name.toLowerCase();
    if (!HAUNT_SECTIONS.has(name)) throw new BookParseError(file, section.line, `"## ${section.name}" is not a part of a haunt (${[...HAUNT_SECTIONS].join(", ")})`);
    if (seen.has(name)) throw new BookParseError(file, section.line, `"## ${section.name}" appears twice`);
    seen.add(name);
    if (name === "open") haunt.open = parseOpen(section, file);
    else if (name === "the place") {
      const f = fields(section.lines, PLACE_KEYS, file, "the place");
      if (f.free.length) throw new BookParseError(file, f.free[0].line, 'the place is "key: value" lines and "- Carries in: when | then" items');
      haunt.placeNotes = {
        everyVisit: f.values["every visit"] ?? null,
        changes: f.values.changes ?? null,
        firstThing: f.values["first thing"] ?? null,
        landmark: f.values.landmark ?? null,
        holdInReserve: f.values["hold in reserve"] ?? null,
        carriesIn: f.items.map((item) => {
          const m = item.text.match(/^Carries in:\s+(.+)$/);
          if (!m) throw new BookParseError(file, item.line, `a list item here is "- Carries in: when | then" (got "${item.text}")`);
          const [when, then] = splitPipe(m[1]);
          if (!then) throw new BookParseError(file, item.line, 'a carry-in is "when | then"');
          return { when, then };
        })
      };
    } else if (name === "regulars") {
      if (leadOf(section)) throw new BookParseError(file, section.line, "everything under ## Regulars belongs to a ### regular");
      haunt.regulars = section.blocks.map((b) => parseRegular(b, file));
    } else if (name === "levers") {
      if (leadOf(section)) throw new BookParseError(file, section.line, "everything under ## Levers belongs to a ### lever");
      haunt.levers = section.blocks.map((b) => parseLever(b, file));
    } else if (name === "deck") {
      haunt.deckLead = leadOf(section);
      haunt.events = section.blocks.map((b) => parseEvent(b, file));
    } else if (name === "rumours") {
      haunt.rumoursLead = leadOf(section);
      haunt.rumours = section.blocks.map((b) => parseRumourSet(b, file));
    } else if (name === "rest") {
      const f = fields(section.lines, REST_KEYS, file, "the rest");
      haunt.rest = { hp: restGrade(f.values.hp ?? null, { file, line: f.lines.hp ?? section.line }), buff: f.values.buff ?? null };
      if (!haunt.rest.hp) throw new BookParseError(file, section.line, `a rest says how much it restores: "hp: ${REST_GRADES.join(" | ")}"`);
    } else if (name === "upgrades") haunt.upgrades = section.blocks.map((b) => parseUpgrade(b, file, UPGRADE_KEYS, "an upgrade"));
    else if (name === "setbacks") haunt.setbacks = section.blocks.map((b) => parseUpgrade(b, file, SETBACK_KEYS, "a setback"));
    else if (name === "closing") haunt.closing = parseClosing(section, file);
    else if (name === "notes") haunt.notes = leadOf(section);
  }
  const unique = (list, what) => {
    const ids = new Set();
    for (const x of list) {
      if (ids.has(x.id)) throw new BookParseError(file, x.line, `two ${what} share the id "${x.id}"`);
      ids.add(x.id);
    }
  };
  unique(haunt.regulars, "regulars");
  unique(haunt.events, "events");
  unique(haunt.levers, "levers");
  unique(haunt.rumours, "rumour sets");
  unique(haunt.upgrades, "upgrades");
  unique(haunt.setbacks, "setbacks");
  const regulars = new Set(haunt.regulars.map((r) => r.id));
  for (const event of haunt.events) {
    for (const outcome of [...Object.values(event.outcomes), event.moves].filter(Boolean)) {
      for (const e of outcome.effects) {
        if (!regulars.has(e.person)) throw new BookParseError(file, event.line, `"${event.title}" moves "${e.person}", who is not one of this haunt's regulars`);
      }
    }
  }
  return haunt;
}

/** Whichever kind of page this is: a haunt says so in its front matter; anything else is a scene. */
export function parsePage(source, opts = {}) {
  const head = String(source).replace(/\r\n?/g, "\n").split("\n---")[0];
  return /^kind:\s*haunt\s*$/m.test(head) ? parseHaunt(source, opts) : parseScene(source, opts);
}
