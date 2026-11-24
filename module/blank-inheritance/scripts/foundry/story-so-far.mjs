import { renderProse } from "../core/emphasis.mjs";
/**
 * The Story So Far: what the table has heard, kept where every player can read it again (design/gm-book.md §7).
 *
 * The review of the Scene Runner found that nothing a player heard was kept anywhere: a player who stepped out or
 * misheard had no way back in but asking (PAT-8, P5). The GM Book files two kinds of text here and nothing else: the
 * read-aloud the GM has read out, and each closed scene's `told` line. Both are written for the players by definition,
 * so nothing GM-only can reach this journal through it.
 *
 * One JournalEntry, "The Story So Far", default ownership OBSERVER, a page per scene in play order. Written only from
 * the GM's client, through Foundry's own Document API.
 */

const MODULE_ID = "blank-inheritance";
const FLAG = "storySoFar";
const OBSERVER = 2;

const escape = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function storyJournal({ create = true } = {}) {
  let entry = game.journal?.find((j) => j.getFlag(MODULE_ID, FLAG) === true) ?? null;
  if (!entry && create && game.user?.isGM) {
    entry = await JournalEntry.create({
      name: "The Story So Far",
      ownership: { default: OBSERVER },
      flags: { [MODULE_ID]: { [FLAG]: true } }
    });
  }
  return entry;
}

/** The scene's page, made the first time something is filed on it. */
async function pageFor(entry, { sceneId, n, title }) {
  let page = entry.pages.find((p) => p.getFlag(MODULE_ID, "scene") === sceneId) ?? null;
  if (!page) {
    [page] = await entry.createEmbeddedDocuments("JournalEntryPage", [
      {
        name: title,
        type: "text",
        sort: n * 100,
        text: { content: "", format: 1 },
        flags: { [MODULE_ID]: { scene: sceneId } }
      }
    ]);
  }
  return page;
}

/**
 * File one piece of text on a scene's page, once: a second filing of the same key changes nothing.
 * @param kind  "read" (read-aloud paragraphs) or "told" (a closed scene's line)
 */
export async function fileToStory({ sceneId, n, title, key, kind, paragraphs = [] }) {
  if (!game.user?.isGM || !paragraphs.length) return null;
  const entry = await storyJournal();
  if (!entry) return null;
  const page = await pageFor(entry, { sceneId, n, title });
  const html = page.text?.content ?? "";
  if (html.includes(`data-bi-story="${key}"`)) return page;
  // The players read it again here, so its *italics* are italics (core/emphasis.mjs, escaped first; QA's Q4).
  const body = paragraphs.map((p) => `<p>${renderProse(p, escape)}</p>`).join("");
  const block = kind === "told" ? `<blockquote data-bi-story="${escape(key)}" class="bi-story-told">${body}</blockquote>` : `<div data-bi-story="${escape(key)}" class="bi-story-read">${body}</div>`;
  await page.update({ "text.content": html + block });
  return page;
}

/** Open the journal on this client (the GM's Book header, or a player's own Journal key). */
export async function openStorySoFar() {
  const entry = await storyJournal({ create: game.user?.isGM === true });
  if (!entry) return ui.notifications?.info?.("Nothing has been told yet.");
  return entry.sheet?.render(true);
}
