/**
 * At a GM's login: can the module still save at the root of its storage folder? (bd bi-a67.20, 2026-11-23.)
 *
 * Found on the live server: an upload to `modules/blank-inheritance/storage/` itself was refused, while one into a subfolder
 * the module had made worked. Almost every record the module keeps is saved at that root: Ingram's GM Book edits and seals,
 * her scene and location edits, the admin reset's snapshot, the Book's state and the harvests that bring play home. Her
 * Edit page and Seal this page say so when they fail; the harvests only warn in the console. So the root is tried once at
 * every GM login, with one small file, and a refusal is said out loud, on a notice that stays until it is dismissed.
 */

import { writeStorageJson } from "./io.mjs";

/** The one file the check writes, overwritten at each login. */
export const STORAGE_PROBE = "storage-check.json";

/** What the GM is told when the root refuses a save, naming what cannot be saved until it is fixed. Pure. */
export function storageRefusedMessage(reason) {
  return (
    `Blank Inheritance cannot save into its storage folder on this server (${reason}). ` +
    "Until it can: Edit page and Seal this page in the GM Book are not kept, the admin reset takes no snapshot, " +
    "and the Book's state, the haunts' attitudes, the notebook and the objectives do not come home. " +
    "Foundry's own red notice beside this one gives the server's reason."
  );
}

/**
 * Try the root once. `write` and `notify` are for a test.
 * @returns {Promise<{ok: boolean, message?: string}>}
 */
export async function checkStorageRoot({ write = writeStorageJson, notify = globalThis.ui?.notifications, now = () => new Date().toISOString(), user = globalThis.game?.user?.name ?? null } = {}) {
  try {
    await write("", STORAGE_PROBE, { at: now(), by: user, note: "Written at every GM login to prove the module can save here (foundry/storage-check.mjs)." });
    return { ok: true };
  } catch (err) {
    const message = storageRefusedMessage(err?.message ?? String(err));
    console.error(`Blank Inheritance | ${message}`);
    notify?.error?.(message, { permanent: true });
    return { ok: false, message };
  }
}
