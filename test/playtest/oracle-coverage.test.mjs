/**
 * The chargen oracle, the coverage ledger and the canaries (tools/playtest/core/oracle.mjs, coverage.mjs, canaries.mjs).
 * The coverage and canary tests run against the real GM Book (data/book: both episodes and the haunts), so they also notice when the
 * Book grows a shape the ledger cannot read.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { checkCharacter, checkChoices, checkPlacement, judgeCharacters, live, resolved, skillOfSelection } from "../../tools/playtest/core/oracle.mjs";
import { applyEvents, authoredItems, eventsFromBook, eventsFromTape, summarize } from "../../tools/playtest/core/coverage.mjs";
import { canaryStrings, judgeLeaks, secretLines } from "../../tools/playtest/core/canaries.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const json = (...p) => JSON.parse(readFileSync(path.join(root, ...p), "utf8"));
const books = json("data", "book", "index.json").episodes.map((e) => json("data", "book", `${e.id}.json`));
const pages = books.flatMap((b) => b.scenes);
const levers = pages.flatMap((p) => (p.levers ?? []).map((l) => ({ ...l, scene: p.id })));
const withCheck = levers.find((l) => l.check);

// A gnome / escaped experiment / operative, exactly as the first real smoke run made it and sf2e computed it.
const dax = () => ({
  name: "PT-Dax Merrow",
  hp: 17,
  ac: 17,
  mods: { str: -1, dex: 4, con: 1, int: 2, wis: 1, cha: 3 },
  free: ["dex", "int", "cha", "wis"],
  ancestry: { slug: "gnome", hp: 8, boosts: [{ value: ["con"], selected: "con" }, { value: ["cha"], selected: "cha" }, { value: ["str", "dex", "con", "int", "wis", "cha"], selected: "dex" }], flaws: [{ value: ["str"], selected: "str" }] },
  background: { slug: "escaped-experiment", boosts: [{ value: ["cha", "con", "dex", "int", "str", "wis"], selected: "dex" }, { value: ["cha", "con", "dex", "int", "str", "wis"], selected: "int" }, { value: ["cha", "con", "dex", "int", "str", "wis"], selected: "cha" }] },
  class: { slug: "operative", hp: 8, key: { value: ["dex"], selected: "dex" } },
  owners: ["Gamemaster", "PT Player 4"],
  assignedTo: ["PT Player 4"],
  tokens: [{ scene: "00. From Up Here", n: 1 }],
  hasAnswers: false,
  intakeWhispers: 0
});

test("a character that is what its picks say passes, including the level-one cap at +4 and a flaw", () => {
  const verdict = checkCharacter(dax());
  assert.equal(verdict.ok, true, verdict.problems.join("; "));
  assert.deepEqual(verdict.expected.mods, { str: -1, dex: 4, con: 1, int: 2, wis: 1, cha: 3 });
  assert.equal(verdict.expected.hp, 17);
});

test("a wrong number on the sheet, or HP that disagrees with the picks, is a failure that says which", () => {
  const wrong = dax();
  wrong.mods.dex = 3;
  wrong.hp = 20;
  const verdict = checkCharacter(wrong);
  assert.equal(verdict.ok, false);
  assert.match(verdict.problems.join(" | "), /dex is 3 on the sheet; the picks give 4/);
  assert.match(verdict.problems.join(" | "), /HP is 20 on the sheet; ancestry 8 \+ class 8 \+ Con 1 gives 17/);
});

test("a question the background or class asked must be answered in the item and the skill trained on the sheet", () => {
  const brann = () => ({ ...dax(), choices: { background: [{ flag: "skill", selection: "piloting" }], class: [] }, skillRanks: { piloting: 1, crafting: 0, athletics: 1 } });
  assert.deepEqual(checkChoices(brann()), []);
  assert.equal(checkCharacter({ ...dax(), ...brann() }).ok, true, "and a character with no questions at all (dax) is judged as before");
  const open = brann();
  open.choices.background[0].selection = null;
  assert.match(checkChoices(open).join(), /the background's question "skill" was never answered in the item, so Foundry had to ask it/);
  assert.match(checkCharacter({ ...dax(), ...open }).problems.join(), /never answered/);
  const untrained = brann();
  untrained.skillRanks.piloting = 0;
  assert.match(checkChoices(untrained).join(), /piloting was chosen for the background but is not trained on the sheet \(rank 0\)/);
  const envoy = { ...dax(), choices: { background: [], class: [{ flag: "skill", selection: "intimidation" }] }, skillRanks: { intimidation: 1 } };
  assert.deepEqual(checkChoices(envoy), []);
  const advocate = { choices: { background: [{ flag: "advocate", selection: { feat: "Compendium.sf2e.feats.Item.6ON8DjFXSMITZleX", skill: "diplomacy" } }], class: [] }, skillRanks: { diplomacy: 0 } };
  assert.match(checkChoices(advocate).join(), /diplomacy was chosen for the background but is not trained/, "an object answer names its skill too");
  assert.equal(skillOfSelection({ rank: 1, slug: "arcana" }), "arcana");
  assert.equal(skillOfSelection("stealth"), "stealth");
  assert.equal(skillOfSelection(7), null);
  assert.equal(skillOfSelection(null), null);
  assert.deepEqual(checkChoices({}), [], "a probe entry from before the field existed is not a failure");
  assert.deepEqual(checkChoices({ choices: { background: [{ flag: "x", selection: "not-a-skill" }] }, skillRanks: { stealth: 1 } }), [], "an answer that is not one of the sheet's skills cannot be checked and is left alone");
});

test("a slot nobody chose is a failure, but sf2e's empty placeholder slots are not slots", () => {
  const open = dax();
  open.background.boosts[2] = { value: ["cha", "con", "dex", "int", "str", "wis"], selected: null };
  assert.match(checkCharacter(open).problems.join(), /background boost 3 was never chosen/);
  const placeholder = dax();
  placeholder.ancestry.flaws.push({ value: [], selected: null });
  placeholder.ancestry.boosts.push({ value: [], selected: null });
  assert.equal(checkCharacter(placeholder).ok, true);
  assert.equal(live(placeholder.ancestry.flaws).length, 1);
  assert.equal(resolved({ value: ["con"], selected: null }), "con", "a one-option slot is chosen for you");
  assert.equal(resolved({ value: ["a", "b"], selected: null }), null);
  const none = dax();
  none.class = null;
  assert.match(checkCharacter(none).problems.join(), /no class item/);
});

test("placement: the right owner, the character set on its player, a token, and a whisper when answers were written", () => {
  assert.equal(checkPlacement(dax(), { expectOwner: "PT Player 4", landingScene: "00. From Up Here" }).ok, true);
  assert.match(checkPlacement(dax(), { expectOwner: "PT Player 2" }).problems.join(), /not an owner/);
  const lost = { ...dax(), assignedTo: [], tokens: [] };
  const p = checkPlacement(lost, { expectOwner: "PT Player 4" }).problems.join(" | ");
  assert.match(p, /set to/);
  assert.match(p, /no token/);
  assert.match(checkPlacement({ ...dax(), tokens: [{ scene: "Elsewhere", n: 1 }] }, { landingScene: "00. From Up Here" }).problems.join(), /landing scene/);
  assert.match(checkPlacement({ ...dax(), hasAnswers: true }, {}).problems.join(), /no whispered intake message/);
  assert.equal(checkPlacement({ ...dax(), hasAnswers: true, intakeWhispers: 1 }, {}).ok, true);
  const v = judgeCharacters([dax(), { ...dax(), name: "Broken", hp: 1 }], { ownerOf: () => null });
  assert.equal(v.ok, false);
  assert.equal(v.failures.length, 1);
  assert.ok(v.failures[0].sheetProblems);
});

test("the ledger offers every page, read-aloud, card, check degree, answer, paper, landing and haunt event, from the real Book", () => {
  const items = authoredItems(books);
  const count = (type) => items.filter((i) => i.type === type).length;
  assert.equal(count("scene"), pages.length);
  assert.equal(count("read"), pages.reduce((n, p) => n + (p.open?.read ?? []).length, 0));
  assert.equal(count("lever"), levers.length);
  assert.equal(count("degree"), levers.filter((l) => l.check).length * 4);
  assert.equal(count("choice"), levers.filter((l) => l.options?.length).reduce((n, l) => n + l.options.length + 1, 0), "every question also has the Book's Something else");
  assert.equal(count("handout"), levers.filter((l) => l.handout).length);
  assert.equal(count("landing"), pages.reduce((n, p) => n + (p.landings ?? []).length, 0));
  assert.equal(count("event"), pages.reduce((n, p) => n + (p.events ?? []).length, 0));
  assert.ok(count("event") > 50, "the haunts' decks are in the ledger");
  assert.ok(new Set(items.map((i) => i.id)).size === items.length, "item ids are unique");
  assert.ok(items.filter((i) => i.type === "degree").every((d) => d.dc === null || Number.isFinite(d.dc)), "a check's DC is read from the card");
});

test("events from the Book's run state mark what happened, and an unknown field is reported, not guessed", () => {
  const items = authoredItems(books);
  const page = pages.find((p) => (p.open?.read ?? []).length && (p.landings ?? []).length);
  const read = page.open.read[0].id;
  const landing = page.landings[0].id;
  const choice = levers.find((l) => l.options?.length);
  const haunt = pages.find((p) => p.kind === "haunt" && (p.events ?? []).length);
  const state = {
    live: page.id,
    read: { [page.id]: [read, "lever:anything"] },
    results: { [`${withCheck.scene}/${withCheck.id}`]: [{ who: "u1", degree: "fail" }, { who: "u2", degree: "crit" }, { who: "u3", degree: "mark" }] },
    picks: { [`${choice.scene}/${choice.id}`]: { u1: choice.options[0].id } },
    landings: { [page.id]: { id: landing, closed: true }, other: { id: "my-own", custom: true } },
    mystery: 1
  };
  const decks = { [haunt.id]: { drawn: [], witnessed: [haunt.events[0].id] }, [`${haunt.id}#rumours`]: { witnessed: ["r"] } };
  const { events, unread } = eventsFromBook(state, { decks, handouts: ["acceptance-letter"] });
  assert.deepEqual(unread, ['unread field "mystery"']);
  const marked = applyEvents(items, events);
  const seen = (id) => marked.find((i) => i.id === id)?.seen;
  assert.equal(seen(page.id) > 0, true, "the page the table is live on is entered");
  assert.equal(seen(`${page.id}#read:${read}`), 1, "a read-aloud marked read is read; a card's own read mark is not a block of the Open");
  assert.equal(seen(`${withCheck.scene}#lever:${withCheck.id}`) > 0, true);
  assert.equal(seen(`${withCheck.scene}#check:${withCheck.id}:failure`), 1);
  assert.equal(seen(`${withCheck.scene}#check:${withCheck.id}:criticalSuccess`), 1);
  assert.equal(seen(`${withCheck.scene}#check:${withCheck.id}:success`), 0, "a mark with no degree counts for no degree");
  assert.equal(seen(`${choice.scene}#choice:${choice.id}:${choice.options[0].id}`), 1);
  assert.equal(seen(`${page.id}#landing:${landing}`), 1, "an authored landing stamped is seen; a GM's own landing is not an authored one");
  assert.equal(seen(`${haunt.id}#event:${haunt.events[0].id}`), 1, "a haunt event the table saw is seen; the rumour mill's own deck is not a haunt's");
  assert.equal(marked.find((i) => i.type === "handout" && i.handout === "acceptance-letter").seen, 1, "a paper filed in the journals is given");
  const tapeEvents = eventsFromTape([{ check: withCheck.id, degree: 2, forced: true }, { check: "beat:x", degree: null }], { sceneOf: () => withCheck.scene });
  const hit = applyEvents(items, tapeEvents).find((i) => i.id === `${withCheck.scene}#check:${withCheck.id}:success`);
  assert.equal(hit.seen, 1);
  assert.equal(hit.forced, 1, "a forced roll is counted as seen and as forced");
  assert.equal(applyEvents(items, eventsFromTape([{ check: `beat:${withCheck.id}`, degree: 0 }], { sceneOf: () => withCheck.scene })).find((i) => i.id === `${withCheck.scene}#check:${withCheck.id}:criticalFailure`).seen, 1, "a roll from the Runner's day still counts");
  assert.deepEqual(eventsFromBook(5).unread, ["the Book's state is not an object"]);
  assert.deepEqual(eventsFromBook({ results: { nocard: [] } }).unread, ['results: a key with no card, "nocard"']);
});

test("summarize says what was seen, which scenes were not landed, and which checks went both ways", () => {
  const items = authoredItems(books);
  const empty = summarize(applyEvents(items, []));
  assert.equal(empty.levers.seen, 0);
  assert.equal(empty.gaps.scenesNotLanded.length, empty.landings.total);
  assert.equal(empty.gaps.readsNotRead.length, empty.reads.total);
  const at = { scene: withCheck.scene, lever: withCheck.id };
  const both = summarize(applyEvents(items, [{ kind: "degree", ...at, degree: "success" }, { kind: "degree", ...at, degree: "failure" }]));
  assert.equal(both.checks.seenBothWays, 1);
  assert.ok(!both.gaps.checksNotSeenBothWays.includes(`${at.scene}#${at.lever}`));
  const one = summarize(applyEvents(items, [{ kind: "degree", ...at, degree: "success" }]));
  assert.equal(one.checks.seenBothWays, 0);
});

test("the GM-only lines are found in the real Book, and a leak is judged by where it is found", () => {
  const lines = secretLines(books);
  assert.ok(lines.length >= 20, `the Book's pages carry GM-only secrets (${lines.length})`);
  assert.ok(lines.some((l) => /heritable marker/.test(l.text)), "the reason for the six's blood tests is among them");
  assert.ok(lines.some((l) => l.field === "hold in reserve"), "a haunt's hold-in-reserve is among them");
  const canaries = canaryStrings(books);
  assert.ok(canaries.every((c) => c.length >= 12 && c.length <= 90));
  assert.deepEqual(canaryStrings([{ scenes: [{ id: "s", secrets: ["short"] }] }]), [], "a short phrase is not distinctive enough to be a canary");
  assert.equal(judgeLeaks({ ui: [{ canary: "x" }], documents: [] }).severity, "S0");
  assert.equal(judgeLeaks({ ui: [], documents: [{ canary: "x" }] }).severity, "S3");
  assert.equal(judgeLeaks({ ui: [], documents: [] }).severity, null);
  assert.equal(judgeLeaks(undefined).leak, false);
});
