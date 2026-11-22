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

/** The canon place files' ids (canon/world/*.md whose head says `kind: place`). */
export function canonPlaceIds(repo = REPO) {
  const dir = path.join(repo, "canon", "world");
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".md")) continue;
    const head = fs.readFileSync(path.join(dir, name), "utf8").slice(0, 400);
    if (/^kind:\s*place\s*$/m.test(head)) out.push(name.replace(/\.md$/, ""));
  }
  return out.sort();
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
    canonPlaces: canonPlaceIds(repo),
    picture: picture ? checkPicture(manifest, repo) : null
  };
}

/** The model, ready to ask. */
export function loadAtlas(options = {}) {
  return buildAtlas(loadAtlasInputs(options));
}
