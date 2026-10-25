/**
 * Canaries: strings that must never reach a player. Pure.
 *
 * The leak scan (browser/probes.js `leak`) searches each player's page, and the documents Foundry sent to that client, for them. They
 * come from what the GM Book marks GM-only: a page's `## Secrets` (behind a deliberate press in the Book, never read out) and a
 * haunt's `hold in reserve`, plus any string the caller adds. A canary shorter than 12 characters is dropped: a short phrase is not
 * distinctive enough to mean a leak, and a false S0 costs more trust than it earns.
 *
 * Two severities follow from where a canary is found: on the VISIBLE page it is a leak (S0, the player is reading the GM's page); only in
 * the client's documents it is the known exposure of GitHub #212 (Foundry sends players every document; ownership does not hide it from
 * a browser), recorded for the report and not an S0.
 */

/** The GM-only lines of a set of Book episodes (compiled, data/book/<id>.json), each with where it came from. */
export function secretLines(books) {
  const out = [];
  for (const book of books) {
    for (const page of book.scenes ?? []) {
      for (const text of page.secrets ?? []) if (typeof text === "string") out.push({ scene: page.id, field: "secrets", text: text.trim() });
      const reserve = page.placeNotes?.holdInReserve;
      if (typeof reserve === "string") out.push({ scene: page.id, field: "hold in reserve", text: reserve.trim() });
    }
  }
  return out;
}

/** Distinct, distinctive strings to search for: the opening of each secret line, long enough to mean something. */
export function canaryStrings(books, extra = []) {
  const seen = new Set();
  const out = [];
  for (const line of [...secretLines(books).map((s) => s.text), ...extra]) {
    const text = String(line).replace(/\s+/g, " ").trim().slice(0, 90);
    if (text.length < 12 || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out;
}

/** What a scan result means: visible page text is a leak; documents alone are the known baseline. */
export function judgeLeaks(result) {
  const ui = result?.ui ?? [];
  const documents = result?.documents ?? [];
  return {
    leak: ui.length > 0,
    severity: ui.length ? "S0" : documents.length ? "S3" : null,
    summary: ui.length ? `${ui.length} GM-only string(s) are visible on a player's screen` : documents.length ? `${documents.length} GM-only string(s) are in documents sent to this client but not on its screen (the known exposure, GitHub #212)` : "no GM-only string found",
    ui,
    documents
  };
}
