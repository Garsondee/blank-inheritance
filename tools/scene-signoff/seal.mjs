#!/usr/bin/env node
/**
 * Writes the Sign-Off record, and eventually the seal (design/scene-signoff.md §3).
 *
 *   node tools/scene-signoff/seal.mjs pass <scene> <pass> <verdict> [--note "..."] [--rounds N]
 *   node tools/scene-signoff/seal.mjs waive <scene> <checkId> --why "..."
 *   node tools/scene-signoff/seal.mjs na    <scene> <checkId> --why "..."
 *   node tools/scene-signoff/seal.mjs seal <scene> --by Ingram [--session <id>]
 *   node tools/scene-signoff/seal.mjs show <scene>
 *   node tools/scene-signoff/seal.mjs book-key <book page> --by <name> --read-at <iso> --hash <hash> --record <id>
 *       (run by tools/book/edits.mjs when Ingram pressed Seal this page in the Book, D097)
 *
 * This is the I/O half; every decision lives in core/promote.mjs's seal(),
 * which is pure and tested. The split matters here more than usual, because
 * this file is the ONE path in the repo allowed to write authoring.status
 * "live" -- see data/schema/common/authoring.schema.json's owner declaration
 * and test/tier1-writer-audit.test.mjs, which fails if a second writer appears.
 *
 * Why a CLI and not a silent library call: a seal should be a deliberate,
 * visible act with a record of who granted it. Ingram grants it in the
 * conversation; this records that she did. It cannot manufacture a grant,
 * because seal() refuses any scene whose four passes are not all CLEAR, and
 * the passes are written one at a time as the conversation happens.
 *
 * GM BOOK PAGES (design/gm-book.md §12). A Book page (canon/book/<episode>/NN-*.md, named by its id, c1e1-assembly)
 * is sealed the same way, with the same four passes and the same seal() decision. Its review record lives beside
 * the pages, in canon/book/reviews/<scene id>.json, written only here; the seal also sets the page's own front-matter
 * status to live. tools/book/build.mjs refuses a page marked live that has no sealed record behind it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { seal as sealEntity, sealByReading, SIGNOFF_PASSES } from "../../module/blank-inheritance/scripts/core/promote.mjs";
import { hashSource } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { loadCorpus, findScene } from "./corpus.mjs";

const VERDICTS = ["CLEAR", "FIX", "STOP", "BLOCKED"];
const args = process.argv.slice(2);
const [command, needle, ...rest] = args;

const opt = (name) => {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : null;
};

function die(message) {
  console.error(`sign-off: ${message}`);
  process.exit(1);
}

const corpus = loadCorpus();
if (!command) die("usage: pass | waive | na | seal | show");
if (!needle) die("which scene?");

const emptyReview = () => ({ checklistVersion: corpus.checklist.version, passes: {}, waived: [], notApplicable: [], sessionRef: null });

/* ---------------------------------------------------------------- a GM Book page */

const { readBook, BOOK_DIR, bookReviewPath, withLiveStatus } = await import("../book/build.mjs");
const { books } = await readBook();
const bookPage = books
  .flatMap((b) => b.scenes.map((s) => ({ scene: s, file: path.resolve(BOOK_DIR, "..", "..", b.files.scenes[s.id]) })))
  .find(({ scene, file }) => scene.id === needle || path.basename(file, ".md") === needle) ?? null;

if (bookPage) {
  const reviewFile = bookReviewPath(bookPage.scene.id);
  const readRecord = () => (existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile, "utf8")) : { sceneId: bookPage.scene.id, authoring: { status: bookPage.scene.status ?? "drafted" } });
  const writeRecord = (record) => {
    mkdirSync(path.dirname(reviewFile), { recursive: true });
    writeFileSync(reviewFile, `${JSON.stringify({ $comment: "The Sign-Off's record for one GM Book page. Written only by tools/scene-signoff/seal.mjs.", ...record }, null, 2)}\n`);
  };
  const updateBookScene = (mutate) => {
    const record = readRecord();
    record.authoring = mutate(record.authoring ?? { status: "drafted" }) ?? record.authoring;
    delete record.$comment;
    writeRecord(record);
    return record.authoring;
  };
  /** The seal's one change to the page itself: its front-matter status line, and nothing else. */
  const markPageLive = () => writeFileSync(bookPage.file, withLiveStatus(readFileSync(bookPage.file, "utf8")));
  if (command === "book-key") {
    // Ingram pressed Seal this page in the Book (D097): her press, carried by a storage record, is the approval. The
    // page must still be exactly the text she read.
    const hash = opt("--hash");
    if (hashSource(readFileSync(bookPage.file, "utf8")) !== hash) die(`${bookPage.scene.id} has changed since it was sealed; it needs reading and sealing again`);
    let sealed;
    try {
      sealed = sealByReading({ id: bookPage.scene.id, authoring: readRecord().authoring }, { sealedBy: opt("--by"), readAt: opt("--read-at"), sourceHash: hash, recordId: opt("--record") });
    } catch (err) {
      die(err.message);
    }
    updateBookScene(() => sealed.authoring);
    markPageLive();
    console.log(`${bookPage.scene.id} is LIVE -- sealed by ${sealed.authoring.gradedBy} in the Book on ${sealed.authoring.gradedAt}.`);
    process.exit(0);
  }
  await runCommand(updateBookScene, { scene: { ...bookPage.scene, authoring: readRecord().authoring }, onSeal: markPageLive });
  process.exit(0);
}

const bundle = findScene(corpus, needle);
if (!bundle) die(`no scene or Book page matching "${needle}"`);

const episodeFile = bundle.episode.__file;

/** Read-modify-write the episode file, touching only this scene's authoring block. */
function updateScene(mutate) {
  const raw = readFileSync(episodeFile, "utf8");
  const doc = JSON.parse(raw);
  const scene = (doc.scenes ?? []).find((s) => s.id === bundle.scene.id);
  if (!scene) die(`scene "${bundle.scene.id}" vanished from ${episodeFile}`);
  scene.authoring = mutate(scene.authoring ?? { status: "drafted" }) ?? scene.authoring;
  // 2-space indent and a trailing newline: the house format for every data file.
  writeFileSync(episodeFile, `${JSON.stringify(doc, null, 2)}\n`);
  return scene.authoring;
}

await runCommand(updateScene, { scene: bundle.scene });

/**
 * The five commands, for an old-style scene (its episode file) or a Book page (its review record): `update` writes
 * the authoring block, `scene` is the scene with its current authoring, `onSeal` is anything else a seal changes.
 */
async function runCommand(update, { scene, onSeal = () => {} }) {
  const updateScene = update;
  const bundle = { scene };
  if (command === "pass") {
    const [passName, verdict] = rest;
    if (!SIGNOFF_PASSES.includes(passName)) die(`pass must be one of ${SIGNOFF_PASSES.join(", ")}`);
    if (!VERDICTS.includes(verdict)) die(`verdict must be one of ${VERDICTS.join(", ")}`);
    if (verdict === "BLOCKED" && passName !== "place") die("BLOCKED is a Place verdict only -- every other pass is CLEAR, FIX or STOP");

    const rounds = Number(opt("--rounds") ?? 1);
    const next = updateScene((authoring) => {
      const review = authoring.review ?? emptyReview();
      if (review.checklistVersion !== corpus.checklist.version) {
        // A review that spans a checklist bump adopts the newer version, since
        // the later passes were run against it. Announced, not silent.
        console.log(`note: review was against v${review.checklistVersion}, now v${corpus.checklist.version} -- adopting the newer one`);
        review.checklistVersion = corpus.checklist.version;
      }
      review.passes = {
        ...review.passes,
        [passName]: { verdict, date: new Date().toISOString().slice(0, 10), rounds, note: opt("--note") }
      };
      return { ...authoring, review };
    });
    const clear = SIGNOFF_PASSES.filter((p) => next.review.passes[p]?.verdict === "CLEAR");
    console.log(`${bundle.scene.id}: ${passName} = ${verdict} (round ${rounds}). ${clear.length}/${SIGNOFF_PASSES.length} passes clear.`);
    if (clear.length === SIGNOFF_PASSES.length) console.log(`Ready to seal: node tools/scene-signoff/seal.mjs seal ${needle} --by Ingram`);
    process.exit(0);
  }

  if (command === "waive") {
    const [checkId] = rest;
    const why = opt("--why");
    if (!checkId) die("which check?");
    if (!why) die("a waiver needs --why: the reason is worth more to the next reader than a silent exemption");
    if (!corpus.checklist.checks.some((c) => c.id === checkId)) die(`no check "${checkId}" in checklist v${corpus.checklist.version}`);

    updateScene((authoring) => {
      const review = authoring.review ?? emptyReview();
      review.waived = [...(review.waived ?? []).filter((w) => w.check !== checkId), { check: checkId, why }];
      return { ...authoring, review };
    });
    console.log(`${bundle.scene.id}: ${checkId} waived -- ${why}`);
    process.exit(0);
  }

  if (command === "na") {
    // Not the same thing as a waiver: a waiver says "this applies and I am
    // declining it", n/a says "this cannot apply here". Only the first is a
    // decision worth seeing on a board. Most structural cases are decided once
    // for the whole corpus by a check's own appliesWhenAuto; this is for the rest.
    const [checkId] = rest;
    const why = opt("--why");
    if (!checkId) die("which check?");
    if (!why) die("marking a check not-applicable needs --why: a silent skip is indistinguishable from forgetting it");
    if (!corpus.checklist.checks.some((c) => c.id === checkId)) {
      die(`no check "${checkId}" in checklist v${corpus.checklist.version}`);
    }

    updateScene((authoring) => {
      const review = authoring.review ?? emptyReview();
      review.notApplicable = [...(review.notApplicable ?? []).filter((n) => n.check !== checkId), { check: checkId, why }];
      return { ...authoring, review };
    });
    console.log(`${bundle.scene.id}: ${checkId} marked not applicable -- ${why}`);
    process.exit(0);
  }

  if (command === "seal") {
    const by = opt("--by");
    if (!by) die("--by is required: whose seal this is, named rather than assumed");
    const review = bundle.scene.authoring?.review;
    if (!review) die("no review record -- run the four passes first. A seal on no record is the thing this refuses to do.");

    let sealed;
    try {
      sealed = sealEntity(bundle.scene, { sealedBy: by, review, sessionRef: opt("--session") });
    } catch (err) {
      die(err.message);
    }
    updateScene(() => sealed.authoring);
    onSeal();
    console.log(`${bundle.scene.id} is LIVE -- sealed by ${by} on ${sealed.authoring.gradedAt}, against checklist v${review.checklistVersion}.`);
    process.exit(0);
  }

  if (command === "show") {
    const a = bundle.scene.authoring ?? {};
    console.log(`${bundle.scene.title ?? bundle.scene.id}  [${a.status ?? "(none)"}]`);
    if (!a.review) { console.log("no review record yet"); process.exit(0); }
    console.log(`checklist v${a.review.checklistVersion}`);
    for (const p of SIGNOFF_PASSES) {
      const r = a.review.passes?.[p];
      console.log(`  ${p.padEnd(14)} ${r ? `${r.verdict} (${r.date}, round ${r.rounds ?? 1})${r.note ? ` -- ${r.note}` : ""}` : "not run"}`);
    }
    for (const w of a.review.waived ?? []) console.log(`  waived ${w.check}: ${w.why}`);
    for (const n of a.review.notApplicable ?? []) console.log(`  n/a    ${n.check}: ${n.why}`);
    process.exit(0);
  }

  die(`unknown command "${command}"`);
}
