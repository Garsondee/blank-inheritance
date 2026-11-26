// A small world for the Atlas tests: a 400 x 400 map whose right half is sea, two streets, a ghost road out to sea, three buildings,
// a district, two sites and a pin, and a Book of one episode (four pages) and one haunt. Every input the model takes, nothing real.

const land = () => {
  // 4 x 4 cells of 100 px: columns 0-1 land, 2-3 water.
  const runs = [];
  for (let r = 0; r < 4; r++) runs.push([0, 2], [1, 2]);
  return { $schema: "x", kind: "land-grid", version: 1, cols: 4, rows: 4, step: 100, origin: [50, 50], runs };
};

const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const flat = (r) => [r[0][0], r[0][1], ...r.slice(1).flatMap((p, i) => [p[0] - r[i][0], p[1] - r[i][1]])];

export function worldInputs(overrides = {}) {
  const location = (id, tier, rings, extra = {}) => ({
    id, type: "location", tier, name: extra.name ?? id, kind: extra.kind ?? "test",
    derived: { imagePx: rings, centroidPx: extra.centroid ?? null, areaM2: 100, withinRegionRef: extra.within ?? null },
    authoring: { status: "drafted" }
  });
  const inputs = {
    manifest: { image: { width: 400, height: 400 }, border: { px: 0 }, metresPerPixel: 1 },
    buildingsIndex: {
      kind: "buildings-index", version: 1, image: [400, 400], units: "image px", kinds: ["yes", "school"],
      buildings: [
        ["aaaaaaaaaaaaaaaa", 1, null, 400, flat(ring(40, 40, 60, 60))],
        ["bbbbbbbbbbbbbbbb", 0, null, 400, flat(ring(140, 40, 160, 60))],
        ["cccccccccccccccc", 0, null, 400, flat(ring(40, 140, 60, 160))]
      ]
    },
    buildingUses: { kind: "building-uses", version: 1, uses: { aaaaaaaaaaaaaaaa: ["amenity=school", "building", 2] } },
    graph: {
      nodeXy: { n1: [50, 70], n2: [150, 70], n3: [150, 170], n4: [50, 170], s1: [150, 70], s2: [350, 70] },
      wayNodes: { top: ["n1", "n2"], right: ["n2", "n3"], bottom: ["n3", "n4"], left: ["n4", "n1"], ghost: ["n2", "s2"] },
      wayClass: { top: "residential", right: "residential", bottom: "residential", left: "residential", ghost: "service" },
      railWayIds: []
    },
    edits: null,
    landGrid: land(),
    locations: [
      location("district", "region", [ring(0, 0, 200, 400)], { centroid: [100, 200], name: "The District" }),
      location("school", "site", [ring(38, 38, 62, 62)], { centroid: [50, 50], name: "The School", within: "district" }),
      location("hall", "site", [ring(138, 38, 162, 62)], { centroid: [150, 50], name: "The Hall", within: "district" }),
      location("boat", "point", [], { centroid: [300, 300], name: "The Boat" }),
      location("ell", "site", [[[0, 300], [100, 300], [100, 310], [10, 310], [10, 400], [0, 400]]], { centroid: [40, 340], name: "The Ell" })
    ],
    sceneSet: {
      scenes: [
        { id: "s-one", briefRef: "bd-one", locationRef: "school" },
        { id: "s-two", briefRef: "bd-two", locationRef: "hall", approximate: true },
        { id: "s-two-room", briefRef: "bd-two", kind: "sub", locationRef: "boat" },
        { id: "s-three", briefRef: "bd-three", offMap: { reason: "vision" } },
        { id: "s-four", briefRef: "bd-four", locationRef: null },
        { id: "s-haunt", briefRef: "bd-haunt", locationRef: "ell" },
        { id: "s-old", briefRef: "bd-old", locationRef: "school" }
      ]
    },
    book: {
      groups: [
        { id: "e1", title: "Episode One", kind: "episode", scenes: [
          { id: "p-one", title: "One", order: 1, backdrop: "bd-one" },
          { id: "p-two", title: "Two", order: 2, backdrop: "bd-two" },
          { id: "p-three", title: "Three", order: 3, backdrop: "bd-three" },
          { id: "p-four", title: "Four", order: 4, backdrop: "bd-four" }
        ] },
        { id: "haunts", title: "Haunts", kind: "haunts", scenes: [{ id: "h-one", title: "The Haunt", order: 1, backdrop: "bd-haunt", place: "hall" }] }
      ]
    },
    storyPlaces: { school: "at-school" },
    seaRoads: null,
    picture: { problems: [] }
  };
  return { ...inputs, ...overrides };
}

export const ghostRun = { way: "ghost", cls: "service", rail: false, nodes: ["n2", "s2"], edge: [[150, 70], [350, 70]], seaMetres: 150, edgeMetres: 200, at: [275, 70] };
