/**
 * The GM Book's page grammar: a scene, an episode or the cast, written as Markdown, read into plain data.
 *
 * design/gm-book.md §5 is the grammar in prose; this is it in code. The format is small and strict on purpose: a page
 * reads like a printed module in any editor, and every mistake is reported with the line it is on, never guessed at.
 * Pure: no Foundry, no DOM, no file system. tools/book/build.mjs reads the files and calls these; the tests call them
 * on strings.
 */

export const LEVER_KINDS = Object.freeze(["talk", "look", "do", "choice", "fight", "give"]);
export const ATTITUDES = Object.freeze(["hostile", "unfriendly", "indifferent", "friendly", "helpful"]);
export const DEGREES = Object.freeze(["crit", "success", "fail", "critfail"]);
/** `mark:` is an outcome with no roll: something that may happen, which the GM presses when it does. */
export const OUTCOME_KEYS = Object.freeze(["any", "mark", ...DEGREES]);

const SCENE_SECTIONS = new Set(["because", "open", "levers", "people", "secrets", "if they", "landings", "threads", "notes"]);
const EPISODE_SECTIONS = new Set(["threads", "flags", "not threads", "notes"]);

const LEVER_KEYS = new Set(["who", "gets", "check", ...OUTCOME_KEYS, "only if", "ask", "each", "encounter", "handout", "departure", "tool", "stakes", "after", "note"]);
const PERSON_KEYS = new Set(["is", "short", "here", "wants", "opens", "voice", "tells", "pushed", "never", "start", "dc", "called", "npc", "faction", "portrait", "knows", "next"]);
const LANDING_KEYS = new Set(["looks like", "becomes", "told", "next"]);
const THREAD_KEYS = new Set(["ask", "answers", "not", "status"]);
const FRONT_LIST_KEYS = new Set(["shape", "cast"]);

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
 * `Society, Survival or Perception DC 15, blind, texture`: the ways (sf2e slugs) before the DC, separated by commas or
 * "or", and the words after it.
 */
export function parseCheck(raw, where = { file: "?", line: 0 }) {
  const m = String(raw).trim().match(/^(.*?)\s+DC\s+(\d+)\s*(?:,(.*))?$/i);
  if (!m) throw new BookParseError(where.file, where.line, `a check needs ways and a DC, like "Society or Diplomacy DC 15" (got "${raw}")`);
  const ways = m[1].split(/\s*,\s*|\s+or\s+|\s*\/\s*/i).map((s) => slugify(s)).filter(Boolean);
  if (!ways.length) throw new BookParseError(where.file, where.line, "a check names no way to make it");
  const words = new Set((m[3] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
  for (const w of words) {
    if (!["blind", "texture", "matters", "secret", "each", "group"].includes(w)) throw new BookParseError(where.file, where.line, `"${w}" is not a check word (blind, texture, matters, each, group)`);
  }
  return {
    ways,
    label: m[1].trim(),
    dc: Number(m[2]),
    blind: words.has("blind") || words.has("secret"),
    weight: words.has("matters") ? "matters" : words.has("texture") ? "texture" : null,
    each: words.has("each") ? true : words.has("group") ? false : null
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
  if (f.values.stakes) lever.stakes = f.values.stakes;
  if (f.values.departure) lever.departure = f.values.departure;
  if (f.values.tool) lever.tool = f.values.tool;
  if (f.values.handout) {
    const [briefRef, handoutId] = f.values.handout.split("/").map((s) => s.trim());
    if (!handoutId) throw new BookParseError(file, f.lines.handout, `a handout is "<old brief id>/<handout id>" (got "${f.values.handout}")`);
    lever.handout = { briefRef, handoutId };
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
  if (stray) throw new BookParseError(file, stray.line, `a landing is "looks like:", "becomes:", "told:" and "next:" lines; this belongs in one of them`);
  const becomes = f.values.becomes != null ? splitEffects(f.values.becomes, { file, line: f.lines.becomes }) : { text: "", effects: [] };
  return {
    id,
    title,
    line: block.line,
    looksLike: f.values["looks like"] ?? null,
    becomes: becomes.text || null,
    effects: becomes.effects,
    told: f.values.told ?? null,
    next: f.values.next ?? null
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
    backdrop: front.backdrop ?? null,
    sound: front.sound ?? null,
    cast: front.cast ?? [],
    next: front.next ?? null,
    status: front.status ?? "drafted",
    point: null,
    because: [],
    open: { read: [], notes: [], flow: [], say: [] },
    levers: [],
    people: [],
    secrets: [],
    ifThey: [],
    landings: [],
    threads: [],
    notes: null
  };
  for (const key of Object.keys(front)) {
    if (!["id", "title", "shape", "minutes", "where", "when", "backdrop", "sound", "cast", "next", "status"].includes(key)) {
      throw new BookParseError(file, 1, `"${key}" is not a front matter field of a scene`);
    }
  }
  for (const p of paragraphs(preamble)) {
    const m = p.text.match(/^The point:\s*(.+)$/i);
    if (m) scene.point = m[1].trim();
    else throw new BookParseError(file, p.line, 'before the first ## section a scene has only its "The point: ..." line');
  }
  const seen = new Set();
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
    } else if (name === "notes") scene.notes = paragraphs(section.lines).map((p) => p.text).join("\n\n") || null;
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
    point: null,
    threads: [],
    flags: [],
    notThreads: [],
    notes: null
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
  }
  return episode;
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
