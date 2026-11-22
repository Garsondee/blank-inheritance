import { resolveTokenRing } from "./token-ring.mjs";

/**
 * One prototype-token policy for every Actor this pipeline makes (the NPC Agent, design/npc-agent.md, bi-my1.3).
 *
 * Before this, an Actor's prototype token carried its ring and its art and nothing else, so it took Foundry's own defaults:
 * disposition HOSTILE (common/documents/token.mjs, `disposition ... initial: TOKEN_DISPOSITIONS.HOSTILE`), name and bars
 * never shown, and an unlinked actor. A quartermaster dragged onto a scene was a red enemy token with nobody's name on it.
 *
 * The policy, by kind, each line overridable by the source's own optional `token` block:
 *  - npc (a person): linked (one person, one sheet: their hit points and conditions follow them from scene to scene);
 *    disposition from their `alliance` (party -> friendly, opposition -> hostile, otherwise neutral).
 *  - creature (a foe): unlinked (six centipedes are six sets of hit points) and hostile; a `unique` creature is linked.
 *  - hazard: unlinked, hostile, no bars (a hazard's HP belongs to the GM's sheet, and many hazards have none).
 *  - Name and bars show to the token's OWNER only (TOKEN_DISPLAY_MODES.OWNER: the GM, never a player), because a name the
 *    table has not learned must never show (design/npc-generator.md, "A token is always named and pictured by its card"),
 *    and SF2E's foes' hit points are not the players' to read. bar1 is hit points.
 *
 * What is NOT set here, on purpose:
 *  - width/height: sf2e sizes the prototype from the actor's size when it is created (sf2e.mjs, ActorPF2e.createDocuments:
 *    `linkToActorSize` defaults on and `tokenDimensions` of `system.traits.size` overwrite width and height), and keeps it in
 *    step afterwards (TokenDocumentPF2e#_onRelatedUpdate). Writing a size here would only be overwritten.
 *  - sight: sf2e turns it off for hazards and on for characters in that same createDocuments.
 *  - the ring's style: a world setting (token-ring.mjs).
 *
 * Pure: no Foundry globals. The numbers below are copied from foundryvtt/.../common/constants.mjs and checked against it by
 * test/tier3-npc-agent-contract.test.mjs.
 */

export const TOKEN_DISPOSITIONS = Object.freeze({ SECRET: -2, HOSTILE: -1, NEUTRAL: 0, FRIENDLY: 1 });
export const TOKEN_DISPLAY_MODES = Object.freeze({ NONE: 0, CONTROL: 10, OWNER_HOVER: 20, HOVER: 30, OWNER: 40, ALWAYS: 50 });

const DISPOSITION_BY_WORD = { secret: -2, hostile: -1, neutral: 0, friendly: 1 };
const DISPLAY_BY_WORD = { none: 0, control: 10, "owner-hover": 20, hover: 30, owner: 40, always: 50 };

function defaultsFor(kind, source) {
  if (kind === "hazard") return { disposition: "hostile", actorLink: false, displayName: "owner", displayBars: "none" };
  if (kind === "creature") {
    const unique = (source?.traits ?? []).includes("unique");
    return { disposition: "hostile", actorLink: unique, displayName: "owner", displayBars: "owner" };
  }
  const alliance = source?.alliance ?? source?.statblock?.alliance;
  const disposition = alliance === "party" ? "friendly" : alliance === "opposition" ? "hostile" : "neutral";
  return { disposition, actorLink: true, displayName: "owner", displayBars: "owner" };
}

/** A word ("hostile", "owner") or a Foundry number -> the number; anything else throws, so a typo never becomes a default. */
function toNumber(value, table, what) {
  if (typeof value === "number" && Object.values(table).includes(value)) return value;
  const n = (what === "disposition" ? DISPOSITION_BY_WORD : DISPLAY_BY_WORD)[String(value).toLowerCase()];
  if (n === undefined) throw new Error(`a token's ${what} is one of ${Object.keys(what === "disposition" ? DISPOSITION_BY_WORD : DISPLAY_BY_WORD).join(", ")}, not "${value}"`);
  return n;
}

/**
 * @param kind  "npc" | "creature" | "hazard"
 * @param source  the entity file (npc, creature or hazard); its optional `token` block overrides the policy
 * @param options  { tokenImage }  a caller-resolved, circle-cropped portrait path (tools/token-ring/crop_ring_subject.py)
 */
export function buildPrototypeToken(kind, source, { tokenImage = null } = {}) {
  const policy = { ...defaultsFor(kind, source), ...(source?.token ?? {}) };
  const bars = toNumber(policy.displayBars, TOKEN_DISPLAY_MODES, "displayBars");
  return {
    actorLink: !!policy.actorLink,
    disposition: toNumber(policy.disposition, TOKEN_DISPOSITIONS, "disposition"),
    displayName: toNumber(policy.displayName, TOKEN_DISPLAY_MODES, "displayName"),
    displayBars: bars,
    ...(bars !== TOKEN_DISPLAY_MODES.NONE ? { bar1: { attribute: "attributes.hp" } } : {}),
    ring: resolveTokenRing(kind === "hazard" ? "creature" : kind, source),
    ...(tokenImage ? { texture: { src: tokenImage } } : {})
  };
}
