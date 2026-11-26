/**
 * The Directorate band over an sf2e character sheet — the pure half.
 *
 * Ingram, 2026-11-26: "go into the character sheets and reskin those completely too, even expanding them a little to
 * allow for new Directorate flavoured text and kanji to be added." sf2e's sheet is its classic CharacterSheetPF2e; we
 * never fork its templates. foundry/dossier-band.mjs puts this band above sf2e's form on every render, and the bridge
 * (bi-foundry-bridge.css, "the character sheet") draws it. The band holds no input and takes no pointer events, so
 * nothing of the sheet's own working changes.
 *
 * Every Japanese word here is a standard dictionary word, and every character is in the bundled UI font subset
 * (tools/font-pipeline/fonts.json, uiKanji; test/tier1-dossier-band.test.mjs checks it):
 *   部外秘  bugaihi        "confidential: not for outside the department", the standard classification stamp
 *   搭乗員記録 toujouin kiroku "crew record" (搭乗員, crew aboard a craft; 記録, record)
 * The English names only the Directorate and Section Nine, both from story/DEPTH.md; nothing about the six themselves
 * (D75): the file number is made from the actor's id, not from anything about the character.
 */

/** The band's words, in one place, so a change of wording is a change of one line. */
export const DOSSIER_WORDS = Object.freeze({
  stamp: "部外秘",
  title: "The Directorate · Section Nine",
  subtitleJa: "搭乗員記録",
  subtitleEn: "crew record",   // 搭乗員記録 is a crew record; a personnel record would be 人事記録
  file: "File"
});

/** Sheet size with the band: sf2e opens a character sheet at 750 x 750; the band adds its height and a little width. */
export const SHEET_DEFAULT = Object.freeze({ width: 750, height: 750 });
export const SHEET_WITH_BAND = Object.freeze({ width: 790, height: 806 });

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * A short file number for an actor: the first six characters of its id, upper case. Stable for the life of the
 * actor, unique enough to tell six sheets apart, and saying nothing about the character.
 */
export function fileNumber(actorId) {
  const id = String(actorId ?? "").replace(/[^A-Za-z0-9]/g, "");
  return id ? id.slice(0, 6).toUpperCase() : "------";
}

/** The band's markup. */
export function dossierBandHtml({ actorId, words = DOSSIER_WORDS } = {}) {
  return (
    // Hidden by its own inline style until the theme shows it (bi-foundry-bridge.css), so switching the theme off
    // hides the band too. Not the `hidden` attribute: Foundry's reset holds [hidden] at display:none !important in an
    // earlier layer, which no later layer can undo.
    `<header class="bi-dossier-band" style="display: none" aria-hidden="true">` +
    `<span class="bi-dossier-band__stamp">${escapeHtml(words.stamp)}</span>` +
    `<span class="bi-dossier-band__title"><b>${escapeHtml(words.title)}</b>` +
    `<span>${escapeHtml(words.subtitleJa)} · ${escapeHtml(words.subtitleEn)}</span></span>` +
    `<span class="bi-dossier-band__file">${escapeHtml(words.file)} ${escapeHtml(fileNumber(actorId))}</span>` +
    `</header>`
  );
}

/**
 * The size to give a sheet when the band first appears: only a sheet still at sf2e's own default grows, so a sheet
 * someone has resized is never touched. Returns null when nothing should change.
 */
export function sheetSizeWithBand({ width, height } = {}) {
  return width === SHEET_DEFAULT.width && height === SHEET_DEFAULT.height ? { ...SHEET_WITH_BAND } : null;
}
