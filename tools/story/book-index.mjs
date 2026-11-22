// The GM Book as something the story's web can see (design/linked-story.md, D098).
//
// canon/book holds the pages the GM plays from; until now the story tools never read them, so the question "where does
// Vetch stand?" had no answer anywhere. This reads every page with the Book's own parser, so it can never disagree with
// what the module plays, and returns what the web needs: which cast stand on which page, where it is set, which of the
// Book's own threads it touches, and the page's words (to find the names in).
import fs from "node:fs";
import path from "node:path";

import { parseCast, parseEpisode, parsePage } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const read = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n?/, "");

/** data/npcs/<id>.json's `canon` field: the entity (and, inside a group, the person) a NPC file stands for. */
function npcCanon(root) {
  const out = new Map();
  const dir = path.join(root, "data/npcs");
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      if (j.canon) out.set(j.id, String(j.canon));
    } catch { /* a NPC file that does not parse is reported by its own tests */ }
  }
  return out;
}

/** Where each scene is set: the canon scene's own position, else the plan's siting file (matched by the scene's art or brief). */
function sceneLocations(root) {
  const out = new Map();
  try {
    for (const sc of JSON.parse(read(path.join(root, "data/campaign/scene-set.json"))).scenes || []) {
      const id = sc.locationRef || sc.location?.locationRef;
      for (const key of [sc.briefRef, sc.art]) if (id && key && !out.has(key)) out.set(key, id);
    }
  } catch { /* no siting file */ }
  const dir = path.join(root, "canon/scenes");
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      try { const id = JSON.parse(read(path.join(dir, f))).intro?.position?.locationRef; if (id) out.set(f.replace(/.json$/, ""), id); } catch { /* reported by the story check */ }
    }
  }
  return out;
}

/**
 * { cast: [{ id, name, npc, entity }], episodes: [{ id, title, point, threads: [{ id, title, ask }] }], pages: [...] }
 * `entity` is the canon entity a cast person stands for: their NPC file's `canon`, else the entity their name belongs to (`resolve`).
 */
export function bookIndex(root, { entityIds = null, resolve = null } = {}) {
  const dir = path.join(root, "canon/book");
  const out = { cast: [], episodes: [], pages: [], problems: [] };
  if (!fs.existsSync(path.join(dir, "cast.md"))) return out;
  const canon = npcCanon(root);
  try {
    for (const c of parseCast(read(path.join(dir, "cast.md")), { file: "cast.md" })) {
      let [entity] = String(canon.get(c.npc) || "").split(".");
      // A cast person whose NPC file is missing or points at nothing is found by name instead (the names every entity goes by).
      if (!entity || (entityIds && !entityIds.has(entity))) {
        const same = [c.npc, c.id].find((x) => x && entityIds?.has(x));
        entity = same || (resolve && (resolve(c.name) || resolve(c.short || ""))) || null;
      }
      out.cast.push({ id: c.id, name: c.name, short: c.short || null, npc: c.npc || null, entity, is: c.is || null, knows: c.knows || null });
    }
  } catch (e) { out.problems.push(`cast.md: ${e.message}`); }
  const castEntity = new Map(out.cast.map((c) => [c.id, c.entity]));
  const locationOf = sceneLocations(root);
  let episodes = ["c1e1", "c1e2", "haunts"];
  try { episodes = JSON.parse(read(path.join(dir, "index.json"))).episodes || episodes; } catch { /* the default order */ }
  for (const ep of episodes) {
    const epDir = path.join(dir, ep);
    if (!fs.existsSync(epDir)) continue;
    const files = fs.readdirSync(epDir).filter((f) => f.endsWith(".md")).sort();
    let epMeta = { id: ep, title: ep, point: null, threads: [] };
    if (files.includes("_episode.md")) {
      try {
        const e = parseEpisode(read(path.join(epDir, "_episode.md")), { file: `${ep}/_episode.md` });
        epMeta = { id: e.id || ep, title: e.title || ep, point: e.point || null, threads: (e.threads || []).map((t) => ({ id: t.id, title: t.title, ask: t.ask || null })) };
      } catch (e) { out.problems.push(`${ep}/_episode.md: ${e.message}`); }
    }
    out.episodes.push(epMeta);
    for (const f of files.filter((x) => !x.startsWith("_"))) {
      const text = read(path.join(epDir, f));
      try {
        const p = parsePage(text, { file: `${ep}/${f}` });
        out.pages.push({
          id: p.id, title: p.title, episode: epMeta.id, folder: ep, file: `canon/book/${ep}/${f}`, status: p.status || null,
          kind: /^kind:\s*haunt/m.test(text.split("\n---")[0]) ? "haunt" : "scene",
          where: p.where || null, when: p.when || null, point: p.point || null, minutes: p.minutes || null, backdrop: p.backdrop || null,
          cast: p.cast || [], castEntities: [...new Set((p.cast || []).map((id) => castEntity.get(id)).filter(Boolean))],
          threads: (p.threads || []).map((t) => t.id), place: p.place || locationOf.get(p.backdrop) || null, text: body(text),
        });
      } catch (e) { out.problems.push(`${ep}/${f}: ${e.message}`); }
    }
  }
  return out;
}
