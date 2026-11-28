/**
 * A scene's rooms entry, made from its two halves (design/stagecraft/rooms.md §8.1, §8.4): the GM Book page's `## Rooms`
 * (the story's half: where the six arrive, the round, the finds, the people and where they stand, every room's checks)
 * and the stage's `rooms` entry in stages.json (the drawing's half: how dark the picture goes, each room's own stage for
 * Play this room, the people's pictures, and a plan id where it is not the place's). Pure.
 *
 * The page wins on every story field: the stage holds no story words (§8.1's second rule). The result is the raw form
 * that core/rooms/live.mjs#roomsEntry makes plain, so the table reads one shape whichever half it came from. With no
 * page rooms, the stage's entry is used as it is (the bench, and scenes built before the page had rooms).
 */

/** Where finds reach the plan, as the entry says it ("press" or "auto"). */
const FINDS = Object.freeze({ press: "press", auto: "auto" });

/** One room as the table's checks take it (core/rooms/explore.mjs), with its label and how it starts for the desk. */
function roomForTable(r) {
  return {
    label: r.label,
    floors: r.floors,
    starts: r.starts,
    here: r.here ?? null,
    hidden: r.hidden ?? [],
    investigate: r.investigate ?? null,
    magic: r.magic ?? null,
    environment: r.environment ?? null,
    notice: r.notice ?? [],
    crowd: !!r.crowd
  };
}

/**
 * `page` is the compiled page's `rooms` (or null); `stage` is the stage entry's `rooms` block (or null). Returns the raw
 * rooms entry, or null when neither half names a building.
 */
export function mergeRoomsEntry(page = null, stage = null) {
  if (!page) return stage ?? null;
  const pictures = new Map((stage?.people ?? []).filter((p) => p?.id).map((p) => [p.id, p.img ?? null]));
  return {
    ...(stage ?? {}),
    plan: stage?.plan ?? page.place,
    place: page.placeRule ?? null,
    placeId: page.place,
    arrive: page.arrive,
    round: page.round,
    roundSays: page.roundSays ?? null,
    // what each floor's sheet is called on screen, from the page: the plan holds no words
    sheets: { ...(page.sheets ?? {}) },
    // the words for the places a way out leads to (the island, the sea), which the plan holds as ids only
    outside: { ...(page.outside ?? {}) },
    finds: FINDS[page.finds] ?? "press",
    people: (page.people ?? []).map((p) => ({ id: p.id, at: p.at, name: p.name ?? p.id, img: pictures.get(p.id) ?? null, hidden: !!p.hidden })),
    rooms: Object.fromEntries((page.order ?? Object.keys(page.rooms ?? {})).map((id) => [id, roomForTable(page.rooms[id])])),
    order: page.order ?? Object.keys(page.rooms ?? {}),
    stages: stage?.stages ?? {}
  };
}

/**
 * Which compiled page holds a Foundry scene's rooms: a page whose backdrop is the scene's (its briefRef, or its
 * sourceId when it has none, as the Book matches them) and which has `## Rooms`; the live page first when several do.
 * `pages` is `[{ scene }]`, the Book's scenes across its episodes.
 */
export function pageForBackdrop(pages = [], { briefRef = null, sourceId = null, live = null } = {}) {
  const key = briefRef ?? sourceId;
  if (!key) return null;
  // a page whose own id is the scene's sourceId first (the usual case), then any page whose backdrop it is
  const all = pages.map((p) => p.scene ?? p).filter((s) => s?.rooms);
  const own = all.find((s) => s.id === sourceId);
  if (own) return own;
  const withRooms = all.filter((s) => s.backdrop === key);
  return withRooms.find((s) => s.id === live) ?? withRooms[0] ?? null;
}
