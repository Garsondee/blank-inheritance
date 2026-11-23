/**
 * The neutral file name a PERSON's staged art goes under (the Boss Agent's standing rule, 2026-11-23).
 *
 * A token's texture path and a sheet's picture path reach every player's browser, a hidden token's included, and a Book page's
 * `portrait:` is read the same way. `assets/tokens/manako.webp` is a name in all but spelling. So every person's staged art (the
 * circle-cropped token subject in assets/tokens, the sheet and stage picture in assets/stage) is written under `portrait-<hash>`,
 * the same for a person forever, saying nothing; the name lives only in the GM-only Actor and data/campaign/asset-registry.json
 * (each person entry's `stagedAs`). For every person, not only the held-back ones, so nobody judges who is held back on which page,
 * and a name that becomes secret on a later page cannot leak through an old file.
 *
 * Foes and hazards keep their ids (a giant centipede's file name gives nothing away).
 *
 * The hash is 32-bit FNV-1a over "npc:<id>", as 8 hex digits: simple enough to compute identically here, in Node and in the Python
 * crop tools (tools/token-ring/*.py#staged_art_id), and stable across machines. Pure: no Foundry.
 */

export const STAGED_ART_PREFIX = "portrait-";

/** 32-bit FNV-1a of a string's UTF-8 bytes, as 8 lowercase hex digits. */
export function fnv1a32(text) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(String(text))) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** A person's staged art id: `portrait-` and eight hex digits, never their name. */
export function stagedArtId(npcId) {
  if (!npcId) throw new Error("a person's staged art needs their npc id");
  return `${STAGED_ART_PREFIX}${fnv1a32(`npc:${npcId}`)}`;
}
