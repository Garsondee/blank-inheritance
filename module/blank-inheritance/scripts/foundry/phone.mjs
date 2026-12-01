/**
 * The personal comm device, the Foundry-touching half of the shell: a window mounted into #interface, its apps each
 * rendering into the screen's mount. It opens from the pager on the deck, up and outward, its base standing where the
 * pager stands (Ingram, 30 Nov, round three: "move upwards and open outwards whilst still staying locked to the bottom
 * UI"; was: the middle of the space above the deck, her rule of 2026-09-23), and one Casio-style pusher on top opens and
 * closes it ("the open and close needs to be a button on top like the Casio styled buttons").
 *
 * 30 Nov 2026, phase 3 of the deck's 1980s build (design/ui/lcd-gallery/round-2.html, as she chose it): the games are
 * gone ("Remove the games": Snake, Pet and Fortune, with their pure logic and the Pet's client setting); the Radio's
 * loudness controls are the SETUP app ("Into SETUP", her answer of 30 Nov); NET waits greyed and says why (the
 * intranet, reserved, not built); the Session Log stays the GM's. MSG, the messages, came with phase 3b
 * (foundry/comms.mjs and comms-app.mjs; the format agreed with the Watcher Live Play Agent, PHASE-3-COMMS.md).
 */

import { currentEntries, localClock } from "./session-log.mjs";
import { renderRadio } from "./radio-app.mjs";
import { formatLogEntriesForDisplay, pagerLines } from "../core/phone.mjs";
import { onCommsChange, pagerFeedHere } from "./comms.mjs";
import { renderMessages } from "./comms-app.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const MODULE_ID = "blank-inheritance";

/* ------------------------------------------------------------------ */
/*  Session Log app — real data, GM only                              */
/* ------------------------------------------------------------------ */

/** Text the GM typed goes into innerHTML here, so it is escaped first. */
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function renderSessionLog(mount) {
  const rows = formatLogEntriesForDisplay(currentEntries());
  mount.innerHTML = `
    <ol class="bi-comms__log">
      ${
        rows.length
          ? rows
              .map(
                (row) => `
        <li class="bi-comms__log-row" data-tag="${escapeHtml(row.tag ?? "")}">
          <time>${localClock(row.at)}</time>
          ${row.tag ? `<b>${escapeHtml(row.tag)}</b>` : ""}
          <span>${escapeHtml(row.text)}</span>
          ${row.context?.scene ? `<em>${escapeHtml(row.context.scene)}</em>` : ""}
        </li>`
              )
              .join("")
          : `<li class="bi-comms__log-row is-empty">${game.i18n.localize("BLANKINHERITANCE.Phone.SessionLog.Empty")}</li>`
      }
    </ol>`;
  return null; // nothing to tear down -- a static list, no timers/listeners
}

/* ------------------------------------------------------------------ */
/*  The app registry                                                  */
/* ------------------------------------------------------------------ */

const SESSION_LOG_APP = {
  id: "session-log",
  labelKey: "BLANKINHERITANCE.Phone.SessionLog.Title",
  faIcon: "fa-solid fa-clipboard-list",
  render: renderSessionLog
};

/**
 * SETUP: this person's own loudness controls (the Radio, moved in at her word of 30 Nov), writing Foundry's own client
 * volume settings (design/audio-system.md §7.2). Both seats carry it: a GM wants their own level as much as anyone.
 * The GM's table-wide faders live on the Sound Desk, a different thing in a different place.
 */
const SETUP_APP = { id: "setup", labelKey: "BLANKINHERITANCE.Phone.Setup", faIcon: "fa-solid fa-sliders", render: renderRadio };

/** NET: the intranet (fake sites, news, rumours, hints), reserved and not built; its key is greyed and says so. */
const NET_APP = { id: "net", labelKey: "BLANKINHERITANCE.Phone.Net", faIcon: "fa-solid fa-globe", soon: true, render: () => null };

/** MSG: the messages (phase 3b): the table, the players, and the people in the world Ingram has made contactable. */
const MSG_APP = { id: "msg", labelKey: "BLANKINHERITANCE.Phone.Msg", faIcon: "fa-solid fa-comments", render: renderMessages };

const GM_APPS = [MSG_APP, SESSION_LOG_APP, SETUP_APP, NET_APP];
const PLAYER_APPS = [MSG_APP, SETUP_APP, NET_APP];

/* ------------------------------------------------------------------ */
/*  The shell                                                         */
/* ------------------------------------------------------------------ */

export class Phone extends HandlebarsApplicationMixin(ApplicationV2) {
  #open = false;
  #currentAppId = null;
  #cleanupApp = null;

  static DEFAULT_OPTIONS = {
    id: "bi-phone",
    tag: "div",
    classes: ["bi-phone-standalone"],
    window: { frame: false, positioned: false },
    actions: {
      toggle: Phone.#onToggle,
      switchApp: Phone.#onSwitchApp
    }
  };

  static PARTS = {
    body: { template: `modules/${MODULE_ID}/templates/console/phone.hbs` }
  };

  constructor(options = {}) {
    super(options);
    this.#currentAppId = this.apps[0]?.id ?? null;
  }

  get apps() {
    return game.user.isGM ? GM_APPS : PLAYER_APPS;
  }

  /** Same idiom as command-bar.mjs -- persistent chrome mounts into #interface, not document.body. */
  async _insertElement(element) {
    const existing = document.getElementById(element.id);
    if (existing) existing.replaceWith(element);
    else (document.getElementById("interface") ?? document.body).append(element);
    return element;
  }

  /** @override */
  async _prepareContext() {
    const apps = this.apps;
    return {
      open: this.#open,
      apps: apps.map((app) => ({
        id: app.id, labelKey: app.labelKey, faIcon: app.faIcon, current: app.id === this.#currentAppId,
        soon: Boolean(app.soon), soonKey: app.soon ? "BLANKINHERITANCE.Phone.NetSoon" : null
      })),
      currentApp: apps.find((app) => app.id === this.#currentAppId) ?? null
    };
  }

  /**
   * @override
   * Mounts (or re-mounts) the current app's own imperative content — see
   * this file's header for why that content is NOT part of the Handlebars
   * template. Guarded on the mount point's own dataset so switching between
   * closed<->open without changing app never tears down a running game.
   */
  _onRender(context, options) {
    super._onRender?.(context, options);
    const mount = this.element.querySelector("[data-app-mount]");
    if (!mount || mount.dataset.mountedApp === this.#currentAppId) return;

    this.#cleanupApp?.();
    this.#cleanupApp = null;
    mount.innerHTML = "";

    const app = this.apps.find((a) => a.id === this.#currentAppId);
    if (app) this.#cleanupApp = app.render(mount) ?? null;
    mount.dataset.mountedApp = this.#currentAppId ?? "";
  }

  /** @override */
  async close(options) {
    this.#cleanupApp?.();
    this.#cleanupApp = null;
    return super.close(options);
  }

  /** Open or close the device from outside its own button — the deck's Comms pill. */
  toggle() {
    Phone.#onToggle.call(this);
  }

  /** Whether the device is up. */
  get isOpen() {
    return this.#open;
  }

  /**
   * Re-mount the app on screen if it is `appId` — the Session Log, when a
   * new entry lands while the device is open. Anything else on screen (SETUP,
   * mid-adjustment) is left alone.
   */
  refreshApp(appId) {
    if (!this.#open || this.#currentAppId !== appId) return;
    const mount = this.element?.querySelector("[data-app-mount]");
    if (mount) mount.dataset.mountedApp = "";
    this.render();
  }

  static #onToggle() {
    this.#open = !this.#open;
    // opening: the device stands where the pager is, so where the pager is, measured now
    if (this.#open) placeComms();
    // A closed device keeps no app running in the background -- tear the
    // current app down and let the next open re-mount it fresh, as switching
    // apps does.
    if (!this.#open) {
      this.#cleanupApp?.();
      this.#cleanupApp = null;
      const mount = this.element.querySelector("[data-app-mount]");
      if (mount) mount.dataset.mountedApp = "";
    }
    this.render();
    // the pager on the deck lifts out while the device is open, and comes back when it is put down
    foundry.applications.instances.get("bi-command-bar")?.render({ parts: ["comms"] });
  }

  static #onSwitchApp(event, target) {
    const app = this.apps.find((a) => a.id === target.dataset.appId);
    // NET is reserved and not built: pressed, it says so (never a dead key)
    if (app?.soon) {
      ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Phone.NetSoon"));
      return;
    }
    this.#currentAppId = target.dataset.appId;
    this.render();
  }
}

let active = null;

/**
 * Where the device stands: on the deck, its base where the pager is (round three, her word: "staying locked to the
 * bottom UI"). The pager lives in the scaled deck and the device outside it, so the pager's left and bottom edges are
 * measured on screen into two variables the device's CSS stands on (as foundry/display.mjs#placeDisplayHotbar does for
 * the hotbar). With no pager drawn, the variables go and the CSS falls back to the deck's top right.
 */
export function placeComms() {
  const style = document.body?.style;
  if (!style) return;
  const pager = document.querySelector("#bi-command-bar .bi-pager");
  const r = pager?.getBoundingClientRect();
  if (!r || !r.width) {
    style.removeProperty("--bi-pager-left");
    style.removeProperty("--bi-pager-bottom");
    return;
  }
  // the left edge since round four: the pager is at the deck's top left, and the device opens rightward from it
  style.setProperty("--bi-pager-left", `${Math.max(0, Math.round(r.left))}px`);
  style.setProperty("--bi-pager-bottom", `${Math.max(0, Math.round(window.innerHeight - r.bottom))}px`);
}

let placeWired = false;

/** Mount the phone, or re-assert an already-mounted one -- same lifecycle as the command bar. */
export function mountPhone() {
  if (!active) {
    active = new Phone();
    // a message came: the pager on the deck shows it (MSG, on the lid, repaints its own lists)
    onCommsChange(() => {
      foundry.applications.instances.get("bi-command-bar")?.render({ parts: ["comms"] });
    });
  }
  active.render({ force: true });
  installEscapeToClose();
  // the deck rescales with the window: measure again once it has (the next frame), so the device stays on the pager
  if (!placeWired) {
    placeWired = true;
    window.addEventListener("resize", () => requestAnimationFrame(placeComms));
  }
  requestAnimationFrame(placeComms);
  return active;
}

let escapeInstalled = false;

/**
 * Escape puts the handset down — one press out, from anywhere
 * (feedback_midsession_ui_one_press). Capture phase, so it is handled before
 * Foundry's own Escape (which would otherwise deselect tokens or open the
 * main menu), and only while the device is actually up; a closed device
 * leaves Escape entirely to Foundry. SETUP's rows read the arrow keys, never
 * Escape, so a level being set is not affected.
 */
function installEscapeToClose() {
  if (escapeInstalled) return;
  escapeInstalled = true;
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !active?.isOpen) return;
    event.preventDefault();
    event.stopPropagation();
    active.toggle();
  }, { capture: true });
}

/** A new log entry: repaint the handset's Session Log if that is what is on screen. */
export function refreshPhoneLog() {
  active?.refreshApp(SESSION_LOG_APP.id);
}

/** Whether the device is open on this screen (the deck's pager lifts out while it is). */
export function phoneIsOpen() {
  return active?.isOpen ?? false;
}

/**
 * The closed device on the deck: its ticker, its count and whether it is out (open). The ticker shows the latest
 * message someone else wrote (or says there are none); the count is the threads with something new for a player, the
 * queue (to answer and replying) for the GM (core/comms.mjs#pagerFeed).
 */
export function deckCommsFor({ seat } = {}) {
  const gm = seat === "director";
  const idle = [game.i18n.localize("BLANKINHERITANCE.Deck.Comms"), game.i18n.localize("BLANKINHERITANCE.Phone.NoMessages")];
  const feed = pagerFeedHere();
  return {
    open: phoneIsOpen(),
    ...pagerLines({ idle, latest: feed.latest, count: feed.count }),
    // what the count counts, on a hand over it: never "queue" (her word, 30 Nov: "don't use that word here")
    countTip: game.i18n.localize(gm ? "BLANKINHERITANCE.Phone.CountTipGm" : "BLANKINHERITANCE.Phone.CountTip")
  };
}

/** Open or close the mounted phone; mounts it first if nothing has yet. */
export function togglePhone() {
  (active ?? mountPhone()).toggle();
}
