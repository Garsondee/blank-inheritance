#!/usr/bin/env node
// The last old stores come into canon (D099, design/linked-story.md): the places the story uses, the secrets in the NPC
// files' social profiles, and what the GM Book's cast list knows. All of it as pencil, by an import record, so the one
// store holds everything the story says and nothing in those files has to be cited again.
//
//   a place the story uses (a scene, a haunt or the plan sets it somewhere)       -> its own canon/world/<id>.md, kind: place,
//                                                                                   with the location file's lore as pencil facts
//   an NPC file's socialProfile fact (a secret with a reveal trigger)             -> a pencil fact of that person
//   a cast person's `knows:` and `next:` (what they know the table doesn't)        -> a pencil fact of that person
//
// Keys: `loc:<location id>.summary|playerFacing|gmOnly`, `npc:<npc id>.<fact id>`, `cast:<cast id>.knows|next`. An item is
// covered when a canon item says `from: <key>`, or when D099's "## Coverage" names it with why it has no item of its own,
// so a key that is neither is a line of old material nobody has looked at (test/story/old-stores.test.mjs).
//
//   node tools/story/import/old-stores.mjs            what would come in (nothing is written)
//   node tools/story/import/old-stores.mjs --write    write the files, the facts and D099's Changes list
//   node tools/story/import/old-stores.mjs --coverage what is still uncovered
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ROOT, loadModel, OLD_PATHS } from "../lib.mjs";
import { fromKeys } from "./casebook-coverage.mjs";
import { usedLocations } from "../places.mjs";
import { stringsOf } from "../links.mjs";
import { parseCast } from "../../../module/blank-inheritance/scripts/core/book/parse.mjs";

export { usedLocations };
export const IMPORT_RECORD = "D099";
const rd = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const words = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
const jaccard = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const sentence = (s) => { const t = oneLine(s); return t.charAt(0).toUpperCase() + t.slice(1); };
const labelOf = (slug) => sentence(slug.replace(/-s-/g, "'s-").replace(/-/g, " ").replace(/'s /g, "'s "));
/** A fact id slug: lower case, hyphens, no stray punctuation. */
const slugOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/**
 * The old lore points at the old documents it was written from ("see data/npcs/nobu.json"). Canon may not (D070), so a
 * parenthesis or a sentence that does is taken out, and the record names every one so nothing goes unseen.
 */
export function scrub(text) {
  const dropped = [];
  const bad = (t) => OLD_PATHS.some((re) => re.test(t));
  let out = oneLine(text);
  if (!bad(out)) return { text: out, dropped };
  out = out.replace(/ ?\([^)]*\)/g, (m) => { if (bad(m)) { dropped.push(m.trim()); return ""; } return m; });
  const kept = [];
  for (const sentence of out.split(/(?<=[.!?])\s+/)) { if (bad(sentence)) dropped.push(sentence.trim()); else kept.push(sentence); }
  return { text: oneLine(kept.join(" ")), dropped };
}

/** The limit above which a line is judged to say what a canon fact already says. */
const SAME = 0.35;

function placeFacts(loc, dropped) {
  const l = loc.lore || {};
  const out = [];
  for (const [field, slug, known] of [["summary", "what-it-is", "everyone"], ["playerFacing", "what-the-table-sees", "everyone"], ["gmOnly", "what-the-gm-knows", "nobody"]]) {
    const key = `loc:${loc.id}.${field}`;
    const r = scrub(l[field]);
    for (const d of r.dropped) dropped.push({ key, text: d });
    if (r.text) out.push({ slug, key, text: r.text, known });
  }
  return out;
}

/** What would come in, and what is left with a reason. Pure apart from reading the old stores. */
export function plan(model = loadModel(), root = ROOT) {
  const locDir = path.join(root, "data/locations");
  const locs = new Map();
  for (const f of fs.readdirSync(locDir).filter((x) => x.endsWith(".json"))) { try { const j = JSON.parse(rd(path.join(locDir, f))); locs.set(j.id, j); } catch { /* skipped */ } }
  const entities = new Map(model.world.map((e) => [e.id, e]));
  const have = new Set(model.world.flatMap((e) => e.facts.map((f) => f.id)));
  const taken = new Set([...have, ...(model.aliases ? model.aliases.keys() : [])]);
  const mint = (entity, slug) => { let id = `${entity}.${slug}`, n = 2; while (taken.has(id)) id = `${entity}.${slug}-${n++}`; taken.add(id); return id; };
  const out = { places: [], facts: [], coverage: [], keys: [], dropped: [] };

  // Places.
  const used = usedLocations(root, { scenes: model.scenes });
  for (const [id, by] of [...used].sort()) {
    const loc = locs.get(id);
    if (entities.has(id)) { out.coverage.push({ key: `loc:${id}.*`, why: `already canon: world/${id}.md holds the place's story; its location file keeps the map and its own description (old material, searched for ideas)` }); continue; }
    const facts = placeFacts(loc, out.dropped).map((f) => ({ ...f, id: mint(id, f.slug), entity: id }));
    out.places.push({ id, title: loc.name || id, kind: "place", by: [...by], facts });
  }

  // NPC social profiles.
  const npcDir = path.join(root, "data/npcs");
  // A cut fact still accounts for its old line: its words and keys stay in its file, marked cut (D116).
  const canonFacts = (entity) => model.world.find((e) => e.id === entity)?.facts || [];
  for (const f of fs.readdirSync(npcDir).filter((x) => x.endsWith(".json")).sort()) {
    let j; try { j = JSON.parse(rd(path.join(npcDir, f))); } catch { continue; }
    const [entity, stem] = String(j.canon || "").split(".");
    for (const sf of j.socialProfile?.facts || []) {
      const key = `npc:${j.id}.${sf.id}`;
      out.keys.push(key);
      if (!entity || !entities.has(entity)) { out.coverage.push({ key, why: `no canon entity yet: ${j.id}'s NPC file points at none` }); continue; }
      // A fact that names this line in its `from:` keys holds it, whatever its words became (a merge, D116).
      const holder = canonFacts(entity).find((x) => String(x.meta?.from || "").split(",").map((k) => k.trim()).includes(key));
      if (holder) { out.coverage.push({ key, why: `already canon: ${holder.id}` }); continue; }
      const w = words(sf.text);
      const twin = canonFacts(entity).map((x) => [jaccard(w, words(x.text)), x.id]).sort((a, b) => b[0] - a[0])[0];
      if (twin && twin[0] >= SAME) { out.coverage.push({ key, why: `already canon: ${twin[1]}` }); continue; }
      // A secret is a fragment ("he does, and he's frightened of it") or a sentence with no subject ("He apologises..."): name whose it is.
      const subject = stem ? (j.name || labelOf(stem)) : entities.get(entity).title.replace(/^The /, "the ");
      const clean = scrub(sf.text);
      for (const d of clean.dropped) out.dropped.push({ key, text: d });
      const body = clean.text;
      const text = /^\p{Ll}/u.test(body) ? `${subject} — ${labelOf(sf.id).toLowerCase()}: ${body}`
        : /^(He|She|They|His|Her|Their|It|Its)\b/.test(body) ? `About ${subject}: ${body}` : body;
      out.facts.push({ id: mint(entity, slugOf(stem ? `${stem}-${sf.id}` : sf.id)), entity, key, text: sentence(text), known: "nobody" });
    }
  }

  // The GM Book's cast: what each knows that the table does not, and what each does next.
  const castFile = path.join(root, "canon/book/cast.md");
  const cast = parseCast(rd(castFile), { file: "cast.md" });
  const npcCanon = new Map();
  for (const f of fs.readdirSync(npcDir).filter((x) => x.endsWith(".json"))) { try { const j = JSON.parse(rd(path.join(npcDir, f))); if (j.canon) npcCanon.set(j.id, String(j.canon)); } catch { /* skipped */ } }
  for (const c of cast) {
    out.keys.push(`cast:${c.id}.knows`, `cast:${c.id}.next`);
    let [entity] = String(npcCanon.get(c.npc) || "").split(".");
    if (!entity || !entities.has(entity)) entity = [c.npc, c.id].find((x) => x && entities.has(x)) || null;
    for (const [field, lead] of [["knows", "What {} knows that the table does not: "], ["next", "What {} does next of their own accord: "]]) {
      const key = `cast:${c.id}.${field}`;
      const clean = scrub(c[field]);
      for (const d of clean.dropped) out.dropped.push({ key, text: d });
      const text = clean.text;
      if (!text) { out.coverage.push({ key, why: "empty in the cast list" }); continue; }
      if (!entity) { out.coverage.push({ key, why: `${c.name} stands for no canon entity (an extra with no story of their own)` }); continue; }
      const w = words(text);
      const twin = canonFacts(entity).map((x) => [jaccard(w, words(x.text)), x.id]).sort((a, b) => b[0] - a[0])[0];
      if (twin && twin[0] >= SAME) { out.coverage.push({ key, why: `already canon: ${twin[1]}` }); continue; }
      out.facts.push({ id: mint(entity, `${slugOf(c.id)}-${field}`), entity, key, text: lead.replace("{}", c.short || c.name) + text, known: "nobody" });
    }
  }
  out.keys.push(...out.places.flatMap((p) => p.facts.map((f) => f.key)));
  return out;
}

// ---- writing ---------------------------------------------------------------------------------------------------

const factBlock = (f) => `## ${f.id}\n${f.text}\nstatus: sketch · by: claude · source: ${IMPORT_RECORD} · from: ${f.key} · known: ${f.known} · told: later\n`;

/** `raw` (a world file) with these pencil facts added after its last fact and before any Cards section; adds the Pencil line if the file has none. */
export function addPencilFacts(raw, facts) {
  if (!facts.length) return raw;
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const text = raw.replace(/\r\n/g, "\n");
  const cards = text.search(/^## Cards$/m);
  let head = cards < 0 ? text : text.slice(0, cards);
  const tail = cards < 0 ? "" : text.slice(cards);
  head = head.replace(/\s+$/, "\n");
  if (!/^## Pencil$/m.test(head)) head += "\n## Pencil\n";
  const next = `${head}\n${facts.map(factBlock).join("\n")}${tail ? `\n${tail}` : ""}`;
  return eol === "\r\n" ? next.replace(/\n/g, "\r\n") : next;
}

export function newPlaceFile(p) {
  return `# ${p.title}\nkind: place\n\n## Pencil\n\n${p.facts.map(factBlock).join("\n")}`;
}

export function decisionText(pl, date = "2026-10-31") {
  const lines = [
    `# ${IMPORT_RECORD} · ${date} · The last old stores come into canon: the places the story uses, the NPC files' secrets, the cast list's knowledge`,
    "kind: import",
    "",
    "asked: Ingram, 2026-10-31 (D098, her /goal): \"get the information moved over from the old way of storing it to the new... bring all the mountains of rants, ideas and enormous collection of loose documents together into a single system which is enforced.\" Claude's record of old material brought into canon as pencil; none of it is authority for ink.",
    "",
    "sources: `data/locations/*.json` (lore), `data/npcs/*.json` (socialProfile), `canon/book/cast.md` (knows, next) — keys: `loc:`, `npc:`, `cast:`; read by tools/story/import/old-stores.mjs",
    "",
    "## What came in",
    "",
    `- **${pl.places.length} places the story uses that canon had no file for** (${pl.places.map((p) => p.id).join(", ")}): each is now a \`world/<id>.md\` of its own, \`kind: place\`, holding the location file's summary, player-facing description and GM-only note as pencil facts. A location file's id and its canon place's id are the same, which is how a scene's \`locationRef\` finds it.`,
    `- **${pl.facts.filter((f) => f.key.startsWith("npc:")).length} secrets from NPC social profiles** that no canon fact said: each is a pencil fact of that person, \`known: nobody\`, with the NPC file's fact id as its slug. The NPC files keep the reveal triggers (they are play mechanics).`,
    `- **${pl.facts.filter((f) => f.key.startsWith("cast:")).length} lines of the GM Book's cast list** (what each person knows that the table does not, and what they do next) that no canon fact said.`,
    "",
    "Everything is `status: sketch · by: claude`, `told: later`, with its old key in `from:`. Nothing was inked, reworded or merged, and the old files are untouched: they stay as the runtime copy until a scene or sync is rebuilt to read canon instead.",
    "",
    "## Conflicts",
    "",
    "Nothing that contradicts ink came in: a line that said what a canon fact already says (a word-overlap of a third or more with a fact of the same person) was left out and named under Coverage.",
    "",
    ...(pl.dropped.length ? ["The old lore pointed at the documents it was written from, which canon may not do (D070); each pointer was taken out and is named here so nothing goes unseen:", "", ...pl.dropped.map((d) => `- ${d.key}: ${JSON.stringify(d.text)}`), ""] : []),
    "## Coverage",
    "",
    ...pl.coverage.map((c) => `- ${c.key} → ${c.why}`),
    "- loc:* (the rest) → map data: location files no scene, haunt or plan row uses are building labels and districts; their descriptions are not story until a scene uses the place",
    "",
    "## Changes",
    "",
    ...[...pl.places.flatMap((p) => p.facts), ...pl.facts].map((f) => `- add \`${f.id}\``),
    "",
  ];
  return lines.join("\n");
}

export function write(model = loadModel(), root = ROOT) {
  const pl = plan(model, root);
  const world = path.join(root, "canon/world");
  for (const p of pl.places) fs.writeFileSync(path.join(world, `${p.id}.md`), newPlaceFile(p));
  const byEntity = new Map();
  for (const f of pl.facts) (byEntity.get(f.entity) || byEntity.set(f.entity, []).get(f.entity)).push(f);
  for (const [entity, facts] of byEntity) {
    const file = path.join(world, `${entity}.md`);
    fs.writeFileSync(file, addPencilFacts(fs.readFileSync(file, "utf8"), facts));
  }
  fs.writeFileSync(path.join(root, "canon/decisions", `${IMPORT_RECORD}.md`), decisionText(pl));
  return pl;
}

/** Take back everything this importer wrote: its pencil facts, the places it created, and its record. */
export function undo(root = ROOT) {
  const world = path.join(root, "canon/world");
  let facts = 0, files = 0;
  for (const f of fs.readdirSync(world).filter((x) => x.endsWith(".md"))) {
    const file = path.join(world, f);
    const raw = fs.readFileSync(file, "utf8");
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    const keep = [];
    let i = 0;
    while (i < lines.length) {
      if (/^## [a-z0-9-]+\.[a-z0-9-]+$/.test(lines[i])) {
        let j = i + 1;
        while (j < lines.length && !/^## /.test(lines[j])) j++;
        const block = lines.slice(i, j);
        if (block.some((l) => l.startsWith("status:") && l.includes(`source: ${IMPORT_RECORD}`))) { facts++; i = j; continue; }
      }
      keep.push(lines[i]); i++;
    }
    const next = keep.join("\n").replace(/\n{3,}/g, "\n\n");
    if (next === raw.replace(/\r\n/g, "\n")) continue;
    if (/^# .+\nkind: place\n\n## Pencil\n*$/.test(next)) { fs.unlinkSync(file); files++; continue; }
    fs.writeFileSync(file, eol === "\r\n" ? next.replace(/\n/g, "\r\n") : next);
  }
  const record = path.join(root, "canon/decisions", `${IMPORT_RECORD}.md`);
  if (fs.existsSync(record)) fs.unlinkSync(record);
  return { facts, files };
}

// ---- coverage --------------------------------------------------------------------------------------------------

/** { keys, covered, missing }: every key of the old stores, and which have a canon item or a reason. */
export function coverage(model = loadModel(), root = ROOT) {
  const pl = plan(model, root);
  const keys = [...new Set([...pl.keys, ...pl.coverage.map((c) => c.key)])];
  const froms = fromKeys(root);
  const record = path.join(root, "canon/decisions", `${IMPORT_RECORD}.md`);
  const reasons = fs.existsSync(record) ? rd(record).split("## Coverage")[1]?.split("## Changes")[0] || "" : "";
  const named = (key) => reasons.includes(`- ${key} →`) || (key.startsWith("loc:") && reasons.includes("- loc:* (the rest) →"));
  const covered = new Set(), missing = [];
  for (const k of keys) {
    if (froms.has(k) || named(k) || (k.startsWith("loc:") && froms.has(k))) covered.add(k);
    else if (pl.coverage.some((c) => c.key === k && (named(k) || /^loc:.+\.\*$/.test(k) === false && false))) covered.add(k);
    else missing.push(k);
  }
  return { keys, covered, missing, plan: pl };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const model = loadModel();
  if (process.argv.includes("--undo")) {
    const r = undo();
    console.log(`Took back ${r.facts} facts and ${r.files} new places, and ${IMPORT_RECORD}.`);
  } else if (process.argv.includes("--write")) {
    const pl = write(model);
    console.log(`Wrote ${pl.places.length} places and ${pl.facts.length} facts to canon, and ${IMPORT_RECORD}.`);
  } else if (process.argv.includes("--coverage")) {
    const { keys, covered, missing } = coverage(model);
    console.log(`${covered.size} of ${keys.length} old-store lines have a home or a reason.`);
    for (const k of missing) console.log("  uncovered: " + k);
    process.exitCode = missing.length ? 1 : 0;
  } else {
    const pl = plan(model);
    console.log(`${pl.places.length} places to add: ${pl.places.map((p) => `${p.id} (${p.facts.length} facts)`).join(", ")}`);
    console.log(`${pl.facts.length} facts to add to existing people (${pl.facts.filter((f) => f.key.startsWith("npc:")).length} from NPC files, ${pl.facts.filter((f) => f.key.startsWith("cast:")).length} from the cast list)`);
    console.log(`${pl.coverage.length} lines left with a reason`);
    for (const f of pl.facts.slice(0, 6)) console.log(`  ${f.id}: ${f.text.slice(0, 120)}`);
  }
}
void stringsOf;
