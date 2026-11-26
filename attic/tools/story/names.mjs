// What each thing in canon is called (design/linked-story.md, D098): the `names:` line in a world file's head.
//
// The engine that links words to things (module core/story-links.mjs) knows an entity by its title and by the names its
// file lists. This tool is the one writer of that line, and the one place that suggests names for a new entity, from
// what is already known about it: its title, the NPC file that points at it, the GM Book cast that stands for it.
//
//   node tools/story/story.mjs names                 every entity with its names, and any name two things share
//   node tools/story/story.mjs names suggest <id>    names a new entity could go by (not written)
//   node tools/story/story.mjs names set <id> "A, B, -C"   write the line (a leading minus takes a default away)
//   node tools/story/story.mjs names seed            write a first `names:` line for every entity that has none
//
// Text functions are pure (string in, string out); a no-op leaves a file byte for byte as it was, and the file keeps its
// own line endings.
import fs from "node:fs";
import path from "node:path";

import { ROOT, loadModel } from "./lib.mjs";
import { writeFileAtomic } from "../scene-edits/store.mjs";
import { buildNameIndex, defaultNames, entityNames, parseNames } from "../../module/blank-inheritance/scripts/core/story-links.mjs";
import { parseCast } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const HONORIFIC = /^(?:Mama|Mrs?\.?|Mister|Madame|Mme\.?|Dr\.?|Doctor|Captain|Inspector|Lieutenant|Sergeant|Proctor|Section Officer|Deputy Director|Commander)\s+/;
const NOT_A_NAME = new Set(["The", "Jr", "Sr", "Mr", "Mrs", "Dr"]);

/**
 * Names the story uses for things that their titles do not give, found by reading how the story actually talks
 * (2026-10-31). Only entities whose usual name differs from their title need a line here; `-x` takes a default away.
 * The seed is written once, by `names seed`; after that the files are the record and Ingram or Claude edit them there.
 */
/** Names the suggestions would add that are better left to the thing they also name. */
const SKIP = Object.freeze({ "chieko-hanabusa": ["Hanabusa"], baldwin: ["William"] });

export const SEED = Object.freeze({
  party: ["the party", "the players", "the six"],
  "section-officer": ["Vetch", "Section Officer Vetch", "Section Officer"],
  shucks: ["Shucks", "Mordant", "Doctor Mordant", "Doctor Shucks Mordant", "Dr. Mordant"],
  "deputy-director": ["Takamine", "Seiichi Takamine", "Deputy Director", "Deputy Director Takamine"],
  "comms-officer": ["Wren", "Wren Ashida", "Comms Officer"],
  "hulda-brack": ["Hulda", "Brack"],
  "transparency-advocate": ["Transparency Advocate", "Satoru"],
  "the-young-one": ["Young One"],
  "the-fixer": ["Fixer"],
  "the-soldier": ["Soldier"],
  commander: ["Commander"],
  caretaker: ["Caretaker"],
  mayor: ["the mayor", "Mayor"],
  directorate: ["Directorate"],
  watcher: ["Watcher", "the swarm", "the Watcher's Children", "the Children"],
  mitflits: ["mitflits", "mitflit", "Mitflits", "Mitflit"],
  "mitflit-home-world": ["mitflit home world"],
  founders: ["the founders", "founders"],
  "generation-ship": ["generation ship"],
  "search-ship": ["search ship"],
  lens: ["the lens", "treated lens", "treated lenses", "lens", "lenses"],
  sap: ["SAP"],
  "exotic-matter": ["exotic matter"],
  frames: ["frames", "Frame"],
  glamour: ["glamour", "glamoured"],
  rift: ["the rift"],
  "kurose-police": ["Kurose Police"],
  "hanko-men": ["Hanko Men"],
  "brass-choir": ["Brass Choir"],
  "rust-saints": ["Rust Saints"],
  "salt-dogs": ["Salt Dogs"],
  "night-regulars": ["the regulars"],
  era: ["-the age", "the era"],
});

const norm = (s) => String(s).replace(/\s+/g, " ").trim();
const stripHonorific = (name) => norm(name).replace(HONORIFIC, "");

/** Everything the repo already knows about what each entity is called: NPC files and the GM Book cast, by entity id. */
export function knownNames(model, root = ROOT) {
  const out = new Map();
  const note = (entity, name, whole) => {
    if (!entity || !name || name === "null") return;
    if (!out.has(entity)) out.set(entity, []);
    out.get(entity).push({ name: norm(name), whole });
  };
  const npcs = new Map();
  const dir = path.join(root, "data/npcs");
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      let j = null;
      try { j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
      const [entity, stem] = String(j.canon || "").split(".");
      if (!entity) continue;
      npcs.set(j.id, entity);
      // A person inside a group entity (night-regulars.kazue) is named by their full name only; a person who is the entity is named by every part.
      note(entity, j.name, !stem);
    }
  }
  const castFile = path.join(root, "canon/book/cast.md");
  if (fs.existsSync(castFile)) {
    try {
      for (const c of parseCast(fs.readFileSync(castFile, "utf8"), { file: "cast.md" })) {
        const entity = npcs.get(c.npc);
        if (!entity) continue;
        note(entity, c.name, true);
        note(entity, c.short, true);
      }
    } catch { /* the Book's own build reports a cast it cannot read */ }
  }
  return out;
}

/** Words that say what someone does, not what they are called: never taken as a name on their own. */
const ROLE_WORDS = new Set(["Officer", "Director", "Deputy", "Advocate", "Commander", "Caretaker", "Mayor", "Chief", "Warden", "Clerk", "Manager", "Supervisor", "Section", "Transparency", "Comms", "Instructor", "Teacher", "Owner", "Maker", "Young", "One", "Captain", "Doctor"]);
/** A real name: not a role ("The clerk"), and nothing that would break a comma-separated line. */
const personal = (name) => /^\p{Lu}/u.test(name) && !/^The /.test(name) && !/[,|:]/.test(name);
/** The capitalised words of a name worth linking on their own: at least four letters, and not the name of a job. */
const partsOf = (name) => stripHonorific(name).split(" ").filter((t) => /^\p{Lu}[\p{L}'’-]{3,}$/u.test(t) && !NOT_A_NAME.has(t) && !ROLE_WORDS.has(t));

/** Names a new entity could go by, from its title and what is known about it. Not written; the title itself is implicit. */
export function suggestNames(entity, known = []) {
  const base = new Set(entityNames({ title: entity.title }));
  const out = [];
  const add = (n) => { n = norm(n); if (n && !base.has(n) && !out.includes(n)) out.push(n); };
  const named = entity.kind === "person" || entity.kind === "group";
  if (!named) return out;
  // Whole names: the title when it is a name, then every personal name the repo already attaches to this entity.
  const wholes = [...(entity.kind === "person" && personal(entity.title) ? [entity.title] : []), ...known.filter((k) => personal(k.name)).map((k) => k.name)];
  for (const w of wholes) {
    const bare = stripHonorific(w);
    add(bare);
    // A person is also called by a part of their name; a group's members are called by their full names only.
    const parts = partsOf(w);
    if (entity.kind === "person" && bare.includes(" ") && parts.length >= 2) { add(parts[0]); add(parts.at(-1)); }
  }
  return out;
}

// ---- the file --------------------------------------------------------------------------------------------------

const eolOf = (raw) => (raw.includes("\r\n") ? "\r\n" : "\n");

/** The `names:` line a list makes ("names: A, B, -C"), or null for an empty list. */
export const namesLine = (list) => (list.length ? `names: ${list.join(", ")}` : null);

/**
 * `raw` with the head's `names:` line set to `list` (added after `kind:` if there is none, removed if the list is empty).
 * Only that line changes.
 */
export function setNamesLine(raw, list) {
  const eol = eolOf(raw);
  const lines = raw.split(/\r?\n/);
  const firstFact = lines.findIndex((l) => l.startsWith("## "));
  const headEnd = firstFact < 0 ? lines.length : firstFact;
  const at = lines.slice(0, headEnd).findIndex((l) => /^names: /.test(l));
  const line = namesLine(list);
  if (at >= 0) {
    if (line === null) lines.splice(at, 1);
    else lines[at] = line;
  } else if (line !== null) {
    const kind = lines.slice(0, headEnd).findIndex((l) => /^kind: /.test(l));
    lines.splice(kind >= 0 ? kind + 1 : 1, 0, line);
  }
  return lines.join(eol);
}

/** The names a file lists now (without the title), as written: ["Vetch", "-Section Officer"]. */
export function readNamesLine(raw) {
  const head = raw.replace(/\r\n/g, "\n").split(/^## /m)[0];
  const m = head.match(/^names: (.+)$/m);
  if (!m) return [];
  return m[1].split(",").map((s) => s.trim()).filter(Boolean);
}

export function writeNames(root, entityId, list) {
  const file = path.join(root, "canon/world", `${entityId}.md`);
  if (!fs.existsSync(file)) throw new Error(`no canon/world/${entityId}.md`);
  const before = fs.readFileSync(file, "utf8");
  const after = setNamesLine(before, list);
  if (after !== before) writeFileAtomic(file, after);
  return after !== before;
}

/**
 * A first `names:` line for every entity that has none: what the repo already knows, then the seed. A name two entities
 * would share is left out of both and reported, because a clash is a decision for a person, not a default.
 */
export function seedPlan(model, root = ROOT) {
  const known = knownNames(model, root);
  const plan = new Map();
  for (const e of model.world) {
    if ((e.names || []).length || (e.dropNames || []).length) continue;
    const list = suggestNames(e, known.get(e.id) || []).filter((n) => !(SKIP[e.id] || []).includes(n));
    for (const s of SEED[e.id] || []) if (!list.includes(s)) list.push(s);
    plan.set(e.id, list);
  }
  // Clashes: the same name (as the engine reads it) in two lists, or a list name equal to another entity's title.
  const owner = new Map();
  const key = (n) => (/^\p{Ll}/u.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n);
  for (const e of model.world) for (const n of defaultNames(e.title)) owner.set(key(n), new Set([e.id]));
  for (const [id, list] of plan) for (const n of list.filter((x) => !x.startsWith("-"))) {
    const k = key(n);
    if (!owner.has(k)) owner.set(k, new Set());
    owner.get(k).add(id);
  }
  const clashes = [];
  for (const [k, ids] of owner) if (ids.size > 1) clashes.push({ name: k, entities: [...ids] });
  for (const c of clashes) for (const [id, list] of plan) if (c.entities.includes(id)) {
    // The entity whose title it is keeps it; every other list loses it.
    const titleOwner = model.world.find((w) => defaultNames(w.title).some((n) => key(n) === c.name));
    if (!titleOwner || titleOwner.id !== id) plan.set(id, list.filter((n) => key(n) !== c.name));
  }
  return { plan, clashes };
}

export function nameReport(model) {
  const index = buildNameIndex(model.world);
  const lines = [`${model.world.length} entities, ${index.size} names.`];
  if (index.clashes.length) lines.push("", "Shared by two things (each name belongs to one):", ...index.clashes.map((c) => `  ${c.name}: ${c.entities.join(", ")}`));
  lines.push("");
  for (const e of model.world) lines.push(`${e.id.padEnd(34)} ${entityNames(e).join(" · ")}`);
  return lines.join("\n");
}

export function runNames(model, args, root = ROOT) {
  const [sub, id, ...rest] = args;
  if (!sub) return nameReport(model);
  if (sub === "suggest") {
    const e = model.world.find((w) => w.id === id);
    if (!e) return `No canon/world/${id}.md.`;
    return suggestNames(e, knownNames(model, root).get(id) || []).join(", ") || "(nothing to add to the title)";
  }
  if (sub === "set") {
    const e = model.world.find((w) => w.id === id);
    if (!e) return `No canon/world/${id}.md.`;
    const { add, drop } = parseNames(rest.join(" "));
    const changed = writeNames(root, id, [...add, ...drop.map((d) => `-${d}`)]);
    return changed ? `Set names for ${id}.` : `${id} already has those names.`;
  }
  if (sub === "seed") {
    const { plan, clashes } = seedPlan(model, root);
    let n = 0;
    for (const [entity, list] of plan) if (list.length && writeNames(root, entity, list)) n++;
    return [`Wrote a names line for ${n} entities.`, ...clashes.map((c) => `  left out of the others: "${c.name}" (${c.entities.join(", ")})`)].join("\n");
  }
  return "names [suggest <id> | set <id> \"A, B, -C\" | seed]";
}
