/**
 * The GM Book's pages, read for the Atlas's scene dots on the Campaign Map (design/atlas.md section 8). The pure half is core/atlas/scene-dots.mjs;
 * the Location Editor feeds the dots to its draw layer and stages a drop. This file only fetches the deployed Book, the same files foundry/book.mjs
 * reads (data/campaign/book/index.json and one file per episode), in the shape tools/atlas/load.mjs#loadBook gives the command line.
 */

import { fetchModuleJson } from "./io.mjs";

let cache = null;
let inflight = null;

/** `{ groups: [{ id, title, kind, scenes }] }` in the Book's own order; cached, `refresh` reads the server again. Never throws: no Book means no dots. */
export function loadBookGroups({ refresh = false } = {}) {
  if (cache && !refresh) return Promise.resolve(cache);
  if (inflight) return inflight;
  inflight = (async () => {
    const index = await fetchModuleJson("data/campaign/book/index.json", { fresh: refresh }).catch(() => null);
    const groups = [];
    for (const entry of index?.episodes ?? []) {
      const doc = await fetchModuleJson(`data/campaign/book/${entry.id}.json`, { fresh: refresh }).catch(() => null);
      if (doc) groups.push({ id: entry.id, title: entry.title ?? doc.episode?.title ?? entry.id, kind: entry.kind ?? doc.episode?.kind ?? "episode", scenes: doc.scenes ?? [] });
    }
    cache = { groups };
    return cache;
  })().finally(() => { inflight = null; });
  return inflight;
}
