// The old copies, made generated copies (tools/story/copies.mjs, design/linked-story.md, bi-3cp). An NPC file's secrets and the GM
// Book's cast lines mirror canon facts the import made from them; canon is the home, so each copy is written from its fact and
// `check` fails when one is behind. These tests hold the framing's inverse, the writing, and the real files.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { loadModel, ROOT } from "../../tools/story/lib.mjs";
import { unframe, copyPairs, npcSource, castSource, copyFiles } from "../../tools/story/copies.mjs";

test("the import's framing is taken off a fact: a pronoun sentence, a lower-case fragment, a cast lead, and nothing else", () => {
  const npc = (text, factId) => unframe(text, { kind: "npc", factId });
  assert.equal(npc("About the Deputy Director: He apologises for trivia -- a shortage of chairs.", "apologises-for-small-things"), "He apologises for trivia -- a shortage of chairs.");
  assert.equal(npc("Manako — the joke is old: he recognises the docket on sight.", "the-joke-is-old"), "he recognises the docket on sight.");
  assert.equal(npc("Hulda counts the machines  twice\nevery night.", "counts-machines"), "Hulda counts the machines twice every night.", "a fact with no framing is itself, on one line");
  assert.equal(npc("About the war: The war ended badly.", "x"), "About the war: The war ended badly.", "About is a frame only before a pronoun sentence");
  assert.equal(npc("Manako — another label: he is a chemist.", "the-joke-is-old"), "Manako — another label: he is a chemist.", "a fragment is framed with its own fact's label only");
  const cast = (text, field) => unframe(text, { kind: "cast", field });
  assert.equal(cast("What Wren knows that the table does not: Before any exercise she reads every name.", "knows"), "Before any exercise she reads every name.");
  assert.equal(cast("What Takamine does next of their own accord: Remembers the name of anyone who asks well.", "next"), "Remembers the name of anyone who asks well.");
  assert.equal(cast("What Wren knows that the table does not: She reads names.", "next"), "What Wren knows that the table does not: She reads names.", "a lead belongs to its own field");
});

// A small world of our own: one NPC file and the real cast file, with two facts that mirror a secret and a cast line.
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "copies-"));
  fs.mkdirSync(path.join(root, "data/npcs"), { recursive: true });
  fs.mkdirSync(path.join(root, "canon/book"), { recursive: true });
  const npc = { id: "hulda", canon: "shop-boss", socialProfile: { attitude: "indifferent", facts: [{ id: "names-are-earned", text: "She calls people by the machine they stand next to." }, { id: "other", text: "Untouched." }] } };
  fs.writeFileSync(path.join(root, "data/npcs/hulda.json"), `${JSON.stringify(npc, null, 2)}\n`);
  fs.copyFileSync(path.join(ROOT, "canon/book/cast.md"), path.join(root, "canon/book/cast.md"));
  const cast = fs.readFileSync(path.join(root, "canon/book/cast.md"), "utf8");
  const knows = /^knows: (.*)$/m.exec(cast.slice(cast.indexOf("{#vetch}")))[1];
  const fact = (id, text, from) => ({ id, status: "sketch", text, meta: { from } });
  const model = { decisions: [], world: [{ id: "shop-boss", facts: [
    fact("shop-boss.names", "About Hulda Brack: She calls people by their machine until they earn a name.", "npc:hulda.names-are-earned"),
    fact("shop-boss.vetch-knows", `What Vetch knows that the table does not: ${knows}`, "cast:vetch.knows"),
  ] }] };
  return { root, model, knows };
}

test("a copy that is behind its fact is rewritten from it, one field only, and then it is in step", () => {
  const { root, model } = fixture();
  try {
    const pairs = copyPairs(model, root);
    assert.deepEqual(pairs.map((p) => [p.kind, p.key, p.skipped]), [["npc", "npc:hulda.names-are-earned", null], ["cast", "cast:vetch.knows", null]]);
    assert.equal(pairs[0].want, "She calls people by their machine until they earn a name.");
    const { built, problems } = copyFiles(model, root);
    assert.deepEqual(problems, []);
    const npc = JSON.parse(built["data/npcs/hulda.json"].source);
    assert.equal(npc.socialProfile.facts[0].text, "She calls people by their machine until they earn a name.");
    assert.equal(npc.socialProfile.facts[1].text, "Untouched.", "the other secret is not touched");
    assert.equal(npc.socialProfile.attitude, "indifferent", "nor is anything else in the file");
    assert.equal(built["canon/book/cast.md"].source, built["canon/book/cast.md"].copy, "the cast line already says what its fact says: no change");
    // build: write the sources, then every copy is in step
    for (const [where, { source }] of Object.entries(built)) fs.writeFileSync(path.join(root, where), source);
    const again = copyFiles(model, root).built;
    for (const [where, { source, copy }] of Object.entries(again)) assert.equal(source, copy, `${where} is in step after a build`);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a cast line is rewritten when its fact changes, and a line that goes on over several lines is reported, not guessed at", () => {
  const { root, model, knows } = fixture();
  try {
    model.world[0].facts[1].text = "What Vetch knows that the table does not: He has been told to expect the six.";
    const cast = fs.readFileSync(path.join(root, "canon/book/cast.md"), "utf8");
    const pairs = copyPairs(model, root).filter((p) => p.kind === "cast");
    const out = castSource(cast, pairs);
    assert.deepEqual(out.unwritable, []);
    assert.ok(out.text.includes("knows: He has been told to expect the six."));
    assert.ok(!out.text.includes(knows), "the old words are gone");
    assert.equal(out.text.split("\n").length, cast.split("\n").length, "no line was added or lost");
    // the same file with CRLF endings keeps them
    const crlf = castSource(cast.replace(/\n/g, "\r\n"), pairs).text;
    assert.ok(crlf.includes("\r\n") && !/[^\r]\n/.test(crlf));
    // a field that goes on over a second line is left alone
    const wrapped = cast.replace(`knows: ${knows}`, `knows: ${knows}\n  and it goes on here.`);
    const kept = castSource(wrapped, copyPairs(model, root).filter((p) => p.kind === "cast"));
    assert.equal(kept.unwritable.length, 1);
    assert.equal(kept.text, wrapped, "an unwritable line is not touched");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a fact is never written back when it names more than one copy, is cut, or has nothing left once unframed", () => {
  const { root, model } = fixture();
  try {
    model.world[0].facts[0].meta.from = "npc:hulda.names-are-earned, npc:hulda.other";
    const two = copyPairs(model, root).filter((p) => p.kind === "npc");
    assert.equal(two.length, 2);
    assert.ok(two.every((p) => p.skipped === "it names more than one copy"));
    assert.deepEqual(Object.keys(copyFiles(model, root).built), ["canon/book/cast.md"], "no NPC file is made from an ambiguous fact");
    model.world[0].facts[0].status = "cut";
    assert.equal(copyPairs(model, root).filter((p) => p.kind === "npc").length, 0, "a cut fact is no longer mirrored");
    const empty = npcSource(fs.readFileSync(path.join(root, "data/npcs/hulda.json"), "utf8"), [{ factId: "other", want: "" }]);
    assert.ok(empty.includes("Untouched."), "an empty want never wipes a secret");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("REAL DATA: every NPC secret and cast line that mirrors a canon fact says what the fact says, so a build changes nothing", () => {
  const model = loadModel();
  const pairs = copyPairs(model, ROOT);
  // 70-odd before D116 cut and merged the duplicates; a cut fact's copy is no longer paired.
  assert.ok(pairs.length >= 25, `${pairs.length} copies mirror a canon fact`);
  assert.ok(pairs.some((p) => p.kind === "npc") && pairs.some((p) => p.kind === "cast"));
  const behind = pairs.filter((p) => !p.skipped && p.copy !== p.want);
  assert.deepEqual(behind.map((p) => `${p.key} ← ${p.canonId}`), [], "a copy is behind its fact: run `node tools/story/story.mjs build`");
  for (const [where, { source, copy }] of Object.entries(model.built)) if (where.startsWith("data/npcs/") || where === "canon/book/cast.md") assert.equal(source, copy, `${where} is in step`);
  assert.ok(!model.problems.some((p) => p.level === "error" && /data\/npcs\/|canon\/book\/cast\.md/.test(p.where)));
});

test("REAL DATA: a change to a fact reaches its copy, and only that secret changes", () => {
  const model = loadModel();
  const pair = copyPairs(model, ROOT).find((p) => p.kind === "npc" && !p.skipped);
  const file = path.join(ROOT, pair.where);
  const text = fs.readFileSync(file, "utf8");
  const next = JSON.parse(npcSource(text, [{ ...pair, want: "A rewritten secret." }]));
  const before = JSON.parse(text);
  const was = before.socialProfile.facts.find((x) => x.id === pair.factId);
  assert.equal(next.socialProfile.facts.find((x) => x.id === pair.factId).text, "A rewritten secret.");
  was.text = "A rewritten secret.";
  assert.deepEqual(next, before, "everything else in the NPC file is as it was");
});
