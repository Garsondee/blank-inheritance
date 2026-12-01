/**
 * Rooms mode at the table (design/stagecraft/rooms.md §4 to §6, stage three of the prototype).
 *
 *   - Every screen draws its own view of the building from the live record (foundry/rooms/live.mjs) and the round's picks
 *     (the choice prompt's world setting), through the bridge: the GM's screen sees the whole building, a player's only
 *     what the table has found, and while a round is open the places that player may go light up.
 *   - A player's press on the plan becomes their pick, sent to the active GM and judged there against where their
 *     character can go; a press on their own token opens their activity, chosen there and saved to their sheet (C147).
 *   - On the GM's screen alone: the round opened ("Where do you go?"), closed by Go (everybody moves at once), the secret
 *     checks the activities call for rolled through sf2e (secret, GM-only), what they found kept on her desk until she
 *     presses Reveal (C147), her other presses (We're here, Search again, Found in time, Play this room), and all of it
 *     written into the Book's record (§4.8).
 *
 * Off unless the world's rooms setting is on (default off): with it off, Stagecraft is never allowed to show a plan on
 * this screen, so a deploy shows the table nothing (the Boss, 28 November 2026).
 */

import { currentLive, writeLive, roomsModeOn, deskRecord, writeDeskRecord } from "./live.mjs";
import { partyRoster, pcsOf } from "./party.mjs";
import { roomsAvailable, roomsCore, allowRoomsMode, drawRooms, hideRooms, onRoomPressed, loadPlan, planLoaded, roomsEntryFor } from "../stagecraft-rooms.mjs";
import { currentChoicePrompt, requestChoicePick, pickRefusal, registerPromptKind, openPreparedPrompt, closeChoicePrompt, choiceRoster } from "../choice-prompt.mjs";
import { ROOMS_PROMPT, openRoomsRound, applyRoomPick, closeRoomsRound, roundOptions, resolveOrder } from "../../core/rooms/round.mjs";
import { roundTriggers, outcomes, pressedCheck, foundInTime, DEGREE_NAMES } from "../../core/rooms/explore.mjs";
import { openLive, partyOf, tokensForDrawing, picksForDrawing, clickTarget, roundLine, lookLine, revealLine, deskModel, publicWords, labelledPlan } from "../../core/rooms/live.mjs";
import { knownOfPlace, keepPlace } from "./places.mjs";
import { recordEvent } from "../../core/book/state.mjs";
import { characterOf } from "../player-character.mjs";

const MODULE_ID = "blank-inheritance";
const t = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));
const randomId = () => foundry.utils.randomID();

/** The GM's own desk record for the building up now: what its checks found and what she has revealed (her browser only). */
let desk = { liveId: null, results: [], found: [] };
const listeners = new Set();
let started = false;

/** Something on the plan or the desk changed: the desk repaints. Returns a function that stops listening. */
export function onRoomsChanged(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const changed = () => {
  for (const fn of listeners) {
    try {
      fn();
    } catch (err) {
      console.error("Blank Inheritance | rooms desk:", err);
    }
  }
};

/** The open round, if it belongs to this building. */
function roundPrompt(live) {
  const prompt = currentChoicePrompt();
  return prompt?.kind === ROOMS_PROMPT && prompt.liveId === live?.id ? prompt : null;
}

// a room's label: the page's (the entry's), else the plan's own (an outside place a way leads out to), else its id
const roomLabels = (plan, entry = null) => ({ ...Object.fromEntries((plan?.rooms ?? []).map((r) => [r.id, r.label ?? r.id])), ...(entry?.labels ?? {}) });
const roomLabel = (plan, landing, entry = null) => roomLabels(plan, entry)[String(landing ?? "").split("@")[0]] ?? landing;

/**
 * Write the live record (the GM's screen alone), with the words the players may see now beside its ids: the found rooms'
 * labels, the people in sight, and how dark the picture goes (core/rooms/live.mjs#publicWords). A player's screen draws
 * from these, never from the page.
 */
async function saveLive(live, entry = null) {
  const e = entry ?? (await roomsEntryFor(game.scenes.get(live.sceneId)));
  const words = e ? { ...publicWords(e, live.state, planLoaded(live.planId)), wash: e.wash ?? null } : live.words ?? null;
  await writeLive({ ...live, words });
}

/* ---------------------------------------------------------------- drawing, on every screen */

let drawing = Promise.resolve();
let retries = 0;

/** Draw this screen's view of the building now (or take the plan down). Calls are taken one at a time, the latest last. */
export function redrawRooms() {
  drawing = drawing.then(drawNow, drawNow);
  return drawing;
}

async function drawNow() {
  try {
    if (!roomsAvailable()) return;
    if (!roomsModeOn()) {
      allowRoomsMode(false);
      return;
    }
    allowRoomsMode(true);
    const live = currentLive();
    if (!live || !live.shown || live.playing || canvas?.scene?.id !== live.sceneId) {
      hideRooms();
      return;
    }
    const plan = await loadPlan(live.planId);
    if (!plan) {
      hideRooms();
      return;
    }
    const isGM = !!game.user?.isGM;
    // the GM's screen draws from the page; a player's from the words her screen published in the live record
    const entry = isGM ? await roomsEntryFor(game.scenes.get(live.sceneId)) : null;
    const words = isGM ? { labels: entry?.labels ?? {}, sheets: entry?.sheets ?? {}, people: entry?.people ?? [], wash: entry?.wash ?? null } : { labels: {}, sheets: {}, people: [], wash: null, ...(live.words ?? {}) };
    const roster = partyRoster();
    const { tokenOf } = partyOf(roster);
    const prompt = roundPrompt(live);
    const mine = isGM ? null : tokenOf[game.user.id] ?? null;
    const targets = prompt && mine && live.state?.tokens?.[mine] ? roomsCore().targetsFor(plan, live.state, mine, { round: live.round.kind }) : [];
    const up = drawRooms({
      plan: labelledPlan(plan, words.labels, words.sheets),
      state: live.state,
      seat: isGM ? "gm" : "player",
      wash: words.wash,
      tokens: tokensForDrawing({ party: roster, people: words.people ?? [] }),
      picks: prompt ? picksForDrawing(prompt, tokenOf) : [],
      targets,
      mine
    });
    // the stage is not up on this screen yet (a reload, a scene still drawing): try again shortly, for half a minute
    if (up) retries = 0;
    else if (retries++ < 30) setTimeout(() => redrawRooms(), 1000);
  } catch (err) {
    console.error("Blank Inheritance | could not draw the floor plan:", err);
  } finally {
    changed();
  }
}

/* ---------------------------------------------------------------- a press on the plan */

async function onPress(press = {}) {
  if (press.user && press.user !== game.user?.id) return;
  const live = currentLive();
  if (!live || !roomsModeOn()) return;
  const { tokenOf } = partyOf(partyRoster());
  const mine = tokenOf[game.user.id] ?? null;
  // a player's own token: what they are doing, chosen there and saved to their sheet (C147)
  if (press.token && press.token === mine) {
    const { openActivityMenu } = await import("./activity-menu.mjs");
    return openActivityMenu(characterOf(game.user));
  }
  if (game.user.isGM) return; // her keys are on her desk
  const prompt = roundPrompt(live);
  if (!prompt || !mine) return;
  const plan = await loadPlan(live.planId);
  const core = roomsCore();
  if (!plan || !core) return;
  // a press on somebody else's token is a press on the room they stand in
  const click = press.token ? { landing: live.state.tokens?.[press.token]?.at ?? null } : press;
  const targets = core.targetsFor(plan, live.state, mine, { round: live.round.kind });
  const ways = Object.fromEntries(core.viewFor(plan, live.state, "player").ways.map((w) => [w.id, { a: w.a, b: w.b }]));
  const target = clickTarget(click, targets, { here: live.state.tokens?.[mine]?.at ?? null, ways });
  if (!target) {
    ui.notifications.info(t("BLANKINHERITANCE.Rooms.NotFromHere"));
    return;
  }
  const again = prompt.picks?.[game.user.id] === target;
  const result = await requestChoicePick(again ? null : target);
  if (!result.ok) ui.notifications.warn(game.i18n.localize(pickRefusal(result.reason)));
}

/** The active GM judges a pick: only where that player's character can go this round, or Something else. */
function judgeRoomPick(prompt, { userId, optionId }) {
  const live = currentLive();
  const plan = planLoaded(live?.planId);
  const core = roomsCore();
  if (!live || !plan || !core || prompt?.liveId !== live.id) return { ok: false, reason: "nothing-to-pick" };
  const token = partyOf(partyRoster()).tokenOf[userId];
  const allowed = token && live.state?.tokens?.[token] ? core.targetsFor(plan, live.state, token, { round: live.round.kind }).map((x) => x.id) : [];
  return applyRoomPick(prompt, { userId, optionId }, allowed);
}

/* ---------------------------------------------------------------- the record */

/** A line into the Book's record of the session (§4.8): what the debrief tells the evening by. */
async function record(live, text) {
  if (!game.user?.isGM || !text) return;
  try {
    const { updateBook, bookState } = await import("../book.mjs");
    const scene = bookState()?.live ?? live?.stage ?? null;
    await updateBook((s) => recordEvent(s, { at: Date.now(), scene, text }));
  } catch (err) {
    console.warn("Blank Inheritance | the rooms record could not be written:", err);
  }
}

/* ---------------------------------------------------------------- the GM's keys */

async function gmContext() {
  if (!game.user?.isGM) return null;
  const live = currentLive();
  if (!live) return null;
  const plan = await loadPlan(live.planId);
  const core = roomsCore();
  const scene = game.scenes.get(live.sceneId);
  const entry = await roomsEntryFor(scene);
  if (!plan || !core || !entry) return null;
  if (desk.liveId !== live.id) desk = { liveId: live.id, ...deskRecord(live.id) };
  // the plan with the page's labels on its rooms, so every line the GM's screen writes names a room as the page does
  return { live, plan: labelledPlan(plan, entry.labels, entry.sheets), core, scene, entry };
}

/** Show the rooms: the plan of this scene's building over its picture, on every screen; the same building as it was left, if it was up before. */
export async function showRooms(scene = canvas?.scene) {
  if (!game.user?.isGM) return null;
  if (!roomsModeOn()) return void ui.notifications.warn(t("BLANKINHERITANCE.Rooms.Off"));
  if (!roomsAvailable()) return void ui.notifications.warn(t("BLANKINHERITANCE.Rooms.NoStagecraft"));
  const entry = await roomsEntryFor(scene);
  if (!entry) return void ui.notifications.warn(t("BLANKINHERITANCE.Rooms.NoRoomsHere", { scene: scene?.name ?? "?" }));
  const plan = await loadPlan(entry.plan);
  const core = roomsCore();
  if (!plan) return void ui.notifications.error(t("BLANKINHERITANCE.Rooms.NoPlan", { plan: entry.plan }));
  let live = currentLive();
  if (live?.sceneId === scene.id && live.planId === entry.plan) {
    live = { ...live, shown: true, playing: null };
  } else {
    const { tokens } = partyOf(partyRoster());
    for (const p of entry.people) tokens[p.id] = { at: p.at, kind: "npc", hidden: p.hidden };
    // the same building as the six left it, if they have been here before (the place's memory, kept between visits)
    const known = entry.placeId ? knownOfPlace(entry.placeId) : null;
    let state = core.startState(plan, { arrive: entry.arrive, tokens, found: known?.found ?? [], revealed: known?.revealed ?? [], unfolded: known?.unfolded ?? [] });
    if (known && Object.keys(known.wayStates ?? {}).length) state = { ...state, wayStates: { ...state.wayStates, ...known.wayStates } };
    live = openLive({ id: randomId(), sceneId: scene.id, stage: scene.getFlag(MODULE_ID, "sourceId") ?? null, entry, state, at: Date.now() });
    desk = { liveId: live.id, results: [], found: [] };
    await writeDeskRecord(live.id, desk);
  }
  await saveLive(live, entry);
  await record(live, t("BLANKINHERITANCE.Rooms.RecordShown", { scene: scene.name }));
  return live;
}

/** Back to the stage: the plan fades and the cards come back; the building keeps its state for when it is shown again. */
export async function backToStage() {
  const live = currentLive();
  if (!game.user?.isGM || !live) return null;
  if (roundPrompt(live)) await closeChoicePrompt();
  await saveLive({ ...live, shown: false, playing: null, round: { ...live.round, open: false } });
  // what they found here is kept for their next visit
  const entry = await roomsEntryFor(game.scenes.get(live.sceneId));
  if (entry?.placeId) await keepPlace(entry.placeId, live.state);
  await record(live, t("BLANKINHERITANCE.Rooms.RecordBack"));
  return true;
}

/** Where do you go? A round of the scene's kind, put to every player at once (her choice prompt, of the rooms kind). */
export async function openRound() {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, core, entry } = c;
  const { members } = partyOf(partyRoster());
  const targetsByToken = Object.fromEntries(members.filter((m) => live.state.tokens?.[m.actorId]).map((m) => [m.actorId, core.targetsFor(plan, live.state, m.actorId, { round: live.round.kind })]));
  const floors = Object.fromEntries(core.viewFor(plan, live.state, "player").floors.map((f) => [f.id, f.label]));
  const spans = (plan.rooms ?? []).filter((r) => (r.floors ?? []).length > 1).map((r) => r.id);
  const options = roundOptions(targetsByToken, roomLabels(plan, entry), { floors, spans });
  const opened = openRoomsRound({ id: randomId(), sceneId: live.sceneId, round: live.round.n + 1, kind: live.round.kind, options, openedAt: Date.now() });
  const prompt = {
    ...opened,
    question: t("BLANKINHERITANCE.Rooms.Question"),
    liveId: live.id,
    options: opened.options.map((o) => (o.isElse ? { ...o, label: game.i18n.localize("BLANKINHERITANCE.ChoicePrompt.ElseLabel"), blurb: game.i18n.localize("BLANKINHERITANCE.ChoicePrompt.ElseBlurb") } : o))
  };
  await openPreparedPrompt(prompt);
  await saveLive({ ...live, round: { ...live.round, open: true } });
  return prompt;
}

/** Go: the round closes and everybody moves at once; what the moves find is drawn, and what the activities call for is rolled, secret. */
export async function go() {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, core, entry } = c;
  const prompt = roundPrompt(live);
  if (!prompt) return void ui.notifications.warn(t("BLANKINHERITANCE.Rooms.NoRoundOpen"));
  const roster = partyRoster();
  const { tokenOf } = partyOf(roster);
  const closed = closeRoomsRound(prompt, choiceRoster(), tokenOf);
  const n = live.round.n + 1;
  const kind = live.round.kind;
  const moved = core.resolveMoves(plan, live.state, closed.moves, { round: kind });
  const positions = Object.fromEntries(roster.filter((m) => moved.state.tokens?.[m.actorId]).map((m) => [m.actorId, moved.state.tokens[m.actorId].at]));
  const triggers = roundTriggers({ round: { kind, n }, positions, moves: moved.moves, rooms: entry.rooms, pcs: pcsOf(roster), found: desk.found, history: live.history, place: entry.place });
  await closeChoicePrompt();
  const next = { ...live, state: moved.state, history: triggers.history, round: { n, kind, open: false } };
  await saveLive(next);
  const nameOf = (id) => roster.find((m) => m.actorId === id || m.userId === id)?.name ?? game.users.get(id)?.name ?? id;
  const labelOf = (target) => prompt.options.find((o) => o.id === target)?.label ?? target;
  await record(next, roundLine({ n, kind, moves: closed.moves, elsewhere: closed.elsewhere, undecided: closed.undecided, nameOf, labelOf }));
  if (moved.refused.length) ui.notifications.warn(t("BLANKINHERITANCE.Rooms.Refused", { names: moved.refused.map((r) => nameOf(r.token)).join(", ") }));
  await rollAll(next, plan, triggers, n);
  return { moved, triggers };
}

/** Roll a check for a character, secret: the `secret` trait and the GM-only message mode both (§11), through sf2e's own statistic. */
async function rollSecret(actor, check) {
  const statistic = actor?.getStatistic?.(check.statistic);
  if (!statistic) return null;
  const roll = await statistic.roll({
    dc: check.dcs.length === 1 && Number.isFinite(check.dcs[0].dc) ? { value: check.dcs[0].dc } : null,
    traits: check.traits ?? ["secret"],
    messageMode: "gm",
    skipDialog: true,
    extraRollOptions: ["rooms:check", `rooms:${check.kind}`]
  });
  if (!roll) return null;
  const d20 = roll.dice?.find?.((d) => d.faces === 20);
  return { total: roll.total, die: d20?.total ?? null };
}

const DEGREE_KEYS = Object.freeze({
  criticalFailure: "BLANKINHERITANCE.Rooms.Degree.criticalFailure",
  failure: "BLANKINHERITANCE.Rooms.Degree.failure",
  success: "BLANKINHERITANCE.Rooms.Degree.success",
  criticalSuccess: "BLANKINHERITANCE.Rooms.Degree.criticalSuccess"
});
const degreeName = (d) => game.i18n.localize(DEGREE_KEYS[DEGREE_NAMES[d]] ?? DEGREE_KEYS.failure);

/** The record's word for what a check came to: what was found, by degree, or that nothing was. */
function outcomeWords(out) {
  if (!out) return t("BLANKINHERITANCE.Rooms.NoRoll");
  if (out.kind === "investigate") return degreeName(out.degree);
  if (out.kind === "avoid-notice") return out.noticedBy.length ? t("BLANKINHERITANCE.Rooms.NoticedBy", { n: out.noticedBy.length }) : t("BLANKINHERITANCE.Rooms.Unnoticed");
  return out.found.length ? out.found.map((f) => `${f.name} (${degreeName(f.degree)})`).join(", ") : t("BLANKINHERITANCE.Rooms.FoundNothing");
}

/** Roll what a round (or a press) calls for, keep it on her desk, and write who looked where into the record. */
async function rollAll(live, plan, { checks = [], facts = [] }, n) {
  const results = [];
  for (const check of checks) {
    const actor = game.actors.get(check.who);
    const roll = await rollSecret(actor, check);
    const out = roll ? outcomes(check, roll) : null;
    const name = actor?.name ?? check.who;
    results.push({ id: randomId(), round: n, kind: check.kind, who: check.who, name, landing: check.landing, total: roll?.total ?? null, die: roll?.die ?? null, out, revealed: [] });
    await record(live, `${lookLine({ who: name, where: roomLabel(plan, check.landing), kind: check.kind === "avoid-notice" ? "notice" : check.kind === "hazard" ? "search" : check.kind })} ${outcomeWords(out)}.`);
  }
  for (const fact of facts) {
    results.push({ id: randomId(), round: n, kind: fact.kind, who: fact.who, name: game.actors.get(fact.who)?.name ?? fact.who, landing: fact.landing, fact, revealed: [] });
  }
  desk = {
    liveId: live.id,
    results: [...desk.results, ...results],
    found: [...new Set([...desk.found, ...results.flatMap((r) => r.out?.found?.map((f) => f.id) ?? []), ...results.filter((r) => r.fact?.kind === "knows").map((r) => r.fact.thing)])]
  };
  await writeDeskRecord(live.id, desk);
  // a scene whose finds reach the plan by themselves (C147's setting)
  if (live.finds === "auto") for (const r of results) for (const f of r.out?.found ?? []) await revealFind(r.id, f.id);
  changed();
}

/** Reveal: one press draws a find on the plan for everybody (C147), after she has described it. */
export async function revealFind(resultId, thingId) {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, core } = c;
  const r = desk.results.find((x) => x.id === resultId);
  const thing = r?.out?.found?.find((x) => x.id === thingId) ?? (r?.fact?.thing === thingId ? { id: thingId, name: r.fact.name, reveals: r.fact.reveals } : null);
  if (!r || !thing) return null;
  const { waysById, rooms } = core.indexPlan(plan);
  let state = live.state;
  if (thing.reveals && waysById.has(thing.reveals)) state = core.reveal(state, { ways: [thing.reveals] });
  else if (thing.reveals && rooms.has(thing.reveals)) state = core.reveal(state, { rooms: [thing.reveals] });
  desk = { ...desk, results: desk.results.map((x) => (x.id === r.id ? { ...x, revealed: [...new Set([...(x.revealed ?? []), thingId])] } : x)) };
  await writeDeskRecord(live.id, desk);
  if (state !== live.state) await saveLive({ ...live, state });
  await record(live, revealLine({ what: thing.name, by: [r.name] }));
  changed();
  return state;
}

/** We're here: the room being played lights on every screen, and she asks each person there what they do. */
export async function weAreHere(landing) {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, core } = c;
  const state = core.setFocus(live.state, live.state.focus === landing ? null : landing);
  await saveLive({ ...live, state });
  if (state.focus) await record(live, t("BLANKINHERITANCE.Rooms.RecordHere", { room: roomLabel(plan, landing) }));
  return state;
}

/** Search again, another way (or a Seek in a danger round): one more secret look for somebody, at what is still hidden there. */
export async function lookAgain(token) {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, entry } = c;
  const landing = live.state.tokens?.[token]?.at;
  const room = entry.rooms?.[String(landing ?? "").split("@")[0]];
  const pc = pcsOf()[token];
  const check = pressedCheck({ kind: live.round.kind === "danger" ? "seek" : "search", who: token, landing, room, pc, found: desk.found });
  if (!check) return void ui.notifications.info(t("BLANKINHERITANCE.Rooms.NothingLeft"));
  await rollAll(live, plan, { checks: [check] }, live.round.n);
  return check;
}

/** Found, in time: a calm room's thorough search, granted with no roll. What is still hidden there is on her desk to reveal. */
export async function foundNow(landing) {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, entry } = c;
  const room = entry.rooms?.[String(landing ?? "").split("@")[0]];
  const things = foundInTime(room, desk.found);
  if (!things.length) return void ui.notifications.info(t("BLANKINHERITANCE.Rooms.NothingLeft"));
  const result = { id: randomId(), round: live.round.n, kind: "found-in-time", who: null, name: t("BLANKINHERITANCE.Rooms.InTime"), landing, out: { kind: "found-in-time", found: things.map((x) => ({ ...x, degree: 2 })), missed: [] }, revealed: [] };
  desk = { ...desk, results: [...desk.results, result], found: [...new Set([...desk.found, ...things.map((x) => x.id)])] };
  await writeDeskRecord(live.id, desk);
  await record(live, t("BLANKINHERITANCE.Rooms.RecordInTime", { room: roomLabel(plan, landing) }));
  changed();
  return result;
}

/** Play this room: the plan comes down on every screen and the room is played on the stage; Back to the plan returns, every token in place. */
export async function playRoom(landing) {
  const c = await gmContext();
  if (!c) return null;
  const { live, plan, core } = c;
  await saveLive({ ...live, playing: landing, state: core.setFocus(live.state, landing) });
  await record(live, t("BLANKINHERITANCE.Rooms.RecordPlay", { room: roomLabel(plan, landing) }));
  return true;
}

export async function backToPlan() {
  const live = currentLive();
  if (!game.user?.isGM || !live) return null;
  await saveLive({ ...live, playing: null, shown: true });
  return true;
}

/** What the GM's desk shows now (core/rooms/live.mjs#deskModel), with the words it needs. */
export async function deskNow() {
  const live = currentLive();
  if (!game.user?.isGM || !live) return { up: false, mode: roomsModeOn() };
  const plan = await loadPlan(live.planId);
  const entry = await roomsEntryFor(game.scenes.get(live.sceneId));
  if (desk.liveId !== live.id) desk = { liveId: live.id, ...deskRecord(live.id) };
  const roster = partyRoster();
  const prompt = roundPrompt(live);
  const occupied = {};
  for (const [id, tok] of Object.entries(live.state?.tokens ?? {})) if (roster.some((m) => m.actorId === id)) (occupied[tok.at] ??= []).push(id);
  const lastRound = desk.results.filter((r) => r.round === live.round.n);
  const order = resolveOrder({ occupied, triggered: lastRound.map((r) => r.landing), relevant: [], floorOf: (landing) => plan?.floors?.findIndex((f) => f.id === String(landing).split("@")[1]) ?? 0 });
  return { ...deskModel({ live, prompt, roster: choiceRoster(), party: roster, labelOf: (landing) => roomLabel(plan, landing, entry), order, results: desk.results }), mode: roomsModeOn() };
}

/* ---------------------------------------------------------------- start */

/** Every screen, at ready: the judge for the GM, the press on the plan, and the drawing kept in step with the world. */
export function startRooms() {
  if (started) return;
  started = true;
  registerPromptKind(ROOMS_PROMPT, { judge: judgeRoomPick });
  onRoomPressed((press) => onPress(press).catch((err) => console.error("Blank Inheritance | a press on the plan:", err)));
  // a rooms round's picks arrive in the choice prompt's world setting: the plan marks them as they come (rooms.md §4.2)
  const onSetting = (setting) => {
    if (setting?.key === `${MODULE_ID}.choicePrompt`) redrawRooms();
  };
  Hooks.on("updateSetting", onSetting);
  Hooks.on("createSetting", onSetting);
  Hooks.on("canvasReady", async () => {
    redrawRooms();
    // the GM's desk comes up by itself on a scene that has rooms, while the world's switch is on
    if (!game.user?.isGM || !roomsModeOn()) return;
    if (await roomsEntryFor(canvas?.scene)) (await import("./desk.mjs")).openRoomsDesk();
  });
  Hooks.on("updateActor", (actor, change) => {
    if (change?.system?.exploration !== undefined || change?.name !== undefined || change?.img !== undefined) redrawRooms();
  });
  Hooks.on("updateUser", (user, change) => {
    if (change?.character !== undefined || change?.color !== undefined) redrawRooms();
  });
  if (game.user?.isGM) {
    const live = currentLive();
    if (live) {
      desk = { liveId: live.id, ...deskRecord(live.id) };
      loadPlan(live.planId);
    }
    // a GM who comes in with a rooms scene already on her screen gets her desk too: that scene was drawn before ready, so
    // the canvasReady above never heard it (regression: the rig's GM logged into an active rooms scene with no desk)
    if (roomsModeOn() && canvas?.scene) {
      roomsEntryFor(canvas.scene)
        .then(async (entry) => entry && (await import("./desk.mjs")).openRoomsDesk())
        .catch((err) => console.warn("Blank Inheritance | could not open the rooms desk:", err));
    }
  }
  redrawRooms();
}
