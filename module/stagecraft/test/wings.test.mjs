// The wings (core/wings.mjs, foundry/wings.mjs): who waits, made safe; who still waits once cards arrive; where a faded card
// stands on the screen; when a press becomes a carry; where the tray goes; what `stagecraft.bring` carries; and the
// providers and finders as the api registers them. The tray and the faded cards as a GM meets them (real presses, drags and
// right-clicks) are checked on the bench: tools/stagecraft/bench/wings-check.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { describeWings, describeWays, describeFound, stillWaiting, ghostBox, isDrag, trayTop, bringEvent, WINGS_MOST, FOUND_MOST, DRAG_START } from "../scripts/core/wings.mjs";
import { registerWings, registerFinder, wingsFor, foundFor } from "../scripts/foundry/wings.mjs";

test("who waits is made safe: ids once, names to one line, places kept inside the painting, sizes sane", () => {
  const { people, ways } = describeWings({
    people: [
      { id: "summon-nobu", name: "Nobu\nQuartermaster", portrait: "a.webp", at: [0.6, 0.64], way: "announced", title: "Quartermaster" },
      { id: "summon-nobu", name: "a second Nobu" },
      { id: "", name: "nobody" },
      null,
      { id: "summon-clerk", at: [1.4, -0.2], size: 9 },
      { id: "summon-x", at: ["a", 2], size: -1 }
    ],
    ways: [{ id: "quiet", label: "Walk on" }, { id: "quiet", label: "again" }, { id: "nolabel" }, { label: "no id" }, { id: "splash", label: "Splash" }]
  });
  assert.deepEqual(people.map((p) => p.id), ["summon-nobu", "summon-clerk", "summon-x"]);
  assert.deepEqual(people[0], { id: "summon-nobu", name: "Nobu", title: "Quartermaster", portrait: "a.webp", at: [0.6, 0.64], size: 1, way: "announced", note: "" });
  assert.equal(people[1].name, "summon-clerk", "no name: the id stands in");
  assert.deepEqual(people[1].at, [1, 0], "a place outside the painting is brought inside it");
  assert.equal(people[1].size, 3, "a size is capped");
  assert.equal(people[2].at, null, "a place that is not a point is no place");
  assert.equal(people[2].size, 1);
  assert.deepEqual(ways, [{ id: "quiet", label: "Walk on" }, { id: "splash", label: "Splash" }]);
});

test("several providers are put together: the first to name someone wins, their ways are joined", () => {
  const { people, ways } = describeWings([
    { people: [{ id: "a", name: "First A" }], ways: [{ id: "quiet", label: "Walk on" }] },
    null,
    { people: [{ id: "a", name: "Second A" }, { id: "b", name: "B" }], ways: [{ id: "quiet", label: "Other" }, { id: "splash", label: "Splash" }] }
  ]);
  assert.deepEqual(people.map((p) => p.name), ["First A", "B"]);
  assert.deepEqual(ways.map((w) => w.id), ["quiet", "splash"]);
});

test("the tray holds at most so many, and the finder offers at most so many", () => {
  const many = Array.from({ length: WINGS_MOST + 5 }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
  assert.equal(describeWings({ people: many }).people.length, WINGS_MOST);
  assert.equal(describeFound(many).length, FOUND_MOST);
  assert.deepEqual(describeFound([{ id: "x", name: "X\nline two", note: "Episode Two", portrait: "" }, { id: "x" }, {}]), [{ id: "x", name: "X", portrait: null, note: "Episode Two" }]);
  assert.deepEqual(describeWays("nonsense"), []);
});

test("someone with a card on the stage no longer waits: the card is them", () => {
  const people = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(stillWaiting(people, ["b", "pc-1"]).map((p) => p.id), ["a", "c"]);
  assert.deepEqual(stillWaiting(people, null).map((p) => p.id), ["a", "b", "c"]);
});

test("a faded card's box is where its foot, head and edges fall; nothing when it would not show", () => {
  const box = ghostBox({ foot: { x: 500, y: 700 }, head: { x: 500, y: 400 }, left: { x: 410, y: 700 }, right: { x: 590, y: 700 } });
  assert.deepEqual(box, { x: 410, y: 400, w: 180, h: 300 });
  assert.equal(ghostBox({ foot: { x: 0, y: 10 }, head: { x: 0, y: 20 }, left: { x: 0, y: 0 }, right: { x: 9, y: 0 } }), null, "upside down: behind the eye");
  assert.equal(ghostBox({ foot: { x: 0, y: 10 }, head: { x: 0, y: 8 }, left: { x: 0, y: 0 }, right: { x: 9, y: 0 } }), null, "too small to see");
  assert.equal(ghostBox({ foot: null, head: { x: 0, y: 0 }, left: { x: 0, y: 0 }, right: { x: 0, y: 0 } }), null);
  assert.equal(ghostBox({ foot: { x: NaN, y: 1 }, head: { x: 0, y: 0 }, left: { x: 0, y: 0 }, right: { x: 0, y: 0 } }), null);
});

test("a press is a click until it has moved far enough to be a carry", () => {
  assert.equal(isDrag({ x: 10, y: 10 }, { x: 13, y: 12 }), false);
  assert.equal(isDrag({ x: 10, y: 10 }, { x: 10 + DRAG_START, y: 10 }), true);
});

test("the tray stands under whatever strips are showing, never above its own line", () => {
  assert.equal(trayTop([]), 84);
  assert.equal(trayTop([76]), 84, "the Stage key alone: the tray's own line");
  assert.equal(trayTop([76, 114, 181.6]), 190, "both strips open: under the lower one");
  assert.equal(trayTop([NaN, undefined, 120], 84, 10), 130);
});

test("stagecraft.bring carries the scene, who, how and where, and nothing that is not one of those", () => {
  const scene = { id: "s" };
  assert.deepEqual(bringEvent({ scene, id: "summon-nobu" }), { scene, id: "summon-nobu", way: null, at: null, found: false });
  assert.deepEqual(bringEvent({ scene, id: "x", way: "splash", at: [0.25, 1.2], found: true }), { scene, id: "x", way: "splash", at: [0.25, 1], found: true });
  assert.deepEqual(bringEvent({ scene, id: "x", way: "", at: "nowhere", found: "yes" }), { scene, id: "x", way: null, at: null, found: false });
});

test("providers and finders as the api registers them: asked with the scene, one that fails says nothing, each can be taken away", async () => {
  const scene = { id: "s" };
  const seen = [];
  const offA = registerWings((s) => { seen.push(s.id); return { people: [{ id: "a", name: "A" }], ways: [{ id: "quiet", label: "Walk on" }] }; });
  const offB = registerWings(async () => ({ people: [{ id: "b", name: "B", at: [0.5, 0.8] }] }));
  const offBad = registerWings(() => { throw new Error("broken provider"); });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const all = await wingsFor(scene);
    assert.deepEqual(all.people.map((p) => p.id), ["a", "b"]);
    assert.deepEqual(all.ways, [{ id: "quiet", label: "Walk on" }]);
    assert.deepEqual(seen, ["s"]);
    const offF = registerFinder((s, q) => [{ id: `found-${q}`, name: q.toUpperCase() }]);
    const offFBad = registerFinder(async () => { throw new Error("broken finder"); });
    assert.deepEqual(await foundFor(scene, "taka"), [{ id: "found-taka", name: "TAKA", portrait: null, note: "" }]);
    offF();
    offFBad();
    assert.deepEqual(await foundFor(scene, "taka"), []);
  } finally {
    console.warn = warn;
    offA(); offB(); offBad();
  }
  assert.deepEqual((await wingsFor(scene)).people, [], "taken away: nobody waits");
  assert.throws(() => registerWings("not a function"), TypeError);
  assert.throws(() => registerFinder(null), TypeError);
});

test("a ghost is not drawn where a card on the stage covers more than a quarter of it", async () => {
  const { ghostClear } = await import("../scripts/core/wings.mjs");
  const ghost = { x: 100, y: 100, w: 100, h: 160 };
  assert.equal(ghostClear(ghost, []), true);
  assert.equal(ghostClear(ghost, [{ x: 300, y: 100, w: 100, h: 160 }]), true, "a card beside it");
  assert.equal(ghostClear(ghost, [{ x: 180, y: 100, w: 100, h: 160 }]), true, "a fifth of it covered");
  assert.equal(ghostClear(ghost, [{ x: 110, y: 110, w: 100, h: 160 }]), false, "the card that came on where they stood");
  assert.equal(ghostClear(null, []), false);
});

// Her word, 2026-12-01: "Ideally I should be able to drag a token from the Foundry VTT actors area onto the Stagecraft scene and
// have it's Card appear in the scene right."
import { droppedActor, mightBeFoundryDrag } from "../scripts/core/wings.mjs";
import { readFileSync } from "node:fs";

test("an actor dragged from Foundry's Actors list is taken by its uuid; anything else dragged is left alone", () => {
  assert.equal(droppedActor({ type: "Actor", uuid: "Actor.abc123" }), "Actor.abc123");
  assert.equal(droppedActor({ type: "Actor", uuid: "Compendium.sf2e.npcs.Actor.x" }), "Compendium.sf2e.npcs.Actor.x", "the provider decides about a compendium's");
  for (const other of [{ type: "Item", uuid: "Item.x" }, { type: "Actor" }, { type: "Actor", uuid: "" }, null, "Actor.x", { type: "JournalEntryPage", uuid: "J.x" }]) assert.equal(droppedActor(other), null, JSON.stringify(other));
  assert.equal(mightBeFoundryDrag(["text/plain"]), true);
  assert.equal(mightBeFoundryDrag(["Files"]), false, "a file from the desktop is not taken");
  assert.equal(mightBeFoundryDrag(undefined), false);
});

test("the drop raises the same stagecraft.bring, with the uuid, as found, where it landed", () => {
  const scene = { id: "s" };
  assert.deepEqual(bringEvent({ scene, id: "Actor.a", at: [0.4, 0.7], found: true, uuid: "Actor.a" }), { scene, id: "Actor.a", way: null, at: [0.4, 0.7], found: true, uuid: "Actor.a" });
  assert.equal("uuid" in bringEvent({ scene, id: "x" }), false, "the tray's own bring is as it was");
  const src = readFileSync(new URL("../scripts/foundry/wings.mjs", import.meta.url), "utf8");
  assert.ok(src.includes('document.addEventListener("drop", this.onActorDrop, true);'), "heard before Foundry's own handlers");
  assert.ok(src.includes('document.removeEventListener("drop", this.onActorDrop, true);'), "and let go when the wings go");
  assert.ok(src.includes("if (!uuid || !at) return;"), "a drop off the picture is Foundry's");
  assert.ok(src.includes("ev.stopPropagation();"), "a drop on the stage never also makes a token on the board under it");
  assert.ok(/onActorDrop = \(ev\) => \{\s*if \(!game\.user\?\.isGM\) return;/.test(src), "a GM's screen only");
});

// Her word, 2026-12-01: "if I hit delete on a character on stage that should get rid of them from the scene".
import { sendOffCard, sendOffEvent } from "../scripts/core/wings.mjs";

test("Delete asks the card under the pointer off the stage, else the one card chosen, else nothing", () => {
  assert.equal(sendOffCard({ hover: "x", controlled: new Set(["y"]) }), "x");
  assert.equal(sendOffCard({ controlled: new Set(["y"]) }), "y");
  assert.equal(sendOffCard({ controlled: new Set(["y", "z"]) }), null, "two chosen and none under the pointer: which is unclear");
  assert.equal(sendOffCard({}), null);
  assert.deepEqual(sendOffEvent({ scene: { id: "s" }, id: "x" }), { scene: { id: "s" }, id: "x" });
  const keys = readFileSync(new URL("../scripts/foundry/keys.mjs", import.meta.url), "utf8");
  assert.ok(keys.includes('game.keybindings.register(NS, "sendOff", {') && keys.includes('editable: [{ key: "Delete" }, { key: "Backspace" }],'));
  assert.ok(/"sendOff"[\s\S]{0,300}restricted: true/.test(keys), "a GM's key");
  const host = readFileSync(new URL("../scripts/foundry/host.mjs", import.meta.url), "utf8");
  assert.ok(host.includes("if (!this.running || !game.user?.isGM || this.dragging || this.chalk?.inHand) return false;"), "passed on to Foundry when it is not ours");
  assert.ok(host.includes('Hooks.callAll("stagecraft.sendOff", sendOffEvent({ scene: this.scene, id }), this);'));
});

// The Boss's guard, 2026-12-01: Delete or Backspace must not fire while focus is in a text field (the Book's inputs, chat, the
// comms writer), only over the stage or a chosen card.
import { typingIn } from "../scripts/core/wings.mjs";

test("Delete and Backspace belong to a text field while the GM is typing", () => {
  for (const el of [{ tagName: "INPUT", type: "text" }, { tagName: "input", type: "search" }, { tagName: "INPUT" }, { tagName: "TEXTAREA" }, { tagName: "SELECT" }, { tagName: "DIV", isContentEditable: true }, { tagName: "PROSE-MIRROR", isContentEditable: true }]) assert.equal(typingIn(el), true, JSON.stringify(el));
  for (const el of [null, { tagName: "BODY" }, { tagName: "CANVAS" }, { tagName: "BUTTON" }, { tagName: "INPUT", type: "checkbox" }, { tagName: "INPUT", type: "range" }]) assert.equal(typingIn(el), false, JSON.stringify(el));
  const host = readFileSync(new URL("../scripts/foundry/host.mjs", import.meta.url), "utf8");
  const key = host.slice(host.indexOf("  sendOffKey() {"), host.indexOf('Hooks.callAll("stagecraft.sendOff"'));
  assert.ok(key.includes("if (typingIn(document.activeElement)) return false;"), "asked before any card is");
});
