/**
 * Stamping sf2e's schema version on the Actors this module made (core/generators/sf2e-schema.mjs says why; the Boss Agent's live
 * finding, 2026-11-23). Every Actor carrying this module's flags (people, foes, hazards, the stage's cast figures, retired ones
 * too) that lacks `system._migration`, on itself or an embedded Item, gets it through the Document API. Idempotent: an Actor that
 * has its stamp is never touched, so after the first run in a world this does nothing. GM only.
 */

import { schemaRepair } from "../core/generators/sf2e-schema.mjs";

const MODULE_ID = "blank-inheritance";

export async function stampOurActorsSchema() {
  if (!game.user?.isGM) return { stamped: [], problems: [] };
  const stamped = [];
  const problems = [];
  for (const actor of game.actors.filter((a) => a.flags?.[MODULE_ID] && Object.keys(a.flags[MODULE_ID]).length)) {
    const plan = schemaRepair(actor.toObject());
    if (!plan) continue;
    try {
      if (plan.actorUpdate) await actor.update(plan.actorUpdate);
      if (plan.itemUpdates.length) await actor.updateEmbeddedDocuments("Item", plan.itemUpdates);
      stamped.push(actor.name);
    } catch (err) {
      problems.push(`could not stamp sf2e's schema version on "${actor.name}": ${err?.message ?? err}`);
    }
  }
  return { stamped, problems };
}
