/**
 * The way into the admin panel: the Admin key on the GM Book's top line, wide, red and bold (Ingram, 2026-11-21: "the admin
 * button, could we move that into the Scene Runner too please. Make it big and bold, but it doesn't need to be square").
 * Until then it was a square launch key standing on its own at the right-hand end of the macro bar, measured into place
 * beside the sidebar (2026-10-01); the Book is where the GM's hand is, and the key there covers nothing of the stage.
 *
 * The panel itself lives in admin-panel.mjs; this file is only the way in. GM-only by construction: the Book is never
 * mounted on a player's client. No static import of admin-panel.mjs: that file pulls in most of the admin tooling, so the
 * panel is loaded on the first press instead.
 */

/** The panel's own window id (AdminPanel.DEFAULT_OPTIONS.id). */
const PANEL_ID = "bi-admin";

/** Is the admin panel open on this screen? */
export const adminPanelOpen = () => Boolean(foundry.applications.instances.get(PANEL_ID)?.rendered);

/** The Admin key pressed: open the panel, or put it away if it is already open. Returns whether it is open now. */
export async function toggleAdminPanel() {
  const panel = foundry.applications.instances.get(PANEL_ID);
  if (panel?.rendered) {
    await panel.close();
    return false;
  }
  const { openAdminPanel } = await import("./admin-panel.mjs");
  openAdminPanel();
  return true;
}

/** Light or release the Book's key as the panel opens and closes, without drawing the Book again. */
function showOpen(open) {
  const button = document.querySelector("#bi-book .bi-book__admin");
  button?.classList.toggle("is-open", open);
  button?.setAttribute("aria-pressed", String(open));
}

let hooked = false;

/** ready, on a GM's client: the Book's Admin key lights while the panel is open. A player's client never needs it. */
export function watchAdminPanel() {
  if (!game.user?.isGM || hooked) return;
  hooked = true;
  Hooks.on("renderAdminPanel", () => showOpen(true));
  Hooks.on("closeAdminPanel", () => showOpen(false));
}
