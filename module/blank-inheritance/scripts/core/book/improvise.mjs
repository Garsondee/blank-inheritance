/**
 * Scenes made at the table, the pure half (design/improvised-scenes.md; D119, D120).
 *
 * The table goes somewhere nobody planned. The GM fills a short sheet in the Book and gets a real Book page: this writes
 * that page in the Book's own grammar (so it parses with core/book/parse.mjs and runs like any authored page), keeps it
 * as one immutable record for storage/ (the same doctrine as her edits: a deploy never overwrites storage/), and builds
 * the Book's "Made at the table" episode from the records. A second save of the same page is a second record; the newest
 * wins. Nothing here touches Foundry.
 */

import { hashSource, normalizeSource } from "./edits.mjs";
import { slugify } from "./parse.mjs";

export const IMPROV_EPISODE = "improvised";
export const IMPROV_PREFIX = "book-improv-";
const ID = /^book-improv-(improv-\d{8}-[a-z0-9-]+)-(\d{8}T\d{9})-([A-Za-z0-9]{4,12})$/;
const SCENE_ID = /^improv-\d{8}-[a-z0-9-]+$/;
const stamp = (iso) => iso.replace(/[-:.Z]/g, "").slice(0, 18);

/** The skills a check can name, and the lever kind each makes (a Look reads, a Talk persuades, anything else is a Do). */
export const SKILLS = Object.freeze([
  "Perception", "Acrobatics", "Arcana", "Athletics", "Computers", "Crafting", "Deception", "Diplomacy", "Intimidation",
  "Lore", "Medicine", "Mysticism", "Nature", "Occultism", "Performance", "Piloting", "Religion", "Society", "Stealth",
  "Survival", "Thievery"
]);
const LOOK = new Set(["perception", "arcana", "lore", "medicine", "mysticism", "nature", "occultism", "religion", "society", "computers"]);
const TALK = new Set(["deception", "diplomacy", "intimidation", "performance"]);

/** A new page's id: `improv-<yyyymmdd>-<slug of the title>`. */
export function improvSceneId(title, atIso) {
  const day = String(atIso ?? "").slice(0, 10).replace(/-/g, "");
  if (!/^\d{8}$/.test(day)) throw new Error(`an improvised page needs the time it was made (got ${JSON.stringify(atIso)})`);
  const slug = slugify(title).slice(0, 32).replace(/-+$/, "") || "scene";
  return `improv-${day}-${slug}`;
}

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/**
 * Where it happens, in words: what the sheet's "Where" became. `place` is
 * `{ kind: "location", id, name }`, `{ kind: "building", buildingId, describe, ... }` or `{ kind: "later" }`.
 */
export function placeWords(place) {
  if (!place || place.kind === "later") return "Somewhere not yet on the map: decide later.";
  if (place.kind === "location") return place.name ?? place.id;
  if (place.kind === "building") return place.describe ?? `A building on the map (${place.buildingId}).`;
  return "Somewhere not yet on the map: decide later.";
}

/**
 * The page, as Markdown in the Book's grammar. `sheet`: `{ title, place, cast: [cast ids], newPeople: [{ name, is }],
 * read, checks: [{ skill, dc, gets }], notes, backdrop }`; `id` from improvSceneId; `madeAt` the ISO time.
 */
export function improvPageText(sheet, { id, madeAt }) {
  const title = oneLine(sheet.title);
  if (!title) throw new Error("an improvised scene needs a title");
  if (!SCENE_ID.test(id)) throw new Error(`"${id}" is not an improvised page's id`);
  const newPeople = (sheet.newPeople ?? []).map((p) => ({ name: oneLine(p.name), is: oneLine(p.is) })).filter((p) => p.name);
  const people = newPeople.map((p) => ({ ...p, id: slugify(p.name) || "someone" }));
  const cast = [...new Set([...(sheet.cast ?? []).map((c) => slugify(c)).filter(Boolean)])];
  const lines = ["---", `id: ${id}`, `title: ${title}`, "shape: improvised", `where: ${oneLine(placeWords(sheet.place)).replace(/^-+/, "")}`];
  // A backdrop from the library (design/improv-kit.md) makes a scene of its own, found by this page's id; else an existing
  // scene's look can be borrowed by its brief.
  if (sheet.backdropId) lines.push(`backdrop: ${id}`);
  else if (sheet.backdrop) lines.push(`backdrop: ${oneLine(sheet.backdrop)}`);
  const castLine = [...cast, ...people.map((p) => p.id).filter((pid) => !cast.includes(pid))];
  if (castLine.length) lines.push(`cast: ${castLine.join(", ")}`);
  lines.push("---", "", `The point: Made at the table on ${String(madeAt).slice(0, 10)}, when the party went somewhere nobody planned.`);
  const read = String(sheet.read ?? "").split(/\n\s*\n/).map(oneLine).filter(Boolean);
  if (read.length) {
    lines.push("", "## Open");
    read.forEach((p, i) => { if (i) lines.push(""); lines.push(`> ${p}`); });
  }
  const checks = (sheet.checks ?? []).map((c) => ({ skill: oneLine(c.skill), dc: Number(c.dc), gets: oneLine(c.gets) })).filter((c) => c.skill && Number.isFinite(c.dc) && c.dc > 0);
  if (checks.length) {
    lines.push("", "## Levers");
    const used = new Set();
    for (const c of checks) {
      const ways = c.skill.split(/\s*(?:,|\bor\b|\/)\s*/i).map(oneLine).filter(Boolean);
      const first = slugify(ways[0] ?? "");
      const kind = LOOK.has(first) ? "Look" : TALK.has(first) ? "Talk" : "Do";
      let leverTitle = c.gets ? c.gets.split(/[.:;]/)[0].slice(0, 48).trim() : `${ways.join(" or ")} check`;
      let leverId = slugify(leverTitle) || "check";
      for (let n = 2; used.has(leverId); n++) leverId = `${slugify(leverTitle)}-${n}`;
      used.add(leverId);
      lines.push(`### ${kind} · ${leverTitle} {#${leverId}}`, `check: ${ways.join(" or ")} DC ${Math.round(c.dc)}`);
      if (c.gets) lines.push(`gets: ${c.gets}`, `success: ${c.gets}`);
      lines.push("fail: Nothing more, this time.");
    }
  }
  if (people.length) {
    lines.push("", "## People");
    for (const p of people) {
      lines.push(`### ${p.name} {#${p.id}}`);
      lines.push(`is: ${p.is || "Met at the table; who they are is decided in the debrief."}`);
    }
  }
  lines.push(
    "", "## Landings",
    "### It went well {#went-well}", "looks like: The party got what they came for.",
    "### It went badly {#went-badly}", "looks like: The party left with less than they came for, or with trouble behind them."
  );
  const notes = String(sheet.notes ?? "").split(/\n\s*\n/).map(oneLine).filter(Boolean);
  if (notes.length) lines.push("", "## Notes", ...notes.flatMap((n, i) => (i ? ["", n] : [n])));
  return lines.join("\n") + "\n";
}

/** One record of a page made at the table. `place` is what the sheet's Where became (see placeWords). */
export function makeImprovRecord({ sceneId, title, text, place = null, at, rand, by = null, backdropId = null }) {
  const body = normalizeSource(text);
  return {
    kind: "book-improv",
    version: 1,
    id: `${IMPROV_PREFIX}${sceneId}-${stamp(at)}-${rand}`,
    sceneId,
    title: oneLine(title),
    at,
    by,
    place: place ?? { kind: "later" },
    backdropId: backdropId ?? null,
    textHash: hashSource(body),
    text: body
  };
}

export const improvFilename = (record) => `${record.id}.json`;

/** A storage/ file name -> the record id it holds, or null when it is not one of these. */
export function improvIdFromFilename(name) {
  const id = String(name ?? "").replace(/\.json$/, "");
  return ID.test(id) ? id : null;
}

/** What is wrong with a record, as sentences; none when it can be used. */
export function validateImprovRecord(r) {
  const out = [];
  if (!r || r.kind !== "book-improv") return ["not a page made at the table"];
  if (r.version !== 1) out.push(`version ${r.version} (this reads 1)`);
  if (!ID.test(r.id ?? "")) out.push(`a bad id: ${r.id}`);
  if (!SCENE_ID.test(r.sceneId ?? "")) out.push(`a bad page id: ${r.sceneId}`);
  else if (!String(r.id).startsWith(`${IMPROV_PREFIX}${r.sceneId}-`)) out.push("the record's id does not name its page");
  if (typeof r.text !== "string" || !r.text.trim()) out.push("no page text");
  else if (hashSource(r.text) !== r.textHash) out.push("the text does not match its hash");
  if (!r.place || !["location", "building", "later"].includes(r.place.kind)) out.push("no place (location, building or later)");
  if (r.backdropId != null && !/^[a-z]+-[0-9]{2}$/.test(r.backdropId)) out.push(`a bad backdrop: ${r.backdropId}`);
  return out;
}

/** The newest record of each page, oldest page first (the order they were made at the table). */
export function latestImprov(records) {
  const byScene = new Map();
  for (const r of [...records].sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.id.localeCompare(b.id))) {
    const was = byScene.get(r.sceneId);
    byScene.set(r.sceneId, { first: was?.first ?? r.at, record: r });
  }
  return [...byScene.values()].sort((a, b) => String(a.first).localeCompare(String(b.first))).map((x) => x.record);
}

/**
 * The Book's "Made at the table" episode, from the records: `{ episode, scenes, cast, problems }`, in the shape
 * tools/book/build.mjs writes. `parse` is parsePage; `cast` is every episode's cast, so the pages can name anyone in it.
 */
export function improvEpisode(records, parse, { cast = [] } = {}) {
  const problems = [];
  const scenes = [];
  latestImprov(records.filter((r) => validateImprovRecord(r).length === 0)).forEach((r) => {
    try {
      const page = parse(r.text, { file: `${r.sceneId}.md`, order: scenes.length + 1 });
      if (page.id !== r.sceneId) throw new Error(`the page's id is ${page.id}, not ${r.sceneId}`);
      scenes.push({ ...page, kind: "improvised", file: `${r.sceneId}.md`, source: r.text, sourceHash: r.textHash, improv: { id: r.id, at: r.at, by: r.by, place: r.place, backdropId: r.backdropId ?? null } });
    } catch (err) {
      problems.push(`${r.title || r.sceneId}: ${err.message}`);
    }
  });
  const seen = new Set();
  const castAll = cast.filter((p) => p?.id && !seen.has(p.id) && seen.add(p.id));
  return {
    episode: { id: IMPROV_EPISODE, title: "Made at the table", number: null, kind: IMPROV_EPISODE, point: "Scenes the GM made at the table, when the party went somewhere nobody planned. The debrief turns each into canon.", threads: [], flags: [] },
    scenes,
    cast: castAll,
    problems
  };
}

/** The session log's line: "Improvised: The noodle cart, at a restaurant 120 m from the Paper Lantern." */
export function improvLogLine(record) {
  const where = placeWords(record.place).replace(/\.$/, "");
  const lower = record.place?.kind === "location" ? where : where.charAt(0).toLowerCase() + where.slice(1);
  return `Improvised: ${record.title}, ${record.place?.kind === "later" ? "at a place to decide later" : `at ${lower}`}.`;
}
