// The story's web (module core/story-links.mjs, attic/design/linked-story.md, D098): what words are linked to what, and the
// graph that gathers every written-down link with the links read from words. Pure, so these tests hand it small canons.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  parseNames, defaultNames, entityNames, buildNameIndex, findMentions, mentionedEntities, linkify,
  buildLinkGraph, indexGraph, relatedEntities, appearances, scenesTelling, wordsAbout, ideasAbout, dependents, neighbourhood,
  nodeOf, typeOf, idOf, entityOfFact, EDGE_TYPES,
} from "../module/blank-inheritance/scripts/core/story-links.mjs";

const ENTITIES = [
  { id: "kiri", title: "Kiri", kind: "person", names: [] },
  { id: "manako", title: "Manako", kind: "person", names: [] },
  { id: "cicada", title: "Cicada", kind: "group", names: [] },
  { id: "party", title: "Section Nine", kind: "group", names: ["the party", "the players"] },
  { id: "directorate", title: "The Directorate", kind: "group", names: ["Directorate"] },
  { id: "section-officer", title: "The Section Officer", kind: "person", names: ["Vetch", "Section Officer"] },
  { id: "kurose", title: "Kurose", kind: "place", names: [] },
  { id: "kurose-police", title: "The Kurose Police", kind: "group", names: [] },
  { id: "sap", title: "Sap", kind: "thing", names: ["SAP"] },
];

test("names: a list, with a leading minus taking a default away", () => {
  assert.deepEqual(parseNames("Vetch, Section Officer Vetch, -the age"), { add: ["Vetch", "Section Officer Vetch"], drop: ["the age"] });
  assert.deepEqual(parseNames(""), { add: [], drop: [] });
  assert.deepEqual(parseNames(undefined), { add: [], drop: [] });
  assert.deepEqual(parseNames(" a ,, b  c "), { add: ["a", "b c"], drop: [] });
});

test("an entity is named by its title (with a lower-case article) and the names its file lists, less any it drops", () => {
  assert.deepEqual(defaultNames("The Soldier"), ["the Soldier"]);
  assert.deepEqual(defaultNames("A treated lens"), ["a treated lens"]);
  assert.deepEqual(defaultNames("Kiri"), ["Kiri"]);
  assert.deepEqual(entityNames({ title: "The age", names: ["the era"], dropNames: ["the age"] }), ["the era"]);
  assert.deepEqual(entityNames({ title: "Kiri", names: ["Kiri", "the illusionist"] }), ["Kiri", "the illusionist"], "a title listed again is one name");
});

test("a name written in lower case matches either case of its first letter; a capital name matches only as written", () => {
  const index = buildNameIndex(ENTITIES);
  const hits = (t) => findMentions(t, index).map((m) => `${m.name}>${m.entity}`);
  assert.deepEqual(hits("The party arrives. Later the party leaves."), ["the party>party", "the party>party"]);
  assert.deepEqual(hits("Nothing about the PARTY here."), []);
  assert.deepEqual(hits("Sap is made; SAP is not sap."), ["Sap>sap", "SAP>sap"], "tree sap in lower case is not the Sap");
  assert.deepEqual(hits("the Directorate and The Directorate and Directorate staff"), ["the Directorate>directorate", "the Directorate>directorate", "Directorate>directorate"]);
});

test("the longest name wins, a name inside a word is not a name, and a possessive still counts", () => {
  const index = buildNameIndex(ENTITIES);
  assert.deepEqual(findMentions("The Kurose Police left Kurose.", index).map((m) => m.entity), ["kurose-police", "kurose"]);
  assert.deepEqual(findMentions("Kirigami and Kirin are not Kiri.", index).map((m) => m.entity), ["kiri"]);
  assert.deepEqual(findMentions("Kiri's show, Manako's lens", index).map((m) => m.entity), ["kiri", "manako"]);
  assert.deepEqual(findMentions("Vetch writes a name down.", index).map((m) => m.entity), ["section-officer"]);
});

test("two things with one name are a clash, and neither is linked silently", () => {
  const index = buildNameIndex([{ id: "a", title: "Alpha", names: ["Kudo"] }, { id: "b", title: "Beta", names: ["Kudo"] }]);
  assert.deepEqual(index.clashes, [{ name: "Kudo", entities: ["a", "b"] }]);
  // the first owner keeps it so the engine still runs; the check is what refuses the canon
  assert.equal(findMentions("Kudo", index)[0].entity, "a");
});

test("mentionedEntities counts and names each entity, leaving out the thing the words belong to", () => {
  const index = buildNameIndex(ENTITIES);
  const m = mentionedEntities("Kiri loves Manako. Manako's lieutenant Kiri shows the Directorate nothing.", index, { exclude: "kiri" });
  assert.deepEqual([...m.keys()].sort(), ["directorate", "manako"]);
  assert.equal(m.get("manako").count, 2);
});

test("linkify cuts text into pieces that join back to it exactly", () => {
  const index = buildNameIndex(ENTITIES);
  const text = "Kiri works for Manako; the party never sees either of them in Kurose.";
  const parts = linkify(text, index);
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.deepEqual(parts.filter((p) => p.entity).map((p) => p.entity), ["kiri", "manako", "party", "kurose"]);
  assert.deepEqual(linkify(text, index, { exclude: "kiri" }).filter((p) => p.entity).map((p) => p.entity), ["manako", "party", "kurose"]);
  assert.deepEqual(linkify("", index), []);
});

const INPUT = {
  entities: ENTITIES,
  facts: [
    { id: "kiri.loves-manako", text: "Kiri loves Manako and would kill for him.", status: "sketch", threads: ["the-lieutenants"], told: "later" },
    { id: "kiri.recruits", text: "Kiri runs Cicada's recruiting shows.", status: "sketch", threads: [], told: "in:chapter-03" },
    { id: "manako.cicada", text: "Manako wrote Cicada.", status: "sketch", threads: ["manako-and-cicada"], told: "in:episode-c1e1--the-errand", payoff: "manako.part-number-hand" },
    { id: "manako.part-number-hand", text: "His hand is on every part number.", status: "decided", threads: [], told: "later" },
    { id: "cicada.cadre", text: "The Cadre answers to Manako and to Kiri.", status: "sketch", threads: ["manako-and-cicada"], told: "later" },
    { id: "kurose.mood", text: "The Directorate watches Kurose.", status: "decided", threads: [], told: "start", about: ["party"] },
  ],
  threads: [
    { id: "manako-and-cicada", title: "Manako and Cicada", text: "", entities: ["manako", "cicada"], clocks: [{ items: ["kiri.recruits"] }], byBook: {} },
    { id: "the-lieutenants", title: "The lieutenants", text: "Kiri is one.", entities: ["kiri"], clocks: [], byBook: {} },
  ],
  questions: [
    { id: "who-wrote-cicada", title: "Who wrote Cicada?", text: "", answer: "manako.cicada", misdirect: "cicada.cadre", raised: "in:episode-c1e1--the-errand", answered: "in:chapter-12", roads: [{ fact: "kiri.loves-manako" }] },
  ],
  ideas: [{ id: "idea--x", text: "Kiri performs for the Directorate.", became: ["kiri.recruits"], threads: [] }],
  chapters: [{ id: "chapter-03", title: "The Card", text: "", beats: [{ id: "beat--card", text: "Kiri hands over the card.", threads: ["the-lieutenants"], reveals: ["kiri.recruits"], scene: null }] }],
  scenes: [
    { id: "episode-c1e1--the-errand", title: "The Errand", note: "Learn: Vetch sends them.", text: "Vetch hands over a docket.", facts: ["manako.cicada"], gmFacts: ["manako.part-number-hand"], after: [] },
    { id: "episode-c1e1--canteen", title: "The Canteen", note: "", text: "", facts: [], gmFacts: [], after: ["episode-c1e1--the-errand"] },
  ],
  decisions: [
    { id: "D001", kind: "decision", quotes: ["Manako writes the paper, and Kiri hands it out."], changes: [{ verb: "add", target: "kiri.recruits" }] },
    { id: "D002", kind: "import", quotes: ["Kiri should not be named in an import."], changes: [] },
  ],
  rants: [{ id: "S002.1", quotes: ["I like how Kiri talks to an audience."] }],
  pages: [{ id: "c1e2-the-range", title: "The Range", text: "Vetch watches. Kiri is not here.", cast: ["section-officer", "party"], backdrop: null, serves: [] }],
};

test("the graph holds the links someone wrote down, typed, and the links read from words, with the name that made them", () => {
  const { edges } = buildLinkGraph(INPUT);
  const has = (from, to, type) => edges.some((e) => e.from === from && e.to === to && e.type === type);
  assert.ok(has("fact:kiri.loves-manako", "entity:manako", "mentions"));
  assert.equal(edges.find((e) => e.from === "fact:kiri.loves-manako" && e.to === "entity:manako").via, "Manako");
  assert.ok(!edges.some((e) => e.from === "fact:kiri.loves-manako" && e.to === "entity:kiri"), "a fact does not link to its own entity");
  assert.ok(has("fact:manako.cicada", "fact:manako.part-number-hand", "pays-off"));
  assert.ok(has("fact:kiri.loves-manako", "thread:the-lieutenants", "thread"));
  assert.ok(has("entity:manako", "thread:manako-and-cicada", "thread"));
  assert.ok(has("fact:kiri.recruits", "thread:manako-and-cicada", "clock"));
  assert.ok(has("question:who-wrote-cicada", "fact:manako.cicada", "answers"));
  assert.ok(has("question:who-wrote-cicada", "fact:cicada.cadre", "misdirects"));
  assert.ok(has("fact:kiri.loves-manako", "question:who-wrote-cicada", "road"));
  assert.ok(has("question:who-wrote-cicada", "scene:episode-c1e1--the-errand", "raised"));
  assert.ok(has("question:who-wrote-cicada", "chapter:chapter-12", "answered-in") === false, "a chapter canon does not have is not linked");
  assert.ok(has("idea:idea--x", "fact:kiri.recruits", "became"));
  assert.ok(has("beat:beat--card", "fact:kiri.recruits", "reveals"));
  assert.ok(has("scene:episode-c1e1--the-errand", "fact:manako.cicada", "tells"));
  assert.ok(has("scene:episode-c1e1--the-errand", "fact:manako.part-number-hand", "relies"));
  assert.ok(has("scene:episode-c1e1--canteen", "scene:episode-c1e1--the-errand", "follows"));
  assert.ok(has("fact:kurose.mood", "entity:party", "about"), "a fact that says what it is about");
  assert.ok(has("fact:kurose.mood", "entity:directorate", "mentions"));
  assert.ok(has("entity:section-officer", "page:c1e2-the-range", "stages"));
  assert.ok(has("page:c1e2-the-range", "entity:kiri", "mentions"));
  assert.ok(has("scene:episode-c1e1--the-errand", "entity:section-officer", "mentions"), "a scene's own words are read too");
  assert.ok(has("fact:kiri.recruits", "scene:chapter-03", "told-in") === false);
  assert.ok(has("fact:kiri.recruits", "chapter:chapter-03", "told-in"));
  assert.ok(has("decision:D001", "entity:manako", "says") && has("decision:D001", "entity:kiri", "says"), "her words name them");
  assert.ok(!edges.some((e) => e.from === "decision:D002" && e.type === "says"), "an import record is Claude's, not her words");
  assert.ok(has("decision:D001", "fact:kiri.recruits", "cites"));
  assert.ok(has("rant:S002.1", "entity:kiri", "says"));
  for (const e of edges) assert.ok(EDGE_TYPES[e.type], `edge type ${e.type} is declared`);
});

test("a related entity carries the facts that say so, the threads, questions and pages they share", () => {
  const G = indexGraph(buildLinkGraph(INPUT));
  const rel = relatedEntities(G, "kiri");
  const manako = rel.find((r) => r.entity === "manako");
  assert.deepEqual(manako.out, ["kiri.loves-manako"], "Kiri's fact that names Manako");
  assert.deepEqual(manako.in, [], "none of Manako's facts name Kiri");
  assert.deepEqual(manako.questions, ["who-wrote-cicada"], "Kiri's fact is a road to a question whose answer is Manako's");
  assert.ok(rel.find((r) => r.entity === "cicada").out.includes("kiri.recruits"));
  assert.ok(rel.find((r) => r.entity === "cicada").in.includes("cicada.cadre"), "Cicada's fact that names Kiri");
  assert.ok(rel[0].strength >= rel.at(-1).strength, "strongest first");
  // threads: Kiri is in the-lieutenants, Manako and Cicada in manako-and-cicada (through Kiri's own fact)
  assert.ok(rel.find((r) => r.entity === "cicada").threads.includes("manako-and-cicada"));
});

test("appearances, the scenes that tell something of a thing, her words and what leans on a node", () => {
  const G = indexGraph(buildLinkGraph(INPUT));
  assert.deepEqual(appearances(G, "section-officer"), [{ page: "c1e2-the-range", how: "stands" }]);
  assert.deepEqual(appearances(G, "kiri"), [{ page: "c1e2-the-range", how: "named" }]);
  assert.deepEqual(scenesTelling(G, "manako"), ["episode-c1e1--the-errand"]);
  assert.deepEqual(wordsAbout(G, "kiri").map((w) => w.node).sort(), ["decision:D001", "rant:S002.1"]);
  const leaning = dependents(G, "fact:manako.part-number-hand").map((d) => `${d.from} ${d.type}`);
  assert.ok(leaning.includes("fact:manako.cicada pays-off") && leaning.includes("scene:episode-c1e1--the-errand relies"));
});

test("a neighbourhood has the centre, its strongest neighbours, and the weight of every link among them", () => {
  const G = indexGraph(buildLinkGraph(INPUT));
  const n = neighbourhood(G, "kiri", { limit: 3 });
  assert.equal(n.center, "kiri");
  assert.equal(n.nodes[0], "kiri");
  assert.ok(n.nodes.length <= 4);
  assert.ok(n.links.some((l) => l.centre && l.a === "kiri"));
});

test("node names are type:id and a fact's entity is the part before its dot", () => {
  assert.equal(nodeOf("fact", "kiri.voice"), "fact:kiri.voice");
  assert.equal(typeOf("fact:kiri.voice"), "fact");
  assert.equal(idOf("fact:kiri.voice"), "kiri.voice");
  assert.equal(idOf("scene:episode-c1e1--x"), "episode-c1e1--x");
  assert.equal(entityOfFact("night-regulars.kazue"), "night-regulars");
});

test("an empty canon builds an empty graph and nothing throws", () => {
  const g = buildLinkGraph({});
  assert.deepEqual(g.edges, []);
  assert.deepEqual(findMentions("anything", g.index), []);
  assert.deepEqual(relatedEntities(indexGraph(g), "nobody"), []);
});

test("the ideas that name an entity are found by name, and are listed apart from facts", () => {
  const G = indexGraph(buildLinkGraph(INPUT));
  assert.deepEqual(ideasAbout(G, "kiri").map((i) => i.id), ["idea--x"]);
  assert.equal(ideasAbout(G, "kiri")[0].via, "Kiri");
  assert.deepEqual(ideasAbout(G, "directorate").map((i) => i.id), ["idea--x"]);
  assert.deepEqual(ideasAbout(G, "cicada"), [], "an idea that does not name it is not listed");
  assert.deepEqual(ideasAbout(G, "no-such-entity"), []);
});
