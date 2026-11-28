// A test building for rooms mode, never shipped: a narrow house of four floors on a corner by the water, shaped for the
// hardest case design/stagecraft/rooms.md §9 describes. A stair runs through every floor; an outside wall runs from the
// street to the top floor's window; and a stretch at the back of the ground floor is a part of the outline that no room
// accounts for. The quay is round the corner from the kiosk, and an iron hatch at the foot of the wall there leads down
// into the cellar room: plain to anybody on the quay, hidden from inside, and barred inside, so that from the quay it
// opens only when somebody in the cellar draws the bar, or by force. Distances are metres.

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// a floor whose stair stands in its far corner: the room wraps round it
const wrap = (bottom) => [[0, 0], [8, 0], [8, 6], [12, 6], [12, bottom], [0, bottom]];
const SHELL = rect(0, 0, 12, 20);
const STAIR = rect(8, 0, 12, 6);
const BAND = rect(12, 7, 13, 19);

export const PLAN = {
  id: "test-house",
  floors: [
    { id: "cellar", label: "Cellar", shell: SHELL },
    { id: "ground", label: "Ground floor", shell: SHELL },
    { id: "first", label: "First floor", shell: SHELL },
    { id: "top", label: "Top floor", shell: rect(0, 0, 12, 14) }
  ],
  rooms: [
    { id: "kiosk", label: "Kiosk", floors: ["ground"], outside: true, shapes: { ground: rect(2, 23, 6, 26) }, starts: "discovered" },
    { id: "front", label: "Front office", floors: ["ground"], shapes: { ground: rect(0, 0, 8, 20) }, starts: "discovered" },
    {
      id: "stair", label: "Stair", kind: "stair", floors: ["cellar", "ground", "first", "top"],
      shapes: { cellar: STAIR, ground: STAIR, first: STAIR, top: STAIR }, starts: "discovered"
    },
    { id: "ledger", label: "Ledger room", floors: ["first"], shapes: { first: wrap(20) }, starts: "discovered" },
    { id: "attic", label: "Top room", floors: ["top"], shapes: { top: wrap(14) }, starts: "discovered" },
    { id: "store", label: "Cellar room", floors: ["cellar"], shapes: { cellar: wrap(20) }, starts: "discovered" },
    { id: "quay", label: "Quay", floors: ["ground"], outside: true, shapes: { ground: rect(13.5, 8, 17, 14) }, starts: "discovered" },
    {
      id: "wall", label: "Outside wall", kind: "climb", outside: true, floors: ["ground", "first", "top"],
      shapes: { ground: BAND, first: BAND, top: rect(12, 7, 13, 13) }, starts: "unfound"
    }
  ],
  ways: [
    { id: "w-street", kind: "exit", a: "kiosk@ground", b: "front@ground", at: [[3, 20], [5, 20]] },
    { id: "w-stair-ground", kind: "door", a: "front@ground", b: "stair@ground", at: [[8, 1], [8, 3]] },
    { id: "w-stair-cellar", kind: "door", a: "stair@cellar", b: "store@cellar", at: [[9, 6], [11, 6]] },
    { id: "w-stair-first", kind: "door", a: "stair@first", b: "ledger@first", at: [[9, 6], [11, 6]] },
    { id: "w-stair-top", kind: "door", a: "stair@top", b: "attic@top", at: [[9, 6], [11, 6]] },
    { id: "w-round", kind: "exit", a: "kiosk@ground", b: "quay@ground" },
    {
      id: "w-coal", kind: "hatch", a: "quay@ground", b: "store@cellar", hidden: "b", bar: "b",
      at: { ground: [[13.5, 10], [13.5, 11.5]], cellar: [[12, 10], [12, 11.5]] }
    },
    { id: "w-wall-foot", kind: "exit", a: "kiosk@ground", b: "wall@ground", hidden: true },
    { id: "w-window-first", kind: "window", a: "ledger@first", b: "wall@first", at: [[12, 10], [12, 12]] },
    { id: "w-window-top", kind: "window", a: "attic@top", b: "wall@top", at: [[12, 9], [12, 11]] }
  ]
};

/** The same house with a secret floor under the cellar, reached by a hidden ladder from the cellar room. */
export const PLAN_WITH_SECRET_FLOOR = {
  ...PLAN,
  id: "test-house-secret",
  floors: [{ id: "under", label: "Under-cellar", secret: true, shell: rect(0, 0, 8, 8) }, ...PLAN.floors],
  rooms: [...PLAN.rooms, { id: "vault", label: "Strongroom", floors: ["under"], shapes: { under: rect(0, 0, 8, 8) }, starts: "discovered" }],
  ways: [...PLAN.ways, { id: "w-ladder", kind: "stair", a: "store@cellar", b: "vault@under", hidden: true }]
};

/** Freeze an object and everything in it, so a test can prove that nothing it is given is changed. */
export function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}
