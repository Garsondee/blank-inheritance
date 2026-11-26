/**
 * The Codex in Foundry (design/linked-story.md, D098): the GM-only journal canon builds, kept in step with the world and
 * opened from the GM Book. The deciding and the writing of every page is core/codex.mjs; this is the thin half that talks
 * to Foundry, through its own Document API and nothing else (design/foundry-module-design.md, Safety).
 *
 * One JournalEntry, "The Codex", default ownership NONE (a GM always sees every document; a player is shown nothing),
 * a page per person, place, group, thing, thread and question. Its ids are derived, so a re-sync lands on the same documents
 * and the links between pages keep working. It is generated: the page says so, and an edit made here is overwritten the next
 * time canon changes, because the story is changed on the plot timeline, not in a journal.
 *
 * Since 26 November 2026 (D189, the canon cut) data/campaign/codex.json is no longer rebuilt from canon: it stays as it was,
 * empty since D154, so the journal has no pages until 2.0 has a Codex of its own.
 */
import { fetchModuleJson } from "./io.mjs";
import { buildJournalEntryData } from "../core/generators/journal.mjs";
import { contentHash } from "../core/ids.mjs";
import { CODEX_PATH, buildCodexSource, codexIds, entryFor } from "../core/codex.mjs";

const MODULE_ID = "blank-inheritance";
const NONE = 0;

/** The Codex journal in this world, if it has been written. */
export function codexJournal() {
  // A real Collection and a plain Map both iterate their documents with values().
  return [...(game.journal?.values?.() ?? [])].find((j) => j.getFlag(MODULE_ID, "codex") === true) ?? null;
}

/**
 * Write the Codex if canon has changed since it was last written (a fingerprint of the generated pages is kept on the journal),
 * and leave it alone otherwise. GM only; a failure is reported to the caller and never thrown past it, so a missing file can
 * never stop the rest of the world sync.
 */
export async function syncCodex() {
  if (!game.user?.isGM) return { skipped: true, reason: "only a GM writes the Codex" };
  const codex = await fetchModuleJson(CODEX_PATH, { fresh: true });
  const source = await buildCodexSource(codex);
  const hash = await contentHash(source);
  const data = await buildJournalEntryData(source);
  const existing = game.journal.get(data._id);
  if (existing && existing.getFlag(MODULE_ID, "sourceHash") === hash) return { skipped: true, reason: "canon has not changed", pages: existing.pages?.size ?? 0 };
  if (existing) await existing.delete();
  const created = await JournalEntry.create({ ...data, ownership: { default: NONE } }, { keepId: true, keepEmbeddedIds: true });
  if (created) {
    await created.setFlag(MODULE_ID, "codex", true);
    await created.setFlag(MODULE_ID, "sourceHash", hash);
  }
  return { skipped: false, created: Boolean(created), pages: created?.pages?.size ?? source.pages.length };
}

/**
 * Open the Codex on this client (GM only), at one person's, place's, thread's or question's page when it is named:
 * `openCodex({ castId })` from a GM Book person, `{ npcId }`, `{ entityId }`, or `{ type, id }`. With nothing named, it opens at the top.
 */
export async function openCodex(target = {}) {
  if (!game.user?.isGM) return ui.notifications?.warn?.("The Codex is for the GM.");
  let journal = codexJournal();
  if (!journal) {
    try { await syncCodex(); } catch (err) { console.error("Blank Inheritance | The Codex could not be written:", err); }
    journal = codexJournal();
  }
  if (!journal) return ui.notifications?.warn?.("The Codex has not been written yet: run Blank Inheritance: Update the World.");
  let pageId = null;
  try {
    const codex = await fetchModuleJson(CODEX_PATH);
    const wanted = target.type && target.id ? { type: target.type, id: target.id } : entryFor(codex, target);
    if (wanted) pageId = (await codexIds(codex)).pageIds.get(`${wanted.type}:${wanted.id}`) ?? null;
  } catch (err) {
    console.warn("Blank Inheritance | The Codex opened without a page:", err);
  }
  return journal.sheet?.render(true, pageId ? { pageId } : {});
}
