import { deriveFoundryId } from "../ids.mjs";
import { sheetNotes } from "../actor-notes.mjs";
import { buildCombatStatblockSystemData } from "./combat-statblock.mjs";
import { buildPrototypeToken } from "./prototype-token.mjs";
import { stampSf2eSchema } from "./sf2e-schema.mjs";
import { applyReskin } from "./reskin.mjs";

/**
 * npc.schema.json -> sf2e "npc" Actor.
 *
 * Most Directorate NPCs are purely social/narrative and never carry a
 * `statblock` at all (npc.schema.json's own doc comment) — forcing them
 * through combat-stat defaults would mean inventing numbers nobody authored.
 * So this generator branches on whether one is present:
 *
 *  - source.statblock present: IDENTICAL mapping to creature.mjs's
 *    buildCreatureActorData, via the shared buildCombatStatblockSystemData —
 *    npc.schema.json's `statblock` and creature.schema.json both `$ref` the
 *    exact same combatStatblock def (common/sf2e-common.schema.json), so the
 *    two must produce the exact same Actor shape from the same input.
 *
 *  - source.statblock absent/null: a minimal but real, valid sf2e "npc"
 *    Actor, built from that SAME mapping fed an empty statblock ({}) rather
 *    than a second, hand-rolled set of magic numbers. That's exactly
 *    buildCreatureActorData's own already-tested "sensible defaults when
 *    optional fields are absent" behaviour (AC 10, 1 HP, level 0, zero
 *    items/strikes — see tier1-generators.test.mjs). HP 1 rather than 0 is
 *    deliberate: 0 HP reads as dead/defeated on an npc-type Actor's sheet,
 *    which is wrong for a living NPC who simply has no authored combat
 *    stats.
 *
 * BOTH branches then get the sheet's notes from core/actor-notes.mjs (D080,
 * 2026-10-07; before it, a statblock-less NPC's `description` was written
 * into details.blurb and details.publicNotes, and a statblock NPC's sheet
 * said nothing at all): details.blurb is one line built from the source's
 * role and affiliation, details.publicNotes is that same line and never a
 * fact (a player may be able to read public notes), and details.privateNotes
 * is the GM-only text generated from canon, passed in as `notes` (the
 * person's entry in data/campaign/actor-notes.json). With no entry the Actor
 * carries its blurb only. A statblock's own flavorText/notes, if anyone ever
 * authors them, still win over the generated blurb/public notes: they were
 * written for this sheet.
 *
 * _id via deriveFoundryId, same convention as every other generator. Pure:
 * no Foundry globals. Every field path this writes under `system`/`items` is
 * checked against gamesystems/sf2e/template.json by test/tier3-contract.test.mjs;
 * `prototypeToken.ring` is core Foundry document schema instead, checked by
 * that same file's token-ring contract test.
 *
 * `tokenImage` is an optional Foundry-relative path to an already
 * circle-cropped portrait (tools/token-ring/'s output) — the caller's job to
 * resolve (via data/campaign/asset-registry.json), not this generator's, so
 * it stays a pure function of its arguments. Every NPC gets a Dynamic Ring
 * regardless of whether one is supplied (Ingram 2026-09-18: permanent,
 * automatic, faction-colored by `resolveTokenRing`) — a still-uncast
 * placeholder NPC just renders it around Foundry's own default token art.
 * `tokenImage`, when given, is written to `prototypeToken.texture.src` — the
 * token's own base art field, not `ring.subject.texture` (see token-ring.mjs's
 * header for why that distinction is load-bearing, found live 2026-09-18).
 *
 * `portraitImage`, likewise optional and caller-resolved (tools/token-ring/
 * stage_npc_portraits.py's output, an UNCROPPED resize of the same registered
 * portrait), is written to the Actor's own top-level `img` — a field nothing
 * in this pipeline set before 2026-09-29, so every NPC Actor defaulted to
 * Foundry's mystery-man silhouette on its sheet, in the Actors directory, and
 * in the Theatre-of-Mind character frame's `actor.img` fallback
 * (design/theatre-of-the-mind-staging.md §7: "the frames can render
 * Foundry's own `actor.img`, which is already correct plumbing"). Distinct
 * from `tokenImage` on purpose: the ring wants a circle-cropped square
 * subject, `img` wants the ordinary rectangular portrait a sheet or frame
 * actually looks right with.
 *
 * `notes` is likewise optional and caller-resolved: this person's entry from
 * data/campaign/actor-notes.json (foundry/sync.mjs fetches the file once per
 * sync), or null/omitted when the file is missing or does not list them.
 */
export async function buildNpcActorData(source, { tokenImage = null, portraitImage = null, notes = null, hasSf2eFile = null, relink = null } = {}) {
  const id = await deriveFoundryId(source.id);
  // disposition, linking, name and bars as well as the ring and the art: prototype-token.mjs (bi-my1.3)
  const prototypeToken = buildPrototypeToken("npc", source, { tokenImage });

  // A person reskinned from one of Paizo's own NPCs (Ingram, 2026-11-23: "If it's an NPC start in the NPC gallery and only create
  // something from scratch if nothing is there that would be suitable"): the file's `reskin` (made by tools/npc-generator from the
  // roster's `reskin`) is the whole Paizo Actor and the recipe that rewords it, as a foe's reskin is. Otherwise the statblock.
  let system;
  let items;
  let reskinnedImg = null;
  if (source.reskin?.base) {
    const made = applyReskin(source.reskin.base, { ...source.reskin.recipe, name: source.name ?? source.id, from: source.reskin.source?.uuid ?? null }, { hasSf2eFile, relink });
    ({ system, items } = made);
    reskinnedImg = made.img ?? null;
    // a person's side is theirs, never the Paizo NPC's (NPC Core's are opposition)
    system.details.alliance = source.alliance ?? null;
  } else {
    ({ system, items } = buildCombatStatblockSystemData(source.statblock ?? {}));
    // A person is neutral unless their file says otherwise (Ingram, 2026-11-22: "Yes, make them neutral"). Left unset, sf2e treats a
    // non-player actor as opposition (sf2e.mjs about line 23507), so every talk-only person counted as an enemy in its encounter XP
    // window (xpFromEncounter, about 25953). `statblock.alliance` or a top-level `alliance` of "opposition" or "party" overrides.
    if (!("alliance" in system.details)) system.details.alliance = source.alliance ?? null;
  }
  applySheetNotes(system.details, sheetNotes(source, notes));

  return stampSf2eSchema({
    _id: id,
    name: source.name ?? source.id,
    type: "npc",
    system,
    items,
    prototypeToken,
    ...(portraitImage ? { img: portraitImage } : reskinnedImg ? { img: reskinnedImg } : {}),
    ...(source.reskin?.source?.uuid ? { flags: { "blank-inheritance": { reskinOf: source.reskin.source.uuid } } } : {})
  });
}

/**
 * Write the generated notes into the sheet's details. The blurb and public notes only where the statblock mapping left them
 * empty (its own flavorText/notes win); the private notes only when there are some, so a sheet canon has nothing to say about
 * keeps exactly the fields the statblock mapping gave it.
 */
function applySheetNotes(details, { blurb, publicNotes, privateNotes }) {
  if (!details.blurb && blurb) details.blurb = blurb;
  if (!details.publicNotes && publicNotes) details.publicNotes = publicNotes;
  if (privateNotes) details.privateNotes = privateNotes;
}

/**
 * What an existing synced person needs so their side matches the file, without rebuilding them: the sync skips an unchanged person,
 * so the neutral default of 2026-11-22 would otherwise reach only people whose files change. Only the alliance and the prototype
 * token's disposition are touched (a rebuild would drop whatever the GM has done to the sheet in play); null when nothing differs.
 */
export function sideUpdate(existingSource, data) {
  const update = {};
  const want = data?.system?.details?.alliance ?? null;
  // null (neutral) and unset (opposition) are different answers in sf2e, so the key's presence is what is compared
  const details = existingSource?.system?.details ?? {};
  const have = "alliance" in details ? details.alliance : undefined;
  if (have !== want) update["system.details.alliance"] = want;
  const disposition = data?.prototypeToken?.disposition;
  if (disposition !== undefined && existingSource?.prototypeToken?.disposition !== disposition) update["prototypeToken.disposition"] = disposition;
  return Object.keys(update).length ? update : null;
}
