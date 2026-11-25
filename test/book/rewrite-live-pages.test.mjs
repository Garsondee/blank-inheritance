// The five live pages carry DEPTH.md as the rewrite left them (bi-a67.65, rewrite parts 7 to 9, D182, C112, C113):
// Episode 0, the cold open, Scene 1's close, Scene 2's roads, and Scene 3, Intake Medicals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readBook } from "../../tools/book/build.mjs";
import { RECORD_FIELDS } from "../../module/blank-inheritance/scripts/core/record-of-six.mjs";

const { books } = await readBook();
const scene = (id) => books.flatMap((b) => b.scenes).find((s) => s.id === id);
const ifThey = (id) => scene(id).ifThey.map((i) => i.when);
const all = (x) => JSON.stringify(x);

test("Episode 0: mitflit among the peoples, the evening's other ways, whom each knows and any ties, and the week after", () => {
  const e0 = scene("e0-the-induction");
  assert.match(all(e0.open.read), /and the mitflits of Kurose's hills/, "the page for the players offers mitflit (D182, C112)");
  const page = books.flatMap((b) => b.handouts ?? []).find((h) => h.id === "the-page-for-the-players");
  assert.match(page.body, /and the mitflits of Kurose's hills/, "and so does the copy each player keeps");
  for (const when of ["name somebody their recruit knows", "tie two recruits together", "say their recruit nearly ran", "would rather not answer one tonight", "miss the evening"]) assert.ok(ifThey("e0-the-induction").includes(when), when);
  assert.match(e0.landings.find((l) => l.id === "six-made").becomes, /whom they already know; and any tie between two of them/);
  assert.ok(RECORD_FIELDS.some((f) => f.id === "known") && RECORD_FIELDS.some((f) => f.id === "ties"), "the record of the six has a line for each");
  assert.match(all(e0.notes ?? e0), /The week after\. The Induction comes a week before the first evening of play/);
});

test("Episode 0, the second sweep's fix round part 2: the ancestry by its file, a hidden family, never thought of running, the rumour's guard", () => {
  const e0 = scene("e0-the-induction");
  const make = all(e0.levers.find((l) => l.id === "make-the-recruits"));
  assert.match(make, /mitflit ancestry \(MITFLIT-ANCESTRY\.md\)/);
  assert.doesNotMatch(all(e0), /Rules Agent/, "the page names no agent");
  const hidden = all(e0.levers.find((l) => l.id === "a-hidden-recruit"));
  assert.match(hidden, /Their family knows only that they came to Kurose because they heard a call/, "D161");
  assert.match(hidden, /born in Kurose, to a hidden family, has a family who know what they are, because they are the same/);
  const never = e0.ifThey.find((i) => i.when === "say they never thought of running");
  assert.match(never.then, /Nozomi asks them the same question turned round: what they wanted it for/);
  assert.match(e0.ifThey.find((i) => i.when === "ask why the date moved").then, /a pilot walked out, never who\. Nobody official says why the date was brought forward\./, "the guard went to its If they (D183)");
  assert.doesNotMatch(all(e0), /nobody is told why the date was brought forward/);
});

test("Scene 1's close rises over the painting by night", () => {
  assert.match(all(scene("b1c1e1s1-close").open), /From Up Here painting, by night/);
});

test("Scene 2: any number may share a road, and it is played once, for all of them", () => {
  const roads = scene("b1c1e1s2-roads");
  assert.match(all(roads.open.read), /Any number of you may share one\./);
  assert.match(all(roads), /each road is played once, on its own page, for all of its recruits/);
  assert.doesNotMatch(all(roads), /[Tt]wo (of you )?may share/);
});

test("Episode 0: Gear names all three roads, kit money, promotion and the story, read aloud and in each player's copy (1a966688)", () => {
  const gear = "You bring 150 credits of your own things. The Directorate issues the rest when you arrive, and Section Nine is last in every queue. Every day you draw kit money at the stores hatch. From your second level, each level brings promotion, and credits to spend at the stores. What you find, win or are given in the story is yours to use. For something nobody stocks, ask the quartermaster.";
  assert.ok(all(scene("e0-the-induction").open.read).includes(gear), "the read-aloud");
  const page = books.flatMap((b) => b.handouts ?? []).find((h) => h.id === "the-page-for-the-players");
  assert.ok(page.body.includes(gear), "the copy each player keeps");
});

test("the cold open: Steve's own way is a landing, beside Steve not at the table", () => {
  const cold = scene("b1c1e1-cold-open-first-light");
  const own = cold.landings.find((l) => l.id === "his-own-way");
  assert.ok(own && cold.landings.some((l) => l.id === "told-by-you"));
  assert.match(own.becomes, /the bead ends in the coat/);
  assert.deepEqual(own.effects.map((e) => e.flag), ["hyuck-added"]);
});

test("Scene 1's close: the bells' answers for a made, mitflit or hidden recruit stay off the players' screen, and the glimpses are recorded", () => {
  const close = scene("b1c1e1s1-close");
  const bells = close.levers.find((l) => l.id === "the-bells");
  assert.deepEqual(bells.options.map((o) => o.label), ["Somebody told me", "Nobody told me"], "no option marks what a recruit is");
  assert.match(all(bells), /A made recruit answers for whoever made or kept them\. A mitflit recruit may answer for the hills/);
  assert.match(close.levers.find((l) => l.id === "tonight").gets, /and any glimpse they were in/);
  assert.ok(ifThey("b1c1e1s1-close").includes("say their recruit was in a glimpse"));
});

test("Scene 2: the other roads, the tug reported, the driver's guard on the crates, and the city's manners to a mitflit", () => {
  assert.ok(ifThey("b1c1e1s2-roads").includes("come by some other road"));
  assert.match(all(scene("b1c1e1s2-roads")), /A mitflit recruit, on any road, meets the city's manners/);
  const reported = scene("b1c1e1s2-ferry").landings.find((l) => l.id === "reported");
  assert.deepEqual(reported.effects.map((e) => e.flag), ["reported-the-tug"]);
  assert.match(scene("b1c1e1s2-lorry").ifThey.find((i) => i.when === "try to open a crate").then, /he is not losing his licence for a recruit/);
});

test("Scene 3: a mitflit recruit behind the screen, the pocketed note, and the old players", () => {
  const s3 = scene("b1c1e1s3-intake-medicals");
  assert.match(all(s3.levers.find((l) => l.id === "the-blood")), /A mitflit recruit hears \*irregular\*, as the others do/);
  const pocket = s3.levers.find((l) => l.id === "pocket-the-note");
  assert.match(all(pocket), /he writes it again when they have gone, and that is the one his hand reads tonight/);
  assert.deepEqual(pocket.outcomes.mark.effects.map((e) => e.flag), ["took-the-note"]);
  assert.match(all(s3), /An old player knows him/);
});

test("D183: no live page says Cannot happen; Kept back where DEPTH.md keeps one, and the glimpses' stage notes stay", () => {
  const scenes = books.flatMap((b) => b.scenes);
  for (const s of scenes) assert.doesNotMatch(all(s), /Cannot happen/, s.id);
  const kept = {
    "e0-the-induction": /Kept back: the marker, the screen and the machines/,
    "b1c1e1-cold-open-first-light": /Kept back: names, the bead and the place/,
    "b1c1e1s1-dawn": /Kept back: names\. Nobody in a glimpse is named[\s\S]*How the rift began/,
    "b1c1e1s1-late-morning": /except the mayor, whom his market names for him/,
    "b1c1e1s1-night": /What the nineteen were for: a player who asks gets what any child in Kurose would say, nobody knows/,
    "b1c1e1s3-intake-medicals": /Kept back: each recruit's word, and who is hiding/
  };
  for (const [id, re] of Object.entries(kept)) assert.match(all(scene(id)), re, id);
  for (const id of ["b1c1e1s2-ferry", "b1c1e1s2-lorry"]) {
    assert.doesNotMatch(all(scene(id)), /Kept back/, `${id}: S2's line went whole`);
    assert.match(all(scene(id).levers), /Nobody learns what a bell was for\./, `${id}: in its bell lever, as DEPTH.md's Knows`);
  }
  assert.match(all(scene("b1c1e1s1-dawn")), /On the stage: the clerk is the patient young clerk/);
  assert.match(all(scene("b1c1e1s1-morning")), /the man counting the towers is told, not a card/);
});
