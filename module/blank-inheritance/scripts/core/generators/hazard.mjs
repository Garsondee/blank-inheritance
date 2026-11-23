import { deriveFoundryId } from "../ids.mjs";
import { buildCombatStatblockSystemData, slug } from "./combat-statblock.mjs";
import { buildPrototypeToken } from "./prototype-token.mjs";
import { stampSf2eSchema } from "./sf2e-schema.mjs";

/**
 * hazard.schema.json -> an sf2e "hazard"-type Actor (the NPC Agent, design/npc-agent.md, bi-my1.2).
 *
 * The shape is sf2e 1.4.1's HazardSystemData (gamesystems/sf2e/sf2e.mjs, `HazardSystemData = class extends ActorSystemModel`):
 * hazard Actors have no entry in template.json, so test/tier3-npc-agent-contract.test.mjs holds this against the shipped
 * bestiaries' own hazards instead. Conventions copied from those hazards:
 *  - attributes.stealth.value is the Stealth MODIFIER (the DC minus 10); the rank goes in details as "<p>(trained)</p>", and a
 *    hazard with no rank has empty details (it can be found without Searching);
 *  - details.disable is HTML with one @Check per way: "@Check[thievery|dc:18] (trained) to ..., or @Check[...] ...";
 *  - hit points' details carry the Broken Threshold as "(BT 15)"; a hazard with no physical part has AC null, Hardness 0,
 *    HP 0 and saves null;
 *  - actions are "action" Items and attacks "melee" Items, exactly as on a creature, so the shared mapper writes them;
 *  - a complex hazard's routine is HTML whose first words say its actions: "<p>(1 action) ...</p>".
 *
 * Two placeholders in any ability's text, the routine and the reset keep their numbers derived instead of typed:
 * {{saveDc}} and {{damage}} become the hazard's own save DC and damage expression from GM Core's table (hazard.mjs#buildHazard).
 *
 * Pure: no Foundry globals.
 */
export async function buildHazardActorData(source, { tokenImage = null, portraitImage = null } = {}) {
  const id = await deriveFoundryId(source.id);
  const fill = (text) => String(text ?? "")
    .replaceAll("{{saveDc}}", String(source.saveDc ?? "{{saveDc}}"))
    .replaceAll("{{damage}}", String(source.damage ?? "{{damage}}"));
  // the creature mapper writes the strikes, abilities and defences in the shapes a hazard shares with an npc
  const shared = buildCombatStatblockSystemData({
    strikes: source.strikes,
    abilities: (source.abilities ?? []).map((a) => ({ ...a, ...(a.effectText ? { effectText: fill(a.effectText) } : {}), ...(a.trigger ? { trigger: fill(a.trigger) } : {}) })),
    immunities: source.immunities,
    resistances: source.resistances,
    weaknesses: source.weaknesses
  });

  const d = source.defenses ?? null;
  const html = (text) => (text ? (String(text).trim().startsWith("<") ? String(text) : `<p>${text}</p>`) : "");
  const rank = (r) => (r ? ` (${r})` : "");
  const disable = (source.disable ?? []).map((w) => `@Check[${slug(w.skill)}|dc:${w.dc}]${rank(w.rank)}${w.how ? ` ${w.how}` : ""}`).join(", or ");

  const system = {
    attributes: {
      ac: { value: d ? d.ac : null },
      hardness: d?.hardness ?? 0,
      hp: { value: d?.hitPoints ?? 0, max: d?.hitPoints ?? 0, temp: 0, details: d ? `(BT ${d.brokenThreshold})` : "" },
      stealth: {
        value: Number.isInteger(source.stealth?.dc) ? source.stealth.dc - 10 : null,
        details: source.stealth?.rank || source.stealth?.details ? html(`${source.stealth.rank ? `(${source.stealth.rank})` : ""}${source.stealth.details ? ` ${source.stealth.details}` : ""}`.trim()) : ""
      },
      immunities: shared.system.attributes.immunities ?? [],
      resistances: shared.system.attributes.resistances ?? [],
      weaknesses: shared.system.attributes.weaknesses ?? [],
      emitsSound: source.emitsSound ?? "encounter"
    },
    details: {
      description: html(source.description),
      disable: disable ? `<p>${disable}.</p>` : "",
      isComplex: !!source.complex,
      level: { value: source.level ?? 1 },
      routine: source.complex && source.routine ? html(`(${source.routine.actions ?? 1} action${(source.routine.actions ?? 1) === 1 ? "" : "s"}) ${fill(source.routine.text)}`) : "",
      reset: html(fill(source.reset))
    },
    saves: {
      fortitude: { value: d ? d.fortitude : null },
      reflex: { value: d ? d.reflex : null },
      will: { value: null }
    },
    traits: {
      value: (source.traits ?? []).filter((t) => !["uncommon", "rare", "unique"].includes(t)),
      rarity: (source.traits ?? []).find((t) => ["uncommon", "rare", "unique"].includes(t)) ?? "common",
      size: { value: { tiny: "tiny", small: "sm", medium: "med", large: "lg", huge: "huge", gargantuan: "grg" }[source.size ?? "large"] ?? "lg" }
    }
  };

  if (/\{\{(saveDc|damage)\}\}/.test(JSON.stringify([system, shared.items]))) {
    throw new Error(`hazard "${source.id}" uses {{saveDc}} or {{damage}} but has no saveDc/damage: build it with saveDc: "high" or "extreme"`);
  }

  return stampSf2eSchema({
    _id: id,
    name: source.name ?? source.id,
    type: "hazard",
    system,
    items: shared.items,
    prototypeToken: buildPrototypeToken("hazard", source, { tokenImage }),
    ...(portraitImage ? { img: portraitImage } : {})
  });
}
