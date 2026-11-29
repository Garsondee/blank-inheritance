// The GM Book's page grammar (design/gm-book.md §5): what a page reads into, and that every mistake names its line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseScene, parseEpisode, parseCast, parseCheck, parseCondition, splitEffects, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const SCENE = `---
id: c9-test
title: A Test Scene
shape: talk, choice
minutes: 20
where: A room.
cast: vetch
---

The point: They talk to Vetch, and choose a door.

## Because
- if filed-loudly: The hall already knows.
- if vetch >= friendly and not refused-drains: He nods.

## Open
> First paragraph of the read-aloud
> runs over two lines.
>
> Second paragraph.

A note for the GM.

### Then say
- You can talk to him.
- Or pick a door.

## Levers
### Choice · Which door?
ask: Which door do you take?
each: yes
- Left | The left door. | It leads to the stores. [+went-left]
- Right | The right door. | Vetch is there. [vetch -1]

### Talk · Ask Vetch {#ask-him}
who: vetch
check: Diplomacy or Society DC 15, blind
gets: Something he knows.
Free text about the lever.

- "A question he asks?"
crit: He tells them all of it. [+knows-all] [thread rand]
success: He tells them some of it.
fail: Nothing.
critfail: A lie. [vetch -2]

## People
### Section Officer Vetch {#vetch}
wants: To be right.
opens: "As discussed."
start: unfriendly
dc: Perception 19, Will 19

## Secrets
- He has never heard of Rand.

## If they
- hit him: A hearing.

## Landings
### They took the left door {#left}
looks like: Most went left.
becomes: The stores. [+went-left-landing]
told: You went left.

### Something went wrong {#wrong}
looks like: Nobody moved.
told: You stayed.
`;

test("a scene reads into its parts", () => {
  const s = parseScene(SCENE, { file: "t.md", order: 4 });
  assert.equal(s.id, "c9-test");
  assert.equal(s.order, 4);
  assert.deepEqual(s.shape, ["talk", "choice"]);
  assert.equal(s.minutes, 20);
  assert.deepEqual(s.cast, ["vetch"]);
  assert.equal(s.point, "They talk to Vetch, and choose a door.");
  assert.equal(s.because.length, 2);
  assert.deepEqual(s.because[1].when, [{ person: "vetch", op: ">=", attitude: "friendly" }, { flag: "refused-drains", is: false }]);
  assert.equal(s.open.read.length, 1);
  assert.deepEqual(s.open.read[0].paragraphs, ["First paragraph of the read-aloud runs over two lines.", "Second paragraph."]);
  assert.deepEqual(s.open.notes, ["A note for the GM."]);
  assert.deepEqual(s.open.say, ["You can talk to him.", "Or pick a door."]);
  assert.equal(s.levers.length, 2);
  assert.equal(s.secrets[0], "He has never heard of Rand.");
  assert.deepEqual(s.ifThey, [{ when: "hit him", then: "A hearing." }]);
  assert.equal(s.landings.length, 2);
  assert.deepEqual(s.landings[0].effects, [{ type: "set", flag: "went-left-landing" }]);
  assert.equal(s.landings[0].becomes, "The stores.");
  assert.equal(s.status, "drafted");
});

test("a choice's list is its options, each with a player's line, a GM's line and effects", () => {
  const [choice] = parseScene(SCENE).levers;
  assert.equal(choice.kind, "choice");
  assert.equal(choice.each, true);
  assert.equal(choice.ask, "Which door do you take?");
  assert.deepEqual(choice.options[0], { id: "left", label: "Left", blurb: "The left door.", consequence: "It leads to the stores.", effects: [{ type: "set", flag: "went-left" }] });
  assert.deepEqual(choice.options[1].effects, [{ type: "attitude", person: "vetch", steps: -1 }]);
});

test("a talk lever keeps its check, outcomes, points and free text apart", () => {
  const talk = parseScene(SCENE).levers[1];
  assert.equal(talk.id, "ask-him");
  assert.deepEqual(talk.who, ["vetch"]);
  assert.deepEqual(talk.check, { ways: ["diplomacy", "society"], label: "Diplomacy or Society", dc: 15, blind: true, weight: null });
  assert.equal(talk.gets, "Something he knows.");
  assert.equal(talk.text, "Free text about the lever.");
  assert.deepEqual(talk.points, ['"A question he asks?"']);
  assert.deepEqual(talk.outcomes.crit.effects, [{ type: "set", flag: "knows-all" }, { type: "thread", thread: "rand", answered: false }]);
  assert.equal(talk.outcomes.crit.text, "He tells them all of it.");
  assert.deepEqual(talk.outcomes.critfail.effects, [{ type: "attitude", person: "vetch", steps: -2 }]);
});

test("a person's start and DCs are read", () => {
  const [vetch] = parseScene(SCENE).people;
  assert.equal(vetch.start, "unfriendly");
  assert.deepEqual(vetch.dc, { perception: 19, will: 19 });
  assert.equal(vetch.opens, '"As discussed."');
});

test("a field's value runs on only over indented lines", () => {
  const s = parseScene(`---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Levers\n### Look · A thing\ngets: First line\n  and its continuation.\nA sentence: with a colon, not a field.\nsuccess: Yes.\nfail: No.\n`);
  assert.equal(s.levers[0].gets, "First line and its continuation.");
  assert.equal(s.levers[0].text, "A sentence: with a colon, not a field.");
});

test("every mistake names its file and line", () => {
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Levers\n### Shout · Something\n"), (e) => e instanceof BookParseError && e.line === 8 && /not a lever kind/.test(e.message));
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\n\n## Levers\n### Look · L\nsucess: typo\n"), (e) => e.line === 8 && /"sucess:" is not a field/.test(e.message));
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\n\n## Landings\n### L\ntold: t\n- a list\n"), /belongs in one of them/);
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\n\n## Nonsense\n"), /not a part of a scene/);
  assert.throws(() => parseScene("---\nid: x\n---\n"), /needs a title/);
  assert.throws(() => splitEffects("text [maybe]", { file: "f", line: 3 }), /f:3/);
});

test("checks, conditions and effects read their small grammars", () => {
  assert.deepEqual(parseCheck("Any skill DC 15, texture"), { ways: ["any-skill"], label: "Any skill", dc: 15, blind: false, weight: "texture" });
  assert.throws(() => parseCheck("Society 15"), /needs ways and a DC/);
  assert.deepEqual(parseCondition("a and not b"), [{ flag: "a", is: true }, { flag: "b", is: false }]);
  assert.throws(() => parseCondition("vetch >= grumpy"), /not an attitude/);
  assert.deepEqual(splitEffects("Done. [+a] [-b] [wren +1] [thread six answered]").effects, [
    { type: "set", flag: "a" },
    { type: "clear", flag: "b" },
    { type: "attitude", person: "wren", steps: 1 },
    { type: "thread", thread: "six", answered: true }
  ]);
});

test("the Open keeps the order it was written in: a direction between two read-aloud blocks stays between them", () => {
  const s = parseScene(`---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Open\n> First read.\n\nStop here and ask.\n\n> Second read.\n`);
  assert.deepEqual(s.open.flow, [{ kind: "read", id: "read-1" }, { kind: "note", text: "Stop here and ask." }, { kind: "read", id: "read-2" }]);
});

test("a check's ways may be listed the way people write lists", () => {
  assert.deepEqual(parseCheck("Society, Survival or Perception DC 13").ways, ["society", "survival", "perception"]);
});

test("a lever may carry its own read-aloud, a Because may be pinned to a card, and a mark is an outcome with no roll", () => {
  const s = parseScene(`---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Because\n- if a @the-float: Shown on the card.\n- if b: Shown at the top.\n\n## Levers\n### Do · The float {#the-float}\ngets: g\nRead it, then go on.\n> The float rocks,\n> and stays.\n>\n> The sea rises.\nmark: It happened. [+c]\n`);
  assert.deepEqual(s.because.map((b) => b.lever), ["the-float", null]);
  assert.deepEqual(s.levers[0].read, ["The float rocks, and stays.", "The sea rises."]);
  assert.equal(s.levers[0].text, "Read it, then go on.");
  assert.deepEqual(s.levers[0].outcomes.mark, { text: "It happened.", effects: [{ type: "set", flag: "c" }] });
});

test("an episode page reads its threads, flags (with chip words) and what is not a thread", () => {
  const e = parseEpisode(`---\nid: c9\ntitle: T\nnumber: 9\n---\nThe point: p.\n\n## Threads\n### Who is Rand? {#rand}\nask: Who signed it?\nnot: Never answered.\n- One answer.\n\n## Flags\n- filed-loudly: Filed so people see — the base heard by supper.\n- quiet (log): Kept quiet. Nothing reads it.\n\n## Not threads\n- The jar.\n`);
  assert.equal(e.number, 9);
  assert.deepEqual(e.threads[0], { id: "rand", title: "Who is Rand?", line: 9, ask: "Who signed it?", answers: ["One answer."], not: "Never answered.", status: "open" });
  assert.deepEqual(e.flags.map((f) => [f.id, f.log, f.short, f.means]), [
    ["filed-loudly", false, "Filed so people see", "the base heard by supper."],
    ["quiet", true, "Kept quiet", "Kept quiet. Nothing reads it."]
  ]);
  assert.deepEqual(e.notThreads, ["The jar."]);
});

test("the cast page is every person once", () => {
  const cast = parseCast(`---\ntitle: c\n---\nIntro.\n\n## Vetch {#vetch}\nnpc: section-officer\nstart: indifferent\n\n## Wren {#wren}\nstart: friendly\n`);
  assert.deepEqual(cast.map((p) => [p.id, p.start, p.npc ?? null]), [["vetch", "indifferent", "section-officer"], ["wren", "friendly", null]]);
  assert.throws(() => parseCast("## A {#a}\n\n## B {#a}\n"), /share the id/);
});

// Her word, 2026-11-29: "There are special ways to integrate with the SF2E Lore system" and "SF2E has no group throws but I
// will often ask the whole group to choose from a list of skill options". A check is a list of ways, each at its DC, and
// a Lore is named as on the sheet and becomes the slug sf2e gives that Lore (sf2e.mjs#sluggifyLoreName).
test("a check can hold several groups of ways at their own DCs, and a Lore by its sheet name", () => {
  const c = parseCheck("Crafting or Survival DC 15; Old Kurose Lore DC 13, blind");
  assert.deepEqual(c.ways, ["crafting", "survival", "old-kurose-lore"]);
  assert.equal(c.dc, 15);
  assert.deepEqual(c.wayDcs, { "old-kurose-lore": 13 });
  assert.equal(c.blind, true);
  assert.deepEqual(c.groups.map((g) => [g.label, g.dc]), [["Crafting or Survival", 15], ["Old Kurose Lore", 13]]);
  assert.equal(c.label, "Crafting or Survival; Old Kurose Lore");
  // two Lores in one group, at one DC
  assert.deepEqual(parseCheck("Society DC 16; Stage Magic Lore or Kurose Lore DC 14").wayDcs, { "stage-magic-lore": 14, "kurose-lore": 14 });
  // a check of one group is as it was
  assert.equal(parseCheck("Society DC 16").wayDcs, undefined);
  // a way named twice keeps the first group's DC, the check's own
  assert.deepEqual(parseCheck("Society DC 15; Society or Sailing Lore DC 14").wayDcs, { "sailing-lore": 14 });
  assert.throws(() => parseCheck("Society DC 15; Sailing Lore"), /needs ways and a DC/);
  assert.throws(() => parseCheck("Society DC 15; Sailing Lore; Kurose Lore DC 14"), /each part of a check needs ways and a DC/);
  assert.throws(() => parseCheck("Society DC 15, each"), /every player already picks one way/);
  assert.throws(() => parseCheck("Society DC 15, group"), /every player already picks one way/);
});

test("a Lore's slug is sf2e's own: the name slugged, with -lore added when the word is not in it", async () => {
  const { loreSlug, isLoreWay } = await import("../../module/blank-inheritance/scripts/core/book/parse.mjs");
  assert.equal(loreSlug("Old Kurose Lore"), "old-kurose-lore");
  assert.equal(loreSlug("Old Kurose"), "old-kurose-lore");
  assert.equal(loreSlug("Sailor’s Lore"), "sailors-lore");
  assert.equal(isLoreWay("kurose-lore"), true);
  assert.equal(isLoreWay("explorer"), false);
  assert.equal(isLoreWay("folklore"), false);
});
