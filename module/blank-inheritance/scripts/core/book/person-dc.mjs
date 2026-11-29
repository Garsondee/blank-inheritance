/**
 * A person's DC on a Book page, pressed: the ways a player meets it with. Pure. The UI/UX audit of 2026-11-29 (§2.9,
 * proposal 7; her go the same day): "Perception 16" on Whistle Sanza and "Perception 18, Will 16" on the knight were drawn
 * as plain chips, with no key to ask, for example, Stealth against Sanza's Perception.
 *
 * Which skills are made against which DC, from the SRD's own skill actions (reference/srd/player-core):
 *   Perception DC: Stealth (Hide, Sneak: "Stealth check against the Perception DC") and Deception (Lie, Feint, Create a
 *     Diversion: "a Deception check against the Perception DC");
 *   Will DC: Diplomacy (Request, Make an Impression: "Diplomacy check against its Will DC") and Intimidation (Coerce,
 *     Demoralize: "an Intimidation check against the target's Will DC"); Nature's Command an Animal too, but only an
 *     animal's, so it is not offered for a person;
 *   Fortitude DC: Athletics (Grapple, Shove, Trip, Reposition: "an Athletics check against the target's Fortitude DC").
 * No skill action in the SRD is made against a Reflex DC. A DC named for a skill (a Recall Knowledge DC, "Society 18") is met
 * with that skill. Anything else opens with every skill, for the GM to trim in the console.
 */
import { FALLBACK_SKILL_SLUGS } from "../skills.mjs";

export const AGAINST = Object.freeze({
  perception: Object.freeze(["stealth", "deception"]),
  will: Object.freeze(["diplomacy", "intimidation"]),
  fortitude: Object.freeze(["athletics"])
});

/** The ways a player meets the DC named `name` ("Perception", "Will", "Society", "Old Kurose Lore"). */
export function waysAgainst(name) {
  const key = String(name ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (AGAINST[key]) return [...AGAINST[key]];
  if (FALLBACK_SKILL_SLUGS.includes(key)) return [key];
  if (/(^|-)lore($|-)/.test(key)) return [key];
  return [...FALLBACK_SKILL_SLUGS];
}
