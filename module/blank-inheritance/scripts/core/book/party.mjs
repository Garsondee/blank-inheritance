/**
 * Who goes where, when the Book moves the table.
 *
 * Ingram, 2026-11-22: "I want the ability to have players either choose to all go to the next scene together, I want to
 * be able to select who goes where in the Scene Runner (or Book as you call it) and we should allow for the party
 * splitting or being given choices of where to go, splitting, recombining etc etc. If this used to be functionality but
 * isn't present any more then that's what we need."
 *
 * The Book has three ways to move the table, and this file is the arithmetic behind each:
 *
 *   Everyone       Go live, every player chip lit. Every pawn walks to the scene's place from wherever it stands, so a
 *                  split party comes back together on its own.
 *   Some of them   Go live with some chips turned off. Those players walk; the others stay where they are. Going live
 *                  somewhere else with the others is how the GM splits the party by hand.
 *   Their choice   Let them choose: the pages on offer become a departure on The City (core/departures.mjs runs it).
 *                  "As one" is a together departure; "each their own" is a free one, and the party may split.
 *
 * Pure: user ids and place ids in, plain objects out. foundry/book.mjs and foundry/city-state.mjs move the tokens.
 * A scene marked off the map on purpose (core/siting.mjs OFF_MAP_REASONS: a view from above, a dream, a memory, out of
 * character) has no place, so nobody walks to it: nobody travels to a scene that happens nowhere on the map.
 */

/** A place on the map: a location id. A scene off the map, or not placed yet, has none. */
const isPlace = (ref) => typeof ref === "string" && ref.trim() !== "";

/** The players going, in roster order: those picked, or everyone when no pick has been made. */
export function goersFor(roster = [], picked = null) {
  const ids = roster.map((m) => m.userId);
  if (!Array.isArray(picked)) return ids;
  const wanted = new Set(picked);
  return ids.filter((id) => wanted.has(id));
}

/** Does this list of goers cover the whole party? */
export const isEveryone = (roster = [], goers = []) => roster.length > 0 && roster.every((m) => goers.includes(m.userId));

/** The chips the GM sees by Go live: one per player, lit when they are going. */
export function goerChips(roster = [], picked = null) {
  const going = new Set(goersFor(roster, picked));
  return roster.map((m) => ({ userId: m.userId, name: m.characterName || m.name || m.userId, going: going.has(m.userId) }));
}

/** Turn one player's chip on or off; a list that comes back to everyone is stored as "no pick" again. */
export function toggleGoer(roster = [], picked = null, userId) {
  const now = new Set(goersFor(roster, picked));
  if (now.has(userId)) now.delete(userId);
  else now.add(userId);
  const next = roster.map((m) => m.userId).filter((id) => now.has(id));
  return next.length === roster.length ? null : next;
}

/**
 * Where each goer walks from and to, for a move to `placeRef`: one leg for every goer whose pawn stands somewhere and
 * elsewhere. A goer with no place yet is stood at the destination without walking; everyone else stays put. A scene
 * with no place on the map (off it on purpose, or not placed yet) moves nobody.
 */
export function moveGoers(pawns = {}, goers = [], placeRef) {
  if (!isPlace(placeRef)) return { legs: [], pawns: { ...pawns } };
  const next = { ...pawns };
  const legs = [];
  for (const userId of goers) {
    const from = pawns[userId]?.placeRef ?? null;
    if (isPlace(from) && from !== placeRef) legs.push({ userId, from, to: placeRef });
    next[userId] = { ...(pawns[userId] ?? {}), placeRef };
  }
  return { legs, pawns: next };
}

/**
 * Who is where: the party grouped by the place each pawn stands, in roster order of first appearance, with anyone not
 * yet on the map last. `names` is { userId: name } and `placeNames` is { placeRef: label }.
 */
export function whereEveryoneIs(roster = [], pawns = {}, { names = {}, placeNames = {} } = {}) {
  const groups = [];
  const byPlace = new Map();
  for (const m of roster) {
    const ref = pawns[m.userId]?.placeRef ?? null;
    const key = isPlace(ref) ? ref : null;
    if (!byPlace.has(key)) {
      const group = { placeRef: key, label: key ? placeNames[key] ?? key : null, userIds: [], names: [] };
      byPlace.set(key, group);
      groups.push(group);
    }
    const group = byPlace.get(key);
    group.userIds.push(m.userId);
    group.names.push(names[m.userId] ?? (m.characterName || m.name || m.userId));
  }
  return [...groups.filter((g) => g.placeRef), ...groups.filter((g) => !g.placeRef)];
}

/** Is the party split: standing in more than one place? */
export const isSplit = (groups = []) => groups.filter((g) => g.placeRef).length > 1;

/**
 * A choice put to the players on The City, made from Book pages ({ id, title, placeRef, briefRef, offMap }): one
 * destination per page that has a place on the map. A page off the map on purpose (`offMap`, its reason's words), or
 * not placed yet, cannot be walked to, so it is left out and named in `skipped`, with why. `kind` is "together" (they
 * choose as one) or "free" (each their own: the party may split). No destination makes no departure.
 */
export function departureFromPages(pages = [], { kind = "free", question = "" } = {}) {
  const destinations = [];
  const skipped = [];
  for (const page of pages) {
    if (!isPlace(page.placeRef)) {
      skipped.push({ id: page.id, title: page.title, why: page.offMap ? `meta place: ${page.offMap}` : "no place yet" });
      continue;
    }
    destinations.push({ id: page.id, label: page.title, placeRef: page.placeRef, briefRef: page.briefRef ?? null });
  }
  const as = kind === "together" ? "together" : "free";
  const asked = String(question ?? "").trim() || (as === "together" ? "Where do you all go next?" : "Where does everyone go next?");
  return { departure: destinations.length ? { kind: as, question: asked, destinations } : null, skipped };
}
