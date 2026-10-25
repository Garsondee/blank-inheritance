// Haunts in the GM Book (design/gm-book.md §13, bd bi-jrj): a haunt page parses, compiles into the brief shape the haunt
// engine has always read (so a deck's played events, a place's attitudes and a faction's grudge carry on), and shows the
// GM what the night holds. The engine itself is tested where it lives (test/tier1-event-deck, haunt-regulars, rumours).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHaunt, parsePage, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { hauntBrief, hauntView, restTonight, rollSpec } from "../../module/blank-inheritance/scripts/core/book/haunt.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";
import { drawEvent, normalizeEvents } from "../../module/blank-inheritance/scripts/core/event-deck.mjs";
import { eventShifts, hauntKey, regularsOf, shiftFaction, shiftRegular } from "../../module/blank-inheritance/scripts/core/haunt-regulars.mjs";
import { restOf } from "../../module/blank-inheritance/scripts/core/rest.mjs";
import { makeEditRecord, validateEditRecord } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { compare, ORDER, pageFor } from "../../tools/book/import-haunts.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const PAGE = `---
id: rest--the-test-bar
kind: haunt
title: The Test Bar
place: the-test-bar
where: A bar, late.
minutes: 10-20
backdrop: rest--the-test-bar
status: drafted
---

The point: An evening off, a quarter of their HP back, and a standing the next visit remembers.

## Open

> A low room, lanterns, a long counter.
>
> A woman pours for three at once.

Read the room, then let Kiku size them up.

## The place

every visit: A low room with a long counter.
changes: More uniforms every season.
hold in reserve: A spare stool behind the counter.
- Carries in: They came after a hard duty | The first cup is on the house.

## Regulars

### Kiku Enomoto {#kiku}
is: keeper of the bar
start: indifferent
faction: old-town-regulars
wants: A room where rank doesn't matter.
opens: "Sit anywhere."
voice: Dry on top.
hostile: Won't serve them.
unfriendly: Serves them last.
indifferent: Serves them like anyone.
friendly: Pours before they ask.
helpful: Saves them the corner.
- Opens at friendly: Who to sit away from tonight.
- Closes at unfriendly: Credit: every drink paid on the spot.
- Tells: The bar | She built it that way on purpose.
- Never: Her husband | "Ask me something useful."
- Pushed: The base | Friendly or better, and Diplomacy.
- Tic: Wipes the counter.
- Sample: "Fix one of those."
- Asked: What is this place? | "Mine."

### Sanzo {#sanzo}
is: a musician
start: friendly
faction: old-town-regulars
hostile: Stops playing.
unfriendly: Brief.
indifferent: Nods.
friendly: Waves them over.
helpful: Tells them something true.

### A doctor {#doc}
walk on: yes
wants: To finish her shift.

## Deck

Draw one or two events for each player.

### Roll · Stand a round {#stand-a-round}
A character buys a round and says something.
ask: What do you say to them?
roll: Diplomacy (Make an Impression) against Kiku's Will DC, or the level-based DC (15 at level 1).
crit: The room lifts their glasses. [kiku +1]
success: Glasses go up.
fail: Polite nods.
critfail: A sore subject. [kiku -1]
note: A round costs a few credits.

### Roleplay · Sanzo has a story {#sanzos-story}
Sanzo wants an audience.
ask: "What's the strangest thing since you got here?"
moves: [sanzo +1]

### Danger · Trouble at the door {#trouble}
Soldiers get loud.
roll: Diplomacy or Intimidation at the level-based DC +5 (20 at level 1).
success: They leave.
fail: A scuffle.
foe: Three soldiers.
press: They lose their nerve.
retreat: The regulars handle it.
surrender: One puts his hands up.

## Rest

hp: quarter
buff: A Fortitude save in the morning.

## Upgrades

### Kiku's corner {#kikus-corner}
Kiku keeps the corner booth for them.
how: A critical success at Stand a round.
rest: quarter
buff: The save with a +2 bonus.

## Setbacks

### Swept for curfew {#swept}
A patrol sweep closes the bar for a week.
lasting: temporary

## Closing

Kiku calls last orders. Apply the rest.

> The walk back is quiet.

ends when: Last orders.
onwards: Morning.

- Whose name is remembered.

## Notes

IF THE GROUP DO SOMETHING ELSE. They leave without paying: Kiku goes down a step.
`;

const page = parseHaunt(PAGE, { file: "t.md", order: 3 });
const brief = hauntBrief(page);

test("a haunt page reads into its parts: the place, the regulars, the deck, the rest, the closing", () => {
  assert.equal(page.kind, "haunt");
  assert.equal(page.place, "the-test-bar");
  assert.equal(page.minutes, 20, "a range plans for its upper end");
  assert.equal(page.minutesLabel, "10-20");
  assert.equal(page.open.read.length, 1);
  assert.equal(page.open.read[0].paragraphs.length, 2);
  assert.deepEqual(page.open.notes, ["Read the room, then let Kiku size them up."]);
  assert.equal(page.placeNotes.everyVisit, "A low room with a long counter.");
  assert.deepEqual(page.placeNotes.carriesIn, [{ when: "They came after a hard duty", then: "The first cup is on the house." }]);
  const [kiku, sanzo, doc] = page.regulars;
  assert.equal(kiku.name, "Kiku Enomoto");
  assert.deepEqual(kiku.doors, [
    { kind: "opens", at: "friendly", text: "Who to sit away from tonight." },
    { kind: "closes", at: "unfriendly", text: "Credit: every drink paid on the spot." }
  ]);
  assert.deepEqual(kiku.tells, [{ first: "The bar", second: "She built it that way on purpose." }]);
  assert.deepEqual(kiku.asked, [{ first: "What is this place?", second: '"Mine."' }]);
  assert.equal(sanzo.start, "friendly");
  assert.equal(doc.walkOn, true);
  assert.equal(page.deckLead, "Draw one or two events for each player.");
  assert.equal(page.events.length, 3);
  assert.deepEqual(page.events[0].outcomes.crit.effects, [{ type: "attitude", person: "kiku", steps: 1 }]);
  assert.equal(page.events[0].outcomes.crit.text, "The room lifts their glasses.");
  assert.deepEqual(page.events[1].moves.effects, [{ type: "attitude", person: "sanzo", steps: 1 }]);
  assert.equal(page.events[2].fight.surrender, "One puts his hands up.");
  assert.deepEqual(page.rest, { hp: "quarter", buff: "A Fortitude save in the morning." });
  assert.equal(page.upgrades[0].rest.buff, "The save with a +2 bonus.");
  assert.equal(page.setbacks[0].lasting, "temporary");
  assert.deepEqual(page.closing.read, ["The walk back is quiet."]);
  assert.deepEqual(page.closing.writeDown, ["Whose name is remembered."]);
  assert.equal(page.closing.endsWhen, "Last orders.");
  assert.match(page.notes, /^IF THE GROUP/);
});

test("parsePage tells a haunt from a scene by its front matter", () => {
  assert.equal(parsePage(PAGE).kind, "haunt");
  assert.equal(parsePage("---\nid: c1e1-x\ntitle: X\n---\nThe point: p.\n").kind, undefined);
});

test("a mistake on a haunt page is reported with its line, never guessed at", () => {
  const bad = (from, to) => () => parseHaunt(PAGE.replace(from, to), { file: "t.md" });
  assert.throws(bad("[kiku -1]", "[nobody -1]"), (e) => e instanceof BookParseError && /not one of this haunt's regulars/.test(e.message));
  assert.throws(bad("### Roll · Stand a round", "### Brawl · Stand a round"), /not an event kind/);
  assert.throws(bad("[kiku -1]", "[+a-flag]"), /can only move a regular/);
  assert.throws(bad("- Tic: Wipes the counter.", "- Wipes the counter."), /a regular's list items are/);
  assert.throws(bad("hp: quarter", "hp: most"), /not a rest/);
  assert.throws(bad("kind: haunt\n", ""), /not a front matter field of a scene|kind: haunt/);
  assert.throws(bad("place: the-test-bar\n", ""), /needs a place/);
  assert.throws(bad("## Closing", "## Ending"), /not a part of a haunt/);
});

test("the compiled brief is what the haunt engine has always read: the same keys, regulars, events and changes", () => {
  assert.equal(hauntKey(brief), "the-test-bar", "attitudes are kept per place");
  assert.equal(restOf(brief).grade.id, "quarter");
  const regulars = regularsOf(brief);
  assert.deepEqual(regulars.map((r) => r.id), ["kiku", "sanzo"], "a walk-on is not a regular");
  assert.equal(regulars[0].faction, "old-town-regulars");
  assert.equal(regulars[0].byAttitude.friendly, "Pours before they ask.");
  const events = normalizeEvents(brief.events);
  assert.equal(events[0].prompt, "What do you say to them?");
  assert.deepEqual(events[0].outcomes.map((o) => o.degree), ["criticalSuccess", "success", "failure", "criticalFailure"]);
  assert.deepEqual(eventShifts(brief.events[0], brief), [
    { regular: "kiku", change: 1, when: "criticalSuccess" },
    { regular: "kiku", change: -1, when: "criticalFailure" }
  ]);
  assert.deepEqual(eventShifts(brief.events[1], brief), [{ regular: "sanzo", change: 1, when: "any" }]);
  const { event, state } = drawEvent(brief.events, { drawn: [], witnessed: ["stand-a-round"] }, { random: () => 0 });
  assert.equal(event.id, "sanzos-story", "a played event never comes back");
  assert.deepEqual(state.drawn, ["sanzos-story"]);
});

test("a roll's words say what the console opens with: the skills named, not someone else's DC, and how far above the level DC", () => {
  assert.deepEqual(rollSpec("Diplomacy (Make an Impression) against Kiku's Will DC, or the level-based DC (15 at level 1)."), { ways: ["diplomacy"], plus: 0 });
  assert.deepEqual(rollSpec("A very hard Fortitude save: the level-based DC +5 (20 at level 1)."), { ways: ["fortitude"], plus: 5 });
  assert.deepEqual(rollSpec("Perception (Sense Motive) against his Deception DC"), { ways: ["perception"], plus: 0 });
  assert.deepEqual(rollSpec("Stealth against the patrol's Perception DC to avoid them entirely, or Diplomacy against their Will DC"), { ways: ["stealth", "diplomacy"], plus: 0 });
  assert.deepEqual(rollSpec("A Will save at the level-based DC (15 at level 1), to keep their seat."), { ways: ["will"], plus: 0 });
  assert.equal(rollSpec(""), null);
});

test("the rest tonight: a setback that changes it wins, else an unlocked upgrade, else the page's own", () => {
  const off = { upgrades: [{ id: "kikus-corner", unlocked: false }], setbacks: [{ id: "swept", active: false }] };
  assert.deepEqual(restTonight(page, off), { hp: "quarter", buff: "A Fortitude save in the morning.", label: "A quarter of max HP", because: null });
  const unlocked = { ...off, upgrades: [{ id: "kikus-corner", unlocked: true }] };
  assert.equal(restTonight(page, unlocked).buff, "The save with a +2 bonus.");
  assert.equal(restTonight(page, unlocked).because, "Kiku's corner");
});

test("the page's view: a drawn event with its results and the regulars they move, the regulars as they stand, the rest", () => {
  let place = shiftRegular(brief, null, "kiku", 1, { why: "a good round" }).state;
  const faction = { "old-town-regulars": shiftFaction(null, "old-town-regulars", "old-town-regulars", -1).state };
  const view = hauntView(page, {
    deckState: { drawn: ["stand-a-round", "trouble"], witnessed: ["sanzos-story"] },
    placeState: place,
    factionState: faction,
    visit: { results: { "stand-a-round": { degree: "crit", shifts: [{ regular: "kiku", change: 1 }] } }, moved: {}, deals: [] },
    restWho: [{ name: "Aiko", value: 10, max: 20 }]
  });
  assert.equal(view.alert, "danger", "a danger on the table raises the alert");
  assert.equal(view.deck.remaining, 0);
  assert.equal(view.deck.witnessed, 1);
  const [round, trouble] = view.deck.drawn;
  assert.equal(round.result, "crit");
  assert.equal(round.outcomes.find((o) => o.degree === "crit").happened, true);
  assert.deepEqual(round.outcomes.find((o) => o.degree === "crit").shifts.map((s) => s.text), ["Kiku Enomoto ▲"]);
  assert.deepEqual(round.rollSpec, { ways: ["diplomacy"], plus: 0 });
  assert.deepEqual(round.resultShifts.map((x) => x.text), ["Kiku Enomoto ▲"], "what the result changed is shown, so it can be taken back");
  assert.equal(trouble.isAlert, true);
  assert.equal(trouble.fight.foe, "Three soldiers.");
  const kiku = view.regulars.find((r) => r.id === "kiku");
  assert.equal(kiku.personal, "friendly", "her own standing went up");
  assert.equal(kiku.attitude, "unfriendly", "but the faction's grudge reaches her");
  assert.equal(kiku.loweredByFaction, true);
  assert.equal(kiku.line, "Serves them last.");
  assert.deepEqual(kiku.closesDoors.map((d) => d.active), [true]);
  assert.deepEqual(view.walkOns.map((w) => w.id), ["doc"]);
  assert.equal(view.rest.label, "A quarter of max HP");
  assert.deepEqual(view.rest.who, [{ name: "Aiko", value: 10, max: 20 }]);
});

test("the validator holds a haunt to its own rules", () => {
  const book = (p) => [{ episode: { id: "haunts", flags: [], threads: [] }, scenes: [p], cast: [], files: { scenes: { [p.id]: "t.md" } } }];
  assert.deepEqual(validateBook(book(page), { briefs: new Set(["rest--the-test-bar"]) }).filter((f) => f.level === "error"), []);
  const noRest = parseHaunt(PAGE.replace(/## Rest\n\nhp: quarter\nbuff: A Fortitude save in the morning.\n/, ""));
  assert.ok(validateBook(book(noRest), {}).some((f) => /## Rest/.test(f.message)));
  const thin = parseHaunt(PAGE.replace("success: Glasses go up.\n", ""));
  assert.ok(validateBook(book(thin), {}).some((f) => /needs at least success: and fail:/.test(f.message)));
});

test("Ingram's edits and seals can name a haunt page", () => {
  const r = makeEditRecord({ sceneId: "rest--bathhouse", episode: "haunts", file: "canon/book/haunts/03-bathhouse.md", baseText: "a", text: "b", at: "2027-02-05T20:15:00.000Z", rand: "abc123", by: "Gamemaster" });
  assert.match(r.id, /^book-edit-rest--bathhouse-20270205T201500000-abc123$/);
  assert.deepEqual(validateEditRecord(r), []);
});

test("every haunt in the Book reads, compiles for the engine, and was brought in from its scene brief without losing anything", () => {
  const dir = path.join(REPO, "canon", "book", "haunts");
  const pages = readdirSync(dir).filter((n) => /^\d{2}-.+\.md$/.test(n)).sort();
  assert.equal(pages.length, ORDER.length);
  for (const name of pages) {
    const text = readFileSync(path.join(dir, name), "utf8");
    const p = parseHaunt(text, { file: name });
    const b = hauntBrief(p);
    assert.ok(regularsOf(b).length >= 2, `${p.id}: regulars`);
    assert.ok(normalizeEvents(b.events).length >= 3, `${p.id}: a deck`);
    assert.ok(restOf(b), `${p.id}: a rest`);
    // While a page is still exactly what the import wrote, it must say everything its scene brief said. Once Ingram
    // edits it in the Book, her page is the truth and the brief is history.
    const brief = JSON.parse(readFileSync(path.join(REPO, "canon", "scenes", `${p.id}.json`), "utf8"));
    if (pageFor(brief) === text.replace(/\r\n?/g, "\n")) assert.deepEqual(compare(brief, text, name), [], `${name} lost something from canon/scenes/${p.id}.json`);
  }
});
