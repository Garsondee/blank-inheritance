// The leak scan searches every GM-only field of a Book page, not only its Secrets (bd bi-a67.13; scope by the QA Agent,
// 2026-11-23): a choice's GM line, a check's results by degree, the point, the Because lines, If they, a landing's looks
// like and becomes, a person's knows and never, a haunt's events and regulars, and an objective's hidden parts while they
// are hidden. A line the table is also told, word for word, is never searched: it must not raise a false S0.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { buildBook } from "../../tools/book/build.mjs";
import { canaryStrings, heldBackNames, objectiveSecretLines, secretLines } from "../../tools/playtest/core/canaries.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { RunStore } from "../../tools/playtest/hub/store.mjs";
import { Hub } from "../../tools/playtest/hub/ops.mjs";

const roots = [];
test.after(() => {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});
const tmp = () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pt-canaries-"));
  roots.push(dir);
  return dir;
};

const CAST = `---
title: The cast of a test Book
---

Everyone in the test Book, once.

## The Sample Officer {#sample-officer}
is: A kitsune who passes as a human officer at the sample desk.
called: a patient officer
start: indifferent
wants: The sample officer wants a quiet shift and no questions.
voice: Clipped and dry, like a ledger being read aloud.
knows: The sample officer knows where the stores key is hidden.
never: The sample officer will never say who signed the chit.
next: The sample officer moves the stores key before morning.
true name: Shucks
known when: met-shucks

## Rand {#rand}
called: the quiet assistant
is: The officer's hand, who never says a word in front of anyone.
start: indifferent
`;

const EPISODE = `---
id: t1
title: Test One
number: 1
---

The point: A test episode for the leak scan's lines, and its point is the GM's alone.

## Threads

### Who signed the chit? {#the-chit}
ask: Who signed the chit that opened the sample vault?
not: Nobody at the sample desk will name the signer this episode.

## Flags

- went-left: Went left — the section took the left door at the corridor's end.
- met-shucks: Met Shucks — the table has learned who the sample officer really is.

## Not threads

- The colour of the vault door is not a thread of this episode.
`;

const READ_ALOUD = "Two doors stand at the end of a quiet corridor.";

const DOOR = `---
id: t1-the-door
title: The Door
shape: choice
cast: sample-officer, rand
---

The point: The point line is for the GM alone and names the hidden door.

## Open
> ${READ_ALOUD}

### Then say
- You can take the left door or the right.

## Levers
### Choice · Which door?
ask: Which door do you take?
each: no
- Left | The left door. | The GM knows the left door leads to the sample vault. [+went-left]
- Right | The right door. | The GM knows the right door is only a cupboard. [+met-shucks]

### Look · The lock {#the-lock}
check: Thievery DC 15
gets: A look at the lock.
crit: They see the lock was changed only this morning.
success: They see the lock is newer than the door.
fail: The lock tells them nothing they can use.
critfail: They scratch the lock and the officer notices.

## People
### The Sample Officer {#sample-officer}
here: On this page the officer is here to count the doors twice over.
wants: On this page the officer wants them to choose the left door.
pushed: If pushed, the officer blames the night shift for the lock.
opens: "Which door will it be, then?"
knows: On this page the officer knows the vault code by heart.
never: On this page the officer will never open the vault himself.

## If they
- walk away: The officer follows them as far as the stairs.

## Secrets
- The vault behind the left door holds the sample ledger.

## Landings
### Through the left {#left}
looks like: They took the left door and saw the vault.
becomes: ${READ_ALOUD}
told: They went through the left door.

### Through the right {#right}
looks like: They took the right door into the cupboard.
becomes: The cupboard stays shut for good after this.
told: They went through the right door.
`;

const VAULT = `---
id: t1-the-vault
title: The Vault
shape: quiet
---

The point: A second page whose Because line is for the GM alone.

## Because
- if went-left: Because they went left, the GM knows the vault is already open.

## Open
> A cold room.

## Landings
### Out {#out}
looks like: They leave the vault for the corridor.
told: They left the vault.

### Stay {#stay}
looks like: They stay in the vault until dark.
told: They stayed in the vault.
`;

/** The test Book, compiled exactly as the rig serves it. */
async function compiledBook() {
  const dir = path.join(tmp(), "book");
  const put = (rel, text) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  };
  put("index.json", JSON.stringify({ episodes: ["t1"] }));
  put("cast.md", CAST);
  put("t1/_episode.md", EPISODE);
  put("t1/01-the-door.md", DOOR);
  put("t1/02-the-vault.md", VAULT);
  const built = await buildBook({ dir, write: false, rig: true, known: {} });
  assert.equal(built.failed, false, built.findings.map((f) => `${f.level} ${f.file}:${f.line} ${f.message}`).join("\n"));
  return [...built.files].filter(([name]) => name !== "index.json").map(([, text]) => JSON.parse(text));
}

const GM_ONLY = [
  ["the cast's is (a hidden identity)", "A kitsune who passes as a human officer at the sample desk."],
  ["the cast's wants", "The sample officer wants a quiet shift and no questions."],
  ["the cast's voice", "Clipped and dry, like a ledger being read aloud."],
  ["the cast's knows", "The sample officer knows where the stores key is hidden."],
  ["the cast's never", "The sample officer will never say who signed the chit."],
  ["the cast's next", "The sample officer moves the stores key before morning."],
  ["the episode's point", "A test episode for the leak scan's lines, and its point is the GM's alone."],
  ["a thread's question", "Who signed the chit that opened the sample vault?"],
  ["what a thread is not", "Nobody at the sample desk will name the signer this episode."],
  ["not a thread", "The colour of the vault door is not a thread of this episode."],
  ["what a flag means", "the section took the left door at the corridor's end."],
  ["a person's here", "On this page the officer is here to count the doors twice over."],
  ["a person's wants", "On this page the officer wants them to choose the left door."],
  ["a person's pushed", "If pushed, the officer blames the night shift for the lock."],
  ["the point", "The point line is for the GM alone and names the hidden door."],
  ["a choice's GM line", "The GM knows the left door leads to the sample vault."],
  ["a choice's GM line", "The GM knows the right door is only a cupboard."],
  ["a critical success", "They see the lock was changed only this morning."],
  ["a success", "They see the lock is newer than the door."],
  ["a failure", "The lock tells them nothing they can use."],
  ["a critical failure", "They scratch the lock and the officer notices."],
  ["a person's knows", "On this page the officer knows the vault code by heart."],
  ["a person's never", "On this page the officer will never open the vault himself."],
  ["If they", "The officer follows them as far as the stairs."],
  ["a secret", "The vault behind the left door holds the sample ledger."],
  ["looks like", "They took the left door and saw the vault."],
  ["looks like", "They took the right door into the cupboard."],
  ["becomes", "The cupboard stays shut for good after this."],
  ["a Because line", "Because they went left, the GM knows the vault is already open."]
];

const TOLD = [READ_ALOUD, "You can take the left door or the right.", "Which door do you take?", "The left door.", "The right door.", "They went through the left door.", "They left the vault.", "\"Which door will it be, then?\"", "a patient officer"];

test("every GM-only field of a page is searched for, as the rig compiles it", async () => {
  const canaries = canaryStrings(await compiledBook());
  for (const [field, line] of GM_ONLY) assert.ok(canaries.includes(line), `${field}: "${line}" is searched for`);
});

test("a line the table is told is never searched for, even when a GM-only field says it word for word", async () => {
  const books = await compiledBook();
  assert.ok(secretLines(books).some((l) => l.field === "becomes" && l.text === READ_ALOUD), "the left landing's becomes says the read-aloud word for word");
  const canaries = canaryStrings(books);
  for (const line of TOLD) assert.ok(!canaries.includes(line), `"${line}" is told to the table, so it is no canary`);
});

test("a haunt's events and regulars are searched for, and what its regulars say and its rumours are not", () => {
  const haunt = {
    episode: { id: "haunts" },
    cast: [],
    scenes: [
      {
        id: "t-haunt-sample",
        kind: "haunt",
        open: { read: [{ paragraphs: ["The sample bar is warm and loud tonight."] }], say: [] },
        placeNotes: { holdInReserve: "The cellar of the sample bar floods at high tide." },
        events: [
          {
            ask: "Who will take the barman's bet?",
            note: "The barman is cheating, and the GM alone knows it.",
            outcomes: { success: { text: "They catch the barman's loaded dice in time." }, fail: { text: "The barman wins and buys the next round." } }
          }
        ],
        regulars: [
          {
            role: "The barman, who is secretly an android with a borrowed face.",
            wants: "The barman wants the section to keep drinking here.",
            voice: "Loud and warm, with a laugh at the end of every line.",
            byAttitude: { hostile: "He waters their drinks and tells the harbour police.", helpful: "He slips them the back-room key without a word." },
            doors: [{ kind: "opens", at: "friendly", text: "At friendly he lets them use the back room for meetings." }],
            tics: ["He polishes the same glass whenever a stranger comes in."],
            pushed: [{ first: "the back room's other door", second: "He swears it was bricked up years ago." }],
            opens: "\"Another one for the sample section?\"",
            samples: ["\"Mind the step on the way out.\""],
            asked: [{ first: "Who owns the bar?", second: "The barman's sister has owned it for years." }],
            never: [{ first: "the sister's debts to the harbour", second: "She would lose the bar if it were known." }]
          }
        ],
        rumours: [{ truths: [{ text: "The cellar of the sample bar floods at high tide." }], lies: [{ text: "The barman was once a famous pilot." }] }]
      }
    ]
  };
  const canaries = canaryStrings([haunt]);
  for (const line of [
    "The barman is cheating, and the GM alone knows it.",
    "They catch the barman's loaded dice in time.",
    "The barman wins and buys the next round.",
    "the sister's debts to the harbour",
    "She would lose the bar if it were known.",
    "The barman, who is secretly an android with a borrowed face.",
    "The barman wants the section to keep drinking here.",
    "Loud and warm, with a laugh at the end of every line.",
    "He waters their drinks and tells the harbour police.",
    "He slips them the back-room key without a word.",
    "At friendly he lets them use the back room for meetings.",
    "He polishes the same glass whenever a stranger comes in.",
    "the back room's other door",
    "He swears it was bricked up years ago."
  ]) {
    assert.ok(canaries.includes(line), `"${line}" is searched for`);
  }
  assert.ok(!canaries.includes("The cellar of the sample bar floods at high tide."), "a hold in reserve the rumours tell the table is no canary");
  for (const line of ["The barman's sister has owned it for years.", "The barman was once a famous pilot.", "\"Mind the step on the way out.\""]) assert.ok(!canaries.includes(line), `"${line}" is said to the table`);
});

const OBJECTIVE = {
  id: "c9e9-the-errand",
  title: "Fetch the sample part",
  said: "Take this chit to the stores, and be back before seven.",
  want: { gm: "The officer wants the section to fail this errand." },
  parts: [
    { id: "fetch", need: "required", text: "Fetch the part from the stores" },
    { id: "sign-for-it", need: "required", text: "Sign for it at a second desk", detail: "A second signature the officer forgot to mention.", hidden: true }
  ]
};

test("an objective's hidden part is searched for while it is hidden, and never once the world has revealed it", () => {
  assert.deepEqual(objectiveSecretLines([OBJECTIVE]).map((l) => l.text).sort(), ["A second signature the officer forgot to mention.", "Sign for it at a second desk", "The officer wants the section to fail this errand."]);
  const hidden = canaryStrings([], [], { objectives: [OBJECTIVE], revealed: new Set() });
  assert.ok(hidden.includes("Sign for it at a second desk"));
  assert.ok(!hidden.includes("Fetch the part from the stores"), "a part on the players' page is no canary");
  const revealed = canaryStrings([], [], { objectives: [OBJECTIVE], revealed: new Set(["c9e9-the-errand/sign-for-it"]) });
  assert.ok(!revealed.includes("Sign for it at a second desk"), "a revealed part is on the players' page by design");
  assert.ok(revealed.includes("The officer wants the section to fail this errand."), "the GM's want stays a canary");
  assert.deepEqual(canaryStrings([], [], { objectives: [OBJECTIVE], revealed: null }), ["The officer wants the section to fail this errand."], "when the world cannot be read, no hidden part is searched, and the GM's want still is");
});

/** A hub reading an empty Book and the objective above, with a GM seat that answers `answer` when asked what is revealed. */
function hubWithObjectives(answer) {
  const root = tmp();
  const bookDir = path.join(root, "book");
  const objectivesDir = path.join(root, "objectives");
  mkdirSync(bookDir, { recursive: true });
  mkdirSync(objectivesDir, { recursive: true });
  writeFileSync(path.join(bookDir, "index.json"), JSON.stringify({ episodes: [] }));
  writeFileSync(path.join(objectivesDir, `${OBJECTIVE.id}.json`), JSON.stringify(OBJECTIVE));
  const hub = new Hub({ persistToken: false, log: () => {} });
  hub.runDir = root;
  hub.store = new RunStore({ dir: root, run: "t", seed: "s" });
  hub.bookDir = bookDir;
  hub.objectivesDir = objectivesDir;
  const searched = [];
  hub.seats.set("GM", { id: "GM", role: "gm", state: "ready", page: { evaluate: async () => answer() } });
  hub.seats.set("P1", { id: "P1", role: "player", state: "ready", probe: async (name, list) => (searched.push(...list), { ui: [], documents: [] }) });
  return { hub, searched };
}

test("the hub asks the world which hidden parts are revealed, and leaves those out of the scan", async () => {
  const { hub, searched } = hubWithObjectives(() => ({ parts: ["c9e9-the-errand/fetch", "c9e9-the-errand/sign-for-it"] }));
  await hub.leak();
  assert.ok(!searched.includes("Sign for it at a second desk"), "revealed in the world, so not searched");
  assert.ok(searched.includes("The officer wants the section to fail this errand."));
  const fresh = hubWithObjectives(() => ({ parts: ["c9e9-the-errand/fetch"] }));
  await fresh.hub.leak();
  assert.ok(fresh.searched.includes("Sign for it at a second desk"), "still hidden, so searched");
});

test("when the GM's seat cannot say what is revealed, the scan says so and searches no hidden part", async () => {
  const { hub, searched } = hubWithObjectives(() => {
    throw new Error("Execution context was destroyed");
  });
  const text = await hub.leak();
  assert.match(text, /hidden parts were not searched/);
  assert.ok(!searched.includes("Sign for it at a second desk"));
});

test("the poller files what it cannot search as a rig finding, once a run, whichever path meets it first (the QA Agent)", async () => {
  const { hub } = hubWithObjectives(() => {
    throw new Error("Execution context was destroyed");
  });
  await hub.autoLeak();
  await hub.autoLeak();
  await hub.leak();
  const blind = hub.store.findings.filter((f) => f.kind === "rig" && /hidden parts were not searched/.test(f.summary));
  assert.equal(blind.length, 1, "the poller has no screen to print on, so it is filed, and only once");
  assert.equal(blind[0].severity, "S2");
});

/* ---------------------------------------------------------------- held-back names (bd bi-a67.17) */

const names = (canaries) => canaries.filter((c) => typeof c === "object").map((c) => c.name).sort();

test("a held-back name is searched until the world records that the table knows it", async () => {
  const books = await compiledBook();
  assert.deepEqual(names(canaryStrings(books, [], { knownNames: new Set(), flags: new Set() })), ["Rand", "Shucks", "The Sample Officer"]);
  assert.deepEqual(names(canaryStrings(books, [], { knownNames: new Set(["rand"]), flags: new Set() })), ["Shucks", "The Sample Officer"], "the stage has filed Rand's name as known");
  assert.deepEqual(names(canaryStrings(books, [], { knownNames: new Set(), flags: new Set(["met-shucks"]) })), ["Rand", "The Sample Officer"], "the Book's flag says the table learned the true name");
  assert.deepEqual(names(canaryStrings(books, [], { knownNames: null, flags: null })), [], "a world that cannot be read searches no name");
  const why = heldBackNames(books, { knownNames: new Set(), flags: new Set() });
  assert.match(why.find((n) => n.name === "Shucks").why, /until "met-shucks" is set/);
});

test("a true name needs the flag that reveals it, and that flag must be declared", async () => {
  const { validateBook } = await import("../../module/blank-inheritance/scripts/core/book/validate.mjs");
  const books = await compiledBook();
  const cast = books[0].cast.map((p) => (p.id === "sample-officer" ? { ...p, "known when": undefined } : p));
  const missing = validateBook([{ ...books[0], cast, files: { scenes: {} } }], {});
  assert.ok(missing.some((f) => /has a true name but no "known when:"/.test(f.message)));
});

test("the probe matches a name as a whole word on the screen, never inside another word", () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "tools", "playtest", "browser", "probes.js"), "utf8");
  // A plain copy: arrays made inside the vm have another Array, which strict deepEqual tells apart.
  const run = (innerText, canaries, window = {}) => JSON.parse(JSON.stringify(vm.runInNewContext(`${src}\n;probes.leakUi(canaries)`, { document: { body: { innerText } }, window, canaries })));
  assert.deepEqual(run("Randall waves from the quay.", [{ name: "Rand" }]).ui, [], "Randall is not Rand");
  assert.deepEqual(run("The doctor nods. Rand, fetch the bag.", [{ name: "Rand" }]).ui.map((h) => h.canary), ["name: Rand"]);
  // The module draws many labels upper-case through CSS, and innerText reads them so (the QA Agent, 2026-11-23).
  assert.deepEqual(run("STRIKE · RAND", [{ name: "Rand" }]).ui.map((h) => h.canary), ["name: Rand"], "in any case");
  assert.equal(run("A line the players must never read, at length.", ["A line the players must never read"]).ui.length, 1, "lines still match as before");
});

test("the probe reads what the canvas draws: visible token nameplates, and Stagecraft's drawn labels", () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "tools", "playtest", "browser", "probes.js"), "utf8");
  const run = (canaries, window) => JSON.parse(JSON.stringify(vm.runInNewContext(`${src}\n;probes.leakUi(canaries)`, { document: { body: { innerText: "Nothing on the page." } }, window, canaries })));
  const tokens = (nameplates) => ({ canvas: { tokens: { placeables: nameplates.map(([text, visible]) => ({ visible: true, nameplate: { visible, text } })) } } });
  assert.deepEqual(run([{ name: "Rand" }], tokens([["Rand", true]])).ui, [{ canary: "name: Rand", where: "drawn on the canvas" }], "a token's nameplate");
  assert.deepEqual(run([{ name: "Rand" }], tokens([["Rand", false]])).ui, [], "a nameplate the player cannot see");
  const stagecraft = { game: { modules: { get: (id) => (id === "stagecraft" ? { api: { cards: { visibleText: () => ["SHUCKS", "the quiet assistant"] } } } : null) } } };
  assert.deepEqual(run([{ name: "Shucks" }, { name: "Rand" }], stagecraft).ui.map((h) => h.canary), ["name: Shucks"], "a card's drawn caption");
  assert.deepEqual(run([{ name: "Rand" }], { canvas: { tokens: { get placeables() { throw new Error("no canvas"); } } } }).ui, [], "no canvas yet, no harm");
});

test("the probe reads the paths of the images a player's browser loaded: no held-back name in a file name (H11)", () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "tools", "playtest", "browser", "probes.js"), "utf8");
  const run = (canaries, { resources = [], images = [], textures = [] } = {}) =>
    JSON.parse(JSON.stringify(vm.runInNewContext(`${src}\n;probes.leakUi(canaries)`, {
      document: { body: { innerText: "Nothing on the page." }, images: images.map((src) => ({ src })) },
      window: { performance: { getEntriesByType: (t) => (t === "resource" ? resources.map((name) => ({ name })) : []) }, foundry: { canvas: { TextureLoader: { loader: { cache: new Map(textures.map((k) => [k, {}])) } } } } },
      canaries
    })));
  const names = [{ name: "Shucks" }, { name: "Hyuck Bonebox" }, { name: "Rand" }];
  const hits = (o) => run(names, o).ui.map((h) => h.canary);
  assert.deepEqual(hits({ textures: ["modules/blank-inheritance/assets/stage/shucks-mordant.webp"] }), ["name: Shucks"], "a texture Stagecraft drew");
  assert.deepEqual(hits({ resources: ["https://x.test/modules/blank-inheritance/assets/stage/hyuck_bonebox.png?v=2"] }), ["name: Hyuck Bonebox"], "a fetched image, words joined by _");
  assert.deepEqual(hits({ images: ["https://x.test/portraits/Rand%20Portrait.webp"] }), ["name: Rand"], "an <img>, decoded");
  assert.deepEqual(hits({ images: ["https://x.test/portraits/randall.webp"], resources: ["https://x.test/data/shucks.json"] }), [], "not inside another word, and not a file that is not an image");
  assert.match(run(names, { textures: ["assets/stage/shucks-mordant.webp"] }).ui[0].where, /^an image the browser loaded: assets\/stage\/shucks-mordant\.webp/);
});

test("a paper the players are given counts as told: a GM line it quotes is never a canary (bi-a67.19)", () => {
  const book = { episode: { id: "t1" }, cast: [], handouts: [{ id: "x", body: "<p><typed>The vault behind the left door holds the sample ledger.</typed></p>" }], scenes: [{ id: "t1-a", secrets: ["The vault behind the left door holds the sample ledger."] }] };
  assert.ok(!canaryStrings([book]).includes("The vault behind the left door holds the sample ledger."));
});

test("a name inside the person's own caption is skipped there only, and still caught anywhere else (the Boss, M2)", () => {
  const book = { episode: { id: "t1" }, scenes: [], cast: [
    { id: "chalk", name: "Auntie Chalk", short: "Chalk", called: "the goblin with the chalk" },
    { id: "tanuma", name: "Miss Tanuma", short: "Tanuma", called: "the patient young clerk" }
  ] };
  const held = heldBackNames([book], { knownNames: new Set(), flags: new Set() });
  assert.deepEqual(held.map((h) => h.name), ["Auntie Chalk", "Chalk", "Miss Tanuma", "Tanuma"], "every name is still held back");
  assert.deepEqual(held.find((h) => h.name === "Chalk").except, ["the goblin with the chalk"], "with her own caption as its exception");
  assert.equal(held.find((h) => h.name === "Tanuma").except, undefined);
  const canaries = canaryStrings([book], [], { knownNames: new Set(), flags: new Set() }).filter((c) => typeof c === "object");
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "tools", "playtest", "browser", "probes.js"), "utf8");
  const run = (innerText) => JSON.parse(JSON.stringify(vm.runInNewContext(`${src}
;probes.leakUi(canaries)`, { document: { body: { innerText } }, window: {}, canaries }))).ui.map((h) => h.canary);
  assert.deepEqual(run("THE GOBLIN WITH THE CHALK rings her bell."), [], "her own caption, in any case, is no leak");
  assert.deepEqual(run("The goblin with the chalk. Chalk says no."), ["name: Chalk"], "the name anywhere else still is");
  assert.deepEqual(run("Auntie Chalk waves."), ["name: Auntie Chalk", "name: Chalk"], "her full name, and the short name in it");
});
