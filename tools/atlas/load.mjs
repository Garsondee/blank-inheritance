/**
 * The Atlas read from the repo (design/atlas.md section 3): every map store loaded from disk into the pure model (module core/atlas/model.mjs).
 * The Foundry face fetches the same files from the deployed module; nothing here is a second implementation of anything.
 */

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { buildAtlas } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const readJsonIf = (file) => (fs.existsSync(file) ? readJson(file) : null);

/**
 * The live map's places that the story's own record names (story/ledger/places.md): a record's `map:` line is the place the live map
 * has there, by its data/locations id. Location id -> the record's id. 2.0's places are that record and data/locations; until the
 * canon cut (D189) the Atlas read canon/world's place files here instead.
 */
export function storyPlaceIds(repo = REPO) {
  const file = path.join(repo, "story", "ledger", "places.md");
  const out = {};
  if (!fs.existsSync(file)) return out;
  let record = null;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const head = /^## ([a-z0-9][a-z0-9-]*) · /.exec(line);
    if (head) { record = head[1]; continue; }
    const map = /^map:\s*([a-z0-9][a-z0-9-]*)\s+\(/.exec(line);
    if (map && record) out[map[1]] = record;
  }
  return out;
}

/** The GM Book as groups of pages, in the Book's own order (data/book/index.json). */
export function loadBook(repo = REPO) {
  const dir = path.join(repo, "data", "book");
  const index = readJsonIf(path.join(dir, "index.json"));
  const groups = [];
  for (const entry of index?.episodes ?? []) {
    const doc = readJsonIf(path.join(dir, `${entry.id}.json`));
    if (!doc) continue;
    groups.push({ id: entry.id, title: entry.title ?? doc.episode?.title ?? entry.id, kind: entry.kind ?? doc.episode?.kind ?? "episode", number: entry.number ?? null, scenes: doc.scenes ?? [] });
  }
  return { groups };
}

const sha256File = (file) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");

/** What is wrong with the picture of record on this disk (core/picture.py's verify, in Node): [] when sound; null when the artwork is not here. */
export function checkPicture(manifest, repo = REPO, { hash = true } = {}) {
  const parts = manifest?.image?.parts ?? [];
  if (!parts.length) return { problems: ["the manifest names no image.parts"] };
  const missing = parts.filter((p) => !fs.existsSync(path.join(repo, p.path)));
  if (missing.length === parts.length) return null;
  const problems = [];
  for (const p of parts) {
    const file = path.join(repo, p.path);
    if (!fs.existsSync(file)) problems.push(`part ${p.id} is missing (${p.path})`);
    else if (hash && p.sha256 && sha256File(file) !== p.sha256) problems.push(`part ${p.id} has changed since the manifest hashed it (${p.path})`);
  }
  return { problems };
}

/** Every input the model takes, read from `repo`. `picture: false` skips hashing the quarter tiles (about 230 MB). */
export function loadAtlasInputs({ repo = REPO, picture = true } = {}) {
  const data = path.join(repo, "data");
  const map = path.join(data, "map");
  const manifest = readJson(path.join(map, "campaign-map.json"));
  const locationsDir = path.join(data, "locations");
  const locations = fs.readdirSync(locationsDir).filter((f) => f.endsWith(".json")).sort().map((f) => readJson(path.join(locationsDir, f)));
  return {
    manifest,
    buildingsIndex: readJsonIf(path.join(map, "buildings-index.json")),
    buildingUses: readJsonIf(path.join(map, "building-uses.json")),
    graph: readJson(path.join(map, "travel-graph.json")),
    edits: readJsonIf(path.join(map, "travel-edits.json")),
    landGrid: readJsonIf(path.join(map, "land-grid.json")),
    seaRoads: readJsonIf(path.join(map, "sea-roads.json")),
    locations,
    sceneSet: readJson(path.join(data, "campaign", "scene-set.json")),
    book: loadBook(repo),
    storyPlaces: storyPlaceIds(repo),
    picture: picture ? checkPicture(manifest, repo) : null
  };
}

/** The model, ready to ask. */
export function loadAtlas(options = {}) {
  return buildAtlas(loadAtlasInputs(options));
}
