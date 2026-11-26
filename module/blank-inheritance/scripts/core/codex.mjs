/**
 * The Codex -- the pure half (design/linked-story.md, D098).
 *
 * One GM-only journal with a page for every person, place, group, thing, thread and question in canon. Each page says what
 * canon has settled, what is still Ingram's to decide, who and what it is linked to, and where the GM Book stands on it, and
 * every name on it is a link to that name's own page, so the GM can follow a connection in two clicks without leaving the table.
 *
 * The entries were built from canon by tools/story/codex.mjs into data/campaign/codex.json. Since 26 November 2026 (D189, the
 * canon cut) that build is out of the deploy, so the file is no longer rebuilt: it stays as it was, empty since D154, until
 * 2.0 has a Codex of its own. This turns an entry into a journal
 * page (buildCodexSource, for core/generators/journal.mjs#buildJournalEntryData, so ids are deterministic and every re-sync lands
 * on the same documents) and writes the links as Foundry's own `@UUID[...]{label}` enrichers, which it resolves when a page is shown.
 *
 * What a page leaves out, on purpose: pencil. It is Claude's drafting and Ingram's unread ideas, never play material until she inks
 * it, and a page here is something the GM reads from. Only a count says how much there is. Same rule as the Actor notes (D080).
 *
 * Only tags Foundry's server keeps are written (h3, p, ul, li, strong, em, blockquote): it cleans every HTML field and silently
 * drops the rest, and test/tier3-codex-contract.test.mjs checks the rendered pages against the allowlist in Foundry's own source.
 *
 * Pure: no Foundry globals, no I/O (design/testing-strategy.md §1).
 */
import { deriveFoundryId } from "./ids.mjs";

/** The journal's source id (its Foundry id is derived from it) and the module file it is built from. */
export const CODEX_ID = "codex";
export const CODEX_NAME = "The Codex";
export const CODEX_PATH = "data/campaign/campaign/codex.json";
/** Said at the top of every page, because the sync rewrites them whenever canon changes. */
export const GENERATED_NOTE = "Generated from canon when the world syncs, for the GM only. Change the story on the plot timeline, not here: this page is rewritten when canon changes.";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
/** A link label cannot hold the characters that end an enricher. */
const label = (v) => String(v ?? "").replace(/[\]}]/g, " ").replace(/\s+/g, " ").trim();

const KIND_TITLE = { person: "A person", group: "A group", place: "A place", thing: "A thing", event: "An event", concept: "An idea", thread: "A thread", front: "A front", question: "A question" };
const KNOWN = { everyone: "known by everyone", some: "known by some", few: "known by few", nobody: "known by nobody" };

/** Every entry's Foundry id, and the journal's: { journalId, pageIds: Map(entry id -> page id) }. Entries of different kinds may share an id, so the key is type:id. */
export async function codexIds(codex) {
  const journalId = await deriveFoundryId(CODEX_ID);
  const pageIds = new Map();
  for (const e of codex.entries || []) pageIds.set(`${e.type}:${e.id}`, await deriveFoundryId(`${CODEX_ID}:page:${e.type}:${e.id}`));
  return { journalId, pageIds };
}

/** `@UUID[JournalEntry.<journal>.JournalEntryPage.<page>]{label}` for an entry, or its plain words when canon has no such entry. */
export function linkTo(ids, type, id, text) {
  const page = ids.pageIds.get(`${type}:${id}`);
  return page ? `@UUID[JournalEntry.${ids.journalId}.JournalEntryPage.${page}]{${label(text)}}` : escapeHtml(text);
}

/** Where a fact is told, in words: "from Scene 0", "in assembly", "not scheduled". */
function toldWords(told) {
  if (!told || told === "later") return "not scheduled yet";
  if (told === "start") return "told from Scene 0";
  return `told in ${String(told).replace(/^in:/, "").replace(/^episode-/, "").replace(/--/g, " · ")}`;
}

const li = (html) => `<li>${html}</li>`;
const list = (items) => (items.length ? `<ul>${items.join("")}</ul>` : "");

function entityPage(entry, ctx) {
  const by = ctx.by;
  const out = [`<p><em>${escapeHtml(GENERATED_NOTE)}</em></p>`];
  const title = String(entry.title || "").toLowerCase();
  const names = (entry.names || []).filter((n) => String(n).toLowerCase() !== title);
  out.push(`<p><strong>${escapeHtml(KIND_TITLE[entry.kind] || entry.kind)}</strong>${names.length ? ` · also called ${escapeHtml(names.slice(0, 8).join(", "))}` : ""}</p>`);
  if (entry.settled?.length) {
    out.push("<h3>Settled</h3>");
    out.push(list(entry.settled.map((f) => li(`${escapeHtml(f.text)} <em>(${escapeHtml(KNOWN[f.known] || f.known)} · ${escapeHtml(toldWords(f.told))}${f.status === "provisional" || f.status === "proposal" ? " · awaiting her read" : ""})</em>`))));
  } else out.push("<p>Nothing about it is settled yet.</p>");
  if (entry.open?.length) {
    out.push("<h3>Not decided yet: Ingram's to settle</h3>");
    out.push(list(entry.open.map((f) => li(`${escapeHtml(f.text)}${f.candidates?.length ? ` <em>Candidates: ${escapeHtml(f.candidates.join(" | "))}</em>` : ""}${f.decideBy ? ` <em>Decide by: ${escapeHtml(f.decideBy)}</em>` : ""}`))));
  }
  if (entry.linked?.length) {
    out.push("<h3>Linked to</h3>");
    out.push(list(entry.linked.map((r) => {
      const o = by.get(`entity:${r.id}`);
      const why = [r.out ? `its facts name it (${r.out})` : "", r.in ? `it names this (${r.in})` : "", r.threads?.length ? `thread: ${r.threads.slice(0, 2).map((t) => by.get(`thread:${t}`)?.title || t).join(", ")}` : "", r.questions?.length ? `question: ${r.questions.slice(0, 1).map((q) => by.get(`question:${q}`)?.title || q).join(", ")}` : "", r.pages ? `${r.pages} GM Book page${r.pages > 1 ? "s" : ""} together` : ""].filter(Boolean).join(" · ");
      return li(`${linkTo(ctx.ids, "entity", r.id, o?.title || r.id)} <em>${escapeHtml(why)}</em>`);
    })));
  }
  if (entry.threads?.length || entry.questions?.length) {
    out.push("<h3>Threads and questions</h3>");
    out.push(list([
      ...(entry.threads || []).map((t) => li(`Thread: ${linkTo(ctx.ids, "thread", t, by.get(`thread:${t}`)?.title || t)}`)),
      ...(entry.questions || []).map((q) => li(`Question: ${linkTo(ctx.ids, "question", q, by.get(`question:${q}`)?.title || q)}`)),
    ]));
  }
  if (entry.pages?.length) {
    out.push("<h3>In the GM Book</h3>");
    out.push(list(entry.pages.map((p) => li(`${({ stands: "Stands on", set: "Where it is set:", named: "Named on" })[p.how]} <strong>${escapeHtml(p.title)}</strong>${p.episode ? ` <em>(${escapeHtml(p.episode)}${p.where ? ` · ${escapeHtml(p.where)}` : ""})</em>` : ""}`))));
  }
  if (entry.pencil) out.push(`<p><em>${entry.pencil} more fact${entry.pencil === 1 ? "" : "s"} about it ${entry.pencil === 1 ? "is" : "are"} pencil: not shown here, and on the plot timeline.</em></p>`);
  return out.join("");
}

function threadPage(entry, ctx) {
  const by = ctx.by;
  const out = [`<p><em>${escapeHtml(GENERATED_NOTE)}</em></p>`, `<p><strong>${escapeHtml(KIND_TITLE[entry.kind] || "A thread")}</strong>${entry.lane ? ` · ${escapeHtml(entry.lane)}` : ""}</p>`];
  if (entry.text) out.push(`<p>${escapeHtml(entry.text)}</p>`);
  if (entry.impulse) out.push(`<p><strong>What it wants:</strong> ${escapeHtml(entry.impulse)}</p>`);
  if (entry.doom) out.push(`<p><strong>Where it ends if nobody stops it:</strong> ${escapeHtml(entry.doom)}</p>`);
  if (entry.entities?.length) { out.push("<h3>Who and what is in it</h3>"); out.push(list(entry.entities.map((e) => li(linkTo(ctx.ids, "entity", e, by.get(`entity:${e}`)?.title || e))))); }
  if (entry.clocks?.length) { out.push("<h3>Its clocks</h3>"); out.push(list(entry.clocks.map((c) => li(`<strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.steps.join(" → "))}`)))); }
  return out.join("");
}

function questionPage(entry, ctx) {
  const out = [`<p><em>${escapeHtml(GENERATED_NOTE)}</em></p>`, "<p><strong>A question the table pursues</strong></p>"];
  if (entry.text) out.push(`<p>${escapeHtml(entry.text)}</p>`);
  out.push(`<p><strong>Answer:</strong> ${escapeHtml(entry.answer || "not written yet")}${entry.misdirect ? ` · <strong>The belief that misleads:</strong> ${escapeHtml(entry.misdirect)}` : ""}</p>`);
  out.push(`<p>Raised ${escapeHtml(entry.raised ? toldWords(entry.raised).replace(/^told /, "") : "nowhere yet")} · answered ${escapeHtml(entry.answered ? toldWords(entry.answered).replace(/^told /, "") : "not yet")}.</p>`);
  if (entry.roads?.length) { out.push("<h3>The roads to the answer</h3>"); out.push(list(entry.roads.map((r) => li(`${r.core ? "<strong>Core road</strong> · " : ""}${escapeHtml(r.kind || "clue")}: ${escapeHtml(r.fact || "")}`)))); }
  void ctx;
  return out.join("");
}

/** One entry as the HTML of its journal page. */
export function codexPageHtml(entry, ctx) {
  if (entry.type === "thread") return threadPage(entry, ctx);
  if (entry.type === "question") return questionPage(entry, ctx);
  return entityPage(entry, ctx);
}

/**
 * The journal as buildJournalEntryData's {id, name, pages} input: a page per entry, in the order the file lists them (people,
 * groups, places, things, events, ideas, then threads and questions).
 */
export async function buildCodexSource(codex) {
  const ids = await codexIds(codex);
  const by = new Map((codex.entries || []).map((e) => [`${e.type}:${e.id}`, e]));
  const ctx = { ids, by };
  return {
    id: CODEX_ID,
    name: CODEX_NAME,
    pages: (codex.entries || []).map((e) => ({ id: `${e.type}:${e.id}`, name: e.title, content: codexPageHtml(e, ctx), titleLevel: 1 })),
  };
}

/** The page the Codex opens for a cast person or an NPC file: its entity's, or null. */
export function entryFor(codex, { castId = null, npcId = null, entityId = null } = {}) {
  const id = entityId || (castId && codex.byCast?.[castId]) || (npcId && codex.byNpc?.[npcId]) || null;
  return id && (codex.entries || []).some((e) => e.type === "entity" && e.id === id) ? { type: "entity", id } : null;
}
