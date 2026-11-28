// The GM Book after Ingram's second live test (C159, 28 November 2026): the way between scenes, the title bar, the boxes,
// the dead ends, Foundry's Activate, and the day ring. Pure rules on made-up books, and the Foundry half by contract.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { episodePlace, titleBarOf, pageAfter, sceneList, boxTitleShown, BOX_TITLE_WORDS, ringAsideOf, SHAPES } from "../../module/blank-inheritance/scripts/core/book/view.mjs";
import { emptyBookState, goLive } from "../../module/blank-inheritance/scripts/core/book/state.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const page = (id, o = {}) => ({ id, title: id, point: "p", open: { read: [], say: [] }, levers: [], landings: [], status: "drafted", backdrop: id, ...o });
const BOOKS = [
  { episode: { id: "e0", title: "Induction", number: 0 }, scenes: [page("e0-the-induction")] },
  { episode: { id: "b1c1e1", title: "Episode One", number: 1 }, scenes: [page("b1c1e1-cold-open", { title: "Cold open · First light", minutes: 5 }), page("b1c1e1s1-dawn"), page("b1c1e1s3-intake")] },
  { episode: { id: "b1c1e2", title: "Episode Two", number: 2 }, scenes: [page("b1c1e2s3-slack-water")] },
  { episode: { id: "haunts", title: "The haunts", kind: "haunts" }, scenes: [page("haunt-a", { kind: "haunt" })] }
];

test("the title bar says plainly where the page is, and how long it runs: never 'Episode 1 · Episode One'", () => {
  assert.deepEqual(episodePlace({ id: "b1c1e2" }), { book: "Book One", chapter: "Chapter One", episode: "Episode Two" });
  assert.deepEqual(episodePlace({ id: "e0" }), { book: "Before the story", chapter: null, episode: "Session 0" });
  const bar = titleBarOf(BOOKS[1].episode, BOOKS[1].scenes[0]);
  assert.equal(bar.text, "Book One · Chapter One · Episode One · Cold open", "her mark: '· Cold open' after it");
  assert.equal(bar.minutes, "5 min", "the running time is in the title bar");
  assert.doesNotMatch(bar.text, /Episode 1 · Episode One/);
});

test("a close always leads on: the next page, or the next episode's first page; never a dead end (the Induction's)", () => {
  assert.equal(pageAfter(BOOKS, "e0-the-induction").scene.id, "b1c1e1-cold-open", "the Induction leads to Episode One's cold open");
  assert.equal(pageAfter(BOOKS, "e0-the-induction").episodeId, "b1c1e1");
  assert.equal(pageAfter(BOOKS, "b1c1e1-cold-open").scene.id, "b1c1e1s1-dawn");
  assert.equal(pageAfter(BOOKS, "b1c1e1s3-intake").scene.id, "b1c1e2s3-slack-water", "an episode's last page leads into the next episode");
  assert.equal(pageAfter(BOOKS, "b1c1e1-cold-open", "b1c1e2s3-slack-water").scene.id, "b1c1e2s3-slack-water", "a landing's own next comes first");
  assert.equal(pageAfter(BOOKS, "b1c1e2s3-slack-water"), null, "past the last page written, and never into a haunt");
  assert.equal(pageAfter(BOOKS, "haunt-a"), null, "a haunt's night leads nowhere by order");
});

test("every page of the live Book leads on, except the last page written", async () => {
  const { readBook } = await import("../../tools/book/build.mjs");
  const { books } = await readBook();
  const all = books.flatMap((b) => b.scenes.filter((s) => s.kind !== "haunt" && s.kind !== "improvised").map((s) => s.id));
  const ends = all.filter((id) => !pageAfter(books, id));
  assert.deepEqual(ends, all.slice(-1), "one end: the last page written");
});

test("the scene list: divided by Book, Chapter and Episode, every row marked live, reading or closed, each with its keys", () => {
  const state = { ...emptyBookState(), live: "b1c1e1-cold-open", reading: "b1c1e1s1-dawn", landings: { "e0-the-induction": { id: "x", closed: true } } };
  const groups = sceneList(BOOKS, state, { armed: "activate:b1c1e1s1-dawn" });
  assert.deepEqual(groups.map((g) => [g.book, g.chapter, g.episode]), [
    ["Before the story", null, "Session 0 · Induction"],
    ["Book One", "Chapter One", "Episode One"],
    [null, null, "Episode Two"],
    ["The haunts", null, "The haunts"]
  ], "a divider only where the Book or the Chapter changes");
  const ep1 = groups[1];
  assert.equal(ep1.isLiveHere, true);
  assert.deepEqual(ep1.rows.map((r) => [r.isLive, r.isReading, r.armed]), [[true, false, false], [false, true, true], [false, false, false]]);
  assert.equal(groups[0].rows[0].isClosed, true);
  assert.equal(ep1.rows[0].canActivate, true, "a page with a scene of its own can be activated");
});

test("box titles, sparingly: a card shows its own title only when its words run long", async () => {
  assert.equal(boxTitleShown({ title: "Five lines, for Steve alone", gets: "Before the evening, to Steve alone." }), false);
  const long = { title: "A long one", gets: Array(BOX_TITLE_WORDS).fill("word").join(" ") };
  assert.equal(boxTitleShown(long), true);
  const hbs = readFileSync("module/blank-inheritance/templates/book/book.hbs", "utf8");
  assert.match(hbs, /\{\{#if \(eq leadWith "gets"\)\}\}<span class="bi-lever__lead">[\s\S]*?\{\{else if \(eq leadWith "text"\)\}\}<span class="bi-lever__lead">/, "a short card leads with its words: its gets, else its text");
  const { bookView } = await import("../../module/blank-inheritance/scripts/core/book/view.mjs");
  const { setReading } = await import("../../module/blank-inheritance/scripts/core/book/state.mjs");
  const bk = { episode: { id: "t", flags: [], threads: [] }, cast: [], scenes: [{ id: "s", title: "S", point: "p", open: { read: [], say: [] }, landings: [], people: [], cast: [], levers: [{ id: "five", kind: "give", title: "Five lines, for Steve alone", text: "Before the evening, give it to Steve alone." }, { id: "gnoll", kind: "do", title: "The gnoll goes down", gets: "Steve's few moments." }] }] };
  const v = bookView(bk, setReading(emptyBookState(), "s"), { now: 0 });
  assert.deepEqual(v.levers.map((l) => l.leadWith), ["text", "gets"], "Steve's five lines' card leads with its words, the gnoll's with what it gets");
});

test("the day ring: a page outside the story's clock gives its own words, and a page on it gives none", () => {
  assert.equal(ringAsideOf({ id: "c", clock: null, when: "Two hundred years ago, a long way west" }), "Two hundred years ago, a long way west");
  assert.equal(ringAsideOf({ id: "i", clock: null }), "Outside the story's time");
  assert.equal(ringAsideOf({ id: "d", clock: { day: 0, quarter: "morning" } }), null);
  assert.equal(ringAsideOf({ id: "h", kind: "haunt" }), null, "a night at a haunt stands in the story's time");
  let s = goLive(emptyBookState(), "c", 1, { aside: "Two hundred years ago" });
  assert.equal(s.liveAside, "Two hundred years ago");
  s = goLive(s, "d", 2, { aside: null });
  assert.equal(s.liveAside, null, "a page on the clock clears it");
  const deck = readFileSync("module/blank-inheritance/scripts/foundry/deck.mjs", "utf8");
  assert.match(deck, /caption: aside \?\? `/, "the ring's words are the page's while it stands outside the clock");
  assert.match(readFileSync("module/blank-inheritance/templates/console/deck/deck-orb.hbs", "utf8"), /\{\{#if orb\.bezel\.aside\}\} data-aside="1"\{\{\/if\}\}/, "and the ring dims");
});

test("a shape the Book does not know is an error: 'arrival' printed as a raw word and did nothing", () => {
  assert.ok(!SHAPES.arrival);
  const scene = { id: "t-a", title: "A", point: "p", shape: ["arrival"], cast: [], people: [], levers: [], landings: [] };
  const found = validateBook([{ episode: { id: "t", flags: [], threads: [] }, cast: [], scenes: [scene], files: { scenes: { "t-a": "t/01-a.md" } } }], {});
  assert.ok(found.some((f) => f.level === "error" && /shape "arrival" is not one the Book knows/.test(f.message)));
});

test("the Foundry half: the title key, Preview and Activate, the Outro's two keys, and Foundry's Activate moving the Book", () => {
  const hbs = readFileSync("module/blank-inheritance/templates/book/book.hbs", "utf8");
  const src = readFileSync("module/blank-inheritance/scripts/foundry/book.mjs", "utf8");
  assert.match(hbs, /<h1 class="bi-book__title"><button type="button" class="bi-book__titlekey[^"]*" data-action="drawer" data-drawer="episode"/, "the title opens the scene list, as a key");
  assert.match(hbs, /data-action="previewScene" data-scene-id="\{\{id\}\}" data-episode-id="\{\{episodeId\}\}"/);
  assert.match(hbs, /data-action="activateScene" data-scene-id="\{\{id\}\}" data-episode-id="\{\{episodeId\}\}"/);
  assert.doesNotMatch(hbs.slice(hbs.indexOf('<aside class="bi-book__drawer bi-scenes"'), hbs.indexOf("</aside>", hbs.indexOf('<aside class="bi-book__drawer bi-scenes"'))), /data-action="openScene"/, "a click on the row itself does nothing");
  assert.match(hbs, /Preview: \{\{closeNext\.title\}\}/);
  assert.match(hbs, /Activate: \{\{closeNext\.title\}\}/);
  assert.match(src, /static async #onActivateScene\(event, target\) \{[\s\S]*?if \(!sceneId \|\| !this\.#arm\(`activate:\$\{sceneId\}`\)\) return;[\s\S]*?await goLiveTo\(scene\);/, "Activate arms, then goes live");
  assert.match(src, /static async #onPreviewScene\(event, target\) \{[\s\S]*?await updateBook\(\(s\) => setReading\(/, "Preview only reads");
  const hook = src.slice(src.indexOf('Hooks.on("updateScene"'), src.indexOf("async function pageForScene("));
  assert.match(hook, /if \(!game\.users\?\.activeGM\?\.isSelf \|\| change\?\.active !== true\) return;/, "only the acting GM, and only on Activate (never View)");
  assert.match(hook, /if \(bookActivating && doc\.id === bookActivating\) return;/, "the Book's own go-live is not taken for her press");
  assert.match(src, /doc\.getFlag\(MODULE_ID, "kind"\) === "sub"\) return null;/, "a sub scene has no page");
  assert.match(src, /bookActivating = target\?\.id \?\? null;[\s\S]*?finally \{\s*bookActivating = null;/);
});
