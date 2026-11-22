// Where the story happens (design/linked-story.md, D098, D099): the places a scene, a Book page or the plan's siting file
// sets somewhere, and the rule that each of them is a place in canon.
//
// A place is two things that share an id: `data/locations/<id>.json`, which the Location Editor owns (its outline on the
// map, its pins), and `canon/world/<id>.md`, kind: place, which holds what the story says about it. Before D099 only the
// first existed for most places the story used, so a scene could be set somewhere canon knew nothing about.
import fs from "node:fs";
import path from "node:path";

const rd = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

function walkMd(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walkMd(full, out);
    else if (name.endsWith(".md") && !name.startsWith("_")) out.push(full);
  }
  return out;
}

/**
 * Every location a scene, page or the siting file uses: Map(location id -> Set of who uses it). Only ids that are
 * location files count (a siting note that names no place is not a place). `scenes` may be the model's canon scenes.
 */
export function usedLocations(root, { scenes = null } = {}) {
  const used = new Map();
  const locDir = path.join(root, "data/locations");
  const exists = (id) => id && fs.existsSync(path.join(locDir, `${id}.json`));
  const note = (id, by) => { if (exists(id)) (used.get(id) || used.set(id, new Set()).get(id)).add(by); };
  const list = scenes || (fs.existsSync(path.join(root, "canon/scenes")) ? fs.readdirSync(path.join(root, "canon/scenes")).filter((f) => f.endsWith(".json")).map((f) => { try { return { id: f.replace(/\.json$/, ""), json: JSON.parse(rd(path.join(root, "canon/scenes", f))) }; } catch { return null; } }).filter(Boolean) : []);
  for (const s of list) note(s.json?.intro?.position?.locationRef, `scene:${s.id}`);
  for (const file of walkMd(path.join(root, "canon/book"))) {
    const m = rd(file).split("\n---")[0].match(/^place: (.+)$/m);
    if (m) note(m[1].trim(), `page:${path.basename(file, ".md")}`);
  }
  try {
    const set = JSON.parse(rd(path.join(root, "data/campaign/scene-set.json")));
    for (const sc of set.scenes || []) note(sc.locationRef || sc.location?.locationRef, `siting:${sc.id}`);
  } catch { /* no siting file */ }
  return used;
}

/** Each location the story uses must be a place in canon (a world file of the same id, kind: place). */
export function checkPlaces(model) {
  if (!model.root || !fs.existsSync(path.join(model.root, "data/locations"))) return [];
  const problems = [];
  const places = new Set((model.world || []).filter((e) => e.kind === "place").map((e) => e.id));
  for (const [id, by] of usedLocations(model.root, { scenes: model.scenes })) {
    if (!places.has(id)) problems.push({ level: "error", where: `data/locations/${id}.json`, message: `the story sets ${[...by].slice(0, 3).join(", ")} here, but canon has no place for it: add canon/world/${id}.md (kind: place) with what the story says about it (\`story import\` / /register-location)` });
  }
  return problems;
}
