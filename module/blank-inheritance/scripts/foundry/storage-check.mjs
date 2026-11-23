/**
 * At a GM's login: can the module still save at the root of its storage folder? (bd bi-a67.20, 2026-11-23.)
 *
 * Found on the live server: an upload to `modules/blank-inheritance/storage/` itself was refused, while one into a subfolder
 * the module had made worked. Almost every record the module keeps is saved at that root: Ingram's GM Book edits and seals,
 * her scene and location edits, the admin reset's snapshot, the Book's state and the harvests that bring play home. Her
 * Edit page and Seal this page say so when they fail; the harvests only warn in the console. So the root is tried once at
 * every GM login, with one small file, and a refusal is said out loud, on a notice that stays until it is dismissed.
 *
 * Foundry's server never logs a refused upload: it answers the client `{error}` and nothing else (dist/files/files.mjs), and
 * FilePicker.upload turns that into `false`. So the check posts the upload itself, exactly as FilePicker.upload does
 * (client/applications/apps/file-picker.mjs), and keeps the server's own answer: its status and its words. When the root
 * refuses, the same is tried in a subfolder, and both answers are saved there (storage/test-reports/storage-check.json),
 * where the server can be read without a browser.
 */

const MODULE_ID = "blank-inheritance";

/** The one file the check writes, overwritten at each login. */
export const STORAGE_PROBE = "storage-check.json";
/** Where the diagnosis goes when the root refuses: a subfolder the module already writes into. */
export const DIAGNOSIS_DIR = "test-reports";

/** What the GM is told when the root refuses a save, naming what cannot be saved until it is fixed. Pure. */
export function storageRefusedMessage(reason) {
  return (
    `Blank Inheritance cannot save into its storage folder on this server (${reason}). ` +
    "Until it can: Edit page and Seal this page in the GM Book are not kept, the admin reset takes no snapshot, " +
    "and the Book's state, the haunts' attitudes, the notebook and the objectives do not come home. " +
    `The server's answer is saved in storage/${DIAGNOSIS_DIR}/${STORAGE_PROBE}.`
  );
}

/** The server's answer in words: its error, or its status and the start of whatever else it sent. Pure. */
export function describeAnswer(answer) {
  if (answer?.ok) return "saved";
  if (answer?.body?.error) return `the server said: ${answer.body.error}`;
  if (answer?.thrown) return `the request failed: ${answer.thrown}`;
  return `HTTP ${answer?.status ?? "?"}${answer?.text ? `: ${String(answer.text).replace(/\s+/g, " ").slice(0, 160)}` : ""}`;
}

/**
 * Post one JSON file into storage/<dir> exactly as FilePicker.upload does, and keep the server's answer.
 * @returns {Promise<{ok: boolean, status?: number, body?: object, text?: string, thrown?: string}>}
 */
export async function postToStorage(dir, filename, data, { fetchImpl = globalThis.fetch, route = (p) => globalThis.foundry.utils.getRoute(p) } = {}) {
  const fd = new FormData();
  fd.set("source", "data");
  fd.set("target", `modules/${MODULE_ID}/storage/${dir}`);
  fd.set("upload", new File([JSON.stringify(data, null, 2)], filename, { type: "application/json" }));
  try {
    const response = await fetchImpl(route("upload"), { method: "POST", body: fd });
    const text = await response.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {}
    return { ok: Boolean(body?.path) && !body?.error, status: response.status, body, text: body ? undefined : text };
  } catch (err) {
    return { ok: false, thrown: err?.message ?? String(err) };
  }
}

/**
 * Try the root once; if it refuses, try the subfolder and save both answers there. `post` and `notify` are for a test.
 * @returns {Promise<{ok: boolean, root: object, subfolder?: object, message?: string}>}
 */
export async function checkStorageRoot({ post = postToStorage, notify = globalThis.ui?.notifications, now = () => new Date().toISOString(), user = globalThis.game?.user?.name ?? null, where = globalThis.location?.origin ?? null } = {}) {
  const stamp = { at: now(), by: user, from: where, note: "Written at every GM login to prove the module can save here (foundry/storage-check.mjs)." };
  const root = await post("", STORAGE_PROBE, stamp);
  if (root.ok) return { ok: true, root };
  const subfolder = await post(DIAGNOSIS_DIR, STORAGE_PROBE, { ...stamp, root: { ...root, said: describeAnswer(root) } });
  const message = storageRefusedMessage(describeAnswer(root));
  console.error(`Blank Inheritance | ${message}`, { root, subfolder });
  notify?.error?.(message, { permanent: true });
  return { ok: false, root, subfolder, message };
}
