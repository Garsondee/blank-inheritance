/**
 * The GM's rooms desk (design/stagecraft/rooms.md §4.5, §8.3): the keys of a rooms scene in one small window, until the
 * Book Agent's page carries them under its `## Rooms` (the desk calls the same functions that page will). Show the rooms
 * and Back to the stage; Where do you go? and the picks as they come, then Go; and after Go each occupied room in the
 * order to resolve it, with who is there, We're here, Play this room, Found in time, Search again for each person, and
 * what this round's secret checks found, each find with its Reveal (C147), what to tell, and what was missed. GM only.
 */

import { ROOMS_CORNERS } from "../../core/rooms/live.mjs";
import { onRoomsChanged, deskNow, showRooms, backToStage, openRound, go, weAreHere, playRoom, backToPlan, lookAgain, foundNow, revealFind } from "./table.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const TEMPLATE = "modules/blank-inheritance/templates/rooms/desk.hbs";
const t = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));

let desk = null;

/** Open the GM's rooms desk (GM only). */
export function openRoomsDesk() {
  if (!game.user?.isGM) return null;
  desk ??= new RoomsDesk();
  desk.render({ force: true });
  return desk;
}

const DEGREE_KEYS = Object.freeze({
  criticalFailure: "BLANKINHERITANCE.Rooms.Degree.criticalFailure",
  failure: "BLANKINHERITANCE.Rooms.Degree.failure",
  success: "BLANKINHERITANCE.Rooms.Degree.success",
  criticalSuccess: "BLANKINHERITANCE.Rooms.Degree.criticalSuccess"
});
const degreeName = (d) => game.i18n.localize(DEGREE_KEYS[["criticalFailure", "failure", "success", "criticalSuccess"][d]] ?? DEGREE_KEYS.failure);
/** What each kind of result is called on the desk. */
const KIND_KEYS = Object.freeze({
  search: "BLANKINHERITANCE.Rooms.Kind.search",
  hazard: "BLANKINHERITANCE.Rooms.Kind.hazard",
  seek: "BLANKINHERITANCE.Rooms.Kind.seek",
  investigate: "BLANKINHERITANCE.Rooms.Kind.investigate",
  "avoid-notice": "BLANKINHERITANCE.Rooms.Kind.avoidNotice",
  knows: "BLANKINHERITANCE.Rooms.Kind.knows",
  magic: "BLANKINHERITANCE.Rooms.Kind.magic",
  environment: "BLANKINHERITANCE.Rooms.Kind.environment",
  "found-in-time": "BLANKINHERITANCE.Rooms.Kind.foundInTime"
});

/** One result on the desk: whose check, what it came to, each find with its Reveal, what to tell, what was missed. */
function resultView(r) {
  const finds = (r.out?.found ?? []).map((f) => ({ id: f.id, name: f.name, degree: degreeName(f.degree), tell: f.tell ?? null, reveals: !!f.reveals, revealed: (r.revealed ?? []).includes(f.id) }));
  if (r.fact?.kind === "knows") finds.push({ id: r.fact.thing, name: r.fact.name, degree: t("BLANKINHERITANCE.Rooms.Knows"), tell: r.fact.tell ?? null, reveals: !!r.fact.reveals, revealed: (r.revealed ?? []).includes(r.fact.thing) });
  let line = null;
  if (r.fact?.kind === "magic") line = r.fact.here ? t("BLANKINHERITANCE.Rooms.MagicHere", { rank: r.fact.rank ?? "?", source: r.fact.source ?? "?" }) : t("BLANKINHERITANCE.Rooms.NoMagic", { why: r.fact.why ?? "" });
  else if (r.fact?.kind === "environment") line = r.fact.reading;
  else if (r.out?.kind === "investigate") line = `${degreeName(r.out.degree)}${r.out.said ? `: ${r.out.said}` : ""}`;
  else if (r.out?.kind === "avoid-notice") line = r.out.noticedBy.length ? t("BLANKINHERITANCE.Rooms.NoticedBy", { n: r.out.noticedBy.length }) : t("BLANKINHERITANCE.Rooms.Unnoticed");
  else if (r.out && !finds.length) line = t("BLANKINHERITANCE.Rooms.FoundNothing");
  else if (!r.out && !r.fact) line = t("BLANKINHERITANCE.Rooms.NoRoll");
  return {
    id: r.id,
    who: r.name,
    what: KIND_KEYS[r.kind] ? game.i18n.localize(KIND_KEYS[r.kind]) : r.kind,
    roll: r.total != null ? t("BLANKINHERITANCE.Rooms.Rolled", { total: r.total, die: r.die ?? "?" }) : null,
    line,
    finds,
    missed: r.out?.missed?.length ?? 0
  };
}

class RoomsDesk extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bi-rooms-desk",
    tag: "section",
    classes: ["bi-rooms-desk"],
    window: { title: "BLANKINHERITANCE.Rooms.DeskTitle", icon: "fa-solid fa-building", resizable: true, minimizable: true },
    position: { width: ROOMS_CORNERS.gm.w, height: "auto", left: ROOMS_CORNERS.gm.x, top: ROOMS_CORNERS.gm.y },
    actions: {
      show: () => showRooms(),
      back: () => backToStage(),
      round: () => openRound(),
      go: () => go(),
      here: (event, target) => weAreHere(target.dataset.landing),
      play: (event, target) => playRoom(target.dataset.landing),
      plan: () => backToPlan(),
      again: (event, target) => lookAgain(target.dataset.token),
      intime: (event, target) => foundNow(target.dataset.landing),
      reveal: (event, target) => revealFind(target.dataset.result, target.dataset.thing)
    }
  };

  static PARTS = { body: { template: TEMPLATE } };

  constructor(options = {}) {
    super(options);
    this.stop = onRoomsChanged(() => {
      if (this.rendered) this.render({});
    });
  }

  /** @override */
  async _prepareContext() {
    const m = await deskNow();
    if (!m.up) return { mode: m.mode, up: false, scene: canvas?.scene?.name ?? "" };
    const party = new Map();
    for (const room of m.rooms) {
      room.results = room.results.filter((r) => r.round === m.round.n || r.out?.found?.some((f) => !(r.revealed ?? []).includes(f.id)) || (r.fact?.kind === "knows" && !(r.revealed ?? []).includes(r.fact.thing))).map(resultView);
      for (const who of room.who) party.set(who, room.landing);
    }
    return {
      mode: m.mode,
      up: true,
      shown: m.shown,
      playing: m.playing ? m.rooms.find((r) => r.landing === m.playing)?.label ?? m.playing : null,
      round: m.round,
      roundTitle: t(m.round.kind === "danger" ? "BLANKINHERITANCE.Rooms.RoundDanger" : "BLANKINHERITANCE.Rooms.RoundExplore", { n: m.round.open ? m.round.n + 1 : m.round.n }),
      picking: m.picking,
      waiting: m.waiting.join(", "),
      rooms: m.rooms
    };
  }

  /** @override */
  _onClose(options) {
    super._onClose?.(options);
    this.stop?.();
    if (desk === this) desk = null;
  }
}
