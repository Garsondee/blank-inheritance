/**
 * Kurose's own backgrounds in the world (core/generators/background.mjs says what each is; D150, E0, card bi-a67.9.1).
 *
 * The world sync builds one world Item per data/backgrounds file, in the Item folder "Kurose's own backgrounds", at a
 * deterministic id, players able to read it (OBSERVER: the induction terminal runs on the player's own client and embeds it from
 * there, and its text is the player's to read). Unchanged files are left alone (a source hash); a file that left the build has its
 * Item retired, never deleted (core/retire.mjs). The terminal reads the same files for its list, and finds the Item by its source.
 * GM only for the writing; the reading is anyone's.
 */

import { contentHash, deriveFoundryId } from "../core/ids.mjs";
import {
  BACKGROUND_DATA_DIR,
  BACKGROUND_FOLDER,
  BACKGROUND_KIND,
  MODULE_ID,
  backgroundItemData,
  backgroundItemSeed,
  backgroundProblems,
  backgroundSourceId
} from "../core/generators/background.mjs";
import { fetchModuleJson, listModuleJsonIds } from "./io.mjs";
import { isRetired } from "../core/retire.mjs";
import { releaseRetired, retireDocument } from "./retire.mjs";

const OBSERVER = 2;

/** Every background file the build ships, read; a file that cannot be read or built is reported, never fatal. */
export async function loadKuroseBackgrounds() {
  const ids = await listModuleJsonIds(BACKGROUND_DATA_DIR);
  const specs = [];
  const problems = [];
  for (const id of ids.sort()) {
    try {
      const spec = await fetchModuleJson(`${BACKGROUND_DATA_DIR}/${id}.json`);
      const wrong = backgroundProblems(spec);
      if (wrong.length) problems.push(`background "${id}": ${wrong.join("; ")}`);
      else specs.push(spec);
    } catch (err) {
      problems.push(`background "${id}" could not be read: ${err?.message ?? err}`);
    }
  }
  return { specs, problems };
}

/**
 * The terminal's list entries for Kurose's own backgrounds, in the background catalogue's shape, read from the world Items the
 * sync built (each carries its entry as a flag). Not from the files: the terminal runs on a player's client, and a player may not
 * browse the module's folders (FilePicker), so a listing there comes back empty (found in the rig, 2026-11-23).
 */
export async function kuroseCatalogueEntries() {
  return (game.items?.filter?.((i) => i.getFlag(MODULE_ID, "kind") === BACKGROUND_KIND && !isRetired(i.flags)) ?? [])
    .map((i) => i.getFlag(MODULE_ID, "catalogue"))
    .filter((entry) => entry?.id && entry.kurose === true)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The world Item a Kurose background is, by its id, or null when the world sync has not built it yet. */
export function kuroseBackgroundItem(id) {
  const source = backgroundSourceId(id);
  return game.items?.find?.((i) => i.getFlag(MODULE_ID, "sourceId") === source && !isRetired(i.flags)) ?? null;
}

async function ensureFolder() {
  const id = await deriveFoundryId(BACKGROUND_FOLDER.seed);
  const existing = game.folders.get(id);
  if (existing) return existing;
  return Folder.create({ _id: id, name: BACKGROUND_FOLDER.name, type: "Item", sorting: "a", color: "#7a2e2e", flags: { [MODULE_ID]: { kind: "background-folder" } } }, { keepId: true });
}

/** Build or refresh every Kurose background Item; retire one whose file left the build. Returns what it did, for the sync's card. */
export async function syncKuroseBackgrounds() {
  if (!game.user?.isGM) return { skipped: true, created: [], updated: [], retired: [], problems: [] };
  const { specs, problems } = await loadKuroseBackgrounds();
  const created = [];
  const updated = [];
  const retired = [];
  const folder = specs.length ? await ensureFolder() : null;
  const live = new Set();
  for (const spec of specs) {
    try {
      const id = await deriveFoundryId(backgroundItemSeed(spec.id));
      live.add(backgroundSourceId(spec.id));
      // the hash of what is built, not of the file: a change to the generator refreshes every Item too
      const hash = await contentHash(backgroundItemData(spec));
      const data = backgroundItemData(spec, { sourceHash: hash });
      await releaseRetired(game.items, id);
      const existing = game.items.get(id);
      if (!existing) {
        await Item.create({ _id: id, ...data, folder: folder?.id ?? null, ownership: { default: OBSERVER } }, { keepId: true });
        created.push(spec.name);
      } else if (existing.getFlag(MODULE_ID, "sourceHash") !== hash) {
        await existing.update({ ...data, folder: folder?.id ?? null });
        updated.push(spec.name);
      }
    } catch (err) {
      problems.push(`background "${spec.id}" could not be built: ${err?.message ?? err}`);
    }
  }
  for (const item of game.items.filter((i) => i.getFlag(MODULE_ID, "kind") === BACKGROUND_KIND && !isRetired(i.flags))) {
    if (live.has(item.getFlag(MODULE_ID, "sourceId"))) continue;
    const name = await retireDocument(item, { reason: "its background file left the build" });
    if (name) retired.push(name);
  }
  return { skipped: false, created, updated, retired, problems };
}
