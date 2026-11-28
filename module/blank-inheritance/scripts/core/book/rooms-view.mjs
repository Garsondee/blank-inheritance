/**
 * What the GM Book's Play tab shows of a page's `## Rooms` (design/stagecraft/rooms.md §8.3): the page's keys, and each
 * room in the rooms table's order with what the GM reads there and, while the building is up, who stands in it and what
 * this round's secret checks found. Pure: the live half is the rooms desk's model (core/rooms/live.mjs#deskModel), handed
 * in by foundry/book.mjs, so the page and the desk show one table.
 *
 * The keys, at the head: Show the rooms and Back to the stage; Where do you go? and Go; and on each room We're here,
 * Play this room, Found in time, Search again for each person there, and Reveal on each find.
 */

const RANK_WORDS = ["untrained", "trained", "expert", "master", "legendary"];
const STARTS_WORDS = Object.freeze({ discovered: "in plain sight", entered: "found by going in", hidden: "hidden", glimpsed: "hidden, its door seen", record: "when the record says" });
const title = (s) => String(s ?? "").replace(/^./, (c) => c.toUpperCase());
const skillWords = (slugs) => (slugs ?? []).map((s) => title(String(s).replace(/-/g, " "))).join(", ");

/** How a hidden thing is found, in the GM's words: "Perception 18 · a thorough search · or knows: Dockhand". */
export function howFound(x) {
  const parts = [];
  if (x.dc != null) parts.push(`Perception ${x.dc}`);
  if (x.stealthDc != null) parts.push(`its Stealth ${x.stealthDc}`);
  if (x.hazard) parts.push(`a hazard${x.hazard.minRank ? `, ${RANK_WORDS[x.hazard.minRank]} to find` : ""}`);
  if (x.thorough) parts.push("only by a thorough search");
  if (x.knows?.length) parts.push(`${parts.length ? "or " : ""}known to ${skillWords(x.knows)}`);
  return parts.join(" · ");
}

/** One room's five parts, as lines for the GM. */
function partsOf(r) {
  return {
    hidden: (r.hidden ?? []).map((x) => ({ id: x.id, name: x.name, how: howFound(x), tell: x.tell ?? null })),
    investigate: r.investigate ? `${r.investigate.name} · ${skillWords(r.investigate.skills)} · DC ${r.investigate.dc}` : null,
    degrees: r.investigate ? r.investigate.degrees : null,
    magic: r.magic ? (r.magic.hidden ? "Hidden from detect magic" : `Magic here${r.magic.rank ? `, rank ${r.magic.rank}` : ""}${r.magic.source ? `, ${r.magic.source}` : ""}`) : null,
    environment: r.environment ? Object.entries(r.environment).map(([k, v]) => `${title(k)}: ${v}`).join("; ") : null,
    notice: [...(r.notice ?? []).map((n) => `${n.name ?? n.who} (Perception ${n.dc})`), ...(r.crowd ? ["a crowd"] : [])].join("; ") || null
  };
}

/**
 * The page's rooms for the Play tab. `scene` is the compiled page (its `rooms`, `levers`, `people`); `desk` is the rooms
 * desk's model while a building is up (or `{ up: false, mode }`), and `placeUp` whether the building up is this page's.
 */
export function roomsPageView(scene, desk = null, { placeUp = true } = {}) {
  const rooms = scene?.rooms;
  if (!rooms) return null;
  const live = desk?.up && placeUp ? desk : null;
  const leverTitle = new Map((scene.levers ?? []).map((l) => [l.id, l.title]));
  const byRoom = new Map();
  for (const r of live?.rooms ?? []) {
    const id = String(r.landing ?? "").split("@")[0];
    if (!byRoom.has(id)) byRoom.set(id, []);
    byRoom.get(id).push({ ...r, floor: String(r.landing ?? "").split("@")[1] ?? null });
  }
  const startsAt = new Map((rooms.people ?? []).map((p) => [p.id, p.at.split("@")[0]]));
  return {
    place: rooms.place,
    round: rooms.round,
    roundSays: rooms.roundSays ?? null,
    isDanger: rooms.round === "danger",
    finds: rooms.finds === "auto" ? "by themselves" : "on your press",
    mode: desk?.mode ?? false,
    up: !!live,
    otherUp: !!(desk?.up && !placeUp),
    shown: live?.shown ?? false,
    playing: live?.playing ?? null,
    roundNo: live?.round?.n ?? 0,
    roundOpen: !!live?.round?.open,
    picking: live?.picking ?? [],
    waiting: live?.waiting ?? [],
    rooms: (rooms.order ?? Object.keys(rooms.rooms)).map((id) => {
      const r = rooms.rooms[id];
      const here = byRoom.get(id) ?? [];
      return {
        id,
        label: r.label,
        floors: (r.floors ?? []).join(", "),
        starts: STARTS_WORDS[r.starts] ?? r.starts,
        startsHow: r.startsHow ?? null,
        here: r.here ?? null,
        notes: r.notes ?? null,
        ...partsOf(r),
        levers: Object.entries(rooms.levers ?? {}).filter(([, room]) => room === id).map(([lever]) => ({ id: lever, title: leverTitle.get(lever) ?? lever })),
        people: (scene.people ?? []).filter((p) => startsAt.get(p.id) === id).map((p) => ({ id: p.id, name: p.name })),
        occupied: here.length > 0,
        landings: here
      };
    })
  };
}
