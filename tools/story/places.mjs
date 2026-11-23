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

// A 2.0 scene (D152 to D155) is judged against the 2.0 place store, never canon/ (old material, D76). Its siting id
// begins with its DEPTH.md section (b1c1e1s2-ferry is B1.C1.E1.S2), and a record of reviews/plot-2.0/ledger/places.md must
// stand at that location (its map: line), cite the section in its meant: line, and be valid or off the map
// (2026-11-23: The Road In, the first 2.0 scene sited at real places).
export const PLACES_STORE = "reviews/plot-2.0/ledger/places.md";
const PLACED = new Set(["valid", "off the map"]);

/** The DEPTH.md section a 2.0 siting belongs to ("siting:b1c1e1s2-ferry" -> "B1.C1.E1.S2"), or null for anything else. */
export function sectionOfSiting(by) {
  const m = /^siting:b(\d+)c(\d+)e(\d+)s(\d+)(?:-|$)/i.exec(by || "");
  return m ? `B${m[1]}.C${m[2]}.E${m[3]}.S${m[4]}` : null;
}

/** The 2.0 store's records, as { id, map, meant, status }: only what this check needs. */
export function readStore(root) {
  const file = path.join(root, PLACES_STORE);
  if (!fs.existsSync(file)) return [];
  return rd(file).split(/^(?=## )/m).filter((b) => b.startsWith("## ")).map((b) => {
    const field = (k) => (b.match(new RegExp(`^${k}: (.*)$`, "m")) || [])[1]?.trim() || "";
    return { id: b.slice(3).split(" ")[0], map: field("map").split(/\s/)[0], meant: field("meant"), status: field("status") };
  });
}

/**
 * Each location the story uses must be a place: for a 2.0 scene, a record of the 2.0 store (above); for anything else, a
 * place in canon (a world file of the same id, kind: place).
 */
export function checkPlaces(model) {
  if (!model.root || !fs.existsSync(path.join(model.root, "data/locations"))) return [];
  const problems = [];
  const places = new Set((model.world || []).filter((e) => e.kind === "place").map((e) => e.id));
  let store = null;
  for (const [id, by] of usedLocations(model.root, { scenes: model.scenes })) {
    for (const b of by) {
      const section = sectionOfSiting(b);
      if (!section) continue;
      store ??= readStore(model.root);
      const cites = new RegExp(`\\b${section.replace(/\./g, "\\.")}(?!\\d)`);
      const here = store.filter((r) => r.map === id);
      if (here.some((r) => cites.test(r.meant) && PLACED.has(r.status))) continue;
      const why = !here.length ? `no record of ${PLACES_STORE} stands at ${id} (its map: line)`
        : !here.some((r) => cites.test(r.meant)) ? `${here.map((r) => r.id).join(", ")} stands there but does not cite ${section}`
        : `${here.map((r) => `${r.id} is "${r.status}"`).join(", ")}, not valid or off the map`;
      problems.push({ level: "error", where: `data/locations/${id}.json`, message: `the 2.0 scene ${b.slice(7)} (${section}) is sited here, but ${why}: the Map Agent places it` });
    }
    const old = [...by].filter((b) => !sectionOfSiting(b));
    if (old.length && !places.has(id)) problems.push({ level: "error", where: `data/locations/${id}.json`, message: `the story sets ${old.slice(0, 3).join(", ")} here, but canon has no place for it: add canon/world/${id}.md (kind: place) with what the story says about it (\`story import\` / /register-location)` });
  }
  return problems;
}
