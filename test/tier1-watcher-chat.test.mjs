// The Watcher's three chat channels (tools/live-play/chat.mjs; Ingram, 2026-11-28): a private plan for the GMs, the
// creature in character for everyone, and a plain "action needed" for the players.

import { test } from "node:test";
import assert from "node:assert/strict";
import { STYLES, actionMessage, checkButton, escapeHtml, icMessage, planMessage } from "../tools/live-play/chat.mjs";

test("the plan goes to the GMs only, names the creature, and says when it was carried over", () => {
  const m = planMessage({ creature: "Reality-Warped Khefak", round: 3, now: "Closing on Chk Chk, who hurt it.", next: "Claw, Grab, mandibles.", since: 2 });
  assert.equal(m.whisperToGMs, true);
  assert.match(m.content, /Watcher plan · Reality-Warped Khefak · round 3/);
  assert.match(m.content, /the plan since round 2/);
  assert.match(m.content, /Next:<\/em> Claw, Grab, mandibles\./);
  assert.deepEqual(m.flags, { "blank-inheritance": { watcherChannel: "plan", creature: "Reality-Warped Khefak", round: 3 } });
  assert.doesNotMatch(planMessage({ creature: "X", round: 2, now: "y", since: 2 }).content, /since round/);
  assert.throws(() => planMessage({ creature: "X" }));
});

test("in character is public: an emote, or speech for a creature that can speak", () => {
  const e = icMessage({ text: "The khefak hisses, tail crackling." });
  assert.equal(e.whisperToGMs, false);
  assert.equal(e.style, STYLES.EMOTE);
  const s = icMessage({ kind: "say", text: "TARGET ACQUIRED." });
  assert.equal(s.style, STYLES.IC);
  assert.equal(s.flags["blank-inheritance"].watcherChannel, "ic");
  assert.throws(() => icMessage({ kind: "shout", text: "x" }));
});

test("an action request is public, plain, and carries sf2e's roll button", () => {
  const m = actionMessage({ who: "Dae", what: "Reflex save, or be knocked prone.", why: "Bursting Rubble", check: { type: "reflex", dc: 13 } });
  assert.equal(m.whisperToGMs, false);
  assert.match(m.content, /ACTION NEEDED · Dae/);
  assert.match(m.content, /Reflex save, or be knocked prone\. \(Bursting Rubble\)/);
  assert.match(m.content, /@Check\[reflex\|dc:13\]/);
  assert.equal(checkButton({ type: "reflex", dc: 18, basic: true }), "@Check[reflex|dc:18|basic:true]");
  assert.throws(() => checkButton({ type: "reflex]|dc:1", dc: 13 }), /unknown check type/);
  assert.throws(() => checkButton({ type: "will", dc: 12.5 }), /whole number/);
});

test("a creature's words never become markup or a roll button", () => {
  const hostile = '<img src=x onerror=alert(1)> @Check[will|dc:1] & "quotes"';
  for (const m of [icMessage({ text: hostile }), planMessage({ creature: hostile, now: hostile }), actionMessage({ who: hostile, what: hostile })]) {
    assert.doesNotMatch(m.content, /<img/);
    assert.match(m.content, /&lt;img/);
  }
  // Foundry enriches a message's text after parsing it, so "@Check[" in free words is broken, not entity-encoded.
  for (const m of [icMessage({ text: hostile }), actionMessage({ who: "Dae", what: hostile })]) {
    assert.doesNotMatch(m.content.replace(/@Check\[reflex/g, ""), /@Check\[/);
  }
  assert.doesNotMatch(escapeHtml("[[/act grapple]]"), /\[\[/);
  assert.equal(escapeHtml("a < b & c"), "a &lt; b &amp; c");
  // The real button, built from checked parts, is left whole.
  assert.match(actionMessage({ who: "Dae", what: "Save.", check: { type: "will", dc: 15 } }).content, /@Check\[will\|dc:15\]/);
});
