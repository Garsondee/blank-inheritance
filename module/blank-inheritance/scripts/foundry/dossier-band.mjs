/**
 * The Directorate band over an sf2e character sheet — the Foundry half. Thin on purpose: core/dossier-band.mjs decides
 * the markup and the size; this only puts it on the sheet.
 *
 * sf2e's character sheet is a classic (V1) application, CharacterSheetPF2e, which rebuilds its window content on every
 * render, so the band is put back on every render. Its render hook passes the inner form only, so the band is placed
 * through the window's own element, above the form, inside .window-content (test/tier3-dossier-band.test.mjs checks
 * the class name and the form in the local sf2e tree).
 */

import { dossierBandHtml, sheetSizeWithBand } from "../core/dossier-band.mjs";

export const SHEET_HOOK = "renderCharacterSheetPF2e";

/**
 * sf2e's own windows that are character sheets in code but not on screen: its attack popout (a strike macro opens it,
 * from the hotbar or an F key) extends CharacterSheetPF2e, so the hook fires for it too. Found live 2026-11-30: the band
 * went on it, its resize fixed the popout's "auto" height, and the strike's buttons were cut off below the band.
 */
export const NOT_A_SHEET = Object.freeze(["attack-popout"]);

export function addDossierBand(app) {
  if ((app?.options?.classes ?? []).some((c) => NOT_A_SHEET.includes(c))) return false;
  const root = app?.element?.[0] ?? app?.element;
  const content = root?.querySelector?.(":scope > .window-content");
  if (!content) return false;
  content.querySelector(":scope > .bi-dossier-band")?.remove();
  content.insertAdjacentHTML("afterbegin", dossierBandHtml({ actorId: app.actor?.id }));
  const size = sheetSizeWithBand(app.position ?? {});
  if (size) app.setPosition(size);
  return true;
}

export function registerDossierBand() {
  Hooks.on(SHEET_HOOK, (app) => {
    try {
      addDossierBand(app);
    } catch (err) {
      console.warn("Blank Inheritance | the Directorate band could not be added to a sheet", err);
    }
  });
}
