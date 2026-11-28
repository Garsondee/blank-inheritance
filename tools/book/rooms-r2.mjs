/**
 * R2 (design/stagecraft/rooms.md §8.6): a GM Book page's `## Rooms` held to its scene in DEPTH.md.
 *
 * DEPTH.md keys a scene's rooms twice, each fact once (§8.2): the story in the scene's **rooms table** (the Plot
 * Agent's) and the mechanics in the **Place piece** of its mechanics card (the Rules Agent's). The page carries both
 * to the module, which never reads DEPTH.md (it is not shipped). R2 says where the page and DEPTH.md part:
 *
 *   - the same rooms, in the same order, with the same floors, the same ways out and the same start;
 *   - the five kinds of line the Place piece's five parts: the same hidden things with the same DCs, Knows and thorough
 *     searches, the Investigate's Check with its skills and DC, magic, the environment, and who could notice;
 *   - the round: ten minutes, or the danger's;
 *   - every person's `room:` a room whose Who is there names them.
 *
 * Warn-only, as R1 is by her yes (C149): a page waiting on its scene's Place piece still builds. Pure apart from main():
 * `r2(rooms, sectionText, { people })` returns findings; tools/book/build.mjs runs it over every page with rooms.
 */
import { parseCard, readDcs } from "../../story/tools/card.mjs";
import { depthSections } from "../../story/tools/lib.mjs";
import { roomId, parseFloor, parseStarts, parseLeads } from "../../module/blank-inheritance/scripts/core/book/rooms.mjs";

const plain = (s) => String(s ?? "").replace(/\*\*|\*|`/g, "").replace(/\s+/g, " ").trim();
const slugify = (s) => plain(s).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A page's DEPTH.md section id, from its id: b1c1e1s3-intake-medicals -> B1.C1.E1.S3; e0-the-induction -> E0. */
export function sectionIdOf(pageId) {
  const m = /^b(\d+)c(\d+)e(\d+)s(\d+)\b/.exec(String(pageId ?? ""));
  if (m) return `B${m[1]}.C${m[2]}.E${m[3]}.S${m[4]}`;
  const e = /^e(\d+)\b/.exec(String(pageId ?? ""));
  return e ? `E${e[1]}` : null;
}

const COLUMNS = Object.freeze({ room: "room", floor: "floor", "what is there": "what", "who is there": "who", "what happens": "happens", "leads to": "leads", "connects to": "leads", "to find": "find", "what can be searched": "find", starts: "starts" });

/** The scene's rooms table: the first Markdown table with a Room and a Starts column. Rows by column, or null. */
export function roomsTable(text) {
  const lines = String(text ?? "").replace(/\r\n/g, "\n").split("\n");
  const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  for (let i = 0; i < lines.length - 1; i++) {
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) continue;
    const head = cells(lines[i]).map((h) => COLUMNS[plain(h).toLowerCase()] ?? null);
    if (!head.includes("room") || !head.includes("starts")) continue;
    const rows = [];
    for (let j = i + 2; j < lines.length && /^\s*\|/.test(lines[j]); j++) {
      const row = { line: j + 1 };
      cells(lines[j]).forEach((c, k) => {
        if (head[k]) row[head[k]] = plain(c);
      });
      if (row.room) rows.push(row);
    }
    return rows;
  }
  return null;
}

/** "Hidden" entries, split on semicolons, a "; or …" kept with the entry it adds a way to. */
function hiddenEntries(text) {
  const out = [];
  for (const part of String(text ?? "").split(";").map((s) => s.trim()).filter(Boolean)) {
    if (/^or\b/i.test(part) && out.length) out[out.length - 1] += `; ${part}`;
    else out.push(part);
  }
  return out.map((e) => {
    const m = /^(.+?):\s*(.*)$/.exec(e);
    return { name: plain(m ? m[1] : e), text: m ? m[2] : "" };
  });
}

/** The scene's Place piece: its round, and each room's five parts, by label. Null when the card has none. */
export function placePiece(text) {
  const card = parseCard(text);
  const piece = card?.pieces.find((p) => p.kind === "Place");
  if (!piece) return null;
  const checks = new Map(card.pieces.filter((p) => p.kind === "Check").map((p) => [slugify(p.name), p]));
  const rooms = piece.lines.map((l) => {
    const parts = Object.fromEntries(l.items.map((i) => [i.lead.toLowerCase(), i.text]));
    return {
      label: plain(l.lead),
      id: roomId(plain(l.lead)),
      nothing: /nothing to find/i.test(l.text),
      hidden: parts.hidden ? hiddenEntries(parts.hidden).map((h) => ({
        id: roomId(h.name),
        name: h.name,
        dc: readDcs(h.text, card).find((d) => d.skills.includes("Perception"))?.dc ?? null,
        stealth: /stealth dc/i.test(h.text),
        knows: /Knows\s*·/i.test(h.text),
        thorough: /only by a thorough search/i.test(h.text)
      })) : [],
      investigate: parts.investigate ? (() => {
        const name = plain(String(parts.investigate).replace(/^Check\s*·\s*/i, "").replace(/\.$/, ""));
        const check = checks.get(slugify(name));
        const ways = check ? readDcs(String(check.first).split(" · ")[0], card) : [];
        return { id: roomId(name), name, dc: check?.check?.dc ?? null, skills: [...new Set(ways.flatMap((d) => d.skills).map(slugify))], dcs: ways.map((d) => d.dc), ways: ways.map((d) => ({ skills: d.skills, dc: d.dc })), found: !!check };
      })() : null,
      // "Magic. None: ..." says Detect Magic finds nothing here: no magic, as a room with no Magic part
      magic: parts.magic && !/^none\b/i.test(plain(parts.magic)) ? { hidden: /hidden from detect magic/i.test(parts.magic) } : null,
      environment: parts.environment ?? null,
      // a name's own notes, in brackets, are not more names ("Doctor Mordant (he sees whoever passes, with no roll)")
      notice: parts.notice ? plain(parts.notice).replace(/\([^)]*\)/g, "").replace(/\.$/, "").split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter((s) => s && !/^a crowd$/i.test(s)) : [],
      crowd: /\ba crowd\b/i.test(parts.notice ?? "")
    };
  });
  // a danger's round is "the fire's, about a minute"; any other "a round is ..." (ten minutes, a turn of the queue,
  // half an hour of low water) is an exploration round
  const round = /a round is the [\w' -]+['’]s\b|about a minute/i.test(piece.first) ? "danger" : /a round is\b/i.test(piece.first) ? "explore" : null;
  // a place on the Rock: "the Rock drinks magic", so no room has a Magic part and the page says so once, at its head
  const noMagic = /drinks magic|no room has a Magic part/i.test(piece.first);
  return { first: piece.first, round, noMagic, rooms };
}

const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const leadKey = (l) => (l.every ? "every floor" : `${l.to}${l.by ? ` by ${l.by}` : ""}${l.hidden ? " (hidden)" : ""}${l.locked ? " (locked)" : ""}${l.barred ? " (barred)" : ""}${l.out ? " (out)" : ""}`);
const tableStarts = (s) => {
  const t = plain(s).replace(/^hidden:\s*/i, "hidden, ").replace(/^glimpsed\b.*$/i, "hidden, its door seen");
  try {
    return parseStarts(t).starts;
  } catch {
    return null;
  }
};

/**
 * Where a page's rooms and its scene part: findings `{ level: "warn", line, message }`, each led by "R2". `rooms` is the
 * compiled page's `rooms`; `text` is the scene's section of DEPTH.md; `people` the page's people (for their names).
 */
export function r2(rooms, text, { people = [], section = "the scene", names = {} } = {}) {
  const out = [];
  const warn = (line, message) => out.push({ level: "warn", line: line ?? rooms?.line ?? 1, message: `R2: ${message}` });
  if (!rooms) return out;
  const table = roomsTable(text);
  const place = placePiece(text);
  if (!table) warn(rooms.line, `${section} in DEPTH.md has no rooms table yet, so the page's rooms cannot be held to it`);
  if (!place) warn(rooms.line, `${section}'s mechanics card has no Place piece yet, so the page's checks cannot be held to it`);
  const page = rooms.order.map((id) => rooms.rooms[id]);

  if (table) {
    const ids = table.map((r) => roomId(r.room));
    const missing = ids.filter((id) => !rooms.rooms[id]);
    const extra = rooms.order.filter((id) => !ids.includes(id));
    for (const id of missing) warn(rooms.line, `DEPTH.md keys the room "${table.find((r) => roomId(r.room) === id).room}", which the page does not have`);
    for (const id of extra) warn(rooms.rooms[id].line, `the page has the room "${rooms.rooms[id].label}", which DEPTH.md does not key (the page never invents a room, rooms.md §8.1)`);
    if (!missing.length && !extra.length && ids.join() !== rooms.order.join()) warn(rooms.line, `the rooms are in another order than DEPTH.md's (${ids.join(", ")})`);
    for (const row of table) {
      const r = rooms.rooms[roomId(row.room)];
      if (!r) continue;
      try {
        const f = parseFloor(row.floor ?? "");
        const want = f.floors.length ? f.floors : f.outside ? ["outside"] : [];
        if (!f.every && !same(want, r.floors)) warn(r.line, `"${r.label}" is on ${r.floors.join(", ")} on the page and ${row.floor} in DEPTH.md`);
      } catch {
        warn(r.line, `DEPTH.md's floor for "${row.room}" ("${row.floor}") cannot be read`);
      }
      const starts = tableStarts(row.starts);
      if (starts && starts !== r.starts) warn(r.line, `"${r.label}" starts ${r.starts} on the page and "${row.starts}" in DEPTH.md`);
      if (row.leads != null) {
        try {
          const want = parseLeads(row.leads.replace(/\bEvery floor\b/g, "every floor")).map(leadKey);
          const got = r.leads.map(leadKey);
          if (!same(want, got)) warn(r.line, `"${r.label}" leads to ${got.join("; ") || "nowhere"} on the page and ${want.join("; ") || "nowhere"} in DEPTH.md`);
        } catch {
          warn(r.line, `DEPTH.md's Leads to for "${row.room}" cannot be read`);
        }
      }
    }
    for (const p of rooms.people ?? []) {
      const row = table.find((r) => roomId(r.room) === p.at.split("@")[0]);
      // any name the story gives them: their first name on the page, or a name on their card ("the fitter" is Evangeline)
      const first = String(p.name ?? p.id).replace(/^(Mr|Mrs|Ms|Dr|Doctor|Dame|Sir)\.?\s+/i, "").split(/\s+/)[0];
      const card = names[p.id] ?? Object.values(names).find((list) => list.includes(p.name)) ?? [];
      const any = [first, ...card].map((n) => n.replace(/^the\s+/i, ""));
      const said = (n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(row.who ?? "");
      if (row && !any.some(said)) warn(null, `${p.name ?? p.id} starts in "${row.room}" on the page, but DEPTH.md's Who is there for it does not name them`);
    }
  }

  if (place) {
    if (place.round && place.round !== rooms.round) warn(rooms.line, `the page's round is ${rooms.round}; the Place piece says "${place.first}"`);
    if (place.noMagic && rooms.placeRule?.magic !== "none") warn(rooms.line, "the Place piece says no magic works here; the page's head needs \"magic: none, <why>\"");
    if (!place.noMagic && rooms.placeRule?.magic === "none") warn(rooms.line, "the page says no magic works here; the Place piece does not");
    const byId = new Map(place.rooms.map((r) => [r.id, r]));
    for (const r of page) {
      const p = byId.get(r.id);
      if (!p) {
        warn(r.line, `the Place piece has no line for "${r.label}"`);
        continue;
      }
      const hidden = new Map(p.hidden.map((h) => [h.id, h]));
      for (const x of r.hidden) {
        const h = hidden.get(x.id);
        if (!h) {
          warn(r.line, `"${x.name}" is hidden in "${r.label}" on the page, but not in the Place piece`);
          continue;
        }
        if (h.dc != null && x.dc !== h.dc) warn(r.line, `"${x.name}": the page's Perception DC is ${x.dc ?? "none"}, the Place piece's ${h.dc}`);
        if (h.knows !== (x.knows.length > 0)) warn(r.line, `"${x.name}": ${h.knows ? "the Place piece has a Knows the page does not" : "the page has a knows: the Place piece does not"}`);
        if (h.thorough !== x.thorough) warn(r.line, `"${x.name}": ${h.thorough ? "the Place piece finds it only by a thorough search" : "the page says thorough, the Place piece does not"}`);
        if (h.stealth !== (x.stealthDc != null)) warn(r.line, `"${x.name}": the Place piece ${h.stealth ? "finds it by a Stealth DC" : "gives no Stealth DC"}, the page ${x.stealthDc != null ? "a stealth DC" : "none"}`);
      }
      for (const h of p.hidden) if (!r.hidden.some((x) => x.id === h.id)) warn(r.line, `the Place piece hides "${h.name}" in "${r.label}", which the page does not`);
      if (!!p.investigate !== !!r.investigate) warn(r.line, `"${r.label}": ${p.investigate ? "the Place piece has an Investigate the page does not" : "the page has an investigate: the Place piece does not"}`);
      else if (p.investigate) {
        if (!p.investigate.found) warn(r.line, `the Place piece's Investigate names "${p.investigate.name}", which is no Check of the card`);
        if (p.investigate.id !== r.investigate.id) warn(r.line, `"${r.label}" investigates "${r.investigate.name}" on the page and "${p.investigate.name}" in the Place piece`);
        const byCheck = Object.fromEntries((p.investigate.ways ?? []).flatMap((d) => d.skills.map((s) => [slugify(s), d.dc])));
        const byPage = r.investigate.dcBySkill ?? Object.fromEntries(r.investigate.skills.map((s) => [s, r.investigate.dc]));
        for (const [skill, dc] of Object.entries(byCheck)) if (byPage[skill] != null && dc != null && byPage[skill] !== dc) warn(r.line, `"${r.investigate.name}": the page's DC for ${skill} is ${byPage[skill]}, the Check's ${dc}`);
        if (Object.keys(byCheck).length < 2 && p.investigate.dc != null && p.investigate.dc !== r.investigate.dc) warn(r.line, `"${r.investigate.name}": the page's DC is ${r.investigate.dc}, the Check's ${p.investigate.dc}`);
        if (p.investigate.skills.length && !same(p.investigate.skills, r.investigate.skills)) warn(r.line, `"${r.investigate.name}": the page's skills are ${r.investigate.skills.join(", ")}, the Check's ${p.investigate.skills.join(", ")}`);
      }
      const magic = r.magic ? { hidden: !!r.magic.hidden } : null;
      if (JSON.stringify(magic) !== JSON.stringify(p.magic)) warn(r.line, `"${r.label}": the magic on the page and in the Place piece differ`);
      if (!!p.environment !== !!r.environment) warn(r.line, `"${r.label}": ${p.environment ? "the Place piece reads an environment the page does not" : "the page reads an environment the Place piece does not"}`);
      const names = r.notice.map((n) => plain(n.name ?? n.who).toLowerCase());
      for (const n of p.notice) if (!names.some((x) => x.includes(n.toLowerCase()) || n.toLowerCase().includes(x))) warn(r.line, `the Place piece has ${n} noticing in "${r.label}", which the page does not`);
      if (p.notice.length < r.notice.length) warn(r.line, `"${r.label}" has ${r.notice.length} noticing on the page and ${p.notice.length} in the Place piece`);
      if (p.crowd !== r.crowd) warn(r.line, `"${r.label}": ${p.crowd ? "the Place piece has a crowd the page does not" : "the page has a crowd the Place piece does not"}`);
    }
  }
  return out;
}

/** Every name each person or thing goes by, from the story's cards (story/ledger/cards.md): { id: [names] }. */
export function cardNames(cardsText) {
  const out = {};
  let id = null;
  for (const line of String(cardsText ?? "").replace(/\r\n/g, "\n").split("\n")) {
    const h = /^## ([a-z0-9-]+) · /.exec(line);
    if (h) id = h[1];
    const n = /^names:\s*(.+)$/.exec(line);
    if (id && n) out[id] = n[1].split("|").map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

/** R2 over a whole Book: each scene with rooms, against its section of DEPTH.md's text. Findings carry their file. */
export function r2Book(books, depthText, { cards = "" } = {}) {
  const names = cardNames(cards);
  const sections = depthText ? depthSections(depthText) : [];
  const out = [];
  for (const book of books) {
    for (const scene of book.scenes ?? []) {
      if (!scene.rooms) continue;
      const file = book.files?.scenes?.[scene.id] ?? `${scene.id}.md`;
      const id = sectionIdOf(scene.id);
      const sec = sections.find((s) => s.id === id);
      if (!sec) {
        out.push({ level: "warn", file, line: scene.rooms.line, message: `R2: no section ${id ?? "for this page"} in DEPTH.md to hold the page's rooms to` });
        continue;
      }
      for (const f of r2(scene.rooms, sec.text, { people: scene.people, section: id, names })) out.push({ ...f, file });
    }
  }
  return out;
}
