/**
 * A 2.0 scene's cast, for its stage, from the GM Book (2026-11-23).
 *
 * Until 2.0, a stage took its people from the scene brief its scene-set entry named (`briefRef`, data/scene-briefs/). The
 * old briefs are retired; a 2.0 scene's `briefRef` is its Book page's own id, and its people are the page's `cast:`, each
 * resolved through its episode's cast (canon/book/cast.md, compiled into data/campaign/book/<episode>.json). This turns a
 * compiled episode's page into the brief-shaped object the stage's code already reads (`{ cast, beats }`), so the
 * stage-names protection, the wings, the present-on-open rule and the triggers all work unchanged (agreed with the Book
 * Agent, 2026-11-23). Pure: the caller fetches the compiled episodes.
 *
 * - Each member carries `npcRef` (the person's actor, or their cast id), `label` (their short name, else their name: the real
 *   name, GM-side only), `called` (what the table calls them, which protects the name on every screen until it is told) and
 *   `present`: everyone in the page's cast stands on the stage when it opens (the Boss Agent, 2026-11-23: who is there comes
 *   from the page, never from a second list in stages.json). A page that wants someone to arrive later will say so in a way
 *   still to be agreed with the Book Agent.
 * - The page's `## Stage` cues are its triggers, so a stage's `onTrigger` can answer them.
 * - A person whose ## People entry says `comes on: <cue>` is not present when the stage opens, and steps on at that cue;
 *   `goes off: <cue>` takes them off at it (`comesOn`, `goesOff`; core/stage-wings.mjs#cueChanges).
 */

/** The compiled episode (data/campaign/book/<id>.json) that holds a page with this id, and the page, or null. */
export function findBookPage(episodes, pageId) {
  for (const episode of episodes ?? []) {
    const page = (episode?.scenes ?? []).find((s) => s?.id === pageId);
    if (page) return { episode, page };
  }
  return null;
}

/**
 * A Book page as a brief-shaped object for the stage, or null when no episode has it.
 * @param {object[]} episodes compiled episodes
 * @param {string} pageId the scene-set entry's briefRef
 */
export function bookBrief(episodes, pageId) {
  const found = findBookPage(episodes, pageId);
  if (!found) return null;
  const { episode, page } = found;
  const people = new Map((episode.cast ?? []).map((p) => [p.id, p]));
  const cast = (page.cast ?? []).map((id) => {
    const p = people.get(id) ?? { id };
    const npcRef = p.npc ?? id;
    const member = { id, npcRef, label: p.short ?? p.name ?? id, present: true, fromBook: true };
    if (typeof p.called === "string" && p.called.trim()) member.called = p.called;
    if (p.arrival) member.arrival = p.arrival;
    // how they look on THIS page (its ## People entry), never a default: the cold open shows the founders as shapes (H11)
    const here = (page.people ?? []).find((x) => x?.id === id);
    if (typeof here?.portrait === "string" && here.portrait.trim()) member.portrait = here.portrait.trim();
    // who is not there when the stage opens, and comes on at one of the page's cues; who leaves at one (QA Q3, 2026-11-24:
    // Intake Medicals' hall holds three cards beside a full rack, so Section Eight come on when the screen folds, and the
    // doctor and the clerk go off)
    const comesOn = typeof here?.["comes on"] === "string" ? here["comes on"].trim() : "";
    if (comesOn) { member.present = false; member.comesOn = comesOn; }
    const goesOff = typeof here?.["goes off"] === "string" ? here["goes off"].trim() : "";
    if (goesOff) member.goesOff = goesOff;
    return member;
  });
  const triggers = (page.stage ?? []).filter((c) => c?.id).map((c) => ({ id: c.id, label: c.label ?? c.id }));
  return { id: page.id, cast, beats: [{ id: "stage", triggers }], fromBook: true };
}
