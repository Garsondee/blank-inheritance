/**
 * A player's activity, chosen on their own token on the plan (C147: "Each player's activity is chosen on their token on
 * the plan and saved to their sheet, the sheet being the truth"). A small window of their own exploration activities, the
 * one they are doing marked; a press saves it to their sheet with the same write the sheet's own toggle makes, and every
 * screen's token then wears its badge. Pressing the one they are doing again stops it.
 */

import { activityChoices, activitiesOf, chooseActivity } from "./party.mjs";
import { ACTIVITY_BADGES, ROOMS_CORNERS } from "../../core/rooms/live.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const TEMPLATE = "modules/blank-inheritance/templates/rooms/activity.hbs";

let open = null;

/** Open the menu for a character the player owns (their own, from a press on their token). */
export function openActivityMenu(actor) {
  if (!actor?.isOwner) return null;
  if (open?.actorId === actor.id) {
    open.render({ force: true });
    return open;
  }
  open?.close();
  open = new ActivityMenu(actor.id);
  open.render({ force: true });
  return open;
}

class ActivityMenu extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bi-rooms-activity",
    tag: "section",
    classes: ["bi-rooms-activity"],
    window: { title: "BLANKINHERITANCE.Rooms.ActivityTitle", icon: "fa-solid fa-person-walking", resizable: false, minimizable: false },
    position: { width: ROOMS_CORNERS.player.w, height: "auto", left: ROOMS_CORNERS.player.x, top: ROOMS_CORNERS.player.y },
    actions: { choose: ActivityMenu.#onChoose }
  };

  static PARTS = { body: { template: TEMPLATE } };

  constructor(actorId, options = {}) {
    super(options);
    this.actorId = actorId;
  }

  /** @override */
  async _prepareContext() {
    const actor = game.actors.get(this.actorId);
    const doing = new Set(activitiesOf(actor).map((a) => a.id));
    const choices = activityChoices(actor).map((a) => ({ ...a, icon: ACTIVITY_BADGES[a.slug] ?? "fa-circle-dot", on: doing.has(a.id) }));
    return {
      name: actor?.name ?? "",
      intro: game.i18n.localize("BLANKINHERITANCE.Rooms.ActivityIntro"),
      choices,
      none: choices.length === 0 ? game.i18n.localize("BLANKINHERITANCE.Rooms.ActivityNone") : null
    };
  }

  static async #onChoose(event, target) {
    const actor = game.actors.get(this.actorId);
    const id = target.dataset.itemId;
    const doing = activitiesOf(actor).some((a) => a.id === id);
    await chooseActivity(actor, doing ? null : id);
    // chosen: the window goes, so it stands over the plan no longer (regression: it hid the room its player had to press
    // next); the token's badge shows the choice on every screen, and a press on the token opens it again to change or stop
    await this.close();
  }

  /** @override */
  _onClose(options) {
    super._onClose?.(options);
    if (open === this) open = null;
  }
}
