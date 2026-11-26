// A made-up Codex for the Codex's tests (module core/codex.mjs and foundry/codex.mjs; D098). One entry of each kind of page
// the Codex renders: the six kinds of entity (person, group, place, thing, event, idea), a thread, a front and a question.
// Neutral words only, nothing from the story or the old canon (D76, D189): the shipped data/campaign/codex.json is empty since
// D154, and its old builder left with the canon cut, so the tests need data of their own.
//
// It exercises every branch a page has: settled facts (decided and provisional), open questions with candidates and a date,
// pencil counted, links to entries that exist and one to a name that does not, threads and questions linked from an entity,
// GM Book pages of all three kinds (stands, set, named), a front's clocks, a question's roads, and an id shared by an entity
// and a thread, which must still get two different pages.

export const CODEX = {
  version: 1,
  byCast: { "cast-a": "example-person", ghost: "nobody" },
  byNpc: { "npc-a": "example-group" },
  entries: [
    {
      id: "example-person", type: "entity", kind: "person", title: "Example Person", names: ["Example Person", "Alias One"],
      settled: [
        { id: "example-person.one", text: "Runs <Example Group>.", status: "decided", known: "some", told: "in:episode-x1--opening" },
        { id: "example-person.two", text: "Keeps a notebook.", status: "provisional", known: "everyone", told: "start" },
      ],
      open: [{ id: "example-person.three", text: "Was it ever at the example place?", candidates: ["yes", "no"], decideBy: "before chapter 2" }],
      pencil: 3,
      linked: [
        { id: "example-group", n: 9, out: 4, in: 1, threads: ["example-group"], questions: ["example-question"], pages: 3 },
        { id: "example-place", n: 2, out: 1, in: 1, threads: [], questions: [], pages: 1 },
        { id: "gone", n: 1, out: 1, in: 0, threads: [], questions: [], pages: 0 },
      ],
      pages: [{ id: "x1-opening", how: "stands", title: "Opening", episode: "x1", where: "A hall." }],
      scenes: [], threads: ["example-group"], questions: ["example-question"],
    },
    { id: "example-group", type: "entity", kind: "group", title: "Example Group", names: ["Example Group"], settled: [], open: [], pencil: 1, linked: [], pages: [], scenes: [], threads: [], questions: [] },
    {
      id: "example-place", type: "entity", kind: "place", title: "Example Place", names: [],
      settled: [{ id: "example-place.one", text: "A room with two doors.", status: "decided", known: "everyone", told: "later" }],
      open: [], pencil: 0, linked: [{ id: "example-person", n: 2, out: 1, in: 1, threads: [], questions: [], pages: 1 }],
      pages: [{ id: "x1-opening", how: "set", title: "Opening", episode: "x1", where: null }], scenes: [], threads: [], questions: [],
    },
    {
      id: "example-thing", type: "entity", kind: "thing", title: "Example Thing", names: [],
      settled: [{ id: "example-thing.one", text: "It is heavy.", status: "decided", known: "few", told: "in:chapter-02" }],
      open: [], pencil: 0, linked: [], pages: [{ id: "x1-opening", how: "named", title: "Opening", episode: null, where: null }], scenes: [], threads: [], questions: ["example-question"],
    },
    { id: "example-event", type: "entity", kind: "event", title: "Example Event", names: [], settled: [{ id: "example-event.one", text: "It happened once.", status: "proposal", known: "nobody", told: null }], open: [], pencil: 0, linked: [], pages: [], scenes: [], threads: [], questions: [] },
    { id: "example-idea", type: "entity", kind: "concept", title: "Example Idea", names: ["The Idea"], settled: [], open: [], pencil: 2, linked: [], pages: [], scenes: [], threads: [], questions: [] },
    { id: "example-group", type: "thread", kind: "thread", title: "Example Thread", lane: "story", text: "Something carries on.", impulse: null, doom: null, entities: ["example-person", "example-group"], clocks: [] },
    {
      id: "example-front", type: "thread", kind: "front", title: "Example Front", lane: "play", text: "A pressure builds.", impulse: "To be noticed.", doom: "Nobody notices.",
      entities: ["example-group", "example-person"], clocks: [{ name: "Pressure", steps: ["a.b", "c.d"] }],
    },
    {
      id: "example-question", type: "question", kind: "question", title: "Example Question?", text: "A mark on a door.", answer: "example-person.three", misdirect: "A wrong belief.",
      raised: "in:episode-x1--opening", answered: "in:chapter-04",
      roads: [{ kind: "physical", fact: "a.b", core: true }, { kind: "testimony", fact: "c.d", core: false }],
    },
  ],
};

/** The same, cut to two entries, for the Foundry half's quick tests. */
export const SMALL = { version: 1, byCast: { "cast-a": "example-person" }, byNpc: {}, entries: [CODEX.entries[0], CODEX.entries.at(-1)] };
