/**
 * Which files under audio/in-tray/ are the library pipeline's to take (bi-1sv, 24 November 2026). Pure; tested in
 * test/audio-pipeline/sources.test.mjs.
 *
 * Some folders belong to other tools, and the library must never take them in: a file taken in becomes an asset, an
 * asset joins a playlist pool, and the auto-sync ships the pool to every player.
 *
 * - `music/modular_music/`: the dynamic-music stems (design/dynamic-music.md), 270 loops of 18 songs, meant to be
 *   layered and never played alone. analyse-music.mjs, encode-music.mjs and conform-music.mjs handle them, into
 *   audio/library/music/<set>/. Taken in here, they would have shuffled into the music pools as ordinary tracks.
 */

/** In-tray folders that other tools own, each with the tool that does, as relative paths with forward slashes. */
export const OWNED_ELSEWHERE = Object.freeze([
  Object.freeze({ dir: "music/modular_music", owner: "the dynamic-music tools (analyse-music.mjs, encode-music.mjs, conform-music.mjs)" })
]);

/** The folder that owns a path, or null when the library pipeline may take it. Matched case-insensitively. */
export function ownedElsewhere(relPath) {
  const p = String(relPath ?? "").replace(/\\/g, "/").toLowerCase();
  return OWNED_ELSEWHERE.find(({ dir }) => p === dir.toLowerCase() || p.startsWith(`${dir.toLowerCase()}/`)) ?? null;
}

/**
 * In-tray folders whose source and licence are not yet known (bi-9t6, waiting on Ingram since 24 November 2026).
 * A file in one of them that the library has never recorded is held out of it; what is already there stays, since
 * removing it would take it out of every playlist on her server.
 */
export const LICENCE_UNKNOWN = Object.freeze([
  Object.freeze({ dir: "sfx", card: "bi-9t6" }),
  Object.freeze({ dir: "unorganised", card: "bi-9t6" })
]);

/**
 * Why a source is held for its licence, or null. `relPath` relative to the in-tray or as library.json records it
 * ("audio/in-tray/..."); `recorded`: whether the library already has it (it is then never held).
 */
export function licenceHold(relPath, recorded) {
  if (recorded) return null;
  const p = String(relPath ?? "").replace(/\\/g, "/").replace(/^audio\/in-tray\//i, "").toLowerCase();
  const hit = LICENCE_UNKNOWN.find(({ dir }) => p.startsWith(`${dir}/`));
  return hit ? `new in ${hit.dir}/, whose source and licence are not yet known (${hit.card})` : null;
}

/** The library's own sources from an in-tray listing, and how many each other tool's folder held back. */
export function librarySources(files) {
  const kept = [];
  const left = new Map();
  for (const f of files) {
    const owner = ownedElsewhere(f.relPath);
    if (owner) left.set(owner.dir, (left.get(owner.dir) ?? 0) + 1);
    else kept.push(f);
  }
  return { kept, left: [...left].map(([dir, count]) => ({ dir, count })) };
}
