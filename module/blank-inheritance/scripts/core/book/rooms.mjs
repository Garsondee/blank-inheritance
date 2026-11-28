/**
 * A GM Book page's `## Rooms` (design/stagecraft/rooms.md §8.3): the rooms of a scene played on a floor plan, read into
 * the plain data that rooms mode runs on. Pure: no Foundry, no file system.
 *
 * The page writes what DEPTH.md keys, in the page's own style: at the head the place, where the six arrive, what a
 * round is and how finds reach the plan; then a `### <label> {#id}` for each room, in the rooms table's order, with
 * its floor, how it starts, where it leads, what the GM sees there, and the five parts of the Place piece that the
 * automatic checks need (hidden, investigate, magic, environment, notice). `room:` on a lever, a person or a landing,
 * and `@room:<id>` on a stage cue, put the page's other pieces in their rooms.
 *
 *     ## Rooms
 *     place: at-counting-house
 *     arrive: the paper stall
 *     round: danger, the fire, about a minute
 *     finds: on her press
 *     sheets: cellar, the cellar; ground, the counting room; first, the ledgers' floor
 *
 *     ### The cellar {#cellar}
 *     floor: cellar
 *     starts: discovered
 *     leads: the stair; the quay, by the coal door (hidden)
 *     here: A seal press bolted to the floor, with a crest in its casting.
 *     hidden: the coal door | perception 18 | knows: tug-yard-hand | reveals: coal-door | tell: A coal door behind the press.
 *     investigate: the press | crafting, society | 16 | (critical success) | (success) | (failure) | (critical failure)
 *     environment: heat, rising; air, thin
 *     notice: mordant 19; a crowd
 *
 * Each room's `hidden`, `investigate`, `magic`, `environment`, `notice` and `crowd` are exactly what
 * core/rooms/explore.mjs takes for a room (its header says the shape), so the page feeds the table with no translation.
 *
 * The ids are made by rule, never chosen (rooms.md §8.3), and the plan file must use the same (R3):
 *   - a room's id is its label slugified, without a leading "the" (The cellar -> cellar);
 *   - a floor's id is its word (cellar, ground, first, second, top, roof, outside);
 *   - a way's id is its name slugified, without "the" ("the quay, by the coal door" -> coal-door), and an unnamed way's
 *     is its two rooms' ids in alphabetical order, joined by "--";
 *   - a landing is "room@floor", as in Stagecraft's core.
 */

export class RoomsParseError extends Error {
  constructor(file, line, message) {
    super(`${file}:${line}: ${message}`);
    this.file = file;
    this.line = line;
  }
}

const slugify = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’"“”]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** The id a label is given: slugified, without a leading "the". */
export const roomId = (label) => slugify(String(label ?? "").trim().replace(/^the\s+/i, ""));
/** An unnamed way's id: its two rooms, in alphabetical order. */
export const wayIdBetween = (a, b) => [a, b].sort().join("--");

/** The floors, from the bottom up: the order a building's sheets are in. */
export const FLOORS = Object.freeze(["cellar", "ground", "first", "second", "top", "roof"]);
export const OUTSIDE = "outside";
/** How a room starts (rooms.md §8.2's Starts column): the page's words, and what each is called in the data. */
export const STARTS = Object.freeze({ discovered: "discovered", entered: "found by going in", hidden: "hidden", glimpsed: "hidden, its door seen", record: "when the record says" });
/** The proficiency a hazard needs before a Searcher can find it (rooms-rules.md question 4). */
export const RANKS = Object.freeze(["untrained", "trained", "expert", "master", "legendary"]);
const ENVIRONMENT_KEYS = Object.freeze(["heat", "air", "radiation", "hazard"]);

const HEAD_KEYS = new Set(["place", "arrive", "round", "finds", "magic", "sheets"]);
const ROOM_KEYS = new Set(["floor", "starts", "leads", "here", "hidden", "investigate", "magic", "environment", "notice"]);
/** The keys a room may give more than once (each line one more). */
const REPEATABLE = new Set(["hidden", "notice"]);

/** `key: value` lines (a value may run on over indented lines), and free paragraphs. Repeats only where allowed. */
function keyLines(entries, allowed, file, what) {
  const values = {};
  const lines = {};
  const free = [];
  let cur = null;
  for (const e of entries) {
    const raw = e.text;
    if (!raw.trim()) {
      cur = null;
      if (free.length) free[free.length - 1].open = false;
      continue;
    }
    const kv = raw.match(/^([a-z][a-z ]*?):\s+(.*)$/);
    if (kv && !/^\s/.test(raw) && kv[1].trim().split(/\s+/).length <= 2) {
      const key = kv[1].trim();
      if (!allowed.has(key)) throw new RoomsParseError(file, e.line, `"${key}:" is not a line of ${what} (${[...allowed].join(", ")})`);
      if (key in values && !REPEATABLE.has(key)) throw new RoomsParseError(file, e.line, `"${key}:" is given twice in ${what}`);
      const item = { text: kv[2].trim(), line: e.line };
      if (REPEATABLE.has(key)) (values[key] ??= []).push(item);
      else values[key] = item;
      lines[key] ??= e.line;
      cur = item;
      continue;
    }
    if (cur && /^\s{2,}\S/.test(raw)) cur.text += " " + raw.trim();
    else {
      if (free.length && free[free.length - 1].open) free[free.length - 1].text += " " + raw.trim();
      else free.push({ text: raw.trim(), line: e.line, open: true });
      cur = null;
      continue;
    }
  }
  return { values, lines, free: free.map(({ text, line }) => ({ text, line })) };
}

/* ------------------------------------------------------------------ the head */

function parseRound(raw, at) {
  const m = String(raw).trim().match(/^(explore|danger)\b\s*,?\s*(.*)$/i);
  if (!m) throw new RoomsParseError(at.file, at.line, `a round is "explore, ten minutes" or "danger, <the danger>, about a minute" (got "${raw}")`);
  return { round: m[1].toLowerCase(), roundSays: m[2].trim() || null };
}

function parseFinds(raw, at) {
  const v = String(raw).trim().toLowerCase();
  if (v === "on her press") return "press";
  if (v === "by themselves") return "auto";
  throw new RoomsParseError(at.file, at.line, `finds are "on her press" or "by themselves" (got "${raw}")`);
}

/** The head's `magic:`: only for a place where no magic works at all. */
function parsePlaceMagic(raw, at) {
  const m = String(raw).trim().match(/^none\s*(?:,\s*(.+))?$/i);
  if (!m) throw new RoomsParseError(at.file, at.line, `the place's magic is "none, <why>", for a place where no magic works; a room's magic goes on its room (got "${raw}")`);
  return { magic: "none", why: m[1]?.trim() || null };
}

/**
 * `sheets:` what each floor's sheet is called on screen (the Boss, 28 November: labels come from the page, never the
 * plan): `ground, the sea wall; cellar, the drain`. Returns { floor id: title }.
 */
function parseSheets(raw, at) {
  const out = {};
  for (const part of String(raw).split(";").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z]+)\s*,\s*(.+)$/i);
    const floor = m?.[1].toLowerCase();
    if (!m || (!FLOORS.includes(floor) && floor !== OUTSIDE)) throw new RoomsParseError(at.file, at.line, `a sheet is "<floor>, <what it is called>", the floor one of ${[...FLOORS, OUTSIDE].join(", ")} (got "${part}")`);
    if (out[floor]) throw new RoomsParseError(at.file, at.line, `the ${floor} floor's sheet is named twice`);
    out[floor] = m[2].trim();
  }
  return out;
}

/* ------------------------------------------------------------------ a room's lines */

/** `floor:` one floor, several (`ground, first`), `every floor`, `outside`, or `outside, every floor`. */
export function parseFloor(raw, at = { file: "?", line: 0 }) {
  const words = String(raw).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!words.length) throw new RoomsParseError(at.file, at.line, "a room's floor is empty");
  const out = { floors: [], every: false, outside: false };
  for (const w of words) {
    if (w === "every floor") out.every = true;
    else if (w === OUTSIDE) out.outside = true;
    else if (FLOORS.includes(w)) out.floors.push(w);
    else throw new RoomsParseError(at.file, at.line, `"${w}" is not a floor (${[...FLOORS, OUTSIDE, "every floor"].join(", ")})`);
  }
  return out;
}

export function parseStarts(raw, at = { file: "?", line: 0 }) {
  const v = String(raw).trim();
  const low = v.toLowerCase();
  if (low === "discovered") return { starts: "discovered", startsHow: null };
  if (low === "found by going in") return { starts: "entered", startsHow: null };
  if (low === "hidden, its door seen") return { starts: "glimpsed", startsHow: null };
  let m;
  if ((m = v.match(/^hidden\s*(?:,\s*(.+))?$/i))) return { starts: "hidden", startsHow: m[1]?.trim() || null };
  if ((m = v.match(/^when the record says\s+(.+)$/i))) return { starts: "record", startsHow: m[1].trim() };
  throw new RoomsParseError(at.file, at.line, `a room starts "${Object.values(STARTS).join('", "')}" (got "${raw}")`);
}

/**
 * `leads:` each place one move away, separated by semicolons: `the quay, by the coal door (hidden)`, `every floor`,
 * `the ladder head by the ladder`. `(out)` marks a way out of the building, to a place the page does not key (the
 * island, the sea): its far end is not one of the page's rooms, and its id is made as any way's.
 */
export function parseLeads(raw, at = { file: "?", line: 0 }) {
  return String(raw).split(";").map((s) => s.trim()).filter(Boolean).map((part) => {
    let text = part;
    const marks = { hidden: false, locked: false, barred: false, out: false };
    for (;;) {
      const m = text.match(/^(.*?)\s*\((hidden|locked|barred|out)\)\s*$/i);
      if (!m) break;
      marks[m[2].toLowerCase()] = true;
      text = m[1];
    }
    if (/^every floor$/i.test(text.trim())) return { to: null, every: true, by: null, byName: null, ...marks };
    const m = text.match(/^(.*?)(?:,?\s+by\s+(.+))?$/i);
    const to = m[1].trim();
    if (!to) throw new RoomsParseError(at.file, at.line, `a lead names where it goes (got "${part}")`);
    const byName = m[2]?.trim() || null;
    return { to: roomId(to), toLabel: to, every: false, by: byName ? roomId(byName) : null, byName, ...marks };
  });
}

/** One `hidden:` line: `name | perception 18 | stealth 20 | hazard, trained | thorough | knows: a, b | reveals: id | tell: words`. */
function parseHidden(item, file) {
  const parts = item.text.split("|").map((s) => s.trim());
  const name = parts.shift();
  if (!name) throw new RoomsParseError(file, item.line, "a hidden thing needs its name first");
  const out = { id: roomId(name), name, knows: [], thorough: false };
  for (const p of parts) {
    let m;
    if ((m = p.match(/^perception\s+(\d+)$/i))) out.dc = Number(m[1]);
    else if ((m = p.match(/^stealth\s+(\d+)$/i))) out.stealthDc = Number(m[1]);
    else if ((m = p.match(/^hazard(?:\s*,\s*(\w+))?$/i))) {
      const rank = (m[1] ?? "untrained").toLowerCase();
      if (!RANKS.includes(rank)) throw new RoomsParseError(file, item.line, `"${m[1]}" is not a proficiency (${RANKS.join(", ")})`);
      out.hazard = { minRank: RANKS.indexOf(rank) };
    } else if (/^thorough$/i.test(p)) out.thorough = true;
    else if ((m = p.match(/^knows:\s*(.+)$/i))) out.knows = m[1].split(",").map((s) => slugify(s)).filter(Boolean);
    else if ((m = p.match(/^reveals:\s*(.+)$/i))) out.reveals = roomId(m[1]);
    else if ((m = p.match(/^tell:\s*(.+)$/i))) out.tell = m[1].trim();
    else throw new RoomsParseError(file, item.line, `I don't understand "${p}" in a hidden thing (perception N, stealth N, hazard[, rank], thorough, knows: …, reveals: …, tell: …)`);
  }
  if (out.dc == null && out.stealthDc == null && !out.knows.length) {
    throw new RoomsParseError(file, item.line, `nothing finds "${name}": give it a perception DC, a stealth DC, or a knows`);
  }
  return out;
}

const DEGREE_LABEL = /^(?:critical success|success|failure|critical failure)\s*:\s*/i;

/**
 * `investigate: name | skill, skill | DC | critical success | success | failure | critical failure`. The DC is one number for
 * every skill, or a DC per skill where the Check gives each its own (`medicine 15, hospital lore 13`): then `dcBySkill`
 * holds them (core/rooms/explore.mjs rolls each skill at its own DC) and `dc` is the first, the fallback.
 */
function parseInvestigate(item, file) {
  const parts = item.text.split("|").map((s) => s.trim());
  if (parts.length !== 7) throw new RoomsParseError(file, item.line, `investigate is "name | skills | DC | critical success | success | failure | critical failure" (got ${parts.length} parts)`);
  const [name, skills, dc, ...degrees] = parts;
  const list = skills.split(/\s*,\s*|\s+or\s+/i).map((s) => slugify(s)).filter(Boolean);
  if (!list.length) throw new RoomsParseError(file, item.line, "investigate names no skill");
  let dcBySkill = null;
  if (!/^\d+$/.test(dc)) {
    dcBySkill = {};
    for (const part of dc.split(/\s*,\s*/).filter(Boolean)) {
      const m = part.match(/^(.+?)\s+(\d+)$/);
      if (!m) throw new RoomsParseError(file, item.line, `investigate's DC is a number, or "<skill> <DC>, <skill> <DC>" (got "${dc}")`);
      dcBySkill[slugify(m[1])] = Number(m[2]);
    }
    const named = Object.keys(dcBySkill);
    if (named.join() !== list.join()) throw new RoomsParseError(file, item.line, `investigate's DCs name ${named.join(", ")}, and its skills are ${list.join(", ")}: give each skill its DC, in the same order`);
  }
  const [criticalSuccess, success, failure, criticalFailure] = degrees.map((d) => d.replace(DEGREE_LABEL, "").trim());
  if (![criticalSuccess, success, failure, criticalFailure].every(Boolean)) throw new RoomsParseError(file, item.line, "investigate needs all four degrees");
  return { id: roomId(name), name, skills: list, dc: dcBySkill ? dcBySkill[list[0]] : Number(dc), ...(dcBySkill ? { dcBySkill } : {}), degrees: { criticalSuccess, success, failure, criticalFailure } };
}

/** A room's `magic:`: `here, rank 2, arcane`, `hidden` (hidden from detect magic), or `none`. */
function parseMagic(item, file) {
  const parts = item.text.split(",").map((s) => s.trim()).filter(Boolean);
  const first = (parts.shift() ?? "").toLowerCase();
  if (first === "none") return null;
  if (first === "hidden") return { here: false, hidden: true };
  if (first !== "here") throw new RoomsParseError(file, item.line, `a room's magic is "here[, rank N][, source]", "hidden" or "none" (got "${item.text}")`);
  const out = { here: true };
  for (const p of parts) {
    const m = p.match(/^rank\s+(\d+)$/i);
    if (m) out.rank = Number(m[1]);
    else out.source = p;
  }
  return out;
}

/** `environment: heat, rising; air, thin; hazard: the fire`. */
function parseEnvironment(item, file) {
  const out = {};
  for (const part of item.text.split(";").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\w+)\s*[,:]\s*(.+)$/);
    const key = m?.[1].toLowerCase();
    if (!m || !ENVIRONMENT_KEYS.includes(key)) throw new RoomsParseError(file, item.line, `an environment part is "<${ENVIRONMENT_KEYS.join("|")}>, <reading>" (got "${part}")`);
    out[key] = m[2].trim();
  }
  return out;
}

/** `notice: mordant 19; seki 15; a crowd`: each person's id and Perception DC, from their statblock. */
function parseNotice(items, file) {
  const notice = [];
  let crowd = false;
  for (const item of items) {
    for (const part of item.text.split(";").map((s) => s.trim()).filter(Boolean)) {
      if (/^a crowd$/i.test(part)) {
        crowd = true;
        continue;
      }
      const m = part.match(/^([a-z0-9][a-z0-9-]*)\s+(\d+)$/);
      if (!m) throw new RoomsParseError(file, item.line, `a notice is "<person id> <Perception DC>" or "a crowd" (got "${part}")`);
      notice.push({ who: m[1], dc: Number(m[2]) });
    }
  }
  return { notice, crowd };
}

function parseRoom(block, file) {
  const m = block.heading.match(/^(.*?)\s*\{#([a-z0-9][a-z0-9-]*)\}\s*$/);
  const label = (m ? m[1] : block.heading).trim();
  const id = m ? m[2] : roomId(label);
  const f = keyLines(block.lines, ROOM_KEYS, file, `a room (${label})`);
  const v = f.values;
  const at = (key) => ({ file, line: f.lines[key] ?? block.line });
  if (!v.floor) throw new RoomsParseError(file, block.line, `the room "${label}" needs its floor:`);
  if (!v.starts) throw new RoomsParseError(file, block.line, `the room "${label}" needs its starts:`);
  const floor = parseFloor(v.floor.text, at("floor"));
  const room = {
    id,
    label,
    line: block.line,
    floorSaid: v.floor.text,
    floors: floor.floors,
    every: floor.every,
    outside: floor.outside,
    ...parseStarts(v.starts.text, at("starts")),
    leads: v.leads ? parseLeads(v.leads.text, at("leads")) : [],
    here: v.here?.text ?? null,
    hidden: (v.hidden ?? []).map((item) => parseHidden(item, file)),
    investigate: v.investigate ? parseInvestigate(v.investigate, file) : null,
    magic: v.magic ? parseMagic(v.magic, file) : null,
    environment: v.environment ? parseEnvironment(v.environment, file) : null,
    ...parseNotice(v.notice ?? [], file),
    notes: f.free.map((p) => p.text).join("\n\n") || null
  };
  return room;
}

/* ------------------------------------------------------------------ the section */

/**
 * `## Rooms`, given as the page parser's section (`{ line, lines, blocks }`, each line `{ text, line }`). Returns the
 * rooms in the page's order, with each room's floors made whole (every floor is the building's floors) and `arrive`
 * made a landing. Cross-references to the rest of the page are joined by `placeRooms` once the page is read.
 */
export function parseRooms(section, file = "scene.md") {
  const head = keyLines(section.lines, HEAD_KEYS, file, "## Rooms");
  if (head.free.length) throw new RoomsParseError(file, head.free[0].line, `before its first ### room, ## Rooms has only its ${[...HEAD_KEYS].join(", ")} lines`);
  const v = head.values;
  const at = (key) => ({ file, line: head.lines[key] ?? section.line });
  if (!v.place) throw new RoomsParseError(file, section.line, "## Rooms needs its place: (the ledger's place id, which is also its plan's)");
  if (!v.arrive) throw new RoomsParseError(file, section.line, "## Rooms needs its arrive: (the room the six come in by)");
  if (!v.round) throw new RoomsParseError(file, section.line, "## Rooms needs its round: (explore, or danger)");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(v.place.text)) throw new RoomsParseError(file, at("place").line, `a place is its ledger id, like at-counting-house (got "${v.place.text}")`);
  if (!section.blocks.length) throw new RoomsParseError(file, section.line, "## Rooms has no ### room");

  const rooms = section.blocks.map((b) => parseRoom(b, file));
  const ids = new Set();
  for (const r of rooms) {
    if (ids.has(r.id)) throw new RoomsParseError(file, r.line, `two rooms share the id "${r.id}"`);
    ids.add(r.id);
  }
  // the building's floors, bottom up: what "every floor" means here
  const building = FLOORS.filter((fl) => rooms.some((r) => r.floors.includes(fl)));
  for (const r of rooms) {
    if (r.every) r.floors = [...new Set([...r.floors, ...building])].sort((a, b) => FLOORS.indexOf(a) - FLOORS.indexOf(b));
    if (r.outside && !r.every && !r.floors.length) r.floors = [OUTSIDE];
    delete r.every;
  }

  const arrive = landingFor(v.arrive.text, rooms, at("arrive"));
  return {
    place: v.place.text,
    arrive,
    ...parseRound(v.round.text, at("round")),
    finds: v.finds ? parseFinds(v.finds.text, at("finds")) : "press",
    placeRule: v.magic ? parsePlaceMagic(v.magic.text, at("magic")) : null,
    floors: [...building, ...(rooms.some((r) => r.floors.includes(OUTSIDE)) ? [OUTSIDE] : [])],
    sheets: v.sheets ? parseSheets(v.sheets.text, at("sheets")) : {},
    // the places a way "(out)" leads to, which the page does not key, by id with their words: { island: "The island" }
    outside: Object.fromEntries(rooms.flatMap((r) => r.leads.filter((l) => l.out && l.to).map((l) => [l.to, l.toLabel.replace(/^./, (c) => c.toUpperCase())]))),
    order: rooms.map((r) => r.id),
    rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
    people: [],
    levers: {},
    cues: {},
    landings: {},
    line: section.line
  };
}

/**
 * A place in the building, written as a room's label or id, with its floor after a comma when the room is on several
 * (`the stair, first`). Returns the landing, "room@floor". A room on one floor needs no floor.
 */
export function landingFor(raw, rooms, at) {
  const m = String(raw).trim().match(/^(.*?)(?:\s*,\s*([a-z]+))?$/i);
  const id = roomId(m[1]);
  const list = Array.isArray(rooms) ? rooms : Object.values(rooms ?? {});
  const room = list.find((r) => r.id === id || r.id === slugify(m[1]));
  if (!room) throw new RoomsParseError(at.file, at.line, `"${m[1]}" is not one of the page's rooms (${list.map((r) => r.id).join(", ")})`);
  const floor = m[2]?.toLowerCase() ?? (room.floors.length === 1 ? room.floors[0] : null);
  if (!floor) throw new RoomsParseError(at.file, at.line, `"${room.label}" is on ${room.floors.join(", ")}: say which, as "${m[1]}, ${room.floors[0]}"`);
  if (!room.floors.includes(floor)) throw new RoomsParseError(at.file, at.line, `"${room.label}" is not on the ${floor} floor (${room.floors.join(", ")})`);
  return `${room.id}@${floor}`;
}

/**
 * Join the rest of the page to its rooms, once the page is read: a person's `room:` is where they stand when the scene
 * opens (`room: cellar`, `room: the stair, first`, `(hidden)` after it for one the party cannot see yet); a lever's and a
 * landing's group them under a room; a cue's `@room:<id>` fires when the room is first found. Each notice is given its
 * person's name from the page or the cast. Changes `rooms` in place and returns it.
 */
export function placeRooms(rooms, scene, { file = "scene.md", cast = null } = {}) {
  const at = (line) => ({ file, line });
  const named = new Map([...(cast ?? []).map((p) => [p.id, p.name]), ...(scene.people ?? []).map((p) => [p.id, p.name])]);
  for (const p of scene.people ?? []) {
    if (!p.room) continue;
    const m = String(p.room).match(/^(.*?)\s*(\(hidden\))?\s*$/i);
    rooms.people.push({ id: p.id, name: p.name, at: landingFor(m[1], rooms.rooms, at(p.line)), hidden: !!m[2] });
  }
  for (const l of scene.levers ?? []) if (l.room) rooms.levers[l.id] = landingFor(l.room, rooms.rooms, at(l.line)).split("@")[0];
  for (const l of scene.landings ?? []) if (l.room) rooms.landings[l.id] = landingFor(l.room, rooms.rooms, at(l.line)).split("@")[0];
  for (const c of scene.stage ?? []) if (c.room) {
    if (!rooms.rooms[c.room]) throw new RoomsParseError(file, c.line, `the cue "${c.id}" is anchored @room:${c.room}, which is not one of the page's rooms`);
    rooms.cues[c.id] = c.room;
  }
  for (const r of Object.values(rooms.rooms)) for (const n of r.notice) n.name = named.get(n.who) ?? n.who;
  return rooms;
}

/* ------------------------------------------------------------------ the page's own checks */

/**
 * What is wrong in a page's rooms, by themselves: findings `{ level, line, message }`. Every lead goes to a room of the
 * page (or is a stair's "every floor"); a hidden way is a hidden thing of the room it leaves from; whatever a hidden
 * thing reveals is a room or a way of the page; a room that starts hidden is found by something; every DC is in the
 * range a scene can use; every name under notice is a person of the page or the cast; a room's id is the one its label
 * gives. (R2, the page against DEPTH.md, is tools/book/rooms-r2.mjs: DEPTH.md is not shipped.)
 */
export function roomsProblems(rooms, { cast = null, people = [] } = {}) {
  const out = [];
  const err = (line, message) => out.push({ level: "error", line, message });
  const warn = (line, message) => out.push({ level: "warning", line, message });
  if (!rooms) return out;
  const known = new Set([...(cast ?? []).map((p) => p.id), ...(people ?? []).map((p) => p.id)]);
  const all = rooms.rooms;
  const ways = new Set();
  for (const r of Object.values(all)) {
    for (const l of r.leads) if (!l.every) ways.add(l.by ?? wayIdBetween(r.id, l.to));
  }
  const findable = new Set([...Object.keys(all), ...ways]);
  // each floor's sheet is named by the page, for the plan's title on screen
  for (const fl of rooms.floors ?? []) if (!rooms.sheets?.[fl]) warn(rooms.line, `the ${fl} floor's sheet has no name: add it to "sheets:" at the head of ## Rooms`);
  for (const fl of Object.keys(rooms.sheets ?? {})) if (!(rooms.floors ?? []).includes(fl)) err(rooms.line, `"sheets:" names the ${fl} floor, which no room is on`);
  for (const r of Object.values(all)) {
    if (r.id !== roomId(r.label)) err(r.line, `the room "${r.label}" has the id "${r.id}"; its label gives "${roomId(r.label)}" (ids are made by rule, rooms.md §8.3)`);
    for (const l of r.leads) {
      if (l.every) {
        if (r.floors.length < 2) err(r.line, `"${r.label}" leads to every floor, but is on only ${r.floors.join(", ") || "no floor"}`);
        continue;
      }
      if (!all[l.to] && !l.out) err(r.line, `"${r.label}" leads to "${l.toLabel}", which is not one of the page's rooms (a way out of the building is marked "(out)")`);
      // a hidden way is a hidden thing of a room it joins (the coal door is the cellar's, rooms.md §8.2)
      const way = l.by ?? wayIdBetween(r.id, l.to);
      const joins = [r, all[l.to]].filter(Boolean);
      if (l.hidden && !joins.some((o) => o.hidden.some((x) => x.id === way || x.reveals === way))) {
        err(r.line, `"${r.label}" has a hidden way to "${l.toLabel}"${l.byName ? ` (${l.byName})` : ""}, but no hidden: line in either room finds it`);
      }
    }
    for (const x of r.hidden) {
      if (x.reveals && !findable.has(x.reveals)) err(r.line, `"${x.name}" reveals "${x.reveals}", which is neither a room nor a way of the page`);
      for (const dc of [x.dc, x.stealthDc]) if (dc != null && (dc < 5 || dc > 50)) err(r.line, `"${x.name}" has DC ${dc}, out of any scene's range`);
    }
    for (const [skill, dc] of Object.entries(r.investigate?.dcBySkill ?? {})) if (dc < 5 || dc > 50) err(r.line, `"${r.investigate.name}" has DC ${dc} for ${skill}, out of any scene's range`);
    if (r.investigate && (r.investigate.dc < 5 || r.investigate.dc > 50)) err(r.line, `"${r.investigate.name}" has DC ${r.investigate.dc}, out of any scene's range`);
    if (r.starts === "hidden" || r.starts === "glimpsed") {
      const found = Object.values(all).some((o) => o.hidden.some((x) => x.reveals === r.id || x.id === r.id));
      const byWay = Object.values(all).some((o) => o.leads.some((l) => l.to === r.id && l.hidden));
      if (!found && !byWay) err(r.line, `"${r.label}" starts ${STARTS[r.starts]}, but nothing on the page finds it`);
    }
    for (const n of r.notice) if (!known.has(n.who)) err(r.line, `"${n.who}" under notice in "${r.label}" is not a person of the page or the cast`);
    for (const n of r.notice) if (n.dc < 5 || n.dc > 50) err(r.line, `${n.who}'s Perception DC ${n.dc} is out of any scene's range`);
    if (!r.leads.length && Object.keys(all).length > 1) warn(r.line, `"${r.label}" leads nowhere`);
  }
  return out;
}

/** The ways the page's rooms imply, each once: `{ id, a, b, name, hidden, locked, barred }` (rooms by id), for R3. */
export function waysOf(rooms) {
  const out = new Map();
  for (const r of Object.values(rooms?.rooms ?? {})) {
    for (const l of r.leads) {
      if (l.every) continue;
      const id = l.by ?? wayIdBetween(r.id, l.to);
      const seen = out.get(id);
      if (seen) {
        seen.hidden ||= l.hidden;
        seen.locked ||= l.locked;
        seen.barred ||= l.barred;
        if (l.hidden) seen.hiddenFrom = [...new Set([...(seen.hiddenFrom ?? []), r.id])];
      } else out.set(id, { id, a: r.id, b: l.to, name: l.byName, hidden: l.hidden, hiddenFrom: l.hidden ? [r.id] : [], locked: l.locked, barred: l.barred, out: l.out });
    }
  }
  return [...out.values()];
}

/** A copy of the page's rooms with every notice named, by the cast's name where the page left it as an id. */
export function namedNotices(rooms, cast = []) {
  const names = new Map((cast ?? []).map((p) => [p.id, p.name]));
  const out = structuredClone(rooms);
  for (const r of Object.values(out.rooms ?? {})) for (const n of r.notice ?? []) if (!n.name || n.name === n.who) n.name = names.get(n.who) ?? n.who;
  return out;
}
