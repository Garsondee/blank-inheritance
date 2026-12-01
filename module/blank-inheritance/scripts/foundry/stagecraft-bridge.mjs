/**
 * The adventure's one bridge to Stagecraft: Puppet Show (design/stagecraft/module.md §3), the Foundry-touching half.
 *
 * Stagecraft is a separate module that draws a scene as a puppet stage. This file is everything the adventure does with it,
 * and it is automatic: nobody presses anything.
 *
 *   - the brass skin is handed to Stagecraft before the first scene is drawn (`stagecraft.init`);
 *   - a GM's screen switches the module on in the world if it is installed but off;
 *   - every built scene that has an entry in stagecraft/stages.json is given its stage description (scene flags), so it is
 *     drawn by Stagecraft from then on, and a deploy that changes the entry changes the scene;
 *   - who stands on the stage is the theatre-of-the-mind stage's published cast, mirrored into cards (core/stagecraft-
 *     bridge.mjs), so reveals, concealment and the names the table has not been told all keep working as they did;
 *   - the party's characters are given cards, held by their players;
 *   - a fired trigger can summon more people (the nest wakes: six centipedes);
 *   - on a scene Stagecraft draws, the older overlay of portrait frames is not mounted (stage.mjs asks `stagecraftDraws`);
 *   - the adventure's furniture (the GM Book down the left, the session rail across the top, the deck along the bottom) is
 *     reported as margins: each screen's home view fits the whole stage into what is left, with breathing room, and moving
 *     any of it (or Foundry's own sidebar) glides the view there (Ingram, 2026-10-04 and 2026-11-21);
 *   - the stage's wings, on the GM's screen (Ingram, 2026-10-04: "Could scenes start with NPCs already in place, then reveal
 *     them in the main scene viewer content?"): everyone the scene's brief names who is not on the stage waits there, with
 *     a faded card where each would stand, and the GM brings them on from the stage itself (a click, a way, or a drop on
 *     the floor), finds anyone else from its box, and sends someone off or tells the table their name from a card's menu;
 *   - the people a brief marks `present` are already standing there the first time its scene is opened.
 *
 * Players' screens need only the first and the margin; the rest is the GM's, and the writing the acting GM's.
 */

import { MODULE_ID } from "./stage-store.mjs";
import { fetchModuleJson, writeStorageJson } from "./io.mjs";
import { readAuthoredCast, readKnownNames, removeFromStage, summonToStage } from "./stage.mjs";
import { briefOfScene, loadBrief, portraitIdFor, primeStagePortraits, stagePortraitFor, summonDescriptorFor, tellName } from "./stage-cast.mjs";
import { deriveFoundryId } from "../core/ids.mjs";
import { displayName } from "../core/scene-brief.mjs";
import { isNameProtected, rawStageId, stagePortraitKey } from "../core/stage-names.mjs";
import { isDiagnosticName } from "../core/diagnostic-content.mjs";
import { WAY_IDS, cardActionIds, castPlaced, cueChanges, droppedActorPlan, findInCasts, presentOnOpen, sendOffRule, waitingInWings, wayOf } from "../core/stage-wings.mjs";
import { brass } from "./stagecraft-brass-skin.mjs";
import { hushEngine } from "./audio-engine.mjs";
import { recordLogEntry } from "./session-log.mjs";
import { recordEvent } from "../core/book/state.mjs";
import { luckLine } from "../core/luck-record.mjs";
import { stagecraftActive, stagecraftDraws, stagecraftInstalled } from "./stagecraft-gate.mjs";
import { drawerInset } from "./stage-camera.mjs";
import { actorForCard } from "./stage-figures.mjs";
import { basicSourceId, isBasicActor, STAGECRAFT_ID as NS, partyUsersFor, STAGES_PATH, KEPT_PATH, applyKept, descriptionFor, entryFor, mirrorCards, sameCards, summonsForTrigger, rawKeyOf, momentMoves, momentsOf, formationRequest, downByHp, cardOfActor, badgesByConditions, cardOfCombatant, placesRecord, withKept, stageRecord, layoutOf, ownsScene, presentKeysOf, voiceKeyByCardId, diceChoiceOf } from "../core/stagecraft-bridge.mjs";
import { characterOf } from "./player-character.mjs";

// Registered when this file loads, which is before Foundry's init, so Stagecraft finds the skin waiting.
Hooks.once("stagecraft.init", ({ registerSkin }) => registerSkin(brass));

// Stagecraft's Luck Throw hushes the scene under its wheel (Stagecraft 0.27.0): the adventure's own mixer, whose music stems
// and stings come in past Foundry's channels, fades with it, and comes back to the GM's mix as the curtain lifts.
Hooks.on("stagecraft.luckHush", ({ hushed, seconds } = {}) => {
  try { hushEngine(hushed, seconds); } catch (err) { console.warn("Blank Inheritance | Could not hush the mixer for the Luck Throw:", err); }
});

// A Luck Throw that lands goes on the record as every press of the Book does (the UI/UX audit of 2026-11-29, §2.1; her go
// the same day): a line in the session log and on the live page, written once, by the acting GM's screen alone.
const luckKept = new Set();
Hooks.on("stagecraft.luckThrow", (detail) => {
  if (!game.users?.activeGM?.isSelf || !detail?.id || luckKept.has(detail.id)) return;
  luckKept.add(detail.id);
  keepLuckThrow(detail).catch((err) => console.warn("Blank Inheritance | Could not keep the Luck Throw on the record:", err));
});

/** Is Stagecraft's Luck Throw there to throw? (The Book's key shows only then.) */
export function luckAvailable() {
  return typeof game.modules.get(NS)?.api?.luck?.choose === "function";
}

/** A Luck Throw cue for the sound-levels dialogue's preview (foundry/sound-levels.mjs), when Stagecraft is there. */
export function luckCueSrc() {
  return stagecraftActive() ? `modules/${NS}/assets/luck/luck-jackpot.ogg` : null;
}

/** Bring out Stagecraft's Luck Throw chooser (who is at the wheel, and what they ask): the Book's key. */
export async function chooseLuck() {
  const luck = game.modules.get(NS)?.api?.luck;
  if (typeof luck?.choose === "function") await luck.choose();
}

async function keepLuckThrow(detail) {
  const text = luckLine(detail);
  if (!text) return;
  const { updateBook, bookState } = await import("./book.mjs");
  const scene = bookState()?.live ?? null;
  await recordLogEntry({ text, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `luck:${detail.id}` }).catch(() => {});
  await updateBook((s) => recordEvent(s, { at: Date.now(), scene, text }));
}

// The scene's authored moments become buttons on the GM's blocking strip (stage.md §7), and the deck along the bottom of
// every screen, with the orb rising out of its middle, is what the adventure's interface covers of a stage: formations keep
// faces clear of it (found live 2026-10-03: the orb hid the lower third of anyone at the front of the middle).
Hooks.once("stagecraft.ready", (api) => {
  api?.blocking?.registerMoments?.((scene) => momentButtons(scene));
  api?.blocking?.setCover?.(() => deckOnScreen());
  // what the adventure's own furniture covers along the edges (the Book, the session rail, the deck): every screen's home fits
  // the whole stage into what is left, and refits the moment any of it moves (Stagecraft counts Foundry's own by itself)
  api?.view?.setMargins?.(() => furnitureMargins());
  // the GM's stage controls stand in the Book (Ingram, 2026-11-21: "a button inside that Scene Runner perhaps at the top to
  // open it"): its Stage key opens a drawer they stand in, and no key of Stagecraft's own stands on the stage
  api?.controls?.setHome?.(() => stageControlsHome());
  // the wings (Stagecraft 0.13.0): who waits, anyone else, and the GM's own things on a card's menu
  api?.wings?.setProvider?.((scene) => wingsOf(scene));
  api?.wings?.setFinder?.((scene, query) => findAnyone(scene, query));
  api?.cards?.setCardActions?.((scene, cardId, card) => cardActions(scene, cardId, card));
  // every card has a token on its scene (Stagecraft 0.14.0): a click controls it and a T aims at one. Who it stands for: a creature that already has a statblock (the centipedes), else the person's real actor, else a basic figure (stage-figures.mjs).
  api?.tokens?.setActorProvider?.((scene, card) => actorForCard(scene, card));
  // the dice (Stagecraft 0.20.0, design/stagecraft/dice.md): every roll made while a stage is on screen is thrown on it, by
  // the card of whoever rolled, and that card reacts to SF2E's degree of success (Ingram, 2026-11-21)
  api?.dice?.setChooser?.((message) => {
    const scene = canvas?.scene;
    return diceChoiceOf({
      onStage: !!(scene && api.scenes?.isStage?.(scene)),
      flags: message.flags ?? {},
      speakerActorId: message.speaker?.actor ?? null,
      authorCharacterId: characterOf(message.author)?.id ?? null
    }, scene?.flags?.[NS]?.published?.cards ?? []);
  });
});

/**
 * The Scene Runner opened, shut or was dragged wider (foundry/scene-runner.mjs relayoutAroundRunner): the stage on screen
 * glides to fit the whole width of its picture into the part of the window the GM can see ("scene which is under the scene
 * runner is inaccessible", Ingram, 2026-10-04). Nothing is held there: the GM pans and zooms freely from it.
 */
export function fitStageBesideRunner() {
  return game.modules.get(NS)?.api?.view?.home?.() === true;
}

/* ---------------------------------------------------------------- the wings */

// every key written out in full, so test/tier0-architecture.test.mjs can prove each one is in lang/en.json
const WAY_KEYS = { quiet: "BLANKINHERITANCE.Wings.Way.quiet", announced: "BLANKINHERITANCE.Wings.Way.announced", splash: "BLANKINHERITANCE.Wings.Way.splash" };

/** The ways someone can come on, in the stage's own words: quietly, announced, or the splash. */
const waysOffered = () => WAY_IDS.map((id) => ({ id, label: game.i18n.localize(WAY_KEYS[id]) }));

/** What the GM's card menu needs to answer at once, per scene: the authored cast (the real ids) and the names already told. */
const castMemory = new Map();
async function rememberCast(scene) {
  const [authored, known] = await Promise.all([readAuthoredCast(scene.id), readKnownNames()]);
  castMemory.set(scene.id, { authored, known });
}

/**
 * Who waits in the wings of a scene, for the GM's screen (Stagecraft's `api.wings`): everyone its brief names who is not on
 * its stage now, at the place its stage entry gives them, with how they arrive by default. A protected person is shown by
 * their real name (this is the GM's screen alone) with what the table calls them beside it.
 */
async function wingsOf(scene) {
  if (!game.user?.isGM || !scene?.flags?.[NS]?.stage) return null;
  const sourceId = scene.getFlag(MODULE_ID, "sourceId");
  if (!ownsScene(sourceId)) return null;
  const [brief, stages] = await Promise.all([briefOfScene(scene), loadStages(), primeStagePortraits().catch(() => null), rememberCast(scene).catch(() => null)]);
  const def = entryFor(stages, sourceId) ?? {};
  const published = scene.getFlag(MODULE_ID, "stage")?.cast ?? [];
  const waiting = waitingInWings({ cast: brief?.cast ?? [], published, def, idOf: portraitIdFor, keyOf: rawStageId });
  return {
    people: waiting.map(({ id, member, at, size }) => ({
      id,
      name: displayName(member) ?? rawStageId(member),
      title: [isNameProtected(member) ? game.i18n.format("BLANKINHERITANCE.Wings.Called", { called: member.called }) : "", member.role ?? ""].filter(Boolean).join(" · "),
      portrait: member.img ?? (stagePortraitKey(member) ? stagePortraitFor(stagePortraitKey(member)) : null) ?? null,
      at,
      size,
      way: wayOf(member.arrival) ?? "quiet"
    })),
    ways: waysOffered()
  };
}

/** Every scene brief the world's scenes are built from, in the scene set's order: who the finder can find. */
let everyBrief = null;
function allBriefs() {
  everyBrief ??= (async () => {
    const set = await fetchModuleJson("data/campaign/campaign/scene-set.json").catch(() => null);
    const refs = [...new Set((set?.scenes ?? []).map((s) => s.briefRef).filter(Boolean))];
    return (await Promise.all(refs.map((ref) => loadBrief(ref)))).filter(Boolean);
  })();
  return everyBrief;
}

/** The ids of the Actors the world sync made for everyone a scene names (core/ids.mjs derives them), worked out once. */
let castActorsPromise = null;
function castActorIds(briefs) {
  castActorsPromise ??= (async () => {
    const keys = new Set(briefs.flatMap((b) => (b.cast ?? []).map((m) => rawStageId(m))));
    return new Set(await Promise.all([...keys].map((k) => deriveFoundryId(k).catch(() => null))));
  })();
  return castActorsPromise;
}

/**
 * Which scene person each actor stands for, by actor id: the actor the world sync made for them, and their stage figure
 * (the basic actor a card's token is given), worked out once. So an actor dropped on the stage from the Actors list comes on
 * as the person, with their picture and any name held back.
 */
let personByActorPromise = null;
function personByActor(briefs) {
  personByActorPromise ??= (async () => {
    const out = new Map();
    for (const m of briefs.flatMap((b) => b.cast ?? [])) {
      const key = rawStageId(m);
      const card = portraitIdFor(m);
      const ids = await Promise.all([deriveFoundryId(key).catch(() => null), card ? deriveFoundryId(basicSourceId(card)).catch(() => null) : null]);
      for (const id of ids) if (id && !out.has(id)) out.set(id, key);
    }
    return out;
  })();
  return personByActorPromise;
}

/** An actor dropped on the stage from Foundry's Actors list: on where it was dropped, as droppedActorPlan says. */
async function bringDropped(target, uuid, { at = null, sting = null } = {}) {
  const actor = await fromUuid(uuid).catch(() => null);
  const [briefs, own] = await Promise.all([allBriefs(), briefOfScene(target), primeStagePortraits().catch(() => null)]);
  const byActor = await personByActor(briefs);
  const plan = droppedActorPlan({
    actor: actor?.documentName === "Actor" ? { id: actor.id, name: actor.name, img: actor.img, type: actor.type, pack: actor.pack ?? null, isPc: actor.hasPlayerOwner } : null,
    personKeyOf: (id) => byActor.get(id) ?? null,
    own,
    briefs,
    keyOf: rawStageId
  });
  if (plan.kind === "refuse") {
    const why = { missing: "Missing", compendium: "Compendium", kind: "NotAPerson" }[plan.reason];
    ui.notifications?.warn(game.i18n.format(["BLANKINHERITANCE", "Wings", "Drop", why].join("."),{ name: actor?.name ?? "" }));
    return null;
  }
  const descriptor = { ...(plan.kind === "cast" ? summonDescriptorFor(plan.member, sting ?? plan.member.arrival) : { ...plan.descriptor, sting: sting ?? undefined }), byHand: true };
  // someone already on the stage walks to where they were dropped (the summon only notes the spot, for a later entrance)
  const card = `summon-${descriptor.id}`;
  const already = (target.flags?.[NS]?.published?.cards ?? []).some((c) => c.id === card);
  const result = await summonToStage(target, descriptor, { at });
  if (already && at) await game.modules.get(NS)?.api?.blocking?.move?.(target, [{ id: card, at }]);
  return result;
}

/** What each id the finder last offered stands for, so `stagecraft.bring` can put them on the stage. */
const foundIds = new Map();

/**
 * Anyone else the GM can bring on (the finder box on the wings): anyone in any scene's cast, as that scene knows them (their
 * picture, a name held back), then any character or NPC in the world who is not one of them. Nobody already on this stage
 * or in its wings, and none of the world's test fixtures.
 */
async function findAnyone(scene, query) {
  if (!game.user?.isGM || !scene) return [];
  const [briefs, own] = await Promise.all([allBriefs(), briefOfScene(scene), primeStagePortraits().catch(() => null)]);
  const published = scene.getFlag(MODULE_ID, "stage")?.cast ?? [];
  const exclude = new Set();
  for (const m of published) { if (m.portraitId) exclude.add(m.portraitId); if (m.actorId) exclude.add(m.actorId); }
  for (const m of own?.cast ?? []) exclude.add(portraitIdFor(m));
  // an actor the sync made for someone a scene names is that person: they are offered from the scene, never by their actor
  const castActors = await castActorIds(briefs);
  const actors = game.actors.contents
    .filter((a) => (a.type === "character" || a.type === "npc") && !isDiagnosticName(a.name) && !castActors.has(a.id) && !isBasicActor(a))
    .map((a) => ({ id: a.id, name: a.name, img: a.img, isPc: a.hasPlayerOwner }));
  const hits = findInCasts({ query, briefs, actors, exclude, idOf: portraitIdFor, keyOf: rawStageId, nameOf: (m) => displayName(m) ?? rawStageId(m) });
  foundIds.clear();
  return hits.map((h) => {
    if (h.kind === "cast") {
      const id = `cast:${h.briefId}:${h.member.id}`;
      foundIds.set(id, h);
      return { id, name: displayName(h.member) ?? rawStageId(h.member), portrait: h.member.img ?? (stagePortraitKey(h.member) ? stagePortraitFor(stagePortraitKey(h.member)) : null) ?? null, note: h.briefTitle };
    }
    const id = `actor:${h.actor.id}`;
    foundIds.set(id, h);
    return { id, name: h.actor.name, portrait: h.actor.img ?? null, note: game.i18n.localize(h.actor.isPc ? "BLANKINHERITANCE.Wings.Pc" : "BLANKINHERITANCE.Wings.Npc") };
  });
}

/**
 * The GM brought someone on from the wings (Stagecraft's `stagecraft.bring`): the scene's own person through the same
 * descriptor the Runner's Stage key and the entrance chips use, their own arrival unless a way was picked, and standing
 * where they were dropped if they were; or whoever the finder found.
 */
export async function bringOn({ scene, id, way = null, at = null, found = false, uuid = null } = {}) {
  if (!game.user?.isGM || !scene?.id || !id) return null;
  const target = game.scenes.get(scene.id) ?? scene;
  const sting = wayOf(way);
  if (uuid) return bringDropped(target, uuid, { at, sting });
  if (found) {
    const hit = foundIds.get(id);
    if (hit?.kind === "cast") return summonToStage(target, summonDescriptorFor(hit.member, sting ?? hit.member.arrival), { at });
    if (hit?.kind === "actor") return summonToStage(target, { id: hit.actor.id, name: hit.actor.name, img: hit.actor.img, actorId: hit.actor.id, isPc: hit.actor.isPc, sting: sting ?? undefined, byHand: true }, { at });
    return null;
  }
  const brief = await briefOfScene(target);
  const member = (brief?.cast ?? []).find((m) => portraitIdFor(m) === id);
  if (!member) return null;
  return summonToStage(target, summonDescriptorFor(member, sting ?? member.arrival), { at });
}

/**
 * Delete on a card (Stagecraft's `stagecraft.sendOff`; her word, 2026-12-01: "I tried to use the Stagecraft stuff to summon a PC to the stage Chk Chk but nothing appeared ... if I hit
 * delete on a character on stage that should get rid of them from the scene (though we should remember who is specified as
 * being in the scene in case we want to reset that)."): off the stage, by sendOffRule. Who the scene names
 * stays in its brief, so "Scene's people back" (the moments strip) or the episode reset puts them back.
 */
export async function sendOff({ scene, id } = {}) {
  if (!game.user?.isGM || !scene?.id || !id) return null;
  const target = game.scenes.get(scene.id) ?? scene;
  const member = (await readAuthoredCast(target.id)).find((m) => m.portraitId === id);
  const rule = sendOffRule(member);
  if (rule === "party") {
    ui.notifications?.info(game.i18n.format("BLANKINHERITANCE.Wings.Delete.Party", { name: member.label ?? "" }));
    return null;
  }
  if (rule !== "send") return null;
  return removeFromStage(target, id);
}

/**
 * The scene's people as it began (her word, 2026-12-01: "I tried to use the Stagecraft stuff to summon a PC to the stage Chk Chk but nothing appeared ... if I hit
 * delete on a character on stage that should get rid of them from the scene (though we should remember who is specified as
 * being in the scene in case we want to reset that)."): everyone but the party taken off, and the people its brief marks present put
 * back where the scene puts them, as when it was first opened. A character the GM put on by hand goes too.
 */
export async function scenePeopleBack(scene) {
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return [];
  if (!ownsScene(scene.getFlag(MODULE_ID, "sourceId"))) return [];
  await placed(scene);
  for (const m of await readAuthoredCast(scene.id)) {
    if (m.kind !== "pc" || m.byHand === true) await removeFromStage(scene, m.portraitId);
  }
  if (scene.getFlag(MODULE_ID, "presentPlaced")) await scene.unsetFlag(MODULE_ID, "presentPlaced");
  return placePresent(scene);
}

/** The GM's own things on a card's menu (Stagecraft's `api.cards.setCardActions`): send them off, tell their name. */
function cardActions(scene, cardId, card) {
  if (!game.user?.isGM || !scene) return [];
  const published = scene.getFlag?.(MODULE_ID, "stage")?.cast ?? [];
  const { authored = [], known = new Set() } = castMemory.get(scene.id) ?? {};
  return cardActionIds({ cardId, card, published, authored, known }).map((id) => id === "send-off"
    ? { id, label: game.i18n.localize("BLANKINHERITANCE.Wings.Menu.SendOff"), run: () => removeFromStage(game.scenes.get(scene.id) ?? scene, cardId) }
    : { id, label: game.i18n.localize("BLANKINHERITANCE.Wings.Menu.TellName"), run: () => tellNameOf(scene, cardId) });
}

/** Tell the table the real name of someone on the stage, by their card. */
async function tellNameOf(scene, cardId) {
  const real = (await readAuthoredCast(scene.id)).find((m) => m.portraitId === cardId);
  if (!real?.nameKey || !isNameProtected(real)) return null;
  return tellName({ nameKey: real.nameKey, called: real.called, name: real.label });
}

/**
 * Scenes whose present people are being put on now, each with the promise of it: two hooks at once do not both do it,
 * and the party waits for it (summonToStage reads the cast and writes it back, so two writers at once lose one's cards).
 */
const placing = new Map();

/** Wait until any putting-on of this scene's present people has finished (the party and the Book's split wait on it). */
const placed = (scene) => placing.get(scene?.id) ?? Promise.resolve();

/**
 * The first time a scene is opened (its own people have not been put on since the last reset), the people its brief marks
 * `present` are already standing there, brought on quietly before the party (D060). The scene's `presentPlaced` flag says
 * they have been; the episode reset clears it with the stage (admin-actions).
 */
export function placePresent(scene) {
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return Promise.resolve([]);
  if (placing.has(scene.id)) return placing.get(scene.id).then(() => []);
  if (!ownsScene(scene.getFlag(MODULE_ID, "sourceId"))) return Promise.resolve([]);
  const run = (async () => {
    const brief = await briefOfScene(scene);
    const staged = castPlaced({ stage: scene.getFlag(MODULE_ID, "stage"), placed: scene.getFlag(MODULE_ID, "presentPlaced") });
    const members = presentOnOpen({ cast: brief?.cast ?? [], kind: scene.getFlag(MODULE_ID, "kind") ?? null, staged });
    if (members.length) await primeStagePortraits().catch(() => null);
    for (const member of members) await summonToStage(scene, summonDescriptorFor(member, "quiet"));
    if (!staged && brief) await scene.setFlag(MODULE_ID, "presentPlaced", true);
    return members;
  })();
  placing.set(scene.id, run);
  return run.finally(() => placing.delete(scene.id));
}

/* ---------------------------------------------------------------- the stage's controls, in the Book */

/**
 * Where the GM's stage controls stand (Stagecraft's `api.controls.setHome`): in the Book's Stage drawer while it is open; put
 * away while the Book is there with the drawer shut (its Stage key is the way in); and, with no Book on this screen at all,
 * Stagecraft's own small key on the stage.
 */
export function stageControlsHome(doc = document) {
  const book = doc.getElementById("bi-book");
  if (!book) return undefined;
  return book.querySelector("[data-stage-dock]") ?? null;
}

/** The Book has been drawn afresh, or its Stage drawer opened or shut: the controls go where it now says, and its key shows their call. */
export function refreshStageControls() {
  const api = game.modules.get(NS)?.api;
  api?.controls?.refresh?.();
  markStageKey(api?.controls?.state?.());
}

/** The Book's Stage key wears what the controls call for: a dot when a screen is struggling, or a mode such as Edit stage is on. */
function markStageKey(state) {
  const key = document.querySelector('#bi-book [data-action="drawer"][data-drawer="stage"]');
  if (!key) return;
  if (state?.attention) key.dataset.attention = state.attention;
  else delete key.dataset.attention;
}

Hooks.on("stagecraft.controls", (state) => markStageKey(state));

/** An element's box while it is on the screen (drawn, with some size), else null. */
function onScreen(el) {
  const r = el?.getBoundingClientRect?.();
  return r && r.width > 0 && r.height > 0 ? r : null;
}

/**
 * What the adventure's own furniture covers along each edge of this window, in window pixels (Ingram, 2026-11-21: "if I pull
 * the Scene Runner from one side and the Foundry UI from the other side in the camera needs to automatically frame itself to
 * show as much of the scene as possible with a margin around the edge to give a little breathing room"): the GM Book down the
 * left (0 when shut, and on a player's screen), the session rail across the top, and the deck's faceplate along the bottom.
 * The orb rising out of the deck's middle is not counted along the whole edge; formations keep faces clear of it (the cover).
 */
export function furnitureMargins() {
  const vh = window.innerHeight;
  const out = { left: drawerInset() };
  const rail = onScreen(document.getElementById("bi-session-rail"));
  if (rail && rail.top < vh / 3) out.top = rail.bottom;
  const plate = onScreen(document.querySelector("#bi-command-bar.bi-deck"));
  if (plate && plate.bottom > vh / 2) out.bottom = Math.max(0, vh - plate.top);
  return out;
}

/** The deck's faceplate and its orb as they are on this screen now, in window pixels (nothing while it is not shown). */
function deckOnScreen() {
  const shapes = [];
  const plate = document.querySelector("#bi-command-bar.bi-deck")?.getBoundingClientRect();
  if (plate?.width > 0 && plate?.height > 0) shapes.push({ rect: [plate.left, plate.top, plate.right, plate.bottom] });
  const orb = document.querySelector("#bi-command-bar .bi-orb")?.getBoundingClientRect();
  if (orb?.width > 0 && orb?.height > 0) shapes.push({ circle: [orb.left + orb.width / 2, orb.top + orb.height / 2, orb.width / 2] });
  return shapes;
}

/**
 * The stage's own controls in the top of the screen, as they are on this screen now: its Stage key and open panel when they
 * stand on the stage (Stagecraft on its own; in the adventure they stand in the Book), the hint line and the chosen cards'
 * toolbar. Whatever floats at the top keeps below any of them it would otherwise cover (found 2026-10-04: the objectives
 * tracker's header sat over the GM strip's Hide wall at 1920 wide). The stage element itself, for whoever needs to watch it change.
 */
export function stageTopControls() {
  const stage = document.getElementById("stagecraft-stage");
  const rects = [];
  for (const el of stage?.querySelectorAll(".stagecraft-stagekey, .stagecraft-panel, .stagecraft-hint, .stagecraft-seltool") ?? []) {
    if (el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.top < window.innerHeight / 3) rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return { stage, rects };
}

const LOG = "Blank Inheritance | Stagecraft bridge";
let stagesPromise = null;
let stagesLoaded = null;
let stagesAuthored = null;                      // the stages file as written, before the GM's kept places are laid over it

/** The file that says which scenes are stages and how. Read once per page; null if it cannot be. */
export function loadStages() {
  const read = (path) => fetch(foundry.utils.getRoute(path)).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // the places the GM kept at the table are laid over the file's own (brought home by `npm run stages`, deployed with it)
  stagesPromise ??= Promise.all([read(STAGES_PATH), read(KEPT_PATH)]).then(([stages, kept]) => { stagesAuthored = stages; return (stagesLoaded = applyKept(stages, kept)); });
  return stagesPromise;
}

/**
 * A deploy has landed (world-sync.mjs): read the stages file afresh, give the scenes their new descriptions (a scene open
 * now is drawn again from its new one, and laid out on the way), and lay the open scene out again if its description
 * did not change but its people's places did.
 */
export async function reloadStages() {
  stagesPromise = null;
  stagesLoaded = null;
  everyBrief = null;                            // the finder reads the deployed briefs afresh
  castActorsPromise = null;
  if (!game.user?.isGM || !stagecraftActive()) return;
  await loadStages();
  const touched = await applyStages();
  const scene = canvas?.scene;
  if (scene && !touched.includes(scene.name)) await mirrorScene(game.scenes.get(scene.id));
}

/** The time every screen shares, in seconds (Stagecraft's walks and entrances run on it). */
const sharedNow = () => game.time.serverTime / 1000;

/* ---------------------------------------------------------------- moments */

/** The moments a scene's entry offers, as the GM's strip wants them. Synchronous: the stages file is read at start. */
function momentButtons(scene) {
  if (!game.user?.isGM || !stagesLoaded) return [];
  const entry = entryFor(stagesLoaded, scene?.getFlag?.(MODULE_ID, "sourceId"));
  const out = momentsOf(entry).map((m) => ({ id: m.id, label: m.label ?? m.id, tip: m.tip ?? "", run: (s) => playMoment(s, m.id) }));
  // the scene's people as it began: who its brief names stays remembered, whatever Delete took off
  if (ownsScene(scene?.getFlag?.(MODULE_ID, "sourceId"))) out.push({ id: "people-back", label: game.i18n.localize("BLANKINHERITANCE.Wings.PeopleBack"), tip: game.i18n.localize("BLANKINHERITANCE.Wings.PeopleBackTip"), run: (s) => scenePeopleBack(game.scenes.get(s?.id) ?? s) });
  return out;
}

/**
 * Play one of a scene's authored moments: everyone it names walks to their place (looked up by their real id here on the
 * GM's side, never sent), and, if it says so, everyone else goes home.
 */
export async function playMoment(scene, momentId) {
  const api = game.modules.get(NS)?.api;
  if (!api?.blocking || !scene?.flags?.[NS]?.stage || !actingGM()) return [];
  const entry = entryFor(await loadStages(), scene.getFlag(MODULE_ID, "sourceId"));
  const moment = entry?.moments?.[momentId];
  if (!moment) return [];
  const authored = await readAuthoredCast(scene.id);
  const real = new Map(authored.map((m) => [m.portraitId, m]));
  const published = new Map((scene.getFlag(MODULE_ID, "stage")?.cast ?? []).map((m) => [m.portraitId, m]));
  const keyOf = (id) => { const member = published.get(id); return member ? rawKeyOf(member, real.get(id)) : null; };
  const cards = scene.flags?.[NS]?.published?.cards ?? [];
  const moves = momentMoves(moment, cards, keyOf);
  if (moves.length) await api.blocking.move(scene, moves);
  const request = formationRequest(moment.formation, cards, keyOf);
  if (request) await api.blocking.arrange(scene, request.kind, request.opts);
  if (typeof moment.board === "boolean") await api.scenes.setBoard(scene, moment.board);
  if (typeof moment.life === "boolean") await api.scenes.setLife(scene, moment.life);
  return moves;
}

export { stagecraftInstalled, stagecraftActive, stagecraftDraws };

/**
 * Play one of the viewed scene's own lighting looks (the lighting desk's own API). The audio director's `light` cue
 * step reaches it through here rather than touching the module directly — this file, named stagecraft-*.mjs, is the
 * one place in the adventure allowed to mention Stagecraft at all (test/stagecraft-boundary.test.mjs's own rule 3).
 * A silent no-op if the module is not installed or there is no scene to light.
 */
export async function playStagecraftLook(scene, lookId, opts = {}) {
  const api = game.modules.get(NS)?.api;
  if (!api?.lights || !scene) return false;
  return api.lights.play(scene, lookId, opts);
}

/**
 * Every client, GM and players alike (unlike startStagecraftBridge above — readAuthoredCast is GM-only, so
 * mirrorScene is the one place the real presence list gets worked out; this is every OTHER client just reading
 * what it wrote). Keeps the dynamic-music engine's own idea of who is on the stage, and who is held, current:
 * presence once on load and again whenever the flag changes; the grip from Stagecraft's own stagecraft.grab/drop,
 * which fire identically on every screen (the same sync that moves a held card there) so the boost needs no flag
 * of its own. A grab or drop of a card nobody owns a voice for (an unowned prop, or the party's own cards — never
 * in musicVoiceKeys, see voiceKeyByCardId) simply does nothing. Safe to call whether or not Stagecraft, or the
 * engine, is actually in use.
 */
export function startMusicPresenceSync() {
  const apply = async (scene) => {
    if (!scene) return;
    const present = scene.flags?.[MODULE_ID]?.musicPresence ?? [];
    const { setPresence } = await import("./music-engine.mjs");
    setPresence({ present: new Set(present) });
  };
  const voiceKeyFor = (cardId) => (canvas?.scene?.flags?.[MODULE_ID]?.musicVoiceKeys ?? {})[cardId] ?? null;
  let heldCardId = null;
  Hooks.on("updateScene", (scene, changes) => {
    if (changes?.flags?.[MODULE_ID]?.musicPresence !== undefined) apply(scene);
  });
  Hooks.on("canvasReady", (c) => apply(c?.scene ?? canvas?.scene));
  Hooks.on("stagecraft.grab", async (event) => {
    heldCardId = event?.card ?? null;
    const key = voiceKeyFor(heldCardId);
    if (!key) return;
    const { setPresence } = await import("./music-engine.mjs");
    setPresence({ held: key });
  });
  Hooks.on("stagecraft.drop", async (event) => {
    if (!event?.card || event.card !== heldCardId) return;   // a different hand's card; this one's boost still stands
    heldCardId = null;
    const { setPresence } = await import("./music-engine.mjs");
    setPresence({ held: null });
  });
  apply(canvas?.scene);
}

/** Only one GM screen does the writing, so two connected GMs never both do it. */
const actingGM = () => game.user.isGM && (game.users.activeGM ? game.users.activeGM.id === game.user.id : true);

/* ---------------------------------------------------------------- switching it on */

/**
 * If Stagecraft is installed on this server but not switched on in this world, switch it on and reload this page (Foundry
 * reads the module list only when a page loads). Returns true when it is already on.
 */
async function ensureEnabled() {
  if (!stagecraftInstalled()) return false;
  if (stagecraftActive()) return true;
  const config = foundry.utils.deepClone(game.settings.get("core", "moduleConfiguration"));
  config[NS] = true;
  await game.settings.set("core", "moduleConfiguration", config);
  ui.notifications?.info("Stagecraft is being switched on for this world; the page will reload.");
  setTimeout(() => window.location.reload(), 1800);
  return false;
}

/* ---------------------------------------------------------------- scenes */

/** Give every built scene that has an entry its stage description (and take it off a scene that no longer has one). */
export async function applyStages() {
  const stages = await loadStages();
  if (!stages || !actingGM()) return [];
  const touched = [];
  for (const scene of game.scenes) {
    const entry = entryFor(stages, scene.getFlag(MODULE_ID, "sourceId"));
    if (!entry) continue;
    const description = descriptionFor(stages, entry);
    if (JSON.stringify(scene.flags?.[NS]?.stage ?? null) === JSON.stringify(description)) continue;
    try {
      await scene.update({ [`flags.${NS}.stage`]: description });
      touched.push(scene.name);
    } catch (err) {
      console.warn(`${LOG} | could not give "${scene.name}" its stage`, err);
    }
  }
  if (touched.length) console.info(`${LOG} | stage descriptions written: ${touched.join(", ")}`);
  return touched;
}

/** The users who hold a player's card: the players who own the character. */
function ownersOf(actorId) {
  const actor = actorId ? game.actors.get(actorId) : null;
  if (!actor) return [];
  return game.users.filter((u) => !u.isGM && actor.testUserPermission(u, "OWNER")).map((u) => u.id);
}

/** Make a scene's cards agree with the theatre-of-the-mind stage's published cast. */
export async function mirrorScene(scene) {
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return false;
  if (!ownsScene(scene.getFlag(MODULE_ID, "sourceId"))) return false;          // not one of ours: its cast is its own
  const stages = await loadStages();
  const entry = entryFor(stages, scene.getFlag(MODULE_ID, "sourceId")) ?? {};
  const authored = await readAuthoredCast(scene.id);
  // read what is on the scene only now, after the waiting: Stagecraft writes where a card was put down into the same list
  const published = scene.getFlag(MODULE_ID, "stage")?.cast ?? [];
  const existing = scene.flags?.[NS]?.published?.cards ?? [];
  // a deploy that changed how this stage places people: everyone on it walks to their new place, once
  const layout = layoutOf(entry);
  const relayout = scene.getFlag(MODULE_ID, "stageLayout") !== layout;
  const cards = mirrorCards({ published, authored, existing, def: entry, ownersOf, npcOwners: game.users.filter((u) => u.isGM).map((u) => u.id), now: sharedNow() + 0.4, relayout });
  if (sameCards(cards, existing) && !relayout) return false;
  const update = { [`flags.${MODULE_ID}.stageLayout`]: layout };
  if (!sameCards(cards, existing)) {
    update[`flags.${NS}.published`] = { cards, rev: (scene.flags?.[NS]?.published?.rev ?? 0) + 1 };
    // Leitmotifs (design/dynamic-music.md): every client reads this, not just the GM — readAuthoredCast is GM-only,
    // so this is the one place the real person keys are resolved and handed to everyone else.
    update[`flags.${MODULE_ID}.musicPresence`] = presentKeysOf(cards, authored);
    update[`flags.${MODULE_ID}.musicVoiceKeys`] = voiceKeyByCardId(cards, authored);
  }
  await scene.update(update);
  return true;
}

/** The party's characters are on the stage: one card each, held by their player. */
export async function ensureParty(scene) {
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return;
  if (!ownsScene(scene.getFlag(MODULE_ID, "sourceId"))) return;                // not one of ours: nobody is put on it
  if (scene.flags[NS].stage.party === "none") return;                           // the party is not in this scene (a flashback): Stagecraft's own switch
  await placed(scene);                                                           // the scene's own people first: one writer of the cast at a time
  const present = new Set((scene.getFlag(MODULE_ID, "stage")?.cast ?? []).map((m) => m.actorId).filter(Boolean));
  // a split party: only the players the GM Book sent to this page (core/stagecraft-bridge.mjs#partyUsersFor)
  const { bookState } = await import("./book.mjs");
  const st = bookState();
  const allowed = new Set(partyUsersFor(game.users.map((u) => u.id), { live: st.live, here: st.here, briefRef: scene.getFlag(MODULE_ID, "briefRef") }));
  for (const user of game.users) {
    if (!allowed.has(user.id)) continue;
    const actor = !user.isGM ? characterOf(user) : null;
    if (!actor || present.has(actor.id)) continue;
    await summonToStage(scene, { id: actor.id, name: actor.name, img: actor.img, actorId: actor.id, isPc: true });
  }
}

/**
 * The GM Book changed who is where (a split party sent down different roads): a stage on the live page keeps only the recruits
 * sent to it, and gains any who arrive. The Book cues the scene before it records who went, so this runs again once it has.
 */
export async function followBookParty(scene) {
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return;
  if (!ownsScene(scene.getFlag(MODULE_ID, "sourceId"))) return;
  await placed(scene);
  const { bookState } = await import("./book.mjs");
  const st = bookState();
  const allowed = new Set(partyUsersFor(game.users.map((u) => u.id), { live: st.live, here: st.here, briefRef: scene.getFlag(MODULE_ID, "briefRef") }));
  const keep = new Set(game.users.filter((u) => allowed.has(u.id) && characterOf(u)).map((u) => characterOf(u).id));
  for (const m of await readAuthoredCast(scene.id)) {
    if (m.kind === "pc" && m.byHand !== true && m.actorId && !keep.has(m.actorId)) await removeFromStage(scene, m.portraitId);
  }
  await ensureParty(scene);
}

/** A fired trigger may call people onto the stage (the nest wakes). */
async function onTrigger({ trigger }) {
  const scene = canvas?.scene;
  if (!scene?.flags?.[NS]?.stage || !actingGM() || !trigger?.id) return;
  const entry = entryFor(await loadStages(), scene.getFlag(MODULE_ID, "sourceId"));
  for (const who of summonsForTrigger(entry, trigger.id)) {
    await summonToStage(scene, { id: who.id, name: who.name, img: who.img, isPc: false, sting: who.sting ?? "quiet" });
  }
  // the page's own people who leave or step on at this cue (`goes off:`, `comes on:`; QA Q3, 2026-11-24), after the
  // present people were put on, so the two never write the cast at once
  await placed(scene);
  const brief = await briefOfScene(scene);
  const { on, off } = cueChanges({ cast: brief?.cast ?? [], triggerId: trigger.id, published: scene.getFlag(MODULE_ID, "stage")?.cast ?? [], idOf: portraitIdFor });
  for (const member of off) await removeFromStage(scene, portraitIdFor(member));
  for (const member of on) await summonToStage(scene, summonDescriptorFor(member, member.arrival ?? "quiet"));
  // a trigger can also play one of the scene's moments (the fight board goes up, everyone takes their places)
  const moment = entry?.onTrigger?.[trigger.id]?.moment;
  if (moment) {
    // the summoned arrive first: let their cards reach the stage before anyone is sent anywhere
    await new Promise((resolve) => setTimeout(resolve, 600));
    await playMoment(scene, moment);
  }
}

/** A party member's HP changed: on the stage on screen, their card falls down at 0 HP and gets up again above it. */
async function fallByHp(actor) {
  const scene = canvas?.scene;
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return;
  const down = downByHp(actor);
  if (down === null) return;
  const card = cardOfActor(scene.flags?.[NS]?.published?.cards ?? [], actor.id);
  if (!card || (card.down === true) === down) return;
  await game.modules.get(NS)?.api?.cards?.setDown?.(scene, card.id, down);
}

/** The file the kept places are filed in, in the module's storage/, for `npm run stages` to bring home into the stages file. */
export const KEPT_FILE = "stage-places.json";

/** The GM pressed Keep places: where the scene's own people stand is filed, so it can become the stages file's own places. */
async function fileKept({ scene: sceneId, homes }) {
  const scene = game.scenes.get(sceneId);
  const sourceId = scene?.getFlag?.(MODULE_ID, "sourceId");
  if (!sourceId || !actingGM()) return;
  const authored = await readAuthoredCast(scene.id);
  const real = new Map(authored.map((m) => [m.portraitId, m]));
  const published = new Map((scene.getFlag(MODULE_ID, "stage")?.cast ?? []).map((m) => [m.portraitId, m]));
  const keyOf = (id) => { const member = published.get(id); return member ? rawKeyOf(member, real.get(id)) : null; };
  const pcs = new Set((scene.flags?.[NS]?.published?.cards ?? []).filter((c) => c.pc).map((c) => c.id));
  const record = placesRecord(homes, keyOf, pcs);
  if (!Object.keys(record.places).length) return;
  const file = await fetchModuleJson(`storage/${KEPT_FILE}`, { fresh: true }).catch(() => null);
  await writeStorageJson("", KEPT_FILE, withKept(file, sourceId, record, new Date().toISOString()));
}

/** The GM moved the box of chalk: its spot is filed with the kept places, to become the scene entry's `chalk.box`. */
async function fileBox({ scene: sceneId, at }) {
  const scene = game.scenes.get(sceneId);
  const sourceId = scene?.getFlag?.(MODULE_ID, "sourceId");
  if (!sourceId || !actingGM() || !Array.isArray(at)) return;
  const file = await fetchModuleJson(`storage/${KEPT_FILE}`, { fresh: true }).catch(() => null);
  await writeStorageJson("", KEPT_FILE, withKept(file, sourceId, { box: at }, new Date().toISOString()));
}

/** The GM moved a mark or a zone: where they are now is filed with the kept places, to be laid over the entry's own. */
async function fileStage({ scene: sceneId, marks, zones }) {
  const scene = game.scenes.get(sceneId);
  const sourceId = scene?.getFlag?.(MODULE_ID, "sourceId");
  if (!sourceId || !actingGM()) return;
  const file = await fetchModuleJson(`storage/${KEPT_FILE}`, { fresh: true }).catch(() => null);
  // only what differs from the stages file as written: a mark left where its author put it stays the author's to change
  await loadStages();
  const authored = entryFor(stagesAuthored, sourceId)?.description;
  const record = stageRecord(marks, zones, authored);
  await writeStorageJson("", KEPT_FILE, withKept(file, sourceId, record, new Date().toISOString()));
}

/** A party member's conditions changed: their card wears them as badges ("Frightened 2", "Prone"). */
async function badgeByConditions(actor) {
  const scene = canvas?.scene;
  if (!scene?.flags?.[NS]?.stage || !actingGM() || !actor) return;
  const items = actor.itemTypes?.condition ?? actor.items?.filter?.((i) => i.type === "condition");
  const badges = badgesByConditions(items ? [...items].map((i) => ({ name: i.name, value: i.system?.value?.isValued ? i.system.value.value : null })) : null);
  if (badges === null) return;
  const card = cardOfActor(scene.flags?.[NS]?.published?.cards ?? [], actor.id);
  if (!card) return;
  await game.modules.get(NS)?.api?.cards?.setBadges?.(scene, card.id, badges);
}

/** The fight's turn moved on: the card of whoever's turn it is is lit, and the light goes out when the fight ends. */
async function lightTurn(combat) {
  const scene = canvas?.scene;
  if (!scene?.flags?.[NS]?.stage || !actingGM()) return;
  const who = combat?.started ? combat.combatant : null;
  const card = who ? cardOfCombatant(scene.flags?.[NS]?.published?.cards ?? [], { actorId: who.actorId, name: who.name }) : null;
  await game.modules.get(NS)?.api?.cards?.setTurn?.(scene, card?.id ?? null);
}

/* ---------------------------------------------------------------- start */

/** Called once the world is ready. */
export async function startStagecraftBridge() {
  if (!game.user.isGM) return;
  if (!(await ensureEnabled())) return;
  // The dynamic-music strip docks on the lighting desk the same way (design/dynamic-music.md): the strip itself
  // knows nothing of Stagecraft, this file is just where it is handed over.
  const { buildMusicStrip } = await import("./music-strip.mjs");
  game.modules.get(NS)?.api?.desk?.addStrip?.(buildMusicStrip);
  await loadStages();
  await applyStages();
  const sync = (scene) => mirrorScene(scene).catch((err) => console.warn(`${LOG} | could not mirror the cast`, err));
  // the theatre-of-the-mind stage's cast changed: the cards follow
  Hooks.on("updateScene", (scene, changes) => {
    if (changes?.flags?.[MODULE_ID]?.stage !== undefined) sync(scene);
    // a scene cut to for the first time: its present people are there as the table arrives
    if (changes?.active === true) placePresent(scene).catch((err) => console.warn(`${LOG} | could not put the present people on the stage`, err));
  });
  // the GM Book recorded who went where: the stage on its live page shows only those recruits
  Hooks.on("updateSetting", (setting) => {
    if (setting?.key !== `${MODULE_ID}.bookState`) return;
    followBookParty(canvas?.scene ? game.scenes.get(canvas.scene.id) : null).then(() => sync(canvas?.scene)).catch((err) => console.warn(`${LOG} | could not follow the Book's party`, err));
  });
  // the GM brought someone on from the stage's wings
  Hooks.on("stagecraft.bring", (event) => { bringOn(event).catch((err) => console.warn(`${LOG} | could not bring them on`, err)); });
  // the GM pressed Delete on a card
  Hooks.on("stagecraft.sendOff", (event) => { sendOff(event).catch((err) => console.warn(`${LOG} | could not send them off`, err)); });
  // a scene came into the world (the sync built it) or is opened: it gets its stage, its party and its cards
  Hooks.on("createScene", () => { applyStages().catch(() => {}); });
  Hooks.on("canvasReady", async (c) => {
    const scene = c?.scene ?? canvas?.scene;
    if (!scene) return;
    await applyStages().catch(() => {});
    // present people first: whether the stage has been set yet is read before the party is put on it
    await placePresent(game.scenes.get(scene.id)).catch((err) => console.warn(`${LOG} | could not put the present people on the stage`, err));
    await ensureParty(game.scenes.get(scene.id)).catch((err) => console.warn(`${LOG} | could not put the party on the stage`, err));
    await sync(game.scenes.get(scene.id));
  });
  // somebody was given a character: their card
  Hooks.on("updateUser", (user, changes) => {
    if (changes.character === undefined) return;
    ensureParty(canvas?.scene).then(() => sync(canvas?.scene)).catch(() => {});
  });
  Hooks.on("blankInheritance.triggerFired", (event) => { onTrigger(event).catch((err) => console.warn(`${LOG} | a trigger could not call anyone`, err)); });
  // a character at 0 HP falls down on the stage, and gets back up when healed
  Hooks.on("updateActor", (actor, changes) => {
    if (changes?.system?.attributes?.hp === undefined) return;
    fallByHp(actor).catch((err) => console.warn(`${LOG} | could not knock ${actor?.name} down`, err));
  });
  // conditions on a character are badges on their card; the fight's turn lights a card
  const conditionChanged = (item) => { if (item?.type === "condition" && item.parent?.documentName === "Actor") badgeByConditions(item.parent).catch((err) => console.warn(`${LOG} | could not badge ${item.parent?.name}`, err)); };
  for (const hook of ["createItem", "updateItem", "deleteItem"]) Hooks.on(hook, conditionChanged);
  Hooks.on("stagecraft.keep", (event) => { fileKept(event).catch((err) => console.warn(`${LOG} | could not file the kept places`, err)); });
  Hooks.on("stagecraft.keepBox", (event) => { fileBox(event).catch((err) => console.warn(`${LOG} | could not file the chalk box`, err)); });
  Hooks.on("stagecraft.keepStage", (event) => { fileStage(event).catch((err) => console.warn(`${LOG} | could not file the stage edit`, err)); });
  Hooks.on("updateCombat", (combat, changes) => {
    if (changes?.turn === undefined && changes?.round === undefined && changes?.started === undefined) return;
    lightTurn(combat).catch((err) => console.warn(`${LOG} | could not light the turn`, err));
  });
  Hooks.on("deleteCombat", () => { lightTurn(null).catch(() => {}); });
  if (canvas?.scene) {
    await placePresent(canvas.scene).catch(() => {});
    await ensureParty(canvas.scene).catch(() => {});
    await sync(canvas.scene);
  }
}
