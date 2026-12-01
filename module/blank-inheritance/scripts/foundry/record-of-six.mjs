/**
 * The record of the six in Foundry (bd bi-a67.22; the pure half is core/record-of-six.mjs): one GM-only JournalEntry,
 * a page per player's recruit and one for the six together, made when E0's card asks for it and never overwritten, so
 * what the GM wrote is kept. Opening it again adds a page for a player who joined since.
 */

import { RECORD_SOURCE_ID, RECORD_TITLE, TOGETHER_TITLE, readRecord, recordPagesToMake } from "../core/record-of-six.mjs";
import { characterOf } from "./player-character.mjs";

const MODULE_ID = "blank-inheritance";

/** The record's journal, or null. */
export function recordEntry() {
  return game.journal.find((j) => j.getFlag(MODULE_ID, "sourceId") === RECORD_SOURCE_ID) ?? null;
}

/** Make the journal and any missing pages (GM only), then open it. */
export async function openRecordOfSix({ render = true } = {}) {
  if (!game.user.isGM) return null;
  let entry = recordEntry();
  if (!entry) {
    entry = await JournalEntry.create({ name: RECORD_TITLE, ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE }, flags: { [MODULE_ID]: { sourceId: RECORD_SOURCE_ID } } });
  }
  const pages = entry.pages.contents;
  const have = new Set(pages.map((p) => p.getFlag(MODULE_ID, "recordUserId")).filter(Boolean));
  const haveTogether = pages.some((p) => p.getFlag(MODULE_ID, "recordTogether"));
  const players = game.users.filter((u) => !u.isGM).map((u) => ({ id: u.id, name: u.name, character: characterOf(u)?.name ?? null }));
  const plan = recordPagesToMake(players, have, haveTogether);
  if (plan.length) {
    await entry.createEmbeddedDocuments(
      "JournalEntryPage",
      plan.map((p) => ({
        name: p.name,
        type: "text",
        sort: p.sort,
        text: { content: p.html, format: CONST.JOURNAL_ENTRY_PAGE_FORMATS.HTML },
        flags: { [MODULE_ID]: p.kind === "together" ? { recordTogether: true } : { recordUserId: p.userId } }
      }))
    );
  }
  if (render) entry.sheet.render(true);
  return entry;
}

/** A player's record, read back from their page: { road, home, hope, fear, ... }, or null if there is none yet. */
export function recordOf(userId) {
  const page = recordEntry()?.pages.find((p) => p.getFlag(MODULE_ID, "recordUserId") === userId);
  return page ? readRecord(page.text?.content) : null;
}

export { TOGETHER_TITLE };
