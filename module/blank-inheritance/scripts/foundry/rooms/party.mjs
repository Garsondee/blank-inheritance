/**
 * Rooms mode's people (design/stagecraft/rooms.md §3.2): the party as the plan has them, one token for each player's
 * character; what each is doing, read from their own sheet, which is the truth (C147); what the activities' checks need
 * to know of each (core/rooms/explore.mjs's `pcs`); and the one write a player makes, choosing their activity on their own
 * token, which is exactly what their sheet's own toggle writes (`system.exploration`, sf2e.mjs, R8).
 */

import { characterOf } from "../player-character.mjs";

const MODULE_ID = "blank-inheritance";

/** A token's picture: the character's token art, or its portrait, or none (Foundry's blank silhouette is no picture). */
function pictureOf(actor) {
  const src = actor?.prototypeToken?.texture?.src || actor?.img || null;
  return src && !/mystery-man|icons\/svg\//.test(src) ? src : null;
}

const slugOf = (item) => item?.slug ?? item?.system?.slug ?? null;

/** The exploration activities a character is doing now: their sheet's own list, by item, with each one's slug and name. */
export function activitiesOf(actor) {
  const ids = Array.isArray(actor?.system?.exploration) ? actor.system.exploration : [];
  return ids.map((id) => actor.items.get(id)).filter(Boolean).map((item) => ({ id: item.id, slug: slugOf(item), name: item.name }));
}

/** What a character may choose: their own actions with the exploration trait (sf2e lists only the actor's own, §3.3). */
export function activityChoices(actor) {
  return [...(actor?.items ?? [])]
    .filter((i) => i.type === "action" && (i.system?.traits?.value ?? []).includes("exploration"))
    .map((i) => ({ id: i.id, slug: slugOf(i), name: i.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * A player's choice, on their own character: one activity, or none, written as the sheet's own toggle writes it. Avoid
 * Notice also sets their initiative to Stealth while it is chosen (rooms-rules.md, question 8; §3.2), keeping what it was,
 * and choosing anything else puts that back: so nothing changes behind anybody's back, and the sheet shows it.
 */
export async function chooseActivity(actor, itemId) {
  if (!actor?.isOwner) return false;
  const item = itemId ? actor.items.get(itemId) : null;
  const update = { "system.exploration": item ? [item.id] : [] };
  const now = actor.system?.initiative?.statistic || "perception";
  const before = actor.getFlag?.(MODULE_ID, "initiativeBefore") ?? null;
  if (slugOf(item) === "avoid-notice") {
    if (now !== "stealth") {
      update["system.initiative.statistic"] = "stealth";
      update[`flags.${MODULE_ID}.initiativeBefore`] = now;
    }
  } else if (before) {
    update["system.initiative.statistic"] = before;
    update[`flags.${MODULE_ID}.-=initiativeBefore`] = null;
  }
  await actor.update(update);
  return true;
}

/** Every player with a character, as the plan has them: `[{ userId, actorId, name, colour, img, activities }]`. */
export function partyRoster() {
  return game.users
    .filter((u) => !u.isGM && characterOf(u))
    .map((u) => ({
      userId: u.id,
      actorId: characterOf(u).id,
      name: characterOf(u).name,
      characterName: characterOf(u).name,
      colour: u.color?.css ?? (typeof u.color === "string" ? u.color : null),
      img: pictureOf(characterOf(u)),
      activities: activitiesOf(characterOf(u))
    }));
}

/** What the activities' checks need to know of each of the party (explore.mjs's `pcs`), by token (the character's id). */
export function pcsOf(roster = partyRoster()) {
  const out = {};
  for (const m of roster) {
    const actor = game.actors.get(m.actorId);
    if (!actor) continue;
    const slugs = (type) => actor.items.filter((i) => i.type === type).map(slugOf).filter(Boolean);
    const skills = {};
    for (const [slug, s] of Object.entries(actor.skills ?? {})) skills[slug] = s?.mod ?? s?.totalModifier ?? 0;
    const activities = m.activities.map((a) => a.slug).filter(Boolean);
    out[m.actorId] = {
      activities,
      feats: slugs("feat"),
      // what a recruit simply knows: by their background, and by a feat that says so (a page's `knows:` names either)
      knows: [...slugs("background"), ...slugs("feat")],
      perceptionRank: actor.system?.perception?.rank ?? actor.perception?.rank ?? 0,
      detectMagicRank: slugs("spell").includes("detect-magic") ? Math.max(1, Math.ceil((actor.level ?? 1) / 2)) : 0,
      canAnalyze: activities.includes("analyze-environment"),
      skills
    };
  }
  return out;
}
